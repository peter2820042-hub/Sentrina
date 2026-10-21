import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import { ViewPaymentModal } from '../../components/modals/UnifiedViewModal';
import Button from '../../components/buttons/Button';
import { PaymentsIcon } from '../../assets/Icons';
import '../../components/table/Table.css';
import './Payment.css';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(amount || 0);
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association') || t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};

const paymentMethodLabel = (method) => {
  if (!method) return '-';
  const m = method.toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Card';
  if (m.includes('cash')) return 'Cash';
  return method.replace(/paymongo\s*\(/i, '').replace(/\)/i, '') || method;
};

const paymentMethodClass = (method) => {
  if (!method) return '';
  const m = method.toLowerCase();
  if (m.includes('gcash')) return 'vt-method-gcash';
  if (m.includes('qrph') || m.includes('qr')) return 'vt-method-qr';
  if (m.includes('card')) return 'vt-method-card';
  if (m.includes('cash')) return 'vt-method-cash';
  return '';
};

const getStatusBadgeClass = (status) => {
  return `vt-status-${(status || 'paid').toLowerCase().replace(' ', '_')}`;
};

function PaymentHistory({ user }) {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // View Modal
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const lotNumber = user?.lotNumber;
  const userBlock = user?.block;
  const userName = user?.fullName || user?.full_name;

  const fetchPayments = async () => {
    if (!lotNumber) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      // Fetch from /api/payments which expands clustered multi-payments into each distinct bill
      const res = await fetch(`/api/payments?limit=200`);
      if (res.ok) {
        const data = await res.json();
        const allPayments = Array.isArray(data?.data) ? data.data : [];
        // Filter strictly for this homeowner's lot number and exclude pending
        const userRows = allPayments.filter((p) => {
          const matchLot = String(p.lotNumber || '').trim() === String(lotNumber || '').trim();
          const matchBlock = userBlock ? String(p.block || '').trim() === String(userBlock || '').trim() : true;
          const notPending = (p.status || '').toLowerCase() !== 'pending';
          return matchLot && matchBlock && notPending;
        });

        if (userRows.length > 0) {
          // Normalize fields for homeowner view & modal
          const normalized = userRows.map((item) => ({
            ...item,
            id: item.id || item.paymentId,
            paymentId: item.paymentId,
            amount: parseFloat(item.grossAmount || item.totalAmount || item.amount || 0),
            billReference: item.itemReference || item.billReference || (item.itemId ? `B-${String(item.itemId).padStart(4, '0')}` : null),
            paymentReference: item.paymongoReferenceNumber || `P-${String(item.paymentId || String(item.id).split('-')[0]).padStart(2, '0')}`,
            paymongoReferenceNumber: item.paymongoReferenceNumber || `P-${String(item.paymentId || String(item.id).split('-')[0]).padStart(2, '0')}`,
            paymongoPaymentId: item.paymongoPaymentId || null,
            billType: item.billType || (item.itemType === 'violation' ? 'Violation Fine' : 'Association Dues'),
            description: item.description || item.billType || 'Settled Bill',
            residentName: item.residentName || userName || 'Homeowner',
            block: item.block || userBlock,
            lotNumber: item.lotNumber || lotNumber,
            paymentMethod: item.paymentMethod,
            paymentDate: item.paymentDate,
            status: item.status || 'Paid',
          }));
          setPayments(normalized);
          setLoading(false);
          return;
        }
      }

      // Fallback to /api/payments/user/:lotNumber if general endpoint is empty
      const fallbackRes = await fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}`);
      const fallbackData = await fallbackRes.json();
      const mappedFallback = (Array.isArray(fallbackData) ? fallbackData : []).map(p => ({
        ...p,
        block: p.block || userBlock,
        residentName: p.residentName || userName,
        paymentReference: p.paymongoReferenceNumber || `P-${String(p.id).padStart(4, '0')}`,
        paymongoReferenceNumber: p.paymongoReferenceNumber || `P-${String(p.id).padStart(4, '0')}`,
      }));
      setPayments(mappedFallback);
    } catch (err) {
      console.error('Error fetching payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    window.addEventListener('dashboard_update', fetchPayments);
    return () => window.removeEventListener('dashboard_update', fetchPayments);
  }, [lotNumber]);

  // Filter Payments
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        !searchQuery ||
        (p.billReference && p.billReference.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.paymongoReferenceNumber && p.paymongoReferenceNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.billType && p.billType.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.paymentMethod && p.paymentMethod.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchMethod =
        !filterMethod || (p.paymentMethod && p.paymentMethod.toLowerCase().includes(filterMethod.toLowerCase()));

      const matchStatus =
        !filterStatus || (p.status && p.status.toLowerCase() === filterStatus.toLowerCase());

      const matchDate = !filterDate || (() => {
        if (!p.paymentDate && !p.created_at) return false;
        const d = new Date(p.paymentDate || p.created_at);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchMethod && matchStatus && matchDate;
    });
  }, [payments, searchQuery, filterMethod, filterStatus, filterDate]);

  // Pagination Calculations
  const total = filteredPayments.length;
  const pages = Math.ceil(total / rowsPerPage) || 1;
  const startEntry = total === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, total);
  const paginatedData = filteredPayments.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const getPageNumbers = (curr, tot) => {
    if (tot <= 7) return Array.from({ length: tot }, (_, i) => i + 1);
    if (curr <= 4) return [1, 2, 3, 4, 5, '...', tot];
    if (curr >= tot - 3) return [1, '...', tot - 4, tot - 3, total - 2, tot - 1, tot];
    return [1, '...', curr - 1, curr, curr + 1, '...', tot];
  };

  const handleView = (payment) => {
    setSelectedPayment(payment);
    setShowViewModal(true);
  };

  const totalPaidAmount = useMemo(() => {
    return payments
      .filter((p) => p.status?.toLowerCase() === 'paid' || p.status?.toLowerCase() === 'approved')
      .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  }, [payments]);

  return (
    <div className="hp-new-page" style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
      <PageHeader
        icon={<PaymentsIcon />}
        title="Payment History"
        subtitle="View all completed transactions, digital receipts, and verified payment records"
        actions={
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600' }}>
              Total Paid
            </span>
            <span style={{ fontSize: '24px', fontWeight: '700', color: '#16a34a' }}>
              {formatCurrency(totalPaidAmount)}
            </span>
          </div>
        }
      />

      {/* Filter / Search Bar */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search reference, bill type, method..."
        filters={[
          {
            type: 'select',
            label: 'Payment Method',
            value: filterMethod,
            onChange: (val) => {
              setFilterMethod(val);
              setCurrentPage(1);
            },
            options: [
              { label: 'All Methods', value: '' },
              { label: 'GCash', value: 'gcash' },
              { label: 'QR Ph', value: 'qrph' },
              { label: 'Card', value: 'card' },
              { label: 'Cash', value: 'cash' },
            ]
          },
          {
            type: 'select',
            label: 'Status',
            value: filterStatus,
            onChange: (val) => {
              setFilterStatus(val);
              setCurrentPage(1);
            },
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Paid', value: 'paid' },
              { label: 'Pending', value: 'pending' },
              { label: 'Rejected', value: 'rejected' },
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: (val) => {
              setFilterDate(val);
              setCurrentPage(1);
            }
          }
        ]}
        onClear={() => {
          setSearchQuery('');
          setFilterMethod('');
          setFilterStatus('');
          setFilterDate('');
          setCurrentPage(1);
        }}
      />

      {/* Transactions Table */}
      <section className="vt-table-section" style={{ marginTop: '16px' }}>
        <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="vt-section-title">Transactions ({total})</h3>
          <button
            type="button"
            onClick={() => navigate('/bills')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#94a3b8';
              e.currentTarget.style.backgroundColor = '#f8fafc';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#cbd5e1';
              e.currentTarget.style.backgroundColor = '#ffffff';
            }}
            title="Back to bills"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Back</span>
          </button>
        </div>

        <div className="vt-table-container vt-desktop-only">
          <table className="vt-table">
            <thead>
              <tr>
                <th>Payment Date</th>
                <th>Reference Number</th>
                <th>Bill / Description</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="vt-loading-cell">
                    <div className="vt-loading-state">
                      <div className="vt-spinner"></div>
                      <span>Loading payment history...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">No Payments Recorded</p>
                        <p className="vt-empty-message">No transaction history matching your criteria.</p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((payment) => {
                  const billRef = payment.billReference || (payment.itemId ? `B-${String(payment.itemId).padStart(4, '0')}` : null);
                  const payRef = payment.paymongoReferenceNumber || payment.paymentReference || `P-${String(payment.paymentId || payment.id).padStart(4, '0')}`;
                  return (
                    <tr key={payment.id}>
                      <td>{formatDate(payment.paymentDate || payment.created_at)}</td>
                      <td className="vt-ref-cell">
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                          <span className="vt-ref-number" style={{ color: '#0B2239', fontWeight: '700' }}>{payRef}</span>
                          {billRef && (
                            <span style={{ fontSize: '11px', color: '#0284c7', fontFamily: 'monospace', fontWeight: '600' }}>
                              Ref: {billRef}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className="vt-type-badge"
                          style={{
                            backgroundColor: getBillTypeColor(payment.billType || payment.description).bg,
                            color: getBillTypeColor(payment.billType || payment.description).text
                          }}
                        >
                          {payment.billType || payment.description || 'Payment'}
                        </span>
                      </td>
                      <td className="vt-amount">{formatCurrency(payment.amount)}</td>
                      <td>
                        <span className={`vt-method-badge ${paymentMethodClass(payment.paymentMethod)}`}>
                          {paymentMethodLabel(payment.paymentMethod)}
                        </span>
                      </td>
                      <td>
                        <span className={`vt-status-badge ${getStatusBadgeClass(payment.status)}`}>
                          {(payment.status ? payment.status.charAt(0).toUpperCase() + payment.status.slice(1).toLowerCase() : 'Paid')}
                        </span>
                      </td>
                      <td>
                        <Button
                          onView={handleView}
                          item={payment}
                          showView={true}
                          viewLabel="View Receipt"
                          variant="payment"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stackable Cards View */}
        <div className="vt-mobile-cards">
          {loading ? (
            <div className="vt-mobile-card">
              <div className="vt-loading-state">
                <div className="vt-spinner"></div>
                <span>Loading payment history...</span>
              </div>
            </div>
          ) : paginatedData.length === 0 ? (
            <div className="vt-mobile-card">
              <div className="vt-empty-state-in-table">
                <div className="vt-empty-check-icon">✓</div>
                <div className="vt-empty-text">
                  <p className="vt-empty-title">No Payments Recorded</p>
                  <p className="vt-empty-message">No transaction history matching your criteria.</p>
                </div>
              </div>
            </div>
          ) : (
            paginatedData.map((payment) => {
              const billRef = payment.billReference || (payment.itemId ? `B-${String(payment.itemId).padStart(4, '0')}` : null);
              const payRef = payment.paymongoReferenceNumber || payment.paymentReference || `P-${String(payment.paymentId || payment.id).padStart(4, '0')}`;
              return (
                <div key={`mob-ph-${payment.id}`} className="vt-mobile-card">
                  <div className="vt-card-header">
                    <span className="vt-card-date">{formatDate(payment.paymentDate || payment.created_at)}</span>
                    <span className={`vt-status-badge ${getStatusBadgeClass(payment.status)}`}>
                      {(payment.status ? payment.status.charAt(0).toUpperCase() + payment.status.slice(1).toLowerCase() : 'Paid')}
                    </span>
                  </div>

                  <div className="vt-card-title-wrap">
                    <strong className="vt-card-title">{payRef}</strong>
                    {billRef && (
                      <span style={{ fontSize: '11.5px', color: '#0284c7', fontFamily: 'monospace', fontWeight: '600' }}>
                        Ref: {billRef}
                      </span>
                    )}
                  </div>

                  <div className="vt-card-grid">
                    <div className="vt-card-item">
                      <span className="vt-card-label">Bill / Description</span>
                      <span className="vt-card-val">
                        <span
                          className="vt-type-badge"
                          style={{
                            backgroundColor: getBillTypeColor(payment.billType || payment.description).bg,
                            color: getBillTypeColor(payment.billType || payment.description).text
                          }}
                        >
                          {payment.billType || payment.description || 'Payment'}
                        </span>
                      </span>
                    </div>
                    <div className="vt-card-item">
                      <span className="vt-card-label">Amount</span>
                      <span className="vt-card-val vt-amount">{formatCurrency(payment.amount)}</span>
                    </div>
                    <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                      <span className="vt-card-label">Payment Method</span>
                      <span className="vt-card-val">
                        <span className={`vt-method-badge ${paymentMethodClass(payment.paymentMethod)}`}>
                          {paymentMethodLabel(payment.paymentMethod)}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="vt-card-actions">
                    <Button
                      onView={handleView}
                      item={payment}
                      showView={true}
                      viewLabel="View Receipt"
                      variant="payment"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="vt-pagination">
            <div className="vt-pagination-info">
              Showing {startEntry} to {endEntry} of {total} entries
            </div>
            <div className="vt-pagination-controls">
              <select
                className="vt-pagination-select"
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {[10, 25, 50].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} / page
                  </option>
                ))}
              </select>
              <button
                className="vt-pagination-btn"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              <div className="vt-pagination-pages">
                {getPageNumbers(currentPage, pages).map((p, idx) =>
                  p === '...' ? (
                    <span key={idx} className="vt-pagination-ellipsis">
                      ...
                    </span>
                  ) : (
                    <button
                      key={idx}
                      className={`vt-pagination-page ${currentPage === p ? 'active' : ''}`}
                      onClick={() => setCurrentPage(p)}
                    >
                      {p}
                    </button>
                  )
                )}
              </div>
              <button
                className="vt-pagination-btn"
                onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
                disabled={currentPage === pages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* View Receipt Modal */}
      <ViewPaymentModal
        show={showViewModal}
        payment={selectedPayment}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={() => {
          setShowViewModal(false);
          setSelectedPayment(null);
        }}
      />
    </div>
  );
}

export default PaymentHistory;

