#!/usr/bin/env python3
"""
Mock API Server for HealthLock Dashboard
Provides mock data for local development and testing
Run this on port 5000 while the frontend runs on port 8000
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import csv
import boto3
from io import StringIO
from werkzeug.utils import secure_filename
from botocore.exceptions import NoCredentialsError
app = Flask(__name__)
CORS(app)

S3_BUCKET = os.environ.get('S3_BUCKET', 'healthlock-data-ingestion-bucket')

# Mock data based on patient_data.csv with richer information
MOCK_DATA = {
    "raw": {
        "A": 9.0,  # Average of 10, 8
        "B": 19.0  # Average of 20, 18
    },
    "summary": "Treatment A has faster recovery with 9.0 days average compared to Treatment B.",
    "totalPatients": 4,
    "timestamp": 1703001600,
    "region": "Federated Network",
    "dataQuality": 0.95
}

PATIENT_DETAILS = [
    {
        "patient_id": 1,
        "treatment": "A",
        "recovery_days": 10,
        "age_group": "45-55",
        "outcome": "successful",
        "treatment_start": "2026-04-01",
        "treatment_end": "2026-04-11"
    },
    {
        "patient_id": 2,
        "treatment": "B",
        "recovery_days": 20,
        "age_group": "55-65",
        "outcome": "successful",
        "treatment_start": "2026-04-02",
        "treatment_end": "2026-04-22"
    },
    {
        "patient_id": 3,
        "treatment": "A",
        "recovery_days": 8,
        "age_group": "35-45",
        "outcome": "successful",
        "treatment_start": "2026-04-03",
        "treatment_end": "2026-04-11"
    },
    {
        "patient_id": 4,
        "treatment": "B",
        "recovery_days": 18,
        "age_group": "50-60",
        "outcome": "successful",
        "treatment_start": "2026-04-04",
        "treatment_end": "2026-04-22"
    }
]

@app.route('/api/final-report', methods=['GET', 'POST'])
def final_report():
    """Mock endpoint for the treatment summary report"""
    return jsonify(MOCK_DATA)

@app.route('/api/patients', methods=['GET'])
def get_patients():
    """Get detailed patient information"""
    return jsonify({"patients": PATIENT_DETAILS, "count": len(PATIENT_DETAILS)})

@app.route('/api/treatment-stats', methods=['GET'])
def treatment_stats():
    """Get detailed treatment statistics"""
    stats = {
        "treatments": {
            "A": {"patients": 2, "avg_recovery": 9, "success_rate": 100, "min_days": 8, "max_days": 10},
            "B": {"patients": 2, "avg_recovery": 19, "success_rate": 100, "min_days": 18, "max_days": 20}
        },
        "overall": {
            "total_patients": 4,
            "avg_recovery": 14,
            "success_rate": 100,
            "data_sources": 3
        }
    }
    return jsonify(stats)

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "ok",
        "service": "HealthLock Mock API",
        "version": "2.0.0",
        "database": "connected",
        "cache": "active"
    })

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Mock endpoint to upload file to S3 and process data"""
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    if file:
        filename = secure_filename(file.filename)
        # Try to upload to S3
        s3_client = boto3.client('s3')
        upload_success = False
        s3_error = None
        try:
            s3_client.upload_fileobj(file, S3_BUCKET, filename)
            upload_success = True
            print(f"Successfully uploaded {filename} to S3 bucket {S3_BUCKET}")
        except Exception as e:
            s3_error = str(e)
            print(f"S3 Upload failed (likely no credentials): {s3_error}. Simulating success for local mock.")
        
        # Rewind the file to parse it locally for dynamic UI updates
        file.seek(0)
        try:
            content = file.read().decode('utf-8')
            reader = csv.DictReader(StringIO(content))
            rows = list(reader)
            
            if rows:
                headers = reader.fieldnames or []
                # Check for PHI columns (simulated security check)
                phi_cols = [c for c in headers if c.lower() in ['patient_id', 'ssn', 'name', 'address']]
                MOCK_DATA['phi_in_output'] = ', '.join(phi_cols) if phi_cols else 'NONE'
                
                if 'treatment' in headers and 'recovery_days' in headers:
                    treatments_sum = {}
                    treatments_count = {}
                    for row in rows:
                        t = row.get('treatment')
                        try:
                            days = float(row.get('recovery_days', 0))
                            treatments_sum[t] = treatments_sum.get(t, 0) + days
                            treatments_count[t] = treatments_count.get(t, 0) + 1
                        except ValueError:
                            pass
                    
                    treatments = {t: treatments_sum[t] / treatments_count[t] for t in treatments_sum}
                    MOCK_DATA['raw'] = {str(k): round(float(v), 1) for k, v in treatments.items()}
                    MOCK_DATA['totalPatients'] = len(rows)
                    
                    if treatments:
                        best_treatment = min(treatments, key=treatments.get)
                        best_days = treatments[best_treatment]
                        other_treatment = [t for t in treatments if t != best_treatment]
                        other_str = f" compared to Treatment {other_treatment[0]}" if len(other_treatment) == 1 else " compared to others" if len(other_treatment) > 1 else ""
                        MOCK_DATA['summary'] = f"Treatment {best_treatment} has faster recovery with {best_days:.1f} days average{other_str}."
        except Exception as e:
            print(f"Error parsing CSV: {e}")
            
        return jsonify({
            "message": "File uploaded successfully",
            "filename": filename,
            "s3_upload": upload_success,
            "s3_error": s3_error
        })

if __name__ == '__main__':
    print("=" * 60)
    print("[OK] HealthLock Mock API Server v2.0.0")
    print("=" * 60)
    print("📍 Running on http://localhost:5000")
    print("\n📋 Available Endpoints:")
    print("  • POST http://localhost:5000/api/final-report")
    print("  • GET  http://localhost:5000/api/patients")
    print("  • GET  http://localhost:5000/api/treatment-stats")
    print("  • GET  http://localhost:5000/api/health")
    print("  • POST http://localhost:5000/api/upload")
    print("\n🔧 Configuration:")
    print("  Update config.js API_URL to: http://localhost:5000/api/final-report")
    print("\n⏹️  Press Ctrl+C to stop")
    print("=" * 60 + "\n")
    app.run(debug=True, port=5000, host='0.0.0.0')
