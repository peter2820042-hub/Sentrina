import React from 'react';
import './BillCountdownBadge.css';

/**
 * BillCountdownBadge Component
 * Displays a color-coded due date notification pill:
 * - Green: Paid
 * - Blue: > 7 days remaining
 * - Yellow: <= 7 days remaining
 * - Orange: <= 3 days remaining
 * - Pulsing Red: 0 days (Due Today) or overdue (< 0 days)
 *
 * @param {string|Date} dueDate - Expiration or payment deadline
 * @param {string} status - Bill status ('unpaid', 'paid', 'overdue')
 * @param {string} className - Optional container styling
 */
export default function BillCountdownBadge({ dueDate, status = 'unpaid', className = '' }) {
  const normStatus = (status || 'unpaid').toLowerCase();

  // 1. Paid bills always show green check pill
  if (normStatus === 'paid') {
    return (
      <span className={`bcb-badge bcb-paid ${className}`}>
        <span className="bcb-dot"></span>
        Paid
      </span>
    );
  }

  if (!dueDate) return null;

  // 2. Exact Calendar Day Math (normalized to midnight)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const targetDate = new Date(dueDate);
  targetDate.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // 3. Threshold Styles
  let colorClass = '';
  let label = '';
  let isPulse = false;

  if (diffDays < 0) {
    // Overdue (< 0 days)
    colorClass = 'bcb-overdue';
    label = `${Math.abs(diffDays)}d Overdue`;
    isPulse = true;
  } else if (diffDays === 0) {
    // Exactly Due Today (0 days)
    colorClass = 'bcb-due-today';
    label = 'Due Today';
    isPulse = true;
  } else if (diffDays <= 3) {
    // Urgent (<= 3 days) -> Orange
    colorClass = 'bcb-urgent';
    label = `${diffDays} Day${diffDays > 1 ? 's' : ''} Left`;
  } else if (diffDays <= 7) {
    // Follow-up (<= 7 days) -> Yellow
    colorClass = 'bcb-warning';
    label = `${diffDays} Days Left`;
  } else {
    // Early / Regular (> 7 days) -> Blue
    colorClass = 'bcb-info';
    label = `${diffDays} Days Left`;
  }

  return (
    <span
      className={`bcb-badge ${colorClass} ${isPulse ? 'bcb-pulse' : ''} ${className}`}
      title={`Payment due: ${new Date(dueDate).toLocaleDateString()}`}
    >
      <span className="bcb-dot"></span>
      {label}
    </span>
  );
}

