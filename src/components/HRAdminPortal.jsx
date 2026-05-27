import React, { useState, useEffect } from 'react';

export default function HRAdminPortal() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alertMsg, setAlertMsg] = useState('');

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/admin/employees');
      if (res.ok) {
        const data = await res.json();
        setEmployees(data);
      }
    } catch (err) {
      console.error("Error fetching employees for admin dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();

    const storedUser = localStorage.getItem('onboard_user');
    if (!storedUser) return;
    const userData = JSON.parse(storedUser);

    // Connect to Server-Sent Events stream for real-time progress updates
    const eventSource = new EventSource(`/api/events?userId=${userData.id}`);

    eventSource.addEventListener('progress_update', (event) => {
      try {
        const updateData = JSON.parse(event.data);
        console.log("Real-time progress update event:", updateData);
      } catch (e) {}
      fetchEmployees();
    });

    return () => {
      eventSource.close();
    };
  }, []);

  const handleSendReminder = async (empId, empName) => {
    try {
      const res = await fetch(`/api/admin/remind/${empId}`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setAlertMsg(data.message);
        setTimeout(() => setAlertMsg(''), 4000);
      }
    } catch (err) {
      console.error("Error reminding employee:", err);
    }
  };

  return (
    <div>
      <div className="page-header" style={{ position: 'relative' }}>
        <h1 className="page-title">HR Onboarding Administration Console</h1>
        <p className="page-subtitle">Track, monitor, and manage the progress of all registered new hires across the organization.</p>
        
        {alertMsg && (
          <div style={{
            position: 'absolute',
            top: 0,
            right: 0,
            background: 'var(--accent-success-glow)',
            border: '1px solid var(--accent-success)',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '0.85rem',
            boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)',
            animation: 'fadeIn 0.3s'
          }}>
            💬 {alertMsg}
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ padding: '24px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}>Active New Hires ({employees.length})</h3>
          <button 
            className="filter-btn" 
            onClick={() => { setLoading(true); fetchEmployees(); }}
            style={{ fontSize: '0.8rem', padding: '6px 12px' }}
          >
            🔄 Refresh List
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            Loading employee progress databases...
          </div>
        ) : employees.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <th style={{ padding: '12px' }}>Employee</th>
                <th style={{ padding: '12px' }}>Role / Dept</th>
                <th style={{ padding: '12px' }}>Joined Date</th>
                <th style={{ padding: '12px' }}>Onboarding Progress</th>
                <th style={{ padding: '12px' }}>Submitted Documents</th>
                <th style={{ padding: '12px' }}>Pending High-Priority Items</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.9rem' }}>
                  {/* Name & Email */}
                  <td style={{ padding: '16px 12px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{emp.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{emp.email}</div>
                  </td>
                  
                  {/* Role & Dept */}
                  <td style={{ padding: '16px 12px' }}>
                    <div style={{ color: 'var(--text-primary)' }}>{emp.role}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>📁 {emp.department}</div>
                  </td>
                  
                  {/* Joined Date */}
                  <td style={{ padding: '16px 12px', color: 'var(--text-secondary)' }}>
                    {emp.joined_date}
                  </td>
                  
                  {/* Progress bar */}
                  <td style={{ padding: '16px 12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ flexGrow: 1, height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden', minWidth: '100px' }}>
                        <div style={{ 
                          width: `${emp.progress_percentage}%`, 
                          height: '100%', 
                          background: emp.progress_percentage === 100 
                            ? 'var(--accent-success)' 
                            : 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                          transition: 'width 0.3s' 
                        }} />
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: emp.progress_percentage === 100 ? 'var(--accent-success)' : 'var(--text-primary)' }}>
                        {emp.progress_percentage}%
                      </span>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {emp.completed_count} of {emp.total_count} tasks completed
                    </div>
                  </td>
                  
                  {/* Submitted Documents column */}
                  <td style={{ padding: '16px 12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {emp.uploaded_files && Object.keys(emp.uploaded_files).length > 0 ? (
                        Object.keys(emp.uploaded_files).map(taskId => {
                          const fileInfo = emp.uploaded_files[taskId];
                          let label = taskId === 'task-nda' ? 'NDA' : 'Form I-9';
                          return (
                            <a
                              key={taskId}
                              href={fileInfo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '0.75rem',
                                color: 'var(--accent-secondary)',
                                textDecoration: 'none',
                                background: 'rgba(6, 182, 212, 0.05)',
                                border: '1px solid rgba(6, 182, 212, 0.15)',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                width: 'fit-content',
                                transition: 'all 0.2s'
                              }}
                              onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(6, 182, 212, 0.15)'; }}
                              onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(6, 182, 212, 0.05)'; }}
                            >
                              📄 {label}: <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{fileInfo.filename}</span>
                            </a>
                          );
                        })
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>None uploaded</span>
                      )}
                    </div>
                  </td>

                  {/* Pending high priority tasks */}
                  <td style={{ padding: '16px 12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxWidth: '280px' }}>
                      {emp.incomplete_tasks.filter(t => t.priority === 'High').slice(0, 2).map((t, i) => (
                        <span key={i} style={{ 
                          fontSize: '0.75rem', 
                          color: 'var(--accent-error)',
                          background: 'rgba(239,68,68,0.05)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          border: '1px solid rgba(239,68,68,0.1)',
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden'
                        }}>
                          ⚠️ {t.title}
                        </span>
                      ))}
                      {emp.incomplete_tasks.filter(t => t.priority !== 'High').length > 0 && emp.incomplete_tasks.filter(t => t.priority === 'High').length <= 1 && (
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          + {emp.incomplete_tasks.length - emp.incomplete_tasks.filter(t => t.priority === 'High').slice(0, 2).length} more tasks pending
                        </span>
                      )}
                      {emp.incomplete_tasks.length === 0 && (
                        <span style={{ color: 'var(--accent-success)', fontSize: '0.8rem' }}>🎉 Completely on track!</span>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '16px 12px', textAlign: 'center' }}>
                    <button 
                      onClick={() => handleSendReminder(emp.id, emp.name)}
                      className="btn-primary"
                      disabled={emp.progress_percentage === 100}
                      style={{ 
                        padding: '6px 12px', 
                        fontSize: '0.78rem', 
                        borderRadius: '6px',
                        background: emp.progress_percentage === 100 ? 'rgba(255,255,255,0.05)' : undefined,
                        boxShadow: emp.progress_percentage === 100 ? 'none' : undefined,
                        cursor: emp.progress_percentage === 100 ? 'not-allowed' : 'pointer'
                      }}
                    >
                      Ping Reminder 🔔
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            No new hire employees registered in the system yet.
          </div>
        )}
      </div>
    </div>
  );
}
