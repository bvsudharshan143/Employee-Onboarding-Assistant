import os
import json
import sqlite3
import queue
import time
from datetime import datetime
from flask import Flask, jsonify, request, Response, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from ai_engine import get_chat_response

# Load environment variables
load_dotenv()

app = Flask(__name__)
# Enable CORS for frontend dev server access
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Constants for file paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "onboarding.db")
POLICIES_PATH = os.path.join(DATA_DIR, "policies.json")
CHECKLIST_PATH = os.path.join(DATA_DIR, "checklist.json")

# Ensure data and upload directories exist
os.makedirs(DATA_DIR, exist_ok=True)
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Thread-safe SSE client registrations
sse_clients = []

def broadcast_sse_event(event_type, data, target_user_id=None):
    """Broadcast an SSE event to connected clients. If target_user_id is set, target only that user."""
    for client in sse_clients:
        if target_user_id is None or str(client["user_id"]) == str(target_user_id):
            try:
                client["queue"].put_nowait({"event": event_type, "data": data})
            except queue.Full:
                pass

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create tables
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        department TEXT NOT NULL,
        joined_date TEXT NOT NULL
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        due_day INTEGER NOT NULL,
        priority TEXT NOT NULL,
        department TEXT NOT NULL
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_tasks (
        user_id INTEGER,
        task_id TEXT,
        completed INTEGER DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        PRIMARY KEY(user_id, task_id)
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        sender TEXT NOT NULL,
        message TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS file_uploads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        task_id TEXT,
        filename TEXT NOT NULL,
        file_path TEXT NOT NULL,
        uploaded_at TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, task_id)
    )
    """)
    
    conn.commit()
    
    # Seed tasks if empty
    cursor.execute("SELECT COUNT(*) FROM tasks")
    if cursor.fetchone()[0] == 0:
        print("Seeding tasks table from checklist.json template...")
        try:
            with open(CHECKLIST_PATH, "r") as f:
                checklist_template = json.load(f)
                for task in checklist_template:
                    cursor.execute("""
                    INSERT OR IGNORE INTO tasks (id, title, description, category, due_day, priority, department)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, (
                        task["id"],
                        task["title"],
                        task["description"],
                        task["category"],
                        task["due_day"],
                        task["priority"],
                        task["department"]
                    ))
            conn.commit()
            print("Successfully seeded tasks.")
        except Exception as e:
            print(f"Error seeding tasks: {e}")
            
    conn.close()

# Load policies data statically for chatbot references
policies_data = []
try:
    with open(POLICIES_PATH, "r") as f:
        policies_data = json.load(f)
except Exception as e:
    print(f"Error loading policies: {e}")

# Initialize database schemas
init_db()

# --- HELPER FUNCTIONS ---
def seed_user_checklist(user_id, department):
    """Assign appropriate tasks from tasks catalog to a registered user."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Fetch tasks that are General or match department
    cursor.execute("""
    SELECT id FROM tasks 
    WHERE department = 'General' OR LOWER(department) = LOWER(?)
    """, (department,))
    
    tasks = cursor.fetchall()
    for task in tasks:
        cursor.execute("""
        INSERT OR IGNORE INTO user_tasks (user_id, task_id, completed)
        VALUES (?, ?, 0)
        """, (user_id, task["id"]))
        
    conn.commit()
    conn.close()

# --- AUTH ENDPOINTS ---
@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    data = request.json or {}
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()
    name = data.get("name", "").strip()
    role = data.get("role", "").strip()
    department = data.get("department", "Engineering").strip()
    joined_date = data.get("joined_date", "").strip()
    
    if not (email and password and name and role):
        return jsonify({"error": "Missing mandatory registration fields."}), 400
        
    if not joined_date:
        from datetime import datetime
        joined_date = datetime.now().strftime("%Y-%m-%d")

    conn = get_db_connection()
    cursor = conn.cursor()
    
    hashed_password = generate_password_hash(password)
    
    try:
        cursor.execute("""
        INSERT INTO users (email, password, name, role, department, joined_date)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (email, hashed_password, name, role, department, joined_date))
        user_id = cursor.lastrowid
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "An account with this email address already exists."}), 400
    except Exception as e:
        conn.close()
        return jsonify({"error": f"Database registration failed: {e}"}), 500
        
    conn.close()
    
    # Generate tasks in user_tasks
    seed_user_checklist(user_id, department)
    
    return jsonify({
        "id": user_id,
        "email": email,
        "name": name,
        "role": role,
        "department": department,
        "joined_date": joined_date
    })

@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.json or {}
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()
    
    if not (email and password):
        return jsonify({"error": "Email and password are required."}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT id, email, name, role, department, joined_date, password FROM users 
    WHERE LOWER(email) = LOWER(?)
    """, (email,))
    user = cursor.fetchone()
    conn.close()
    
    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid email or password credentials."}), 401
        
    return jsonify({
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "department": user["department"],
        "joined_date": user["joined_date"]
    })

@app.route("/api/auth/me", methods=["GET"])
def auth_me():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, email, name, role, department, joined_date FROM users WHERE id = ?", (user_id,))
    user = cursor.fetchone()
    conn.close()
    
    if not user:
        return jsonify({"error": "User account not found."}), 404
        
    return jsonify(dict(user))

# --- PROFILE API ---
@app.route("/api/profile", methods=["POST"])
def update_profile():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    data = request.json or {}
    name = data.get("name", "").strip()
    role = data.get("role", "").strip()
    department = data.get("department", "").strip()
    
    if not (name and role and department):
        return jsonify({"error": "Name, role, and department are required."}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Fetch old department to see if we need checklist updates
    cursor.execute("SELECT department FROM users WHERE id = ?", (user_id,))
    old_user = cursor.fetchone()
    old_dept = old_user["department"] if old_user else ""
    
    cursor.execute("""
    UPDATE users SET name = ?, role = ?, department = ?
    WHERE id = ?
    """, (name, role, department, user_id))
    conn.commit()
    
    # If department changed, re-sync checklist
    if old_dept.lower() != department.lower():
        # Delete old department-specific tasks that are not completed
        cursor.execute("""
        DELETE FROM user_tasks 
        WHERE user_id = ? AND task_id IN (
            SELECT id FROM tasks WHERE department != 'General' AND LOWER(department) = LOWER(?)
        ) AND completed = 0
        """, (user_id, old_dept))
        
        # Add new department tasks
        cursor.execute("""
        SELECT id FROM tasks WHERE LOWER(department) = LOWER(?)
        """, (department,))
        new_tasks = cursor.fetchall()
        for task in new_tasks:
            cursor.execute("""
            INSERT OR IGNORE INTO user_tasks (user_id, task_id, completed)
            VALUES (?, ?, 0)
            """, (user_id, task["id"]))
        conn.commit()
        
    conn.close()
    
    # Broadcast profile update event
    broadcast_sse_event("progress_update", {"user_id": user_id, "profile_update": True})
    
    return jsonify({"success": True, "name": name, "role": role, "department": department})

# --- CHECKLIST ENDPOINTS ---
@app.route("/api/checklist", methods=["GET"])
def get_user_checklist():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Join user_tasks with general tasks
    cursor.execute("""
    SELECT t.id, t.title, t.description, t.category, t.due_day, t.priority, t.department, ut.completed
    FROM user_tasks ut
    JOIN tasks t ON ut.task_id = t.id
    WHERE ut.user_id = ?
    """, (user_id,))
    
    rows = cursor.fetchall()
    conn.close()
    
    tasks_list = []
    for row in rows:
        tasks_list.append({
            "id": row["id"],
            "title": row["title"],
            "description": row["description"],
            "category": row["category"],
            "due_day": row["due_day"],
            "priority": row["priority"],
            "department": row["department"],
            "completed": bool(row["completed"])
        })
    return jsonify(tasks_list)

@app.route("/api/checklist/<task_id>", methods=["PUT"])
def update_task_status(task_id):
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    data = request.json or {}
    completed_val = 1 if data.get("completed", False) else 0
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
    UPDATE user_tasks SET completed = ?
    WHERE user_id = ? AND task_id = ?
    """, (completed_val, user_id, task_id))
    
    # If uncompleted, also delete uploaded file if it exists
    if completed_val == 0:
        cursor.execute("SELECT file_path FROM file_uploads WHERE user_id = ? AND task_id = ?", (user_id, task_id))
        old_file = cursor.fetchone()
        if old_file:
            try:
                os.remove(old_file["file_path"])
            except Exception as e:
                print(f"Error removing file: {e}")
            cursor.execute("DELETE FROM file_uploads WHERE user_id = ? AND task_id = ?", (user_id, task_id))
            
    conn.commit()
    conn.close()
    
    # Broadcast task status update event
    broadcast_sse_event("progress_update", {"user_id": user_id, "task_id": task_id, "completed": bool(completed_val)})
    
    return get_user_checklist()

@app.route("/api/checklist/reset", methods=["POST"])
def reset_user_checklist():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Delete uploaded files for this user
    cursor.execute("SELECT file_path FROM file_uploads WHERE user_id = ?", (user_id,))
    files = cursor.fetchall()
    for f in files:
        try:
            os.remove(f["file_path"])
        except Exception as e:
            print(f"Error removing file: {e}")
    cursor.execute("DELETE FROM file_uploads WHERE user_id = ?", (user_id,))
    
    cursor.execute("UPDATE user_tasks SET completed = 0 WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()
    
    # Broadcast reset event
    broadcast_sse_event("progress_update", {"user_id": user_id, "reset": True})
    
    return get_user_checklist()

# --- POLICIES LIST ---
@app.route("/api/policies", methods=["GET"])
def retrieve_policies():
    return jsonify(policies_data)

# --- CHAT & ARCHIVING ---
@app.route("/api/chat", methods=["POST"])
def chat_messaging():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    data = request.json or {}
    query = data.get("query", "").strip()
    if not query:
        return jsonify({"response": "How can I assist you with onboarding?"}), 400
        
    # Get user profile and checklist context from DB
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT name, role, department, joined_date FROM users WHERE id = ?", (user_id,))
    user_row = cursor.fetchone()
    
    user_profile = None
    user_tasks = []
    
    if user_row:
        user_profile = dict(user_row)
        cursor.execute("""
        SELECT t.title, t.priority, t.due_day, ut.completed
        FROM user_tasks ut
        JOIN tasks t ON ut.task_id = t.id
        WHERE ut.user_id = ?
        """, (user_id,))
        task_rows = cursor.fetchall()
        user_tasks = [{
            "title": r["title"],
            "priority": r["priority"],
            "due_day": r["due_day"],
            "completed": bool(r["completed"])
        } for r in task_rows]
    conn.close()

    # Get response using GPT/Local NLP, passing user profile & checklist details
    ai_response = get_chat_response(query, policies_data, user_profile, user_tasks)
    
    # Save chat log into database
    from datetime import datetime
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Insert user message
    cursor.execute("""
    INSERT INTO chat_history (user_id, sender, message, timestamp)
    VALUES (?, 'user', ?, ?)
    """, (user_id, query, timestamp))
    
    # Insert bot response
    cursor.execute("""
    INSERT INTO chat_history (user_id, sender, message, timestamp)
    VALUES (?, 'bot', ?, ?)
    """, (user_id, ai_response, timestamp))
    
    conn.commit()
    conn.close()
    
    return jsonify({"response": ai_response})

@app.route("/api/chat/history", methods=["GET"])
def chat_history():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT sender, message, timestamp FROM chat_history
    WHERE user_id = ?
    ORDER BY id ASC
    """, (user_id,))
    rows = cursor.fetchall()
    conn.close()
    
    logs = []
    for row in rows:
        logs.append({
            "sender": row["sender"],
            "text": row["message"],
            "time": row["timestamp"] # we can parse it in frontend
        })
    return jsonify(logs)

# --- REMINDERS API ---
@app.route("/api/reminders", methods=["GET"])
def retrieve_reminders():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
    SELECT t.id, t.title, t.due_day, t.priority 
    FROM user_tasks ut
    JOIN tasks t ON ut.task_id = t.id
    WHERE ut.user_id = ? AND ut.completed = 0
    """, (user_id,))
    
    rows = cursor.fetchall()
    conn.close()
    
    active_reminders = []
    for row in rows:
        reason = ""
        if row["priority"] == "High":
            reason = "High Priority"
        elif row["due_day"] <= 3:
            reason = f"Due on Day {row['due_day']}"
            
        if reason:
            active_reminders.append({
                "id": f"reminder-{row['id']}",
                "task_id": row["id"],
                "title": row["title"],
                "due_day": row["due_day"],
                "priority": row["priority"],
                "reason": reason
            })
            
    active_reminders.sort(key=lambda x: x["due_day"])
    return jsonify(active_reminders)

# --- HR ADMIN API ---
@app.route("/api/admin/employees", methods=["GET"])
def admin_get_employees():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email, role, department, joined_date FROM users")
    users = cursor.fetchall()
    
    employees = []
    for user in users:
        # Count tasks
        cursor.execute("SELECT completed FROM user_tasks WHERE user_id = ?", (user["id"],))
        utasks = cursor.fetchall()
        total_count = len(utasks)
        completed_count = sum(1 for ut in utasks if ut["completed"])
        progress_percentage = int((completed_count / total_count) * 100) if total_count > 0 else 0
        
        # Get list of pending high-priority or soon-due tasks
        cursor.execute("""
        SELECT t.title, t.priority, t.due_day
        FROM user_tasks ut
        JOIN tasks t ON ut.task_id = t.id
        WHERE ut.user_id = ? AND ut.completed = 0
        """, (user["id"],))
        pending_rows = cursor.fetchall()
        incomplete_tasks = []
        for p in pending_rows:
            incomplete_tasks.append({
                "title": p["title"],
                "priority": p["priority"],
                "due_day": p["due_day"]
            })
            
        # Get uploaded files mapping
        cursor.execute("SELECT task_id, filename, file_path FROM file_uploads WHERE user_id = ?", (user["id"],))
        file_rows = cursor.fetchall()
        uploaded_files = {}
        for f in file_rows:
            unique_filename = os.path.basename(f["file_path"])
            uploaded_files[f["task_id"]] = {
                "filename": f["filename"],
                "url": f"/api/uploads/{unique_filename}"
            }
            
        employees.append({
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "department": user["department"],
            "joined_date": user["joined_date"],
            "completed_count": completed_count,
            "total_count": total_count,
            "progress_percentage": progress_percentage,
            "incomplete_tasks": incomplete_tasks,
            "uploaded_files": uploaded_files
        })
        
    conn.close()
    return jsonify(employees)

@app.route("/api/admin/remind/<remind_user_id>", methods=["POST"])
def admin_remind_employee(remind_user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM users WHERE id = ?", (remind_user_id,))
    user_row = cursor.fetchone()
    conn.close()
    
    if not user_row:
        return jsonify({"error": "Employee not found."}), 404
        
    employee_name = user_row["name"]
    
    # Send Server-Sent Event reminder
    broadcast_sse_event("reminder", {
        "message": f"HR Admin has sent you a quick reminder ping. Please check your dashboard and incomplete high-priority checklist items!"
    }, target_user_id=remind_user_id)
    
    return jsonify({
        "success": True,
        "message": f"Successfully pinged onboarding reminders to {employee_name} in real-time!"
    })

# --- FILE UPLOADS & SERVING ---
@app.route("/api/upload", methods=["POST"])
def upload_file():
    user_id = request.headers.get("X-User-ID")
    if not user_id:
        return jsonify({"error": "Unauthorized session."}), 401
        
    task_id = request.form.get("task_id")
    if not task_id:
        return jsonify({"error": "Missing task ID."}), 400
        
    if 'file' not in request.files:
        return jsonify({"error": "No file part in request."}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No file selected."}), 400
        
    if file:
        filename = secure_filename(file.filename)
        unique_filename = f"{user_id}_{int(time.time())}_{filename}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        file.save(file_path)
        
        uploaded_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if upload already exists
        cursor.execute("SELECT file_path FROM file_uploads WHERE user_id = ? AND task_id = ?", (user_id, task_id))
        old_file = cursor.fetchone()
        if old_file:
            try:
                os.remove(old_file["file_path"])
            except Exception as e:
                print(f"Error removing old upload file: {e}")
            cursor.execute("DELETE FROM file_uploads WHERE user_id = ? AND task_id = ?", (user_id, task_id))
            
        # Register new upload
        cursor.execute("""
        INSERT INTO file_uploads (user_id, task_id, filename, file_path, uploaded_at)
        VALUES (?, ?, ?, ?, ?)
        """, (user_id, task_id, filename, file_path, uploaded_at))
        
        # Complete corresponding task
        cursor.execute("""
        UPDATE user_tasks SET completed = 1
        WHERE user_id = ? AND task_id = ?
        """, (user_id, task_id))
        
        conn.commit()
        conn.close()
        
        # Notify admins of progress update
        broadcast_sse_event("progress_update", {"user_id": user_id, "task_id": task_id, "completed": True})
        
        return jsonify({
            "success": True,
            "filename": filename,
            "message": "File uploaded and task completed successfully."
        })

@app.route("/api/uploads/<path:filename>")
def serve_uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# --- SERVER-SENT EVENTS (SSE) STREAM ---
@app.route("/api/events")
def sse_events():
    user_id = request.args.get("userId")
    if not user_id:
        return "Missing userId parameter", 400
        
    q = queue.Queue(maxsize=100)
    client_entry = {"user_id": str(user_id), "queue": q}
    sse_clients.append(client_entry)
    
    def stream():
        try:
            # Initial handshake to prevent stream closure
            yield "data: {\"type\": \"connected\"}\n\n"
            while True:
                event_data = q.get()
                event_type = event_data.get("event", "message")
                data_payload = json.dumps(event_data.get("data", {}))
                yield f"event: {event_type}\ndata: {data_payload}\n\n"
        except GeneratorExit:
            pass
        finally:
            if client_entry in sse_clients:
                sse_clients.remove(client_entry)
                
    return Response(stream(), mimetype="text/event-stream")

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
