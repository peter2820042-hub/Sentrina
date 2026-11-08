/**
 * Unified Date and Timestamp Formatting Utility
 * Standardizes time presentation across Tables, Cards, Modals, and Audit Trail
 * Always targets the Philippine standard timezone (Asia/Manila / UTC+8) for guaranteed accuracy.
 */

const PHILIPPINES_TIMEZONE = 'Asia/Manila';

export const formatFullTimestamp = (dateStr) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return (
      d.toLocaleDateString('en-PH', {
        timeZone: PHILIPPINES_TIMEZONE,
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }) +
      ' • ' +
      d.toLocaleTimeString('en-PH', {
        timeZone: PHILIPPINES_TIMEZONE,
        hour: '2-digit',
        minute: '2-digit'
      })
    );
  } catch {
    return String(dateStr);
  }
};

export const formatDateOnly = (dateStr) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-PH', {
      timeZone: PHILIPPINES_TIMEZONE,
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return String(dateStr);
  }
};

export default formatFullTimestamp;
