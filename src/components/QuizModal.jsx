import React, { useState } from 'react';

const QUIZ_DATA = {
  'task-harassment': {
    title: "Harassment Prevention Compliance Quiz",
    description: "Please complete this compliance quiz based on company policy guidelines to mark this task as completed.",
    questions: [
      {
        text: "Which of the following is considered a form of workplace harassment?",
        options: [
          "Verbal abuse or slurs based on protected characteristics",
          "Constructive performance reviews from your manager",
          "Manager requesting status updates on pending tasks",
          "Differing creative opinions on product designs"
        ],
        answer: 0
      },
      {
        text: "If you witness harassment in the workplace, what is the best course of action?",
        options: [
          "Do nothing and hope it resolves itself",
          "Report it directly to HR or submit an anonymous report through the Ethics Portal",
          "Post details about the incident on public social media channels",
          "Confront the individual aggressively in public"
        ],
        answer: 1
      },
      {
        text: "True or False: Retaliation of any kind against an employee who reports harassment or participates in an investigation is strictly prohibited.",
        options: [
          "False, retaliation is allowed in some instances",
          "True, it is completely illegal and carries strict disciplinary action"
        ],
        answer: 1
      }
    ]
  },
  'task-security': {
    title: "Security Awareness Compliance Quiz",
    description: "Test your cybersecurity compliance awareness. Correctly answer all questions to complete the training module.",
    questions: [
      {
        text: "You receive an email from 'admin-support-update@company-portal-verify.com' asking you to urgently verify your credentials. What should you do?",
        options: [
          "Click the link immediately and log in to update credentials",
          "Delete the email, do not click links, and report the email to the IT Security channel",
          "Forward the email to all colleagues in your department",
          "Reply to the email with your username and password"
        ],
        answer: 1
      },
      {
        text: "Where is it acceptable to share company credentials or private encryption keys?",
        options: [
          "In public GitHub repositories or public Slack channels",
          "On your personal laptop desktop folder",
          "Never. They must be stored in secure, designated credential vaults like 1Password or Vault",
          "In a text file emailed to your colleagues"
        ],
        answer: 2
      },
      {
        text: "True or False: Using the same password for personal accounts (Facebook, Netflix) and corporate server logins is safe as long as it has numbers in it.",
        options: [
          "True, passwords with numbers are un-hackable",
          "False, credential stuffing attacks could compromise your corporate access if a personal site is breached"
        ],
        answer: 1
      }
    ]
  }
};

export default function QuizModal({ taskId, onClose, onQuizComplete }) {
  const quiz = QUIZ_DATA[taskId];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [userAnswers, setUserAnswers] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [passed, setPassed] = useState(false);

  if (!quiz) {
    return (
      <div className="wizard-overlay">
        <div className="glass-panel wizard-card">
          <h2>Error</h2>
          <p>No compliance quiz associated with this task ID.</p>
          <button className="btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  const handleNext = () => {
    if (selectedOpt === null) return;
    
    const newAnswers = [...userAnswers, selectedOpt];
    setUserAnswers(newAnswers);
    setSelectedOpt(null);

    if (currentIdx + 1 < quiz.questions.length) {
      setCurrentIdx(currentIdx + 1);
    } else {
      // Calculate results
      let score = 0;
      quiz.questions.forEach((q, idx) => {
        if (newAnswers[idx] === q.answer) score++;
      });
      
      const allCorrect = score === quiz.questions.length;
      setPassed(allCorrect);
      setQuizFinished(true);

      if (allCorrect) {
        onQuizComplete(taskId);
      }
    }
  };

  const handleReset = () => {
    setCurrentIdx(0);
    setSelectedOpt(null);
    setUserAnswers([]);
    setQuizFinished(false);
    setPassed(false);
  };

  return (
    <div className="wizard-overlay" style={{ zIndex: 200 }}>
      <div className="glass-panel" style={{
        maxWidth: '550px',
        width: '100%',
        padding: '30px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.08)'
      }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '14px', marginBottom: '20px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
            {quiz.title}
          </h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
        </div>

        {!quizFinished ? (
          <div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              {quiz.description}
            </p>

            {/* Question Counter */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
              <span>Question {currentIdx + 1} of {quiz.questions.length}</span>
              <span>Progress: {Math.round(((currentIdx) / quiz.questions.length) * 100)}%</span>
            </div>
            
            {/* Progress Bar */}
            <div style={{ height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', marginBottom: '24px', overflow: 'hidden' }}>
              <div style={{ width: `${((currentIdx) / quiz.questions.length) * 100}%`, height: '100%', background: 'var(--accent-secondary)', transition: 'width 0.3s' }}></div>
            </div>

            {/* Question Card */}
            <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '18px', lineHeight: '1.4' }}>
              {quiz.questions[currentIdx].text}
            </h4>

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
              {quiz.questions[currentIdx].options.map((opt, oIdx) => (
                <div
                  key={oIdx}
                  onClick={() => setSelectedOpt(oIdx)}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: selectedOpt === oIdx ? 'var(--accent-secondary)' : 'var(--glass-border)',
                    background: selectedOpt === oIdx ? 'var(--accent-secondary-glow)' : 'rgba(255,255,255,0.01)',
                    color: selectedOpt === oIdx ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    transition: 'all 0.2s',
                    lineHeight: '1.4'
                  }}
                  onMouseOver={(e) => { if(selectedOpt !== oIdx) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; }}
                  onMouseOut={(e) => { if(selectedOpt !== oIdx) e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
                >
                  {opt}
                </div>
              ))}
            </div>

            {/* Footer Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                onClick={onClose}
                style={{
                  padding: '10px 20px',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: '1px solid var(--glass-border)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '0.88rem'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleNext}
                disabled={selectedOpt === null}
                className="btn-primary"
                style={{
                  width: 'auto',
                  padding: '10px 24px',
                  opacity: selectedOpt === null ? 0.5 : 1,
                  cursor: selectedOpt === null ? 'not-allowed' : 'pointer'
                }}
              >
                {currentIdx + 1 === quiz.questions.length ? "Finish Quiz ➔" : "Next Question ➔"}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            {passed ? (
              <div>
                <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>🎉</div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--accent-success)', marginBottom: '8px' }}>
                  Compliance Quiz Passed!
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: '1.5' }}>
                  Great job! You answered all questions correctly. The task has been recorded as complete.
                </p>
                <button className="btn-primary" onClick={onClose}>
                  Done & Return to Checklist
                </button>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>❌</div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--accent-error)', marginBottom: '8px' }}>
                  Quiz Not Passed
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: '1.5' }}>
                  You did not answer all questions correctly. In order to complete this compliance training, you must achieve a score of 100%.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                  <button
                    onClick={onClose}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '6px',
                      background: 'transparent',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.88rem'
                    }}
                  >
                    Cancel
                  </button>
                  <button className="btn-primary" style={{ width: 'auto', padding: '10px 24px' }} onClick={handleReset}>
                    Try Again 🔄
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
