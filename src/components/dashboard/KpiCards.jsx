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
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 21V4h6a5 5 0 0 1 0 10H7" />
    <line x1="5" y1="8" x2="16" y2="8" />
    <line x1="5" y1="12" x2="16" y2="12" />
  </svg>
);

const SvgGCash = () => (
  <svg viewBox="0 0 24 24">
    <text x="12" y="17" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="700" fontFamily="Arial, sans-serif">G</text>
  </svg>
);

const SvgCash = () => (
  <svg viewBox="0 0 24 24">
    <text x="12" y="17" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="700" fontFamily="Arial, sans-serif">C</text>
  </svg>
);

const SvgViolations = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const SvgWallet = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H20v14H6.5A2.5 2.5 0 0 1 4 16.5z" />
    <path d="M4 8h14a2 2 0 0 1 2 2" />
    <path d="M20 12h-4a2 2 0 0 0 0 4h4" />
    <circle cx="16" cy="14" r=".5" fill="currentColor" />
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

const SvgCalendarDue = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <circle cx="12" cy="15" r="2" fill="currentColor" />
  </svg>
);

const SvgAmountDue = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 21V4h6a5 5 0 0 1 0 10H7" />
    <line x1="5" y1="8" x2="16" y2="8" />
    <line x1="5" y1="12" x2="16" y2="12" />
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

const customCardIcons = {
  residents: <SvgResidents />,
  pending: <SvgPending />,
  dues: <SvgDues />,
  gcash: <SvgGCash />,
  cash: <SvgCash />,
  violations: <SvgViolations />,
  payments: <SvgWallet />,
  bills: <SvgTotalBills />,
  homeowners: <SvgActiveHomeowners />,
  amount: <SvgAmountDue />,
  alerts: <SvgUnreadAlerts />
};

const KpiCards = React.memo(({ kpis, type = 'dashboard', customCards }) => {
  const cards = useMemo(() => {
    if (customCards) {
      return customCards.map((card) => ({
        ...card,
        svg: card.svg || customCardIcons[card.icon] || <SvgPending />
      }));
    }

    const baseCards = [];

    if (type === 'dashboard') {
      const residentsCount = kpis.totalHomeowners ?? kpis.totalResidents ?? 0;
      const collectionsAmount = kpis.totalPayments || 0;
      const collectionsCount = kpis.totalPaymentsCount || 0;
      const invoicedAmount = kpis.totalBillsAmount || 0;
      const invoicedCount = kpis.totalBills || 0;
      const violationsAmount = kpis.totalViolationsAmount || 0;
      const violationsCount = kpis.totalViolations || 0;

      baseCards.push(
        {
          label: 'Subdivision Residents',
          value: residentsCount,
          desc: 'Registered homeowners across all blocks',
          iconClass: 'residents',
          href: '/accounts',
          svg: <SvgResidents />,
        },
        {
          label: 'Total Collections',
          value: kpis.formatCurrency ? kpis.formatCurrency(collectionsAmount) : collectionsAmount,
          desc: `${collectionsCount} validated payment remittances`,
          iconClass: 'total-payments',
          href: '/payments',
          svg: <SvgWallet />,
        },
        {
          label: 'Total Invoiced Dues',
          value: kpis.formatCurrency ? kpis.formatCurrency(invoicedAmount) : invoicedAmount,
          desc: `${invoicedCount} cumulative statements issued`,
          iconClass: 'pending-review',
          href: '/billing',
          svg: <SvgDues />,
        },
        {
          label: 'Uncollected Penalties',
          value: kpis.formatCurrency ? kpis.formatCurrency(violationsAmount) : violationsAmount,
          desc: `${violationsCount} recorded policy infractions`,
          iconClass: 'violations',
          href: '/violations',
          svg: <SvgViolations />,
        }
      );
    }

        if (type === 'billing') {
      baseCards.push(
        {
          label: 'Total Invoiced',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalInvoiced || 0) : (kpis.totalInvoiced || 0),
          desc: `${kpis.totalStatements || 0} assessment statements`,
          iconClass: 'total-payments',
          svg: <SvgTotalBills />,
        },
        {
          label: 'Total Collected',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalCollected || 0) : (kpis.totalCollected || 0),
          desc: `${kpis.paidCount || 0} accounts settled`,
          iconClass: 'active-homeowners',
          svg: <SvgWallet />,
        },
        {
          label: 'Unpaid Assessments',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalUnpaid || 0) : (kpis.totalUnpaid || 0),
          desc: `${kpis.unpaidCount || 0} pending payments`,
          iconClass: 'pending-review',
          svg: <SvgPendingBills />,
        },
        {
          label: 'Overdue Dues',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalOverdue || 0) : (kpis.totalOverdue || 0),
          desc: `${kpis.overdueCount || 0} overdue accounts`,
          iconClass: 'violations',
          svg: <SvgAmountDue />,
        }
      );
    }

    if (type === 'payments') {
      baseCards.push(
        {
          label: 'Total Collections',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalCollections || 0) : (kpis.totalCollections || 0),
          desc: 'Verified payment receipts',
          iconClass: 'active-homeowners',
          svg: <SvgWallet />,
        },
        {
          label: 'Total Transactions',
          value: kpis.totalTransactions || 0,
          desc: 'Recorded payment entries',
          iconClass: 'total-payments',
          svg: <SvgTotalBills />,
        },
        {
          label: 'Total GCash',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalGCash || 0) : (kpis.totalGCash || 0),
          desc: 'Digital gateway transactions',
          iconClass: 'gcash-payments',
          svg: <SvgGCash />,
        },
        {
          label: 'Total Cash',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalCash || 0) : (kpis.totalCash || 0),
          desc: 'Over-the-counter settlements',
          iconClass: 'cash-payments',
          svg: <SvgCash />,
        }
      );
    }

    if (type === 'homeowner') {
      baseCards.push(
        {
          label: 'Next Due Date',
          value: kpis.nextDueDateFormatted || (kpis.nextDueDate ? new Date(kpis.nextDueDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric' }) : 'No Due'),
          desc: kpis.dueReminderText || 'Current billing cycle',
          iconClass: 'due-date',
          href: '/bills',
          svg: <SvgCalendarDue />,
        },
        {
          label: 'Total Amount Due',
          value: kpis.formatCurrency ? kpis.formatCurrency(kpis.totalUnpaid || 0) : (kpis.totalUnpaid || 0),
          iconClass: 'amount',
          href: '/bills',
          svg: <SvgAmountDue />,
        },
        {
          label: 'Unpaid Bills',
          value: kpis.unpaidBills || 0,
          iconClass: 'unpaid',
          href: '/bills',
          svg: <SvgPendingBills />,
        },
        {
          label: 'Active Violations',
          value: kpis.activeViolations || 0,
          iconClass: 'violations',
          href: '/violations',
          svg: <SvgActiveViolations />,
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
          svg: <SvgWallet />,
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

    return baseCards;
  }, [kpis, type, customCards]);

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
              {card.desc && <span className="kpi-desc" style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{card.desc}</span>}
            </div>
          </CardTag>
        );
      })}
    </div>
  );
});

export default KpiCards;
