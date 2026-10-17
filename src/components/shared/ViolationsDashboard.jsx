import React, { useState, useEffect } from 'react';
import Button from '../../components/buttons/Button';
import ViolationsPage from './ViolationsPage';
import ViolationReportsPage from './ViolationReportsPage';
import PageHeader from '../../layouts/PageHeader';
import './ViolationsWrapper.css';

function ViolationsDashboard({ role }) {
  const [activeTab, setActiveTab] = useState('violations');
  const [reportsCount, setReportsCount] = useState(0);
  const [violationsCount, setViolationsCount] = useState(0);

  useEffect(() => {
    const fetchCounts = () => {
      fetch('/api/violations/reports?page=1&limit=1')
        .then(res => res.json())
        .then(data => setReportsCount(data?.pagination?.total || 0))
        .catch(() => {});
        
      fetch('/api/violations?page=1&limit=1')
        .then(res => res.json())
        .then(data => setViolationsCount(data?.pagination?.total || 0))
        .catch(() => {});
    };
    fetchCounts();
    window.addEventListener('dashboard_update', fetchCounts);
    return () => window.removeEventListener('dashboard_update', fetchCounts);
  }, []);

  return (
    <div className="vw-premium-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        }
        title="Violations"
        subtitle="Manage official violation records and review homeowner reports"
        actions={
          activeTab === 'violations' ? (
            <Button variant="primary" icon="plus" onClick={() => window.dispatchEvent(new CustomEvent('open-create-violation'))}>Create Violation</Button>
          ) : null
        }
      />

      {activeTab !== 'archive' && (
        <div className="vw-tabs-row">
          <div className="vw-tabs-unified">
            <button
              className={`vw-tab-btn ${activeTab === 'violations' ? 'active' : ''}`}
              onClick={() => setActiveTab('violations')}
            >
              Official Violation Records
              <span className="vw-tab-count">{violationsCount}</span>
            </button>
            <button
              className={`vw-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => setActiveTab('reports')}
            >
              Homeowner Violation Reports
              <span className="vw-tab-count">{reportsCount}</span>
            </button>
          </div>
        </div>
      )}

      <div className="vw-tab-content-card">
          {activeTab === 'reports' && (
            <div className="vw-fade-in" key="reports">
              <ViolationReportsPage isEmbedded={true} />
            </div>
          )}
          {activeTab === 'violations' && (
            <div className="vw-fade-in" key="violations">
              <ViolationsPage
                role={role}
                isEmbedded={true}
                onToggleArchive={() => setActiveTab('archive')}
              />
            </div>
          )}
          {activeTab === 'archive' && (
            <div className="vw-fade-in" key="archive">
              <ViolationsPage
                role={role}
                isEmbedded={true}
                isArchiveMode={true}
                onToggleArchive={() => setActiveTab('violations')}
              />
            </div>
          )}
        </div>
    </div>
  );
}

export default ViolationsDashboard;
