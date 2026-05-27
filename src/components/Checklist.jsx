import React, { useState } from 'react';

export default function Checklist({ tasks, onToggleTask, onResetChecklist, onQuizTask, onUploadTask, onCredentialsTask }) {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All'); // 'All', 'Pending', 'Completed'

  // Get unique categories for filtering
  const categories = ['All', ...new Set(tasks.map(t => t.category))];

  // Filter tasks based on selected filters
  const filteredTasks = tasks.filter(task => {
    const matchesCategory = categoryFilter === 'All' || task.category === categoryFilter;
    const matchesStatus = 
      statusFilter === 'All' || 
      (statusFilter === 'Completed' && task.completed) || 
      (statusFilter === 'Pending' && !task.completed);
    return matchesCategory && matchesStatus;
  });

  const handleCheckboxChange = (task) => {
    if (!task.completed) {
      if (task.id === 'task-harassment' || task.id === 'task-security') {
        onQuizTask(task.id);
        return;
      }
      if (task.id === 'task-nda' || task.id === 'task-i9') {
        onUploadTask(task.id);
        return;
      }
      if (task.id === 'task-credentials') {
        onCredentialsTask(task.id);
        return;
      }
    }
    onToggleTask(task.id, task.completed);
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Onboarding Checklist</h1>
          <p className="page-subtitle">Track and complete tasks assigned to you. High-priority items are flagged.</p>
        </div>
        <button 
          onClick={onResetChecklist}
          style={{
            padding: '8px 16px',
            background: 'rgba(239, 68, 68, 0.1)',
            color: 'var(--accent-error)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: '600',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => { e.target.style.background = 'rgba(239, 68, 68, 0.2)'; }}
          onMouseOut={(e) => { e.target.style.background = 'rgba(239, 68, 68, 0.1)'; }}
        >
          Reset Tasks 🔄
        </button>
      </div>

      {/* Filters bar */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 'bold' }}>
              Category
            </div>
            <div className="checklist-filters">
              {categories.map(cat => (
                <button
                  key={cat}
                  className={`filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 'bold' }}>
              Status
            </div>
            <div className="checklist-filters">
              {['All', 'Pending', 'Completed'].map(status => (
                <button
                  key={status}
                  className={`filter-btn ${statusFilter === status ? 'active' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div className="checklist-items">
        {filteredTasks.length > 0 ? (
          filteredTasks.map(task => (
            <div key={task.id} className={`glass-panel task-item ${task.completed ? 'completed' : ''}`}>
              <label className="checkbox-container">
                <input 
                  type="checkbox" 
                  checked={task.completed} 
                  onChange={() => handleCheckboxChange(task)}
                />
                <span className="checkmark"></span>
              </label>

              <div className="task-details">
                <div className="task-top">
                  <div className="task-title-text">{task.title}</div>
                  <div className="task-meta-pills">
                    <span className="task-pill category">{task.category}</span>
                    <span className={`task-pill priority-${task.priority.toLowerCase()}`}>
                      {task.priority} Priority
                    </span>
                    <span className="task-pill" style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--text-secondary)' }}>
                      Due: Day {task.due_day}
                    </span>
                  </div>
                </div>
                <div className="task-desc">{task.description}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            🔍 No tasks match the selected filters.
          </div>
        )}
      </div>
    </div>
  );
}
