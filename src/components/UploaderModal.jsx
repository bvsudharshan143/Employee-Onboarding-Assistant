import React, { useState, useRef } from 'react';

const TASK_META = {
  'task-nda': {
    title: "Upload Signed NDA & Contract",
    description: "Please upload your signed Employment Contract and Non-Disclosure Agreement (NDA). Accepted formats: PDF, DOCX (Max 10MB)."
  },
  'task-i9': {
    title: "Upload Identity Verification Documents",
    description: "Upload copies of original physical documents (Passport, Driver's License, or Social Security card) to verify your eligibility. Accepted formats: PDF, JPG, PNG."
  }
};

export default function UploaderModal({ taskId, onClose, onUploadComplete }) {
  const meta = TASK_META[taskId];
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadFinished, setUploadFinished] = useState(false);
  
  const fileInputRef = useRef(null);

  if (!meta) {
    return (
      <div className="wizard-overlay">
        <div className="glass-panel wizard-card">
          <h2>Error</h2>
          <p>No document upload is required for this task.</p>
          <button className="btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    const storedUser = localStorage.getItem('onboard_user');
    if (!storedUser) {
      alert("Session expired. Please log in again.");
      return;
    }
    const userData = JSON.parse(storedUser);

    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('task_id', taskId);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);
    xhr.setRequestHeader('X-User-ID', userData.id.toString());

    // Track upload progress
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percentComplete = Math.round((event.loaded / event.total) * 100);
        setProgress(percentComplete);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status === 200) {
        setProgress(100);
        setUploadFinished(true);
        // Call backend completion handler
        onUploadComplete(taskId);
      } else {
        try {
          const res = JSON.parse(xhr.responseText);
          alert(res.error || "File upload failed.");
        } catch (err) {
          alert("File upload failed with status " + xhr.status);
        }
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      alert("Network error occurred during file upload.");
    };

    xhr.send(formData);
  };

  return (
    <div className="wizard-overlay" style={{ zIndex: 200 }}>
      <div className="glass-panel" style={{
        maxWidth: '500px',
        width: '100%',
        padding: '30px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.08)'
      }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '14px', marginBottom: '20px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
            {meta.title}
          </h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.1rem', cursor: 'pointer' }} disabled={uploading}>✕</button>
        </div>

        {!uploadFinished ? (
          <div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.5' }}>
              {meta.description}
            </p>

            <form onSubmit={handleUploadSubmit}>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                style={{ display: 'none' }}
                disabled={uploading}
              />

              {/* Drag/Drop area click box */}
              <div 
                onClick={!uploading ? triggerFileSelect : undefined}
                style={{
                  padding: '40px 20px',
                  borderRadius: '10px',
                  border: '2px dashed rgba(255,255,255,0.15)',
                  background: 'rgba(255,255,255,0.01)',
                  textAlign: 'center',
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  marginBottom: '24px',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => { if(!uploading) e.currentTarget.style.borderColor = 'var(--accent-secondary)'; }}
                onMouseOut={(e) => { if(!uploading) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📁</div>
                {selectedFile ? (
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                      {selectedFile.name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--text-secondary)' }}>
                      Click to browse or drop document
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      PDF, PNG, JPG, or DOCX up to 10MB
                    </div>
                  </div>
                )}
              </div>

              {uploading && (
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    <span>Uploading...</span>
                    <span>{progress}%</span>
                  </div>
                  <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))', transition: 'width 0.1s linear' }}></div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button 
                  type="button"
                  onClick={onClose}
                  disabled={uploading}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '6px',
                    background: 'transparent',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-secondary)',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    fontSize: '0.88rem'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="btn-primary"
                  style={{
                    width: 'auto',
                    padding: '10px 24px',
                    opacity: (uploading || !selectedFile) ? 0.5 : 1,
                    cursor: (uploading || !selectedFile) ? 'not-allowed' : 'pointer'
                  }}
                >
                  Upload & Submit ➔
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>✅</div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--accent-success)', marginBottom: '8px' }}>
              Submission Uploaded!
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: '1.5' }}>
              Your document was uploaded and submitted successfully. HR will review it shortly.
            </p>
            <button className="btn-primary" onClick={onClose}>
              Done & Return
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
