import React, { useState } from 'react';

export default function CredentialsModal({ taskId, onClose, onCredentialsComplete }) {
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleNextStep = (e) => {
    if (e) e.preventDefault();
    if (step === 1) {
      if (password.length < 6) {
        alert("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
      }
    }
    setStep(prev => prev + 1);
  };

  const handleBackStep = () => {
    setStep(prev => Math.max(1, prev - 1));
  };

  const handleVerifyOTP = (e) => {
    e.preventDefault();
    if (totpCode.trim().length !== 6 || isNaN(totpCode)) {
      alert("Please enter a valid 6-digit verification code.");
      return;
    }
    
    setVerifying(true);
    // Simulate server side verification of TOTP and active directory sync
    setTimeout(() => {
      setVerifying(false);
      setVerified(true);
      setStep(4);
    }, 1500);
  };

  const handleFinalSubmit = () => {
    onCredentialsComplete(taskId);
    onClose();
  };

  return (
    <div className="wizard-overlay" style={{ zIndex: 200 }}>
      <div className="glass-panel wizard-card" style={{ maxWidth: '500px', textAlign: 'left' }}>
        
        {/* Step indicator progress bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', position: 'relative' }}>
          {[1, 2, 3, 4].map(idx => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2, flexGrow: idx < 4 ? 1 : 0 }}>
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                background: step >= idx ? 'var(--accent-secondary)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${step >= idx ? 'var(--accent-secondary)' : 'var(--glass-border)'}`,
                color: step >= idx ? '#090d16' : 'var(--text-secondary)',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.85rem',
                transition: 'all 0.3s'
              }}>
                {idx === 4 && verified ? '✓' : idx}
              </div>
              <div style={{
                position: 'absolute',
                top: '14px',
                left: `${(idx - 1) * 33}%`,
                width: '33%',
                height: '2px',
                background: step > idx ? 'var(--accent-secondary)' : 'rgba(255,255,255,0.05)',
                zIndex: -1,
                display: idx === 4 ? 'none' : 'block'
              }} />
            </div>
          ))}
        </div>

        {/* STEP 1: SET PASSWORD */}
        {step === 1 && (
          <form onSubmit={handleNextStep}>
            <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Activate Corporate Identity</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Create a secure password to activate your corporate account and configure directory access credentials.
            </p>

            <div className="form-group">
              <label>Corporate Account Email</label>
              <input 
                type="text" 
                className="form-input" 
                value="qa@company.com (Assigned)" 
                disabled 
                style={{ opacity: 0.6, background: 'rgba(0,0,0,0.1)' }}
              />
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Enter strong password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Confirm Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Re-enter password..."
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button 
                type="button" 
                onClick={onClose}
                className="filter-btn" 
                style={{ flexGrow: 1, padding: '14px', borderRadius: '8px' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn-primary" 
                style={{ flexGrow: 2 }}
              >
                Configure MFA ➔
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: MFA GENERATION */}
        {step === 2 && (
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Register MFA Device</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Scan the secure QR code using Google Authenticator or Duo on your mobile device to initialize multi-factor access.
            </p>

            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              padding: '20px', 
              background: 'white', 
              borderRadius: '12px',
              width: '160px',
              height: '160px',
              margin: '0 auto 20px auto',
              boxShadow: '0 0 20px rgba(6, 182, 212, 0.2)'
            }}>
              {/* Mock SVG QR Code */}
              <svg width="120" height="120" viewBox="0 0 100 100" style={{ shapeRendering: 'crispEdges' }}>
                <path d="M0,0 h30 v30 h-30 z M0,10 h10 v10 h-10 z M10,10 h10 v10 h-10 z" fill="#090d16" />
                <path d="M70,0 h30 v30 h-30 z M80,10 h10 v10 h-10 z" fill="#090d16" />
                <path d="M0,70 h30 v30 h-30 z M10,80 h10 v10 h-10 z" fill="#090d16" />
                <path d="M40,10 h10 v10 h-10 z M55,0 h10 v15 h-10 z M45,45 h20 v20 h-20 z M80,80 h20 v20 h-20 z M40,80 h15 v15 h-15 z" fill="#090d16" />
                <rect x="75" y="45" width="10" height="10" fill="#06b6d4" />
                <rect x="15" y="45" width="15" height="15" fill="#090d16" />
              </svg>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '20px' }}>
              Secret Key: <code>JBSWY3DPEHPK3PXP</code> (Time-based TOTP)
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                type="button" 
                onClick={handleBackStep}
                className="filter-btn" 
                style={{ flexGrow: 1, padding: '14px', borderRadius: '8px' }}
              >
                Back
              </button>
              <button 
                type="button" 
                onClick={handleNextStep}
                className="btn-primary" 
                style={{ flexGrow: 2 }}
              >
                Verify Device ➔
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: OTP VERIFICATION */}
        {step === 3 && (
          <form onSubmit={handleVerifyOTP}>
            <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Verify TOTP Verification Code</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Enter the 6-digit time-based code generated by your Authenticator app to finalize identity link.
            </p>

            <div className="form-group" style={{ textAlign: 'center' }}>
              <label style={{ display: 'block', marginBottom: '12px' }}>One-Time passcode</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="123456"
                maxLength="6"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                required
                style={{ 
                  textAlign: 'center', 
                  fontSize: '1.8rem', 
                  letterSpacing: '8px', 
                  fontWeight: 'bold', 
                  maxWidth: '220px', 
                  margin: '0 auto',
                  borderColor: 'var(--accent-secondary)'
                }}
              />
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                Hint: Enter any 6-digit number to proceed.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button 
                type="button" 
                onClick={handleBackStep}
                className="filter-btn" 
                style={{ flexGrow: 1, padding: '14px', borderRadius: '8px' }}
                disabled={verifying}
              >
                Back
              </button>
              <button 
                type="submit" 
                className="btn-primary" 
                style={{ flexGrow: 2 }}
                disabled={verifying}
              >
                {verifying ? 'Verifying Tokens...' : 'Activate Accounts ➔'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ 
              width: '70px', 
              height: '70px', 
              borderRadius: '50%', 
              background: 'rgba(16, 185, 129, 0.1)', 
              border: '2px solid var(--accent-success)',
              color: 'var(--accent-success)',
              fontSize: '2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px auto',
              boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)'
            }}>
              ✓
            </div>
            
            <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Identity Activated Successfully!</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Your corporate email, directory profiles, and single sign-on access tokens are fully initialized. MFA has been registered on security policy group servers.
            </p>

            <div style={{ 
              background: 'rgba(255, 255, 255, 0.02)', 
              border: '1px solid var(--glass-border)', 
              borderRadius: '8px', 
              padding: '16px',
              textAlign: 'left',
              fontSize: '0.85rem',
              marginBottom: '24px'
            }}>
              <div style={{ marginBottom: '8px' }}><strong>SSO Username:</strong> qa@company.com</div>
              <div style={{ marginBottom: '8px' }}><strong>Security Group:</strong> Global Engineering - Default</div>
              <div><strong>MFA Status:</strong> <span style={{ color: 'var(--accent-success)' }}>● Active & Enforced</span></div>
            </div>

            <button 
              type="button" 
              onClick={handleFinalSubmit}
              className="btn-primary"
            >
              Done & Return to Checklist
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
