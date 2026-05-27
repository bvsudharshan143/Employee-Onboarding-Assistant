import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Checklist from './components/Checklist';
import AIChat from './components/AIChat';
import PolicyViewer from './components/PolicyViewer';
import Login from './components/Login';
import QuizModal from './components/QuizModal';
import UploaderModal from './components/UploaderModal';
import CredentialsModal from './components/CredentialsModal';
import HRAdminPortal from './components/HRAdminPortal';

export default function App() {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  // Profile editing wizard state
  const [showWizard, setShowWizard] = useState(false);
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formDept, setFormDept] = useState('Engineering');

  // Modals state
  const [activeQuizTaskId, setActiveQuizTaskId] = useState(null);
  const [activeUploaderTaskId, setActiveUploaderTaskId] = useState(null);
  const [activeCredentialsTaskId, setActiveCredentialsTaskId] = useState(null);

  // HR admin simulation state
  const [isHRView, setIsHRView] = useState(false);

  // Toast Notification state
  const [toast, setToast] = useState(null);

  // Check login session on mount
  useEffect(() => {
    const checkSession = async () => {
      const storedUser = localStorage.getItem('onboard_user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        try {
          // Verify session in backend
          const res = await fetch('/api/auth/me', {
            headers: {
              'X-User-ID': userData.id.toString()
            }
          });
          if (res.ok) {
            const verifiedUser = await res.json();
            setUser(verifiedUser);
            
            // Set form edit fields
            setFormName(verifiedUser.name);
            setFormRole(verifiedUser.role);
            setFormDept(verifiedUser.department);

            // Fetch checklist
            await fetchChecklist(verifiedUser.id);
          } else {
            // Expired/invalid session
            localStorage.removeItem('onboard_user');
          }
        } catch (err) {
          console.error("Session verification error:", err);
          // Fall back to stored state if offline
          setUser(userData);
          fetchChecklist(userData.id);
        }
      }
      setLoading(false);
    };
    checkSession();
  }, []);

  // Server-Sent Events setup for real-time notifications
  useEffect(() => {
    if (!user) return;

    const eventSource = new EventSource(`/api/events?userId=${user.id}`);

    eventSource.addEventListener('reminder', (event) => {
      try {
        const data = JSON.parse(event.data);
        setToast({
          message: data.message,
          type: 'reminder',
          id: Date.now()
        });
      } catch (err) {
        console.error("Error parsing reminder event:", err);
      }
    });

    eventSource.addEventListener('progress_update', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.user_id && String(data.user_id) === String(user.id)) {
          fetchChecklist(user.id);
        }
      } catch (err) {
        console.error("Error parsing progress_update event:", err);
      }
    });

    eventSource.onerror = (err) => {
      console.error("SSE connection error:", err);
    };

    return () => {
      eventSource.close();
    };
  }, [user]);

  // Toast timer auto-clear
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchChecklist = async (userId) => {
    try {
      const res = await fetch('/api/checklist', {
        headers: {
          'X-User-ID': userId.toString()
        }
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error("Error fetching checklist:", err);
    }
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setFormName(userData.name);
    setFormRole(userData.role);
    setFormDept(userData.department);
    fetchChecklist(userData.id);
  };

  const handleLogout = () => {
    localStorage.removeItem('onboard_user');
    setUser(null);
    setTasks([]);
    setActiveTab('dashboard');
    setIsHRView(false);
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    if (!formName.trim() || !formRole.trim()) {
      alert("Please fill in your name and role.");
      return;
    }

    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-ID': user.id.toString()
        },
        body: JSON.stringify({
          name: formName,
          role: formRole,
          department: formDept
        })
      });
      
      if (res.ok) {
        const updatedUser = { ...user, name: formName, role: formRole, department: formDept };
        setUser(updatedUser);
        localStorage.setItem('onboard_user', JSON.stringify(updatedUser));
        setShowWizard(false);
        // Refresh checklist (tasks change if department changes)
        fetchChecklist(user.id);
      }
    } catch (err) {
      console.error("Error updating profile:", err);
    }
  };

  const handleToggleTask = async (taskId, currentCompleted) => {
    try {
      const res = await fetch(`/api/checklist/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-ID': user.id.toString()
        },
        body: JSON.stringify({
          completed: !currentCompleted
        })
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error("Error toggling task:", err);
    }
  };

  const handleTaskCompleteDirect = async (taskId) => {
    try {
      const res = await fetch(`/api/checklist/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-ID': user.id.toString()
        },
        body: JSON.stringify({
          completed: true
        })
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error("Error completing task:", err);
    }
  };

  const handleResetChecklist = async () => {
    if (!window.confirm("Are you sure you want to reset all onboarding tasks? Your current progress will be cleared.")) {
      return;
    }
    try {
      const res = await fetch('/api/checklist/reset', {
        method: 'POST',
        headers: {
          'X-User-ID': user.id.toString()
        }
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error("Error resetting checklist:", err);
    }
  };

  // Calculations for progress
  const completedCount = tasks.filter(t => t.completed).length;
  const totalCount = tasks.length;
  const progressPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        color: 'var(--text-secondary)',
        fontSize: '1.2rem',
        backgroundImage: 'var(--bg-gradient)',
        backgroundAttachment: 'fixed'
      }}>
        Loading Onboarding Portal...
      </div>
    );
  }

  // Show login/register screen if not logged in
  if (!user) {
    return <Login onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-container">
      {/* Onboarding Wizard Modal */}
      {showWizard && (
        <div className="wizard-overlay" style={{ zIndex: 150 }}>
          <div className="glass-panel wizard-card">
            <h1>Update Onboarding Profile</h1>
            <p>Modify your onboarding dashboard configurations and details.</p>
            
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Job Title / Role</label>
                <input
                  type="text"
                  className="form-input"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Department</label>
                <div className="role-grid">
                  {['Engineering', 'HR', 'Sales', 'Design'].map(dept => (
                    <div
                      key={dept}
                      className={`role-option ${formDept === dept ? 'selected' : ''}`}
                      onClick={() => setFormDept(dept)}
                    >
                      <div className="role-option-title">{dept}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  type="button" 
                  style={{
                    flexGrow: 1,
                    padding: '14px',
                    background: 'transparent',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-secondary)',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  onClick={() => setShowWizard(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ flexGrow: 2 }}>
                  Save Profile Changes ➔
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Compliance Quiz Modal */}
      {activeQuizTaskId && (
        <QuizModal
          taskId={activeQuizTaskId}
          onClose={() => setActiveQuizTaskId(null)}
          onQuizComplete={handleTaskCompleteDirect}
        />
      )}

      {/* Interactive Document Uploader Modal */}
      {activeUploaderTaskId && (
        <UploaderModal
          taskId={activeUploaderTaskId}
          onClose={() => setActiveUploaderTaskId(null)}
          onUploadComplete={handleTaskCompleteDirect}
        />
      )}

      {/* Interactive IT Credentials Simulator Modal */}
      {activeCredentialsTaskId && (
        <CredentialsModal
          taskId={activeCredentialsTaskId}
          onClose={() => setActiveCredentialsTaskId(null)}
          onCredentialsComplete={handleTaskCompleteDirect}
        />
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        profile={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        progress={progressPercentage}
        onEditProfile={() => setShowWizard(true)}
        onLogout={handleLogout}
        isHRView={isHRView}
        setIsHRView={setIsHRView}
      />

      {/* Main Panel Content */}
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard
            profile={user}
            progress={progressPercentage}
            completedCount={completedCount}
            totalCount={totalCount}
            onNavigateToChecklist={() => setActiveTab('checklist')}
          />
        )}

        {activeTab === 'checklist' && (
          <Checklist
            tasks={tasks}
            onToggleTask={handleToggleTask}
            onResetChecklist={handleResetChecklist}
            onQuizTask={(id) => setActiveQuizTaskId(id)}
            onUploadTask={(id) => setActiveUploaderTaskId(id)}
            onCredentialsTask={(id) => setActiveCredentialsTaskId(id)}
          />
        )}

        {activeTab === 'chat' && <AIChat user={user} />}

        {activeTab === 'policies' && <PolicyViewer />}

        {activeTab === 'hr-admin' && <HRAdminPortal />}
      </main>

      {/* Real-time Toast Notifications */}
      {toast && (
        <div className={`toast-alert toast-${toast.type}`} style={{ zIndex: 9999 }}>
          <div className="toast-icon">🔔</div>
          <div className="toast-body">
            <div className="toast-title">Notification Ping</div>
            <div className="toast-text">{toast.message}</div>
          </div>
          <button className="toast-close" onClick={() => setToast(null)}>✕</button>
        </div>
      )}
    </div>
  );
}
