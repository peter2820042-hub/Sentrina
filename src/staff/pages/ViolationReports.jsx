import React, { useState, useEffect, useMemo } from 'react';
import PageHeader from '../../layouts/PageHeader';
import UnifiedTable from '../../components/table/UnifiedTable';
import { ReviewViolationReportModal } from '../../components/modals/UnifiedReviewModal';
import { ViewReportedViolationModal } from '../../components/modals/UnifiedViewModal';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import SearchFilter from '../../components/shared/SearchFilter';
import { useViolationReports } from '../../hooks/useViolationReports';
import { useViolations } from '../../hooks/useViolations';

function ViolationReports({ hideHeader = false }) {
  const {
    reports,
    residents,
    isLoading,
    error,
    totalPages,
    totalCount,
    fetchResidents,
    fetchReports,
    reviewReport,
    deleteReport
  } = useViolationReports();

  const { violations, fetchViolations } = useViolations();

  const [filteredResidents, setFilteredResidents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState({ show: false, report: null, loading: false });

  useEffect(() => {
    const loadData = async () => {
      const residentsArray = await fetchResidents();
      setFilteredResidents(residentsArray);
      fetchViolations({ currentPage: 1, itemsPerPage: 1000, isAdmin: false, isStaff: true });
    };
    loadData();
  }, [fetchResidents, fetchViolations]);

  useEffect(() => {
    fetchReports({
      currentPage, itemsPerPage,
      filterBlock, filterLot, filterType, filterDate, filterStatus, searchQuery
    });
  }, [fetchReports, currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterDate, filterStatus, searchQuery, refreshTrigger]);

  const uniqueBlocks = useMemo(() => [...new Set(residents.map(r => r.block).filter(Boolean))].sort(), [residents]);

  const clearFilters = () => {
    setFilterBlock(''); setFilterLot(''); setFilterType(''); setFilterStatus(''); setFilterDate('');
    setSearchQuery(''); setCurrentPage(1); setRefreshTrigger(prev => prev + 1);
  };

  const handleReview = (report) => {
    setSelectedReport(report);
    if ((report.status || '').toLowerCase() === 'pending') {
      setShowReviewModal(true);
    } else {
      setShowViewModal(true);
    }
  };

  const handleReviewSubmit = async (reportId, action, reviewNotes, penalty) => {
    const result = await reviewReport(reportId, action, reviewNotes, penalty);
    if (result.success) {
      setShowReviewModal(false);
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
      fetchViolations({ currentPage: 1, itemsPerPage: 1000, isAdmin: false, isStaff: true }); // refresh violations count
    }
  };

  const handleDeleteReport = (report) => {
    setConfirmDelete({ show: true, report, loading: false });
  };

  const confirmDeleteReport = async () => {
    if (!confirmDelete.report) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    const result = await deleteReport(confirmDelete.report.id);
    if (result.success) {
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
    }
    setConfirmDelete({ show: false, report: null, loading: false });
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const statusClass = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'pending': return 'status-pending';
      case 'approved': return 'status-paid';
      case 'rejected': return 'status-overdue';
      default: return 'status-default';
    }
  };

  const getViolationTypeColor = (type) => {
    switch (type) {
      case 'Illegal Parking': return { bg: '#fee2e2', text: '#dc2626' };
      case 'Waste Disposal': return { bg: '#fef3c7', text: '#d97706' };
      case 'Pet Violation': return { bg: '#e0e7ff', text: '#4f46e5' };
      case 'Noise after hours': return { bg: '#fae8ff', text: '#c026d3' };
      default: return { bg: '#f1f5f9', text: '#475569' };
    }
  };

  const startEntry = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalCount);

  return (
    <div className={hideHeader ? "" : "adm-reports-container"}>
      {!hideHeader && (
        <PageHeader
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          }
          title="Resident Violation Reports"
          subtitle="Review and manage violations reported by homeowners"
        />
      )}

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search violation reports by resident, lot, type..."
        filters={[
          {
            label: 'Violation Type',
            type: 'select',
            value: filterType,
            onChange: setFilterType,
            options: [
              { label: 'All Violation Types', value: '' },
              'Illegal Parking',
              'Waste Disposal',
              'Pet Violation',
              'Noise after hours',
              'Property Damage',
              'Unauthorized Construction',
              'Other'
            ].map(t => typeof t === 'string' ? { label: t, value: t === 'All Violation Types' ? '' : t } : t)
          },
          {
            label: 'Block',
            type: 'select',
            value: filterBlock,
            onChange: setFilterBlock,
            options: [
              { label: 'All Blocks', value: '' },
              ...uniqueBlocks.map(b => ({ label: `Block ${b}`, value: b }))
            ]
          },
          {
            label: 'Lot',
            type: 'select',
            value: filterLot,
            onChange: setFilterLot,
            options: [
              { label: 'All Lots', value: '' },
              ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
            ]
          },
          {
            label: 'Status',
            type: 'select',
            value: filterStatus,
            onChange: setFilterStatus,
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Pending', value: 'pending' },
              { label: 'Under Review', value: 'under_review' },
              { label: 'Dismissed', value: 'dismissed' }
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={clearFilters}
      />

      <UnifiedTable
          title="Reported Violations"
          columns={[
            { header: 'Ref No.', render: (r) => r.reference_number || ('VR-' + r.id) },
            { header: 'Resident Name', render: (r) => r.resident_name || '-' },
            { header: 'Block / Lot', render: (r) => (r.block && r.lot_number ? ('Blk ' + r.block + ', Lot ' + r.lot_number) : r.block ? ('Blk ' + r.block) : '-') },
            { header: 'Violation Type', key: 'violation_type' },
            { header: 'Incident Date', render: (r) => r.incident_date ? new Date(r.incident_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '-' },
            { header: 'Status', render: (r) => {
              const s = (r.status || 'pending').toLowerCase();
              return <span className={'vt-badge ' + s}>{s === 'approved' && '✓ '}{r.status || 'Pending'}</span>;
            }},
            { header: 'Date Reported', render: (r) => r.created_at ? new Date(r.created_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '-' },
            { header: 'Actions', render: (r) => (
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="sr-btn sr-btn-secondary"
                  style={{ padding: '4px 8px', fontSize: '12px' }}
                  onClick={() => {
                    setSelectedReport(r);
                    if ((r.status || '').toLowerCase() === 'pending') {
                      setShowReviewModal(true);
                    } else {
                      setShowViewModal(true);
                    }
                  }}
                >
                  Review
                </button>
              </div>
            )}
          ]}
          data={reports}
          emptyTitle="No Violation Reports"
          emptyMessage="There are no reported violations to display."
        />

      {totalPages > 1 && (
        <div className="vt-pagination">
          <div className="vt-pagination-info">
            Showing {startEntry} to {endEntry} of {totalCount} entries
          </div>
          <div className="vt-pagination-controls">
            <select
              className="vt-pagination-select"
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
                setRefreshTrigger(prev => prev + 1);
              }}
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ReviewViolationReportModal
        show={showReviewModal}
        report={selectedReport}
        loading={isLoading}
        onClose={() => setShowReviewModal(false)}
        onSubmit={handleReviewSubmit}
        violations={violations}
      />

      <ViewReportedViolationModal
        show={showViewModal}
        report={selectedReport}
        onClose={() => setShowViewModal(false)}
      />

      <ConfirmDialog
        show={confirmDelete.show}
        title="Remove Reported Violation"
        message={`Are you sure you want to remove report ${confirmDelete.report?.reference_number || 'VR - ' + String(confirmDelete.report?.id).padStart(2, '0')}? This action cannot be undone.`}
        confirmText="Confirm"
        cancelText="Cancel"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteReport}
        onCancel={() => setConfirmDelete({ show: false, report: null, loading: false })}
      />
    </div>
  );
}

export default ViolationReports;
