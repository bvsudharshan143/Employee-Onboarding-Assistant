export default function Sidebar({ profile, activeTab, setActiveTab, progress, onEditProfile, onLogout, isHRView, setIsHRView }) {
  const navItems = [
    { id: 'dashboard', label: 'Welcome Dashboard', icon: '⚡' },
    { id: 'checklist', label: 'Onboarding Checklist', icon: '📋' },
    { id: 'chat', label: 'AI Chat Assistant', icon: '🤖' },
    { id: 'policies', label: 'Company Policies', icon: '📚' }
  ];

  if (isHRView) {
    navItems.push({ id: 'hr-admin', label: 'HR Administration', icon: '🔑' });
  }

  return (
    <div className="sidebar">
      <div className="logo-container">
        <div className="logo-icon">🚀</div>
        <div className="logo-text">OnboardAI</div>
      </div>

      <div className="user-badge">
        <div className="user-badge-name" title={profile.name}>{profile.name}</div>
        <div className="user-badge-role">{profile.role}</div>
        <div className="user-badge-dept">📁 {profile.department} Dept</div>
        <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
          <button 
            onClick={onEditProfile}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--accent-secondary)',
              fontSize: '0.75rem',
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0
            }}
          >
            Update Profile
          </button>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>|</span>
          <button 
            onClick={onLogout}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--accent-error)',
              fontSize: '0.75rem',
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0
            }}
          >
            Log Out
          </button>
        </div>
      </div>

      <ul className="nav-links">
        {navItems.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => setActiveTab(item.id)}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                textAlign: 'left',
                fontFamily: 'inherit'
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="sidebar-footer">
        <div style={{ marginBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            <span>Overall Progress</span>
            <span>{progress}%</span>
          </div>
          <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))', transition: 'width 0.3s' }}></div>
          </div>
        </div>
        
        <div style={{ marginTop: '16px', borderTop: '1px solid var(--glass-border)', paddingTop: '12px' }}>
          <button
            onClick={() => {
              const nextView = !isHRView;
              setIsHRView(nextView);
              if (nextView) {
                setActiveTab('hr-admin');
              } else {
                setActiveTab('dashboard');
              }
            }}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              background: isHRView ? 'var(--accent-primary-glow)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${isHRView ? 'var(--accent-primary)' : 'var(--glass-border)'}`,
              color: '#fff',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              fontFamily: 'inherit'
            }}
          >
            🛡️ {isHRView ? "Switch to Employee View" : "Simulate HR Console"}
          </button>
        </div>
        
        <p style={{ marginTop: '12px' }}>© 2026 OnboardAI Corp</p>
      </div>
    </div>
  );
}
