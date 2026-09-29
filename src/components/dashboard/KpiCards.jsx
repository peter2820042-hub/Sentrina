import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import './KpiCards.css';

const SvgResidents = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const SvgPending = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const SvgDues = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

const SvgViolations = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const SvgTotalPayments = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

const SvgTotalBills = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const SvgActiveHomeowners = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const SvgInactiveHomeowners = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="15" y1="9" x2="9" y2="15" />
    <line x1="9" y1="9" x2="15" y2="15" />
  </svg>
);

const SvgTotalBlocks = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

const SvgUnreadAlerts = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const SvgAmountDue = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

const SvgPendingBills = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const SvgActiveViolations = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const KpiCards = React.memo(({ kpis, type = 'dashboard' }) => {
  const cards = useMemo(() => {
    const baseCards = [];

    if (type === 'dashboard') {
      baseCards.push(
        {
          label: 'Total Homeowners',
          value: kpis.totalResidents || 0,
          iconClass: 'residents',
          href: '/accounts',
          svg: <SvgResidents />,
        },
        {
          label: 'Total Collection',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalPayments || 0) : (kpis.totalPayments || 0),
          iconClass: 'total-payments',
          href: '/payments',
          svg: <SvgTotalPayments />,
        },
        {
          label: 'Pending Bills',
          value: kpis.pendingBill || 0,
          iconClass: 'dues',
          href: '/billing',
          svg: <SvgDues />,
        },
        {
          label: 'Pending Violations',
          value: kpis.pendingViolation || 0,
          iconClass: 'violations',
          href: '/violations',
          svg: <SvgViolations />,
        }
      );
    }

    if (type === 'payments') {
      baseCards.push(
        {
          label: 'Total Collection',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalPayments || 0) : (kpis.totalPayments || 0),
          iconClass: 'total-payments',
          svg: <SvgTotalPayments />,
        },
        {
          label: 'Total Bills',
          value: kpis.totalBills || 0,
          iconClass: 'pending-review',
          svg: <SvgTotalBills />,
        },
        {
          label: 'Total Violations',
          value: kpis.totalViolations || 0,
          iconClass: 'approved-today',
          svg: <SvgViolations />,
        }
      );
    }

    if (type === 'homeowner') {
      baseCards.push(
        {
          label: 'Total Amount Due',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalUnpaid || 0) : (kpis.totalUnpaid || 0),
          iconClass: 'amount',
          svg: <SvgAmountDue />,
        },
        {
          label: 'Pending Bills',
          value: kpis.unpaidBills || 0,
          iconClass: 'unpaid',
          svg: <SvgPendingBills />,
        },
        {
          label: 'Active Violations',
          value: kpis.activeViolations || 0,
          iconClass: 'violations',
          svg: <SvgActiveViolations />,
        },
        {
          label: 'Unread Alerts',
          value: kpis.unreadAlerts || 0,
          iconClass: 'alerts',
          svg: <SvgUnreadAlerts />,
        }
      );
    }

    if (type === 'reports') {
      baseCards.push(
        {
          label: 'Total Homeowners',
          value: kpis.totalResidents || 0,
          iconClass: 'residents',
          svg: <SvgResidents />,
        },
        {
          label: 'Total Bills',
          value: kpis.totalBills || 0,
          iconClass: 'pending-review',
          svg: <SvgTotalBills />,
        },
        {
          label: 'Total Collection',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalPayments || 0) : (kpis.totalPayments || 0),
          iconClass: 'total-payments',
          svg: <SvgTotalPayments />,
        },
        {
          label: 'Total Violations',
          value: kpis.totalViolations || 0,
          iconClass: 'violations',
          svg: <SvgActiveViolations />,
        }
      );
    }

    if (type === 'violations') {
      baseCards.push(
        {
          label: 'Total Notices',
          value: kpis.totalViolations || 0,
          iconClass: 'violations',
          svg: <SvgActiveViolations />,
        },
        {
          label: 'Action Required',
          value: kpis.pendingViolations || 0,
          iconClass: 'pending',
          svg: <SvgPending />,
        },
        {
          label: 'Outstanding Penalties',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalFineDue || 0) : (kpis.totalFineDue || 0),
          iconClass: 'dues',
          svg: <SvgDues />,
        },
        {
          label: 'Resolved / Cleared',
          value: kpis.resolvedViolations || 0,
          iconClass: 'active-homeowners',
          svg: <SvgActiveHomeowners />,
        }
      );
    }

    if (type === 'guard') {
      baseCards.push(
        {
          label: 'Active Emergencies',
          value: kpis.activeAlerts ?? 0,
          iconClass: 'active-alerts',
          href: '/emergency',
          svg: <SvgActiveViolations />,
        },
        {
          label: 'Expected Gate Arrivals',
          value: kpis.expectedVisitors ?? 0,
          iconClass: 'pending-requests',
          href: '/visitors',
          svg: <SvgPending />,
        },
        {
          label: 'Vehicles / Guests Inside',
          value: kpis.insideVisitors ?? 0,
          iconClass: 'visitors-inside',
          href: '/visitors',
          svg: <SvgResidents />,
        },
        {
          label: 'Logged Incidents',
          value: kpis.activeIncidents ?? 0,
          iconClass: 'active-incidents',
          href: '/incident-logging',
          svg: <SvgViolations />,
        }
      );
    }

    return baseCards;
  }, [kpis, type]);

  return (
    <div className="kpi-grid">
      {cards.map((card) => {
        const CardTag = card.href ? Link : 'div';
        const cardProps = card.href ? { to: card.href } : {};
        return (
          <CardTag className="kpi-card" key={card.label} {...cardProps}>
            <div className={`kpi-icon ${card.iconClass}`}>
              {card.svg}
            </div>
            <div className="kpi-content">
              <span className="kpi-value">{card.value}</span>
              <span className="kpi-label">{card.label}</span>
            </div>
          </CardTag>
        );
      })}
    </div>
  );
});

export default KpiCards;
