import React, { useState } from 'react';
import Button from '../../components/buttons/Button';
import ViolationsPage from './ViolationsPage';
import ViolationReportsPage from './ViolationReportsPage';
import PageHeader from '../../layouts/PageHeader';
import './ViolationsWrapper.css';

function ViolationsDashboard({ role }) {
  const [activeTab, setActiveTab] = useState('reports');

  return (
    <div className="vw-premium-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          infoNotice={{ label: 'Policy Enforcement Notice', text: 'Document subdivision infractions accurately. Issued violations will be appended to the homeowner permanent record.' }}>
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

      <div className="vw-tabs-row">
        <div className="vw-tabs-unified">
          <button
            className={`vw-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            Homeowner Violation Reports
          </button>
          <button
            className={`vw-tab-btn ${activeTab === 'violations' ? 'active' : ''}`}
            onClick={() => setActiveTab('violations')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Official Violation Records
          </button>
        </div>
      </div>

      <div className="vw-tab-content-card">
          {activeTab === 'reports' && (
            <div className="vw-fade-in" key="reports">
              <ViolationReportsPage isEmbedded={true} />
            </div>
          )}
          {activeTab === 'violations' && (
            <div className="vw-fade-in" key="violations">
              <ViolationsPage role={role} isEmbedded={true} />
            </div>
          )}
        </div>
    </div>
  );
}

export default ViolationsDashboard;
