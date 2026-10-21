import React, { useState, useEffect, useMemo } from 'react';

import Button from '../../components/buttons/Button';
import './Violations.css';
import { CreateViolationModal } from '../../components/modals/UnifiedCreateModal';
import ViolationTable from '../../components/table/ViolationTable';
import SearchFilter from '../../components/shared/SearchFilter';
import { ViewViolationsModal } from '../../components/modals/UnifiedViewModal';
import PayViolationModal from '../../components/modals/PayViolationModal';
import PageHeader from '../../layouts/PageHeader';
import ConfirmDialog from './ConfirmDialog';
import { ReviewViolationReportModal } from '../modals/UnifiedReviewModal';
import { ViewReportedViolationModal } from '../modals/UnifiedViewModal';
import { ViolationsCardGrid } from '../cards/OperationsCards';
import '../cards/AccountsCards.css';

import { useViolations } from '../../hooks/useViolations';
import { useViolationReports } from '../../hooks/useViolationReports';

const violationTypes = [
  'Illegal Parking',
  'Waste Disposal',
  'Pet Violation',
  'Noise after hours',
  'Property Damage',
  'Unauthorized Construction',
  'Other'
];

function Violation({ role, isEmbedded = false, isArchiveMode = null, onToggleArchive = null }) {
  const effectiveRole = role || (() => {
    try {
      const stored = sessionStorage.getItem('user');
      return stored ? JSON.parse(stored)?.role : null;
    } catch {
      return null;
    }
  })();
  const isAdmin = effectiveRole === 'admin';
  const isStaff = effectiveRole === 'staff';

  const [internalArchiveMode, setInternalArchiveMode] = useState(false);
  const activeArchiveMode = isArchiveMode !== null ? isArchiveMode : internalArchiveMode;
  const handleToggleArchive = onToggleArchive || (() => setInternalArchiveMode(prev => !prev));

  const {
    violations,
    residents,
    isLoading: isViolationsLoading,
    error: violationsError,
    totalPages,
    totalCount,
    fetchResidents,
    fetchViolations,
    saveViolation,
    deleteViolation,
    restoreViolation,
    updateViolationStatus,
    sendNotice
  } = useViolations();

  const {
    reports,
    isLoading: isReportsLoading,
    error: reportsError,
    fetchReports,
    reviewReport,
    deleteReport,
    restoreReport
  } = useViolationReports();

  const [filteredResidents, setFilteredResidents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [selectedReport, setSelectedReport] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showViewReportModal, setShowViewReportModal] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  const [showViewModal, setShowViewModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [violationToPay, setViolationToPay] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState({ show: false, item: null, isReport: false, loading: false });
  const [confirmRestore, setConfirmRestore] = useState({ show: false, item: null, isReport: false, loading: false });

  const [formData, setFormData] = useState({
    lotNumber: '', block: '', residentName: '', violationType: '', description: '',
    status: 'pending', dateIssued: new Date().toISOString().split('T')[0],
    dueDate: new Date().toISOString().split('T')[0], penalty: '', image: null
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleOpenCreateModal = () => setShowAddModal(true);
    const handleDashboardUpdate = () => setRefreshTrigger(prev => prev + 1);
    
    window.addEventListener('open-create-violation', handleOpenCreateModal);
    window.addEventListener('dashboard_update', handleDashboardUpdate);
    
    return () => {
      window.removeEventListener('open-create-violation', handleOpenCreateModal);
      window.removeEventListener('dashboard_update', handleDashboardUpdate);
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const residentsArray = await fetchResidents();
      setFilteredResidents(residentsArray);
    };
    loadData();
  }, [fetchResidents]);

  useEffect(() => {
    fetchViolations({
      currentPage: 1, itemsPerPage: 100, isAdmin, isStaff,
      filterBlock, filterLot, filterType, filterDate, searchQuery,
      isArchived: activeArchiveMode
    });
    fetchReports({
      currentPage: 1, itemsPerPage: 100,
      filterBlock, filterLot, filterType, filterDate, searchQuery,
      isArchived: activeArchiveMode
    });
  }, [fetchViolations, fetchReports, isAdmin, isStaff, filterBlock, filterLot, filterType, filterDate, searchQuery, refreshTrigger, activeArchiveMode]);

  const unifiedList = useMemo(() => {
    const formattedViolations = (violations || []).map(v => ({
      ...v,
      recordType: 'violation',
      isReport: false
    }));

    const formattedReports = (reports || [])
      .filter(r => (r.status || '').toLowerCase() !== 'approved')
      .map(r => ({
        id: r.id,
        referenceNumber: r.reference_number || `VR-${String(r.id).padStart(2, '0')}`,
        residentName: r.resident_name || 'Resident',
        block: r.block,
        lotNumber: r.lot_number,
        violationType: r.violation_type,
        description: r.description,
        dateIssued: r.incident_date || r.created_at,
        incidentDate: r.incident_date,
        dueDate: null,
        status: r.status || 'pending',
        penalty: 0,
        fine: 0,
        image: r.image || null,
        recordType: 'report',
        isReport: true,
        rawReport: r
      }));

    // Combine both violations and reports (both for active list and archive list)
    return [...formattedViolations, ...formattedReports].sort((a, b) => {
      const dateA = new Date(a.dateIssued || a.incidentDate || 0).getTime();
      const dateB = new Date(b.dateIssued || b.incidentDate || 0).getTime();
      return dateB - dateA;
    });
  }, [violations, reports]);

  const totalUnifiedCount = unifiedList.length;
  const totalUnifiedPages = Math.ceil(totalUnifiedCount / itemsPerPage) || 1;
  const paginatedViolations = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return unifiedList.slice(start, start + itemsPerPage);
  }, [unifiedList, currentPage, itemsPerPage]);

  const autoPenalty = useMemo(() => {
    if (!formData.block || !formData.lotNumber || !formData.violationType) return null;
    const count = violations.filter(v =>
      String(v.block) === String(formData.block) &&
      String(v.lotNumber) === String(formData.lotNumber) &&
      String(v.violationType) === String(formData.violationType)
    ).length;
    if (count === 0) return 'Warning';
    if (count === 1) return '₱500';
    return '₱1000';
  }, [formData.block, formData.lotNumber, formData.violationType, violations]);

  const uniqueBlocks = useMemo(() => [...new Set(residents.map(r => r.block).filter(Boolean))].sort(), [residents]);

  const clearFilters = () => {
    setFilterBlock(''); setFilterLot(''); setFilterType(''); setFilterDate('');
    setCurrentPage(1); setRefreshTrigger(prev => prev + 1);
  };

  const handleBlockChange = (e) => {
    const selectedBlock = e.target.value;
    setFormData(prev => ({ ...prev, block: selectedBlock, lotNumber: '', residentName: '' }));
    if (selectedBlock) {
      setFilteredResidents(residents.filter(r => r.block === selectedBlock));
    } else {
      setFilteredResidents(residents);
    }
  };

  const handleLotChange = (e) => {
    const selectedLot = e.target.value;
    const { block } = formData;
    const resident = residents.find(r => r.block === block && r.lotNumber === selectedLot);
    if (resident) {
      setFormData(prev => ({ ...prev, lotNumber: selectedLot, residentName: resident.fullName || '' }));
    } else {
      setFormData(prev => ({ ...prev, lotNumber: selectedLot, residentName: '' }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'dateIssued' && value) {
      const dueDate = new Date(new Date(value).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setFormData(prev => ({ ...prev, dateIssued: value, dueDate }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image) {
      alert('Please attach photo evidence / proof');
      return;
    }
    if (!formData.description || !formData.description.trim()) {
      alert('Description is required');
      return;
    }
    setSubmitting(true);
    const existingCount = violations.filter(v =>
      String(v.block) === String(formData.block) &&
      String(v.lotNumber) === String(formData.lotNumber) &&
      String(v.violationType) === String(formData.violationType)
    ).length;
    const autoPenaltyValue = existingCount === 0 ? 0 : existingCount === 1 ? 500 : 1000;
    const initialStatus = autoPenaltyValue === 0 ? 'warning' : 'unpaid';

    const result = await saveViolation({ ...formData, penalty: autoPenaltyValue, status: initialStatus });
    if (result.success) {
      setFormData({
        lotNumber: '', block: '', residentName: '', violationType: '', description: '',
        status: 'warning', dateIssued: new Date().toISOString().split('T')[0],
        dueDate: new Date().toISOString().split('T')[0], penalty: '', image: null
      });
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
      setTimeout(() => setShowAddModal(false), 1500);
    }
    setSubmitting(false);
  };

  const handleViewItem = (item) => {
    if (item.isReport || item.recordType === 'report') {
      setSelectedReport(item.rawReport || item);
      if ((item.status || '').toLowerCase() === 'pending') {
        setShowReviewModal(true);
      } else {
        setShowViewReportModal(true);
      }
    } else {
      setSelectedViolation(item);
      setShowViewModal(true);
    }
  };

  const handleReviewSubmit = async (reportId, action, reviewNotes, penalty) => {
    setReviewLoading(true);
    const result = await reviewReport(reportId, action, reviewNotes, penalty);
    if (result.success) {
      setShowReviewModal(false);
      setSelectedReport(null);
      setRefreshTrigger(prev => prev + 1);
    }
    setReviewLoading(false);
  };

  const handleEditViolation = (violation) => {
    setSelectedViolation(violation);
    setFormData({
      lotNumber: violation.lotNumber || '', block: violation.block || '', residentName: violation.residentName || '',
      violationType: violation.violationType || '', description: violation.description || '',
      status: (violation.status === 'pending_warning' ? 'warning' : violation.status) || 'warning',
      dateIssued: violation.dateIssued ? violation.dateIssued.split('T')[0] : new Date().toISOString().split('T')[0],
      dueDate: violation.dueDate ? violation.dueDate.split('T')[0] : new Date().toISOString().split('T')[0],
      penalty: violation.penalty != null ? violation.penalty : (violation.fine != null ? violation.fine : ''),
      image: violation.image || null
    });
    setShowEditModal(true);
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await saveViolation(formData, selectedViolation.id);
    if (result.success) {
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
      setTimeout(() => setShowEditModal(false), 1500);
    }
    setSubmitting(false);
  };

  const handleDeleteItem = (item) => {
    if (!item?.id) return;
    const isReport = item.isReport || item.recordType === 'report';
    setConfirmDelete({ show: true, item, isReport, loading: false });
  };

  const confirmDeleteItem = async () => {
    if (!confirmDelete.item) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    if (confirmDelete.isReport) {
      await deleteReport(confirmDelete.item.id);
      setRefreshTrigger(prev => prev + 1);
    } else {
      const result = await deleteViolation(confirmDelete.item.id);
      if (result.success) {
        setRefreshTrigger(prev => prev + 1);
      }
    }
    setConfirmDelete({ show: false, item: null, isReport: false, loading: false });
  };

  const handleRestoreViolation = (item) => {
    if (!item?.id) return;
    const isReport = item.isReport || item.recordType === 'report';
    setConfirmRestore({ show: true, item, isReport, loading: false });
  };

  const confirmRestoreViolation = async () => {
    if (!confirmRestore.item) return;
    setConfirmRestore(prev => ({ ...prev, loading: true }));
    let success = false;
    if (confirmRestore.isReport) {
      const result = await restoreReport(confirmRestore.item.id);
      success = result?.success;
    } else {
      const result = await restoreViolation(confirmRestore.item.id);
      success = result?.success;
    }
    if (success) {
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
    }
    setConfirmRestore({ show: false, item: null, isReport: false, loading: false });
  };

  const handleMarkAsPaid = async (violationId) => {
    const result = await updateViolationStatus(violationId, 'paid');
    if (result.success) {
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
      setShowViewModal(false);
      setViolationToPay(null);
    }
  };

  const handleOpenPayViolation = (violation) => {
    setSelectedViolation(null);
    setShowViewModal(false);
    setViolationToPay(violation);
  };

  const handleSendNotice = async (violation) => {
    const fine = parseFloat(violation.fine || violation.penalty || 0);
    const fineText = fine > 0 ? `Fine: ₱${fine}.` : 'This is a warning notice. No fine has been imposed.';
    const violationType = violation.violationType || 'Violation';
    const title = fine > 0 ? `Violation Notice: ${violationType}` : `Warning Notice: ${violationType}`;

    await sendNotice({
      lot_number: violation.lotNumber,
      block: violation.block,
      title,
      message: `This is a notice regarding your ${fine > 0 ? 'violation' : 'warning'} (Ref: ${violation.referenceNumber || 'N/A'}). Type: ${violationType}. ${fineText} Due date: ${violation.dueDate || 'N/A'}.`,
      send_to_all: false
    });
  };

  const handleReject = async (violation) => {
    const result = await updateViolationStatus(violation.id, 'rejected');
    if (result.success) {
      setCurrentPage(1);
      setRefreshTrigger(prev => prev + 1);
      setShowViewModal(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getPageNumbers = (currentPage, totalPages) => {
    const pages = [];
    const showEllipsis = totalPages > 7;
    if (!showEllipsis) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (currentPage > 3) pages.push('...');
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      if (!pages.includes(i)) pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push('...');
    if (!pages.includes(totalPages)) pages.push(totalPages);
    return pages;
  };

  const startEntry = totalUnifiedCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalUnifiedCount);

  return (
    <div className={`adm-reports-container ${isEmbedded ? 'vr-embedded' : ''}`}>
      {!isEmbedded && (
        <PageHeader
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          }
          title="Violations"
          subtitle="Manage and monitor community policy infractions and reports"
          actions={
            <Button onClick={() => setShowAddModal(true)} icon="plus">Create Violation</Button>
          }
        />
      )}

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search violations by resident name, lot, reference..."
        filters={[
          {
            label: 'Violation Type',
            type: 'select',
            value: filterType,
            onChange: setFilterType,
            options: [
              { label: 'All Violation Types', value: '' },
              ...violationTypes.map(t => ({ label: t, value: t }))
            ]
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
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={clearFilters}
      />

      {/* Toggle View: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar">
        <div className="acc-view-stats">
          Showing <strong>{Math.min(12, totalUnifiedCount)}</strong> of <strong>{totalUnifiedCount}</strong> {activeArchiveMode ? 'archived records' : 'violations'}
        </div>
        <div className="acc-view-mode-btns">
          <button
            type="button"
            className={`acc-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Card Grid View"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            Cards
          </button>
          <button
            type="button"
            className={`acc-view-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Standard Table View"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            Table
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <ViolationsCardGrid
          violations={paginatedViolations}
          loading={isViolationsLoading || isReportsLoading}
          onView={handleViewItem}
          onDelete={handleDeleteItem}
          onRestore={handleRestoreViolation}
          showRestore={activeArchiveMode}
          headerRight={
            <button
              type="button"
              onClick={handleToggleArchive}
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
              title={activeArchiveMode ? "Back to active violations" : "View removed violations"}
            >
              <span>{activeArchiveMode ? "Back" : "Archive"}</span>
            </button>
          }
        />
      ) : (
        <ViolationTable
        violations={paginatedViolations}
        loading={isViolationsLoading || isReportsLoading}
        error={violationsError || reportsError}
        formatDate={formatDate}
        onView={handleViewItem}
        onEdit={handleEditViolation}
        onDelete={handleDeleteItem}
        onRestore={handleRestoreViolation}
        showDelete={true}
        showRestore={activeArchiveMode}
        title={activeArchiveMode ? "Archived Violations" : "Violations & Reports"}
        emptyTitle={activeArchiveMode ? "No Archived Violations" : "No Violations Found"}
        emptyMessage={activeArchiveMode ? "There are no archived violations." : "There are no violations or reports matching your filters."}
        headerRight={
          <button
            type="button"
            onClick={handleToggleArchive}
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
            title={activeArchiveMode ? "Back to active violations" : "View removed violations"}
          >
            <span>{activeArchiveMode ? "Back" : "Archive"}</span>
          </button>
        }
      />

      )}

      {totalUnifiedPages > 1 && (
        <div className="vt-pagination">
          <div className="vt-pagination-info">
            Showing {startEntry} to {endEntry} of {totalUnifiedCount} entries
          </div>
          <div className="vt-pagination-controls">
            <select
              className="vt-pagination-select"
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={12}>12 / page</option>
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
            <div className="vt-pagination-pages">
              {getPageNumbers(currentPage, totalUnifiedPages).map((page, idx) =>
                page === '...' ? (
                  <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                ) : (
                  <button
                    key={page}
                    className={`vt-pagination-page ${currentPage === page ? 'vt-pagination-page-active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                )
              )}
            </div>
            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalUnifiedPages}
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ReviewViolationReportModal
        show={showReviewModal}
        report={selectedReport}
        loading={reviewLoading}
        onClose={() => {
          setShowReviewModal(false);
          setSelectedReport(null);
        }}
        onSubmit={handleReviewSubmit}
      />

      <ViewReportedViolationModal
        show={showViewReportModal}
        report={selectedReport}
        onClose={() => setShowViewReportModal(false)}
      />

      <ViewViolationsModal
        show={showViewModal}
        violation={selectedViolation}
        payment={selectedPayment}
        variant={isAdmin ? 'admin' : 'staff'}
        formatDate={formatDate}
        onClose={() => setShowViewModal(false)}
        onMarkAsPaid={handleMarkAsPaid}
        onOpenPayViolation={handleOpenPayViolation}
        onSendNotice={handleSendNotice}
        onReject={handleReject}
      />

      <PayViolationModal
        show={!!violationToPay}
        violation={violationToPay}
        onClose={() => setViolationToPay(null)}
        onSubmit={(data) => {
          if (data?.success) {
            setCurrentPage(1);
            setRefreshTrigger(prev => prev + 1);
            setViolationToPay(null);
          }
        }}
      />

      <CreateViolationModal
        show={showAddModal}
        formData={formData}
        onInputChange={handleChange}
        onBlockChange={handleBlockChange}
        onLotChange={handleLotChange}
        onSubmit={handleAddSubmit}
        onClose={() => setShowAddModal(false)}
        loading={submitting}
        uniqueBlocks={uniqueBlocks}
        filteredResidents={filteredResidents}
        violationTypes={violationTypes}
        autoPenalty={autoPenalty}
        submitText="Create Violation"
      />

      <ConfirmDialog
        show={confirmDelete.show}
        title={
          activeArchiveMode
            ? (confirmDelete.isReport ? "Permanently Delete Report" : "Permanently Delete Violation")
            : (confirmDelete.isReport ? "Remove Reported Violation" : "Remove Violation")
        }
        message={
          activeArchiveMode
            ? "Are you sure you want to permanently delete this record? This action cannot be undone."
            : (confirmDelete.isReport
                ? `Are you sure you want to remove report ${confirmDelete.item?.referenceNumber || 'VR-' + String(confirmDelete.item?.id).padStart(2, '0')}?`
                : "Are you sure you want to remove this violation? It will be moved to the Archive.")
        }
        confirmText={activeArchiveMode ? "Delete" : "Confirm"}
        confirmVariant={activeArchiveMode ? "danger" : "danger"}
        cancelText="Cancel"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteItem}
        onCancel={() => setConfirmDelete({ show: false, item: null, isReport: false, loading: false })}
      />
      <ConfirmDialog
        show={confirmRestore.show}
        title={confirmRestore.isReport ? "Restore Reported Violation" : "Restore Violation"}
        message={
          confirmRestore.isReport
            ? "Are you sure you want to restore this reported violation to the active list?"
            : "Are you sure you want to restore this violation to the active list?"
        }
        confirmText="Confirm"
        cancelText="Cancel"
        confirmVariant="success"
        loading={confirmRestore.loading}
        onConfirm={confirmRestoreViolation}
        onCancel={() => setConfirmRestore({ show: false, item: null, isReport: false, loading: false })}
      />
    </div>
  );
}

export default Violation;

