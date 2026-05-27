import React, { useState } from 'react';

export default function Login({ onAuthSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('Engineering');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const url = isSignUp ? '/api/auth/register' : '/api/auth/login';
    const payload = isSignUp 
      ? { email, password, name, role, department }
      : { email, password };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed. Please verify your fields.');
      }

      // Save user details in browser local storage for persistence
      localStorage.setItem('onboard_user', JSON.stringify(data));
      onAuthSuccess(data);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      width: '100vw',
      padding: '20px',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 100,
      backgroundImage: 'var(--bg-gradient)',
      backgroundAttachment: 'fixed',
      overflowY: 'auto'
    }}>
      {/* Decorative backdrop shapes */}
      <div style={{
        position: 'absolute',
        width: '300px',
        height: '300px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, var(--accent-primary-glow) 0%, transparent 70%)',
        top: '10%',
        left: '20%',
        zIndex: 0
      }} />
      <div style={{
        position: 'absolute',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, var(--accent-secondary-glow) 0%, transparent 70%)',
        bottom: '10%',
        right: '20%',
        zIndex: 0
      }} />

      <div className="glass-panel" style={{
        maxWidth: '460px',
        width: '100%',
        padding: '40px 30px',
        position: 'relative',
        zIndex: 1,
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
        border: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        {/* Header Logo */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginBottom: '30px' }}>
          <div className="logo-icon" style={{ width: '40px', height: '40px', fontSize: '1.4rem' }}>🚀</div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', background: 'linear-gradient(135deg, #fff 0%, var(--accent-secondary) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            OnboardAI
          </h2>
        </div>

        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 600, textAlign: 'center', marginBottom: '8px' }}>
          {isSignUp ? 'Create Onboarding Profile' : 'Employee Login'}
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', textAlign: 'center', marginBottom: '24px' }}>
          {isSignUp ? 'Enter your professional details to get started.' : 'Sign in to access your onboarding dashboard.'}
        </p>

        {errorMsg && (
          <div style={{
            padding: '12px',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '6px',
            color: 'var(--accent-error)',
            fontSize: '0.85rem',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {isSignUp && (
            <>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Job Title / Role</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Senior Frontend Engineer"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Department</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {['Engineering', 'HR', 'Sales', 'Design'].map(dept => (
                    <div
                      key={dept}
                      className={`role-option ${department === dept ? 'selected' : ''}`}
                      onClick={() => setDepartment(dept)}
                      style={{ padding: '10px', borderRadius: '6px', fontSize: '0.85rem' }}
                    >
                      {dept}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Corporate Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. employee@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn-primary" 
            style={{ marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : isSignUp ? 'Register & Setup Dashboard ➔' : 'Sign In ➔'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            {isSignUp ? 'Already registered?' : "First time logging in?"}
          </span>{' '}
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg('');
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--accent-secondary)',
              fontWeight: '600',
              cursor: 'pointer',
              textDecoration: 'underline',
              fontFamily: 'inherit'
            }}
          >
            {isSignUp ? 'Sign In here' : 'Register Profile here'}
          </button>
        </div>
      </div>
    </div>
  );
}
