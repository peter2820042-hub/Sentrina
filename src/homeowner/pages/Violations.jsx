import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './Violations.css';
import { useToast } from '../../contexts/ToastContext';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import { ViolationsIcon } from '../../assets/Icons';
import CreateReportViolationModal from '../../components/modals/CreateReportViolationModal';
import ViewViolationsModal from '../../components/modals/ViewViolationsModal';
import ViewReportedViolationModal from '../../components/modals/ViewReportedViolationModal';
import ViewPaymentModal from '../../components/modals/ViewPaymentModal';
import AppealModal from '../../components/modals/AppealModal';
import Button from '../../components/buttons/Button';
import '../../components/table/Table.css';
import '../../components/cards/OperationsCards.css';
import '../../components/cards/AccountsCards.css';

function Violations({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState(null);
  const [receiptViolation, setReceiptViolation] = useState(null);
  const [appealViolation, setAppealViolation] = useState(null);
  const [activeTab, setActiveTab] = useState('citations'); // 'citations' | 'myReports'
  const [myReports, setMyReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [selectedReportView, setSelectedReportView] = useState(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Pagination State - 20 items standard per page
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 20;

  const lotNumber = user?.lotNumber;
  const residentName = user?.fullName || 'Resident';

  const fetchMyReports = async () => {
    try {
      setLoadingReports(true);
      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      const res = await fetch('/api/violations/my-reports', {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (res.ok) {
        setMyReports(data.reports || []);
      }
    } catch (e) {
      console.warn('Failed to fetch my reported violations:', e.message);
    } finally {
      setLoadingReports(false);
    }
  };

  const fetchViolations = async () => {
    if (!lotNumber) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`/api/violations/user/${encodeURIComponent(lotNumber)}`);
      const data = await response.json();

      if (response.ok) {
        setViolations(Array.isArray(data) ? data : []);
      } else {
        showToast('error', data.error || 'Failed to fetch violations');
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchViolations();
    fetchMyReports();
    const handleUpdate = () => {
      fetchViolations();
      fetchMyReports();
    };
    window.addEventListener('dashboard_update', handleUpdate);
    return () => window.removeEventListener('dashboard_update', handleUpdate);
  }, [lotNumber]);

  const handleReportSubmit = async (formData) => {
    try {
      const response = await fetch('/api/violations/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', data.message || 'Violation report submitted successfully!');
        setShowReportModal(false);
        fetchViolations();
        fetchMyReports();
      } else {
        showToast('error', data.error || 'Failed to submit report');
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    }
  };

  const formatCurrency = (amt) => {
    const num = Number(amt) || 0;
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(num);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Extract unique violation types for select filter
  const violationTypeOptions = useMemo(() => {
    const types = Array.from(new Set(violations.map(v => v.violationType).filter(Boolean)));
    return [
      { label: 'All Violation Types', value: '' },
      ...types.map(t => ({ label: t, value: t }))
    ];
  }, [violations]);

  // Filtered Violations
  const filteredViolations = useMemo(() => {
    return violations.filter((v) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (v.referenceNumber && v.referenceNumber.toLowerCase().includes(q)) ||
        (v.violationType && v.violationType.toLowerCase().includes(q)) ||
        (v.description && v.description.toLowerCase().includes(q));

      const matchType = !filterType || v.violationType?.toLowerCase() === filterType.toLowerCase();

      const st = (v.status || 'pending').toLowerCase();
      const matchStatus =
        !filterStatus ||
        (filterStatus === 'pending' && (st === 'pending' || st === 'unpaid')) ||
        (filterStatus === 'paid' && (st === 'paid' || st === 'resolved'));

      const matchDate = !filterDate || (() => {
        const dateToCheck = v.dateIssued || v.created_at || v.date;
        if (!dateToCheck) return false;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchType && matchStatus && matchDate;
    });
  }, [violations, searchQuery, filterType, filterStatus, filterDate]);

  // Filtered My Submitted Reports
  const filteredMyReports = useMemo(() => {
    return myReports.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (r.reference_number && r.reference_number.toLowerCase().includes(q)) ||
        (r.violation_type && r.violation_type.toLowerCase().includes(q)) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.block && String(r.block).toLowerCase().includes(q)) ||
        (r.lot_number && String(r.lot_number).toLowerCase().includes(q));

      const matchType = !filterType || (r.violation_type || '').toLowerCase() === filterType.toLowerCase();

      const rawSt = (r.status || 'pending').toLowerCase();
      const isApproved = rawSt.includes('verified') || rawSt.includes('actioned') || rawSt === 'approved';
      const matchStatus =
        !filterStatus ||
        (filterStatus === 'pending' && !isApproved) ||
        (filterStatus === 'paid' && isApproved);

      const matchDate = !filterDate || (() => {
        const dateToCheck = r.incident_date || r.created_at;
        if (!dateToCheck) return false;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchType && matchStatus && matchDate;
    });
  }, [myReports, searchQuery, filterType, filterStatus, filterDate]);

  const totalItems = filteredViolations.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, totalItems);

  const paginatedViolations = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredViolations.slice(start, start + rowsPerPage);
  }, [filteredViolations, currentPage, rowsPerPage]);

  return (
    <div className="adm-reports-container">

      {/* Search and Filters */}
      {/* Top Navigation Tabs: My Citations vs My Submitted Reports (Accounts Page Design) */}
      <div className="account-tabs-row">
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button
            active={activeTab === 'citations'}
            variant={activeTab === 'citations' ? 'primary' : 'secondary'}
            count={violations.length}
            onClick={() => { setActiveTab('citations'); setCurrentPage(1); }}
          >
            My Unit Citations
          </Button>

          <Button
            active={activeTab === 'myReports'}
            variant={activeTab === 'myReports' ? 'primary' : 'secondary'}
            count={myReports.length}
            onClick={() => { setActiveTab('myReports'); setCurrentPage(1); }}
          >
            My Submitted Reports
          </Button>
        </div>
        <div className="account-top-actions" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
          <Button variant="primary" onClick={() => setShowReportModal(true)}>
            Report a Violation
          </Button>
        </div>
      </div>

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={(val) => { setSearchQuery(val); setCurrentPage(1); }}
        searchPlaceholder="Search ticket, violation type, description..."
        filters={[
          {
            type: 'select',
            label: 'Violation Type',
            value: filterType,
            onChange: (val) => { setFilterType(val); setCurrentPage(1); },
            options: violationTypeOptions
          },
          {
            type: 'select',
            label: 'Status',
            value: filterStatus,
            onChange: (val) => { setFilterStatus(val); setCurrentPage(1); },
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Pending / Unpaid', value: 'pending' },
              { label: 'Paid / Resolved', value: 'paid' }
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: (val) => { setFilterDate(val); setCurrentPage(1); }
          }
        ]}
        onClear={() => {
          setSearchQuery('');
          setFilterType('');
          setFilterStatus('');
          setFilterDate('');
          setCurrentPage(1);
        }}
      />

{/* Main Content Area for Citations */}
      {activeTab === 'citations' && (
        <>
        {!lotNumber ? (
        <section className="vt-table-section">
          <div className="acc-empty-card-container">
            <div className="acc-empty-check" style={{ color: '#d97706', background: '#fef3c7' }}>!</div>
            <h4 className="acc-empty-title">No Lot Assigned</h4>
            <p className="acc-empty-desc">No property / lot number assigned to your account. Please consult the admin office.</p>
          </div>
        </section>
      ) : loading ? (
        <section className="vt-table-section">
          <div className="vt-loading-state" style={{ padding: '40px' }}>
            <div className="vt-spinner"></div>
            <span>Loading your violation records...</span>
          </div>
        </section>
      ) : violations.length === 0 ? (
        <section className="vt-table-section">
          <div className="acc-empty-card-container">
            <div className="acc-empty-check">✓</div>
            <h4 className="acc-empty-title">Clean Community Record!</h4>
            <p className="acc-empty-desc">No violation records found on your property. Thank you for following community guidelines.</p>
          </div>
        </section>
      ) : (
        <section className="vt-table-section">
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
            <h3 className="vt-section-title">My Unit Citations</h3>
          </div>

          {paginatedViolations.length === 0 ? (
            <div className="acc-empty-card-container">
              <div className="acc-empty-check">✓</div>
              <h4 className="acc-empty-title">No Matching Violations</h4>
              <p className="acc-empty-desc">Try clearing your search query or selecting a different status filter.</p>
            </div>
          ) : (
            <div className="bv-cards-grid">
              {paginatedViolations.map((v) => {
                const rawStatus = (v.status || 'pending').toLowerCase();
                const isPaid = rawStatus === 'paid' || rawStatus === 'resolved';
                const lotInfo = v.block && v.lotNumber
                  ? `Blk ${v.block}, Lot ${v.lotNumber}`
                  : user?.block
                  ? `Blk ${user.block}, Lot ${lotNumber}`
                  : `Lot ${lotNumber || '-'}`;

                return (
                  <div key={v.id} className="bv-card">
                    <div>
                      {/* Top Header: Resident & Lot */}
                      <div className="bv-card-header">
                        <div className="bv-card-title-group">
                          <h4 className="bv-card-primary-title" title={v.referenceNumber || `VR-${v.id}`}>
                            {v.referenceNumber || `VR-${v.id}`}
                          </h4>
                          <p className="bv-card-sub">{lotInfo}</p>
                        </div>
                        <span className={`bv-status-badge ${rawStatus}`}>
                          {v.status || 'Pending'}
                        </span>
                      </div>

                      {/* Fine / Penalty Box */}
                      <div className="bv-amount-box">
                        <span className="bv-amount-label">Fine / Penalty</span>
                        <span className="bv-amount-value">₱{Number(v.penaltyFee || v.fine || v.penalty || 0).toLocaleString()}</span>
                      </div>

                      {/* Details List */}
                      <div className="bv-details-list">
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Offense:</span>
                          <span className="bv-detail-val" style={{ color: '#2563eb', fontWeight: '700' }}>
                            {v.violationType || 'General Policy'}
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Tier / Count:</span>
                          <span className="bv-detail-val" style={{ color: '#475569', fontWeight: '600' }}>
                            {v.category || 'Minor'} (Offense #{v.offenseCount || 1})
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Date Issued:</span>
                          <span className="bv-detail-val">
                            {formatDate(v.dateIssued || v.created_at || v.date)}
                          </span>
                        </div>
                        {v.dueDate && (
                          <div className="bv-detail-row">
                            <span className="bv-detail-lbl">Due Date:</span>
                            <span className="bv-detail-val" style={{ color: '#475569', fontWeight: '600' }}>
                              {formatDate(v.dueDate)}
                            </span>
                          </div>
                        )}
                        {v.appealDeadline && (
                          <div className="bv-detail-row">
                            <span className="bv-detail-lbl">Appeal Window:</span>
                            <span className="bv-detail-val" style={{
                              color: new Date() > new Date(v.appealDeadline) ? '#94a3b8' : '#d97706',
                              fontWeight: '600'
                            }}>
                              {new Date() > new Date(v.appealDeadline) ? 'Expired' : `Closes ${formatDate(v.appealDeadline)}`}
                            </span>
                          </div>
                        )}
                        {v.appealStatus && v.appealStatus !== 'pending' && (
                          <div className="bv-detail-row">
                            <span className="bv-detail-lbl">Appeal Status:</span>
                            <span className="bv-detail-val" style={{
                              color: v.appealStatus === 'granted' ? '#166534' : '#991b1b',
                              fontWeight: '700',
                              textTransform: 'capitalize'
                            }}>
                              {v.appealStatus}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="bv-card-footer" style={{ display: 'flex', gap: '8px', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      {/* Review: Solid Blue */}
                      <button
                        type="button"
                        onClick={() => setSelectedViolation(v)}
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          background: '#2563eb',
                          border: '1px solid #1d4ed8',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                          height: '36px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                      >
                        Review
                      </button>

                      {/* File an Appeal: Solid Yellow (only if within deadline and not settled/paid) */}
                      {!isPaid && v.status !== 'under_appeal' && (
                        (() => {
                          const isExpired = v.appealDeadline && new Date() > new Date(v.appealDeadline);
                          return (
                            <button
                              type="button"
                              disabled={isExpired}
                              onClick={() => setAppealViolation(v)}
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                background: isExpired ? '#f1f5f9' : '#eab308',
                                border: isExpired ? '1px solid #e2e8f0' : '1px solid #ca8a04',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: 700,
                                color: isExpired ? '#94a3b8' : '#ffffff',
                                cursor: isExpired ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'center',
                                height: '36px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxSizing: 'border-box'
                              }}
                              title={isExpired ? 'Appeal window (3 days) has lapsed' : 'File formal appeal'}
                            >
                              {isExpired ? 'Appeal Closed' : 'File Appeal'}
                            </button>
                          );
                        })()
                      )}

                      {v.status === 'under_appeal' && (
                        <span style={{
                          flex: 1,
                          fontSize: '12px',
                          fontWeight: 700,
                          color: '#854d0e',
                          background: '#fef08a',
                          border: '1px solid #facc15',
                          padding: '0 10px',
                          borderRadius: '8px',
                          height: '36px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          boxSizing: 'border-box'
                        }}>
                          Appeal Under Review
                        </span>
                      )}

                      {/* Receipt: Solid Blue / Navy */}
                      {isPaid && (
                        <button
                          type="button"
                          onClick={() => setReceiptViolation(v)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: '#0B2239',
                            border: '1px solid #0B2239',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 700,
                            color: '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            textAlign: 'center',
                            height: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#1e3a5f'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#0B2239'; }}
                        >
                          Receipt
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Integrated Pagination Controls */}
          {totalItems > rowsPerPage && (
            <div className="vt-pagination-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
              <span className="vt-pagination-info" style={{ fontSize: '13px', color: '#64748b' }}>
                Showing <strong>{startEntry}</strong> to <strong>{endEntry}</strong> of <strong>{totalItems}</strong> entries
              </span>
              <div className="vt-pagination-actions" style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="vt-pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: currentPage === 1 ? '#f8fafc' : '#ffffff',
                    color: currentPage === 1 ? '#94a3b8' : '#0B2239',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                  }}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: '1px solid',
                      borderColor: currentPage === page ? '#0B2239' : '#cbd5e1',
                      background: currentPage === page ? '#0B2239' : '#ffffff',
                      color: currentPage === page ? '#ffffff' : '#0B2239',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  className="vt-pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: currentPage === totalPages ? '#f8fafc' : '#ffffff',
                    color: currentPage === totalPages ? '#94a3b8' : '#0B2239',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      )}
        </>
      )}

      {/* My Submitted Reports Tracking View */}
      {activeTab === 'myReports' && (
        <section className="vt-table-section">
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
            <h3 className="vt-section-title">Reports Submitted by You</h3>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Privacy Shielded: Your identity remains anonymous to other residents</span>
          </div>

          {loadingReports ? (
            <div className="vt-loading-state" style={{ padding: '40px' }}>
              <div className="vt-spinner"></div>
              <span>Fetching your filed reports...</span>
            </div>
          ) : filteredMyReports.length === 0 ? (
            <div className="acc-empty-card-container">
              <div className="acc-empty-check">✓</div>
              <h4 className="acc-empty-title">{myReports.length === 0 ? 'No Filed Reports' : 'No Matching Reports'}</h4>
              <p className="acc-empty-desc">
                {myReports.length === 0
                  ? 'You have not submitted any community violation reports yet.'
                  : 'Try clearing your search query or filters.'}
              </p>
            </div>
          ) : (
            <div className="bv-cards-grid">
              {filteredMyReports.map((report) => {
                const rawStatus = (report.status || 'pending').toLowerCase();
                const isApproved = rawStatus.includes('verified') || rawStatus.includes('actioned') || rawStatus === 'approved';
                const isRejected = rawStatus.includes('dismissed') || rawStatus.includes('rejected');
                const isPending = !isApproved && !isRejected;

                const statusClass = isApproved ? 'paid' : isRejected ? 'unpaid' : 'pending';
                const statusLabel = isApproved ? 'Verified & Actioned' : isRejected ? 'Dismissed / Rejected' : 'Under Verification';
                const targetLotInfo = `Target: Blk ${report.block || '-'}, Lot ${report.lot_number || '-'}`;

                return (
                  <div key={report.id} className="bv-card">
                    <div>
                      {/* Top Header: Reference & Target Unit */}
                      <div className="bv-card-header">
                        <div className="bv-card-title-group">
                          <h4 className="bv-card-primary-title" title={report.reference_number || `VR-${report.id}`}>
                            {report.reference_number || `VR-${report.id}`}
                          </h4>
                          <p className="bv-card-sub">{targetLotInfo}</p>
                        </div>
                        <span className={`bv-status-badge ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </div>

                      {/* Highlight Box: Reported Infraction (Identical to Fine/Penalty Box) */}
                      <div className="bv-amount-box">
                        <span className="bv-amount-label">Reported Infraction</span>
                        <span className="bv-amount-value" style={{ fontSize: '15px', color: '#0B2239' }}>
                          {report.violation_type}
                        </span>
                      </div>

                      {/* Details List */}
                      <div className="bv-details-list">
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Incident Date:</span>
                          <span className="bv-detail-val">
                            {formatDate(report.incident_date || report.created_at)}
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Target Unit:</span>
                          <span className="bv-detail-val" style={{ fontWeight: 600 }}>
                            Block {report.block || '-'}, Lot {report.lot_number || '-'}
                          </span>
                        </div>
                        {report.review_notes && (
                          <div className="bv-detail-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '3px', background: '#fffbeb', padding: '8px 10px', borderRadius: '8px', border: '1px solid #fde68a', marginTop: '6px' }}>
                            <span className="bv-detail-lbl" style={{ color: '#b45309', fontWeight: 700, fontSize: '11px', textTransform: 'uppercase' }}>HOA Review Note:</span>
                            <span className="bv-detail-val" style={{ color: '#92400e', fontSize: '12px', fontWeight: 500 }}>
                              {report.review_notes}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Action Button: Solid Blue */}
                    <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReportView(report)}
                        style={{
                          width: '100%',
                          padding: '8px 14px',
                          background: '#2563eb',
                          border: '1px solid #1d4ed8',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                          height: '36px'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                      >
                        View Report Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Details Modal */}
      <ViewViolationsModal
        show={!!selectedViolation}
        violation={selectedViolation}
        variant="homeowner"
        formatDate={formatDate}
        onClose={() => setSelectedViolation(null)}
      />

      {/* Direct Official Receipt Modal */}
      {receiptViolation && (
        <ViewPaymentModal
          show={!!receiptViolation}
          payment={{
            id: receiptViolation.payment?.id || receiptViolation.id,
            paymentId: receiptViolation.payment?.id || receiptViolation.id,
            paymentReference: `P - ${String(receiptViolation.payment?.id || receiptViolation.id).padStart(2, '0')}`,
            itemReference: receiptViolation.referenceNumber,
            billReference: receiptViolation.referenceNumber,
            amount: receiptViolation.payment?.amount || receiptViolation.penalty || receiptViolation.fine,
            netAmount: receiptViolation.payment?.amount || receiptViolation.penalty || receiptViolation.fine,
            totalAmount: receiptViolation.payment?.amount || receiptViolation.penalty || receiptViolation.fine,
            grossAmount: receiptViolation.payment?.amount || receiptViolation.penalty || receiptViolation.fine,
            paymentMethod: receiptViolation.payment?.paymentMethod || 'Cash',
            paymentDate: receiptViolation.payment?.paymentDate || receiptViolation.dateIssued,
            status: 'paid',
            residentName: receiptViolation.residentName || residentName,
            block: receiptViolation.block,
            lotNumber: receiptViolation.lotNumber || lotNumber,
            violationType: receiptViolation.violationType,
            description: receiptViolation.description,
            dueDate: receiptViolation.dueDate,
            cashTendered: receiptViolation.payment?.cashTendered,
            changeAmount: receiptViolation.payment?.changeAmount
          }}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          onClose={() => setReceiptViolation(null)}
        />
      )}

      {/* Report Modal */}
      <CreateReportViolationModal
        show={showReportModal}
        user={user}
        onClose={() => setShowReportModal(false)}
        onSubmit={handleReportSubmit}
      />

      {/* Appeal Modal */}
      {appealViolation && (
        <AppealModal
          isOpen={!!appealViolation}
          violation={appealViolation}
          onClose={() => setAppealViolation(null)}
          onAppealSuccess={() => {
            showToast('success', 'Appeal filed successfully. Ticket is now Under Appeal review.');
            fetchViolations();
          }}
        />
      )}

      {/* Reported Violation View Modal */}
      {selectedReportView && (
        <ViewReportedViolationModal
          show={!!selectedReportView}
          report={selectedReportView}
          formatDate={formatDate}
          onClose={() => setSelectedReportView(null)}
        />
      )}
    </div>
  );
}

export default Violations;
