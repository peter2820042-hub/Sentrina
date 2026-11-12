import React, { useState, useEffect, useMemo } from 'react';

import Button, { ViewModeToggle } from '../../components/buttons/Button';
import './Violations.css';
import CreateViolationModal from '../../components/modals/CreateViolationModal';
import ViolationTable from '../../components/table/ViolationTable';
import SearchFilter from '../../components/shared/SearchFilter';
import ViewViolationsModal from '../../components/modals/ViewViolationsModal';
import PayViolationModal from '../../components/modals/PayViolationModal';
import PageHeader from '../../layouts/PageHeader';
import ConfirmDialog from './ConfirmDialog';
import ReviewViolationReportModal from '../modals/ReviewViolationReportModal';
import ViewReportedViolationModal from '../modals/ViewReportedViolationModal';
import { ViolationsCardGrid } from '../cards/OperationsCards';
import '../cards/AccountsCards.css';
import { RESIDENTIAL_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';
import { getRegisteredBlocks, getRegisteredResidents, getRegisteredResidentsForBlock, getResidentLot } from '../../utils/registeredResidences';

import { useViolations } from '../../hooks/useViolations';
import { useViolationReports } from '../../hooks/useViolationReports';
import { useToast } from '../../contexts/ToastContext';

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
  const { showToast } = useToast();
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

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('citations'); // 'citations' | 'reports'
  const [viewMode, setViewMode] = useState('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterRecordStatus, setFilterRecordStatus] = useState('');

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
    dueDate: new Date().toISOString().split('T')[0], penalty: '0', offenseCount: 1, image: null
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
      await fetchResidents();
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

    // Select based on activeTab
    let currentList = activeTab === 'reports' ? formattedReports : formattedViolations;

    // Apply record status filter if any
    if (filterRecordStatus) {
      if (filterRecordStatus === 'pending') {
        currentList = currentList.filter(item => (item.status || '').toLowerCase() === 'pending');
      } else if (filterRecordStatus === 'appeals') {
        currentList = currentList.filter(item => item.status === 'under_appeal' || item.appealStatus === 'pending');
      } else if (filterRecordStatus === 'warning') {
        currentList = currentList.filter(item => item.status === 'warning');
      } else if (filterRecordStatus === 'unpaid') {
        currentList = currentList.filter(item => item.status === 'unpaid');
      } else if (filterRecordStatus === 'paid') {
        currentList = currentList.filter(item => item.status === 'paid' || item.status === 'resolved');
      } else if (filterRecordStatus === 'approved') {
        currentList = currentList.filter(item => (item.status || '').toLowerCase() === 'approved');
      } else if (filterRecordStatus === 'rejected') {
        currentList = currentList.filter(item => (item.status || '').toLowerCase() === 'rejected');
      }
    }

    return currentList.sort((a, b) => {
      const dateA = new Date(a.dateIssued || a.incidentDate || 0).getTime();
      const dateB = new Date(b.dateIssued || b.incidentDate || 0).getTime();
      return dateB - dateA;
    });
  }, [violations, reports, activeTab, filterRecordStatus]);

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

  const registeredBlocks = useMemo(() => getRegisteredBlocks(residents), [residents]);
  const uniqueBlocks = useMemo(() => RESIDENTIAL_BLOCKS.map((block) => block.block), []);
  const modalBlocks = showEditModal ? uniqueBlocks : registeredBlocks;
  const filteredResidents = showEditModal
    ? residents.filter((resident) => String(resident.block || '').trim() === String(formData.block || '').trim())
    : getRegisteredResidentsForBlock(residents, formData.block);

  const lotsForSelectedFilterBlock = useMemo(() => {
    if (!filterBlock) return [];
    return getLotsForBlock(filterBlock);
  }, [filterBlock]);

  // Executive Violation Analytics KPIs
  const violationMetrics = useMemo(() => {
    const pendingReportsCount = (reports || []).filter(r => (r.status || '').toLowerCase() === 'pending').length;
    const activeAppealsCount = (violations || []).filter(v => (v.status || '').toLowerCase() === 'under_appeal' || v.appealStatus === 'pending').length;
    const warningsCount = (violations || []).filter(v => (v.status || '').toLowerCase() === 'warning').length;
    const unpaidCount = (violations || []).filter(v => (v.status || '').toLowerCase() === 'unpaid').length;
    const collectedFines = (violations || [])
      .filter(v => (v.status || '').toLowerCase() === 'paid')
      .reduce((sum, v) => sum + (parseFloat(v.penalty || v.fine || 0)), 0);

    return {
      pendingReports: pendingReportsCount,
      activeAppeals: activeAppealsCount,
      warningsCount,
      unpaidCount,
      collectedFines
    };
  }, [violations, reports]);

  const clearFilters = () => {
    setFilterBlock(''); setFilterLot(''); setFilterType(''); setFilterDate(''); setFilterRecordStatus('');
    setCurrentPage(1); setRefreshTrigger(prev => prev + 1);
  };

  const handleBlockChange = (e) => {
    const selectedBlock = String(e.target.value).trim();
    setFormData(prev => ({ ...prev, block: selectedBlock, lotNumber: '', residentName: '' }));
  };

  const handleLotChange = (e) => {
    const selectedLot = String(e.target.value).trim();
    const { block } = formData;
    const resident = (showEditModal ? residents : getRegisteredResidents(residents)).find(
      (r) => String(r.block || '').trim() === String(block || '').trim() && getResidentLot(r) === selectedLot
    );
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
      showToast('error', 'Please attach photo evidence / proof');
      return;
    }
    if (!formData.description || !formData.description.trim()) {
      showToast('error', 'Description is required');
      return;
    }
    setSubmitting(true);
    const manualPenaltyNum = formData.penalty !== '' && formData.penalty !== null && formData.penalty !== undefined
      ? parseFloat(formData.penalty)
      : 0;
    const initialStatus = manualPenaltyNum === 0 ? 'warning' : 'unpaid';

    const result = await saveViolation({
      ...formData,
      penalty: manualPenaltyNum,
      offenseCount: formData.offenseCount || 1,
      status: initialStatus
    });
    if (result.success) {
      setFormData({
        lotNumber: '', block: '', residentName: '', violationType: '', description: '',
        status: 'warning', dateIssued: new Date().toISOString().split('T')[0],
        dueDate: new Date().toISOString().split('T')[0], penalty: '0', offenseCount: 1, image: null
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

  const handleReviewSubmit = async (reportId, action, reviewNotes, penalty, offenseTier) => {
    setReviewLoading(true);
    const result = await reviewReport(reportId, action, reviewNotes, penalty, offenseTier);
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
      {/* Module 3: Executive Violation Governance KPI Banner */}
      <div className="mobile-kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px',
        marginBottom: '16px'
      }}>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pending Citizen Reports</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: violationMetrics.pendingReports > 0 ? '#d97706' : '#1e293b', marginTop: '4px' }}>
            {violationMetrics.pendingReports}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Awaiting patrol verification</span>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active Appeals &amp; Summons</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: violationMetrics.activeAppeals > 0 ? '#dc2626' : '#1e293b', marginTop: '4px' }}>
            {violationMetrics.activeAppeals}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Under 3-day board hearing review</span>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Citations &amp; Warnings</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>
            {violationMetrics.unpaidCount} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#64748b' }}>({violationMetrics.warningsCount} warnings)</span>
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Active notices outstanding</span>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Fines Collected</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
            ₱{violationMetrics.collectedFines.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Paid citations &amp; settlements</span>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="account-tabs-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button
            active={activeTab === 'citations'}
            variant={activeTab === 'citations' ? 'primary' : 'secondary'}
            count={(violations || []).length}
            onClick={() => {
              setActiveTab('citations');
              setFilterRecordStatus('');
              setCurrentPage(1);
            }}
          >
            Official Citations
          </Button>
          <Button
            active={activeTab === 'reports'}
            variant={activeTab === 'reports' ? 'primary' : 'secondary'}
            count={(reports || []).length}
            alert={violationMetrics.pendingReports > 0}
            onClick={() => {
              setActiveTab('reports');
              setFilterRecordStatus('');
              setCurrentPage(1);
            }}
          >
            Reported Violations
          </Button>
        </div>

        <ViewModeToggle
          className="violation-header-view-toggle"
          style={{ flex: 1, marginBottom: 0 }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showArchive={false}
          rightActions={!isEmbedded && (
            <Button onClick={() => setShowAddModal(true)}>Create Violation</Button>
          )}
        />
      </div>

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          activeTab === 'reports'
            ? 'Search reported violations by resident name, lot, reference...'
            : 'Search violations by resident name, lot, reference...'
        }
        filters={[
          {
            label: activeTab === 'reports' ? 'Report Status' : 'Citation Status',
            type: 'select',
            value: filterRecordStatus,
            onChange: setFilterRecordStatus,
            options: activeTab === 'reports'
              ? [
                  { label: 'All Report Statuses', value: '' },
                  { label: 'Pending Verification', value: 'pending' },
                  { label: 'Approved / Actioned', value: 'approved' },
                  { label: 'Dismissed / Rejected', value: 'rejected' }
                ]
              : [
                  { label: 'All Citations & Statuses', value: '' },
                  { label: 'Warnings Only', value: 'warning' },
                  { label: 'Under Appeal / Summons', value: 'appeals' },
                  { label: 'Unpaid Citations', value: 'unpaid' },
                  { label: 'Paid / Resolved', value: 'paid' }
                ]
          },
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
            onChange: (val) => {
              setFilterBlock(val);
              setFilterLot('');
            },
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
            disabled: !filterBlock,
            options: [
              { label: 'All Lots', value: '' },
              ...lotsForSelectedFilterBlock.map(lot => ({ label: `Lot ${lot}`, value: String(lot) }))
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

{viewMode === 'grid' ? (
        <ViolationsCardGrid
          violations={paginatedViolations}
          loading={isViolationsLoading || isReportsLoading}
          onView={handleViewItem}
          onDelete={handleDeleteItem}
          onRestore={handleRestoreViolation}
          showRestore={activeArchiveMode}
          title={
            activeArchiveMode
              ? (activeTab === 'reports' ? "Archived Citizen Reports" : "Archived Citations")
              : (activeTab === 'reports' ? "Citizen Reported Violations" : "Official Citations & Warnings")
          }
          emptyTitle={
            activeArchiveMode
              ? (activeTab === 'reports' ? "No Archived Reports" : "No Archived Citations")
              : (activeTab === 'reports' ? "No Reported Violations" : "No Violations Found")
          }
          emptyMessage={
            activeArchiveMode
              ? (activeTab === 'reports' ? "There are no archived reports." : "There are no archived citations.")
              : (activeTab === 'reports' ? "There are no homeowner reported violations matching your filters." : "There are no violations or citations matching your filters.")
          }
          headerRight={
            <Button
              size="sm"
              active={activeArchiveMode}
              variant={activeArchiveMode ? 'primary' : 'secondary'}
              onClick={handleToggleArchive}
            >
              {activeArchiveMode ? 'Back' : 'Archive'}
            </Button>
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
        title={
          activeArchiveMode
            ? (activeTab === 'reports' ? "Archived Citizen Reports" : "Archived Citations")
            : (activeTab === 'reports' ? "Citizen Reported Violations" : "Official Citations & Warnings")
        }
        emptyTitle={
          activeArchiveMode
            ? (activeTab === 'reports' ? "No Archived Reports" : "No Archived Citations")
            : (activeTab === 'reports' ? "No Reported Violations" : "No Violations Found")
        }
        emptyMessage={
          activeArchiveMode
            ? (activeTab === 'reports' ? "There are no archived reports." : "There are no archived citations.")
            : (activeTab === 'reports' ? "There are no homeowner reported violations matching your filters." : "There are no violations or citations matching your filters.")
        }
        headerRight={
          <Button
            size="sm"
            active={activeArchiveMode}
            variant={activeArchiveMode ? 'primary' : 'secondary'}
            onClick={handleToggleArchive}
          >
            {activeArchiveMode ? 'Back' : 'Archive'}
          </Button>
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
              <option value={20}>20 / page</option>
              <option value={40}>40 / page</option>
              <option value={60}>60 / page</option>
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
        violationsHistory={violations}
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
        onRefresh={() => {
          setRefreshTrigger(prev => prev + 1);
        }}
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
        show={showAddModal || showEditModal}
        formData={formData}
        onInputChange={handleChange}
        onBlockChange={handleBlockChange}
        onLotChange={handleLotChange}
        onSubmit={showEditModal ? handleUpdateSubmit : handleAddSubmit}
        onClose={() => {
          setShowAddModal(false);
          setShowEditModal(false);
          setSelectedViolation(null);
        }}
        loading={submitting}
        uniqueBlocks={modalBlocks}
        filteredResidents={filteredResidents}
        violationTypes={violationTypes}
        editingViolation={showEditModal ? selectedViolation : null}
        violationsHistory={violations}
        submitText={showEditModal ? "Save Changes" : "Create"}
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
