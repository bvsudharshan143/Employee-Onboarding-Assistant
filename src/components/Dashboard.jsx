import React, { useState, useEffect } from 'react';

export default function Dashboard({ profile, progress, completedCount, totalCount, onNavigateToChecklist }) {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSlackContact, setActiveSlackContact] = useState(null);
  const [slackMessages, setSlackMessages] = useState([]);
  const [slackInput, setSlackInput] = useState('');

  // Fetch task reminders from backend
  useEffect(() => {
    fetch('/api/reminders', {
      headers: {
        'X-User-ID': profile.id.toString()
      }
    })
      .then(res => res.json())
      .then(data => {
        setReminders(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching reminders:", err);
        setLoading(false);
      });
  }, [progress, profile.id]); // Re-fetch when progress or user changes

  // Calculate timeline states based on progress/tasks
  const timelineStages = [
    { title: "Day 1: Essentials & Setup", desc: "Signed NDA, account activations, laptop setup", completed: progress > 30 },
    { title: "Day 2-3: Team & Integration", desc: "1-on-1 with manager, tool setups, developer access", completed: progress > 60 },
    { title: "Week 1: Deep Dive & HR", desc: "Benefits enrollment, architecture & wikis, Shadow HR", completed: progress > 80 },
    { title: "Week 2: Compliance Finish", desc: "Security awareness, harassment prevention quizzes", completed: progress === 100 }
  ];

  // Team members mapping
  const teamMembers = [
    { name: "Sarah Jenkins", role: "HR Representative", email: "s.jenkins@company.com", slack: "@sarah_hr", initial: "SJ", welcomeMsg: "Welcome to the company! Let me know if you need help with your benefits forms or identity check!" },
    { name: "David Chen", role: "Engineering Manager", email: "d.chen@company.com", slack: "@dchen", initial: "DC", welcomeMsg: "Hey! Glad to have you on the team. Let's sync up for our 1-on-1 shortly!" },
    { name: "Emily Watson", role: "Onboarding Buddy / Mentor", email: "e.watson@company.com", slack: "@emily_w", initial: "EW", welcomeMsg: "Hey there! I am your onboarding buddy. Ask me anything about the codebase or where to get coffee!" }
  ];

  const handleSlackClick = (member) => {
    setActiveSlackContact(member);
    setSlackMessages([
      { sender: 'them', text: member.welcomeMsg, time: '09:00 AM' }
    ]);
  };

  const handleSendSlackMessage = (e) => {
    e.preventDefault();
    if (!slackInput.trim()) return;

    const userMsg = { sender: 'me', text: slackInput, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    setSlackMessages(prev => [...prev, userMsg]);
    setSlackInput('');

    // Auto reply mock
    setTimeout(() => {
      let replyText = "Sounds good! Catch you in a bit.";
      if (activeSlackContact.role.includes("HR")) {
        replyText = "Great! Don't forget to submit your NDA and complete the Harassment training on your checklist.";
      } else if (activeSlackContact.role.includes("Manager")) {
        replyText = "Awesome. Let's talk during our sync-up later today!";
      } else {
        replyText = "Sweet! Ping me if you hit any roadblocks setting up your environment.";
      }
      setSlackMessages(prev => [...prev, {
        sender: 'them',
        text: replyText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    }, 1200);
  };

  // Radial progress calculations
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div>
      {/* Slack Simulation Popup */}
      {activeSlackContact && (
        <div className="wizard-overlay" style={{ zIndex: 120 }}>
          <div className="glass-panel" style={{ width: '400px', padding: '20px', display: 'flex', flexDirection: 'column', height: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '12px', marginBottom: '12px' }}>
              <div>
                <div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>💬 Slack: {activeSlackContact.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>{activeSlackContact.role}</div>
              </div>
              <button onClick={() => setActiveSlackContact(null)} className="filter-btn" style={{ padding: '4px 10px', fontSize: '0.8rem' }}>Close</button>
            </div>

            {/* Message Area */}
            <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 0', borderBottom: '1px solid var(--glass-border)' }}>
              {slackMessages.map((msg, idx) => (
                <div key={idx} style={{ 
                  alignSelf: msg.sender === 'me' ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  background: msg.sender === 'me' ? 'var(--accent-primary-glow)' : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${msg.sender === 'me' ? 'var(--accent-primary)' : 'var(--glass-border)'}`,
                  borderRadius: '10px',
                  padding: '10px 14px',
                  fontSize: '0.88rem'
                }}>
                  <div>{msg.text}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textAlign: 'right', marginTop: '4px' }}>{msg.time}</div>
                </div>
              ))}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendSlackMessage} style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder={`Message ${activeSlackContact.name}...`}
                value={slackInput}
                onChange={(e) => setSlackInput(e.target.value)}
                style={{ padding: '10px 14px', fontSize: '0.85rem' }}
              />
              <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '0 16px', fontSize: '0.85rem' }}>Send</button>
            </form>
          </div>
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Welcome, {profile.name}!</h1>
        <p className="page-subtitle">Your onboarding portal is configured for your role as <strong>{profile.role}</strong>.</p>
      </div>

      <div className="dashboard-grid">
        {/* Progress Card */}
        <div className="glass-panel progress-section">
          <div className="progress-info">
            <h2>Onboarding Journey</h2>
            <p>You have completed <strong>{completedCount}</strong> of <strong>{totalCount}</strong> onboarding items.</p>
            <p style={{ marginTop: '12px', fontSize: '0.85rem', color: 'var(--accent-secondary)' }}>
              Complete high-priority items to ensure compliance and smooth integration.
            </p>
            <button 
              className="btn-primary" 
              onClick={onNavigateToChecklist}
              style={{ padding: '10px 20px', width: 'auto', marginTop: '16px', fontSize: '0.85rem' }}
            >
              Go to Checklist 📋
            </button>
          </div>
          
          <div className="progress-ring-container">
            <svg width="120" height="120">
              <circle
                stroke="rgba(255,255,255,0.05)"
                fill="transparent"
                strokeWidth="10"
                r={radius}
                cx="60"
                cy="60"
              />
              <circle
                className="progress-ring-circle"
                stroke="var(--accent-secondary)"
                fill="transparent"
                strokeWidth="10"
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset }}
                strokeLinecap="round"
                r={radius}
                cx="60"
                cy="60"
              />
            </svg>
            <span className="progress-text">{progress}%</span>
          </div>
        </div>

        {/* Reminders / Notifications Card */}
        <div className="glass-panel reminders-panel">
          <div className="section-header">
            <h3>Urgent Reminders</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-error)', fontWeight: '600' }}>
              {reminders.length} Action Needed
            </span>
          </div>

          <div className="reminder-list">
            {loading ? (
              <div className="no-reminders">Loading reminders...</div>
            ) : reminders.length > 0 ? (
              reminders.map((reminder) => (
                <div key={reminder.id} className="reminder-card">
                  <div>
                    <div className="reminder-title">{reminder.title}</div>
                    <div className="reminder-meta">
                      Due: Day {reminder.due_day} • {reminder.priority} Priority
                    </div>
                  </div>
                  <span className={`reminder-badge ${reminder.priority === 'High' ? 'high' : 'soon'}`}>
                    {reminder.priority === 'High' ? 'High' : 'Soon'}
                  </span>
                </div>
              ))
            ) : (
              <div className="no-reminders">
                🎉 All caught up! No urgent onboarding reminders.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-row-2">
        {/* Onboarding Timeline */}
        <div className="glass-panel dashboard-card">
          <div className="section-header">
            <h3>Your Milestones</h3>
          </div>
          <div className="timeline-list">
            {timelineStages.map((stage, idx) => (
              <div 
                key={idx} 
                className={`timeline-item ${stage.completed ? 'completed' : idx === 0 || timelineStages[idx-1].completed ? 'active' : ''}`}
              >
                <div className="timeline-title" style={{ color: stage.completed ? 'var(--accent-success)' : 'var(--text-primary)' }}>
                  {stage.title}
                </div>
                <div className="timeline-desc">{stage.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Contact HR & Onboarding Contacts */}
        <div className="glass-panel dashboard-card">
          <div className="section-header">
            <h3>Your Support Network</h3>
          </div>
          <div className="team-list">
            {teamMembers.map((member, idx) => (
              <div key={idx} className="team-member">
                <div className="avatar-circle">{member.initial}</div>
                <div className="member-info">
                  <h4>{member.name}</h4>
                  <p>{member.role}</p>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '6px', fontSize: '0.75rem', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-muted)' }}>📧 {member.email}</span>
                    <span style={{ color: 'var(--text-muted)' }}>|</span>
                    <button
                      onClick={() => handleSlackClick(member)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-secondary)',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: 'inherit',
                        fontFamily: 'inherit',
                        textDecoration: 'underline'
                      }}
                    >
                      💬 {member.slack}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
