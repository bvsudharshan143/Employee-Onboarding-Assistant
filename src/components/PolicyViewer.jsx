import React, { useState, useEffect } from 'react';

export default function PolicyViewer() {
  const [policies, setPolicies] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [openPolicyId, setOpenPolicyId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch policies on mount
  useEffect(() => {
    fetch('/api/policies')
      .then(res => res.json())
      .then(data => {
        setPolicies(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading policies:", err);
        setLoading(false);
      });
  }, []);

  const categories = ['All', ...new Set(policies.map(p => p.category))];

  // Filter policies based on query and category
  const filteredPolicies = policies.filter(policy => {
    const matchesCategory = selectedCategory === 'All' || policy.category === selectedCategory;
    
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      policy.title.toLowerCase().includes(query) ||
      policy.content.toLowerCase().includes(query) ||
      policy.keywords.some(k => k.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

  const togglePolicy = (id) => {
    if (openPolicyId === id) {
      setOpenPolicyId(null);
    } else {
      setOpenPolicyId(id);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Company Policy Directory</h1>
        <p className="page-subtitle">Search and browse organizational guidelines, compliance rules, and benefits details.</p>
      </div>

      {/* Search and Category Filters */}
      <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <input
          type="text"
          className="form-input policies-search-bar"
          placeholder="Search policies by keyword (e.g. leave, remote, laptop)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 'bold' }}>
            Filter by Category
          </div>
          <div className="checklist-filters">
            {categories.map(cat => (
              <button
                key={cat}
                className={`filter-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Policy list */}
      <div className="policy-list-container">
        {loading ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Loading policies...
          </div>
        ) : filteredPolicies.length > 0 ? (
          filteredPolicies.map(policy => {
            const isOpen = openPolicyId === policy.id;
            return (
              <div 
                key={policy.id} 
                className={`glass-panel policy-card ${isOpen ? 'open' : ''}`}
                onClick={() => togglePolicy(policy.id)}
                style={{ transition: 'all 0.3s' }}
              >
                <div className="policy-header-row">
                  <div>
                    <span 
                      className="task-pill" 
                      style={{ 
                        background: 'rgba(6, 182, 212, 0.1)', 
                        color: 'var(--accent-secondary)', 
                        marginRight: '12px' 
                      }}
                    >
                      {policy.category}
                    </span>
                    <span className="policy-card-title" style={{ color: isOpen ? 'var(--accent-secondary)' : 'var(--text-primary)' }}>
                      {policy.title}
                    </span>
                  </div>
                  <span className="policy-chevron" style={{ fontSize: '1.2rem' }}>
                    {isOpen ? '▲' : '▼'}
                  </span>
                </div>

                {isOpen && (
                  <div className="policy-card-body" onClick={(e) => e.stopPropagation()}>
                    <p>{policy.content}</p>
                    <div style={{ marginTop: '14px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {policy.keywords.map(kw => (
                        <span 
                          key={kw} 
                          style={{ 
                            fontSize: '0.72rem', 
                            padding: '2px 8px', 
                            borderRadius: '4px', 
                            background: 'rgba(255,255,255,0.03)', 
                            color: 'var(--text-muted)' 
                          }}
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            🔍 No policies match your search queries.
          </div>
        )}
      </div>
    </div>
  );
}
