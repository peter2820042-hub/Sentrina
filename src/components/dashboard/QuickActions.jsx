import React from 'react';
import { Link } from 'react-router-dom';
import './QuickActions.css';

const QuickActions = React.memo(({ role = 'admin' }) => {
  let actions = [];

  if (role === 'admin') {
    actions = [
      {
        title: 'Manage Accounts',
        desc: 'Homeowners, Staff, Guards & Approvals',
        to: '/accounts',
      },
      {
        title: 'Issue Billing Due',
        desc: 'Generate monthly HOA maintenance dues',
        to: '/billing',
      },
      {
        title: 'Verify Collections',
        desc: 'Review settled and pending payments',
        to: '/payments',
      },
      {
        title: 'Community Violations',
        desc: 'Issue notices & track penalties',
        to: '/violations',
      },
      {
        title: 'Audit & Reports',
        desc: 'Export financial ledger & logs',
        to: '/reports',
      },
    ];
  } else if (role === 'staff') {
    actions = [
      {
        title: 'Homeowners Masterlist',
        desc: 'Lookup resident profiles and household',
        to: '/accounts',
      },
      {
        title: 'Billing Records',
        desc: 'Review invoices and status',
        to: '/billing',
      },
      {
        title: 'Review Payments',
        desc: 'Check uploaded payment receipts',
        to: '/payments',
      },
      {
        title: 'Record Violation',
        desc: 'Document subdivision infractions',
        to: '/violations',
      },
      {
        title: 'Summary Reports',
        desc: 'Generate operational reports',
        to: '/reports',
      },
    ];
  } else if (role === 'guard') {
    actions = [
      {
        title: 'Gate Visitor Log',
        desc: 'Verify passes, time-in & time-out',
        to: '/visitors',
      },
      {
        title: 'Emergency Response',
        desc: 'Monitor real-time distress alarms',
        to: '/emergency',
      },
      {
        title: 'Incident Logging',
        desc: 'Document gate breaches & patrol reports',
        to: '/incident-logging',
      },
    ];
  }

  return (
    <div className="quick-actions-container">
      <div className="quick-actions-header">
        <span className="quick-actions-tag">Operations Direct Access</span>
        <h3 className="quick-actions-title">Quick Actions</h3>
      </div>
      <div className={`quick-actions-cards-grid grid-${actions.length}`}>
        {actions.map((action) => (
          <Link key={action.title} to={action.to} className="quick-action-nav-card">
            <div className="quick-action-nav-info">
              <h4>{action.title}</h4>
              <p>{action.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
});

export default QuickActions;
