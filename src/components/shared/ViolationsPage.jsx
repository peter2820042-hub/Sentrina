import React, { useState, useEffect, useMemo } from 'react';

import Button from '../../components/buttons/Button';
import './Violations.css';
import ChangeViolationsModal from '../../components/modals/ChangeViolationsModal';
import CreateViolationModal from '../../components/modals/CreateViolationModal';
import ViolationTable from '../../components/table/ViolationTable';
import SearchFilter from '../../components/shared/SearchFilter';
import ViewViolationsModal from '../../components/modals/ViewViolationsModal';
import PageHeader from '../../layouts/PageHeader';
import ConfirmDialog from './ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';

const violationTypes = ['Illegal Parking', 'Waste Disposal', 'Pet Violation', 'Noise after hours'];

function ViolationsPage({ role, isEmbedded = false }) {
  const { showToast } = useToast();
  const isAdmin = role === 'admin';
  const isStaff = role === 'staff';

  const [violations, setViolations] = useState([]);
  const [residents, setResidents] = useState([]);
  const [filteredResidents, setFilteredResidents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [showViewModal, setShowViewModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState({ show: false, violation: null, loading: false });

  const [formData, setFormData] = useState({
    lotNumber: '',
    block: '',
    residentName: '',
    violationType: '',
    description: '',
    status: 'pending_warning',
    dateIssued: new Date().toISOString().split('T')[0],
    dueDate: new Date().toISOString().split('T')[0],
    penalty: ''
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleOpenCreateModal = () => setShowAddModal(true);
    window.addEventListener('open-create-violation', handleOpenCreateModal);
    return () => window.removeEventListener('open-create-violation', handleOpenCreateModal);
  }, []);

  useEffect(() => {
    const fetchResidents = async () => {
      try {
        const residentsRes = await fetch('/api/homeowners');
        if (!residentsRes.ok) throw new Error('Failed to fetch homeowners');
        const residentsData = await residentsRes.json();
        const residentsArray = Array.isArray(residentsData) ? residentsData : (residentsData.homeowners || []);
        setResidents(residentsArray);
        setFilteredResidents(residentsArray);
      } catch (err) {
        console.error('Error fetching homeowners:', err);
      }
    };

    const fetchViolations = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set('page', currentPage);
        params.set('limit', itemsPerPage);
        if (!isAdmin && !isStaff) params.set('status', 'pending');
        if (filterBlock) params.set('block', filterBlock);
        if (filterLot) params.set('lotNumber', filterLot);
        if (filterType) params.set('type', filterType);
        if (filterDate) params.set('date', filterDate);
        if (searchQuery.trim()) params.set('q', searchQuery.trim());

        const response = await fetch(`/api/violations?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch violations');
        const data = await response.json();
        const violationsArray = Array.isArray(data?.data) ? data.data : [];
        setViolations(violationsArray);
        setTotalPages(data?.pagination?.totalPages || 1);
        setTotalCount(data?.pagination?.total || 0);
      } catch (err) {
        console.error('Error fetching violations:', err);
        setError('Failed to load data. Please check if the server is running.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchResidents();
    fetchViolations();
  }, [isAdmin, isStaff, currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterDate, searchQuery, refreshTrigger]);

  const autoPenalty = useMemo(() => {
    if (!formData.block || !formData.lotNumber) return null;
    const count = violations.filter(v =>
      String(v.block) === String(formData.block) &&
      String(v.lotNumber) === String(formData.lotNumber)
    ).length;
    if (count === 0) return 'Warning';
    if (count === 1) return '₱500';
    return '₱1000';
  }, [formData.block, formData.lotNumber, violations]);

  const uniqueBlocks = useMemo(() => [...new Set(residents.map(r => r.block).filter(Boolean))].sort(), [residents]);

  const clearFilters = () => {
    setFilterBlock('');
    setFilterLot('');
    setFilterType('');
    setFilterDate('');
    setCurrentPage(1);
        setRefreshTrigger(prev => prev + 1);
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
    setSubmitting(true);

    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');

    const existingCount = violations.filter(v =>
      String(v.block) === String(formData.block) &&
      String(v.lotNumber) === String(formData.lotNumber)
    ).length;

    const autoPenalty = existingCount === 0 ? 0 : existingCount === 1 ? 500 : 1000;

    try {
      const response = await fetch('/api/violations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...formData, penalty: autoPenalty })
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', 'Violation added successfully!');
        setFormData({
          lotNumber: '',
          block: '',
          residentName: '',
          violationType: '',
          description: '',
          status: 'pending',
          dateIssued: new Date().toISOString().split('T')[0],
          dueDate: new Date().toISOString().split('T')[0],
          penalty: ''
        });
        setCurrentPage(1);
        setRefreshTrigger(prev => prev + 1);
        setTimeout(() => {
          setShowAddModal(false);
        }, 1500);
      } else {
        showToast('error', data.error || 'Failed to add violation');
      }
    } catch {
      showToast('error', 'Cannot connect to server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewViolation = (violation) => {
    setSelectedViolation(violation);
    setShowViewModal(true);
  };

  const handleEditViolation = (violation) => {
    setSelectedViolation(violation);
    setFormData({
      lotNumber: violation.lotNumber || '',
      block: violation.block || '',
      residentName: violation.residentName || '',
      violationType: violation.violationType || '',
      description: violation.description || '',
      status: violation.status || 'pending_warning',
      dateIssued: violation.dateIssued ? violation.dateIssued.split('T')[0] : new Date().toISOString().split('T')[0],
      dueDate: violation.dueDate ? violation.dueDate.split('T')[0] : new Date().toISOString().split('T')[0],
      penalty: violation.penalty || violation.fine || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');

    try {
      const response = await fetch(`/api/violations/${selectedViolation.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        showToast('updated', 'Violation updated successfully!');
        setCurrentPage(1);
        setRefreshTrigger(prev => prev + 1);
        setTimeout(() => {
          setShowEditModal(false);
        }, 1500);
      } else {
        showToast('error', data.error || 'Failed to update violation');
      }
    } catch {
      showToast('error', 'Cannot connect to server');
    } finally {
      setSubmitting(false);
    }
  };

    const handleDeleteViolation = (violation) => {
    if (!violation?.id) return;
    setConfirmDelete({ show: true, violation, loading: false });
  };

  const confirmDeleteViolation = async () => {
    if (!confirmDelete.violation) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');

    try {
      const response = await fetch(`/api/violations/${confirmDelete.violation.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (response.ok) {
        showToast('deleted', 'Violation deleted successfully!');
        setCurrentPage(1);
        setRefreshTrigger(prev => prev + 1);
      } else {
        showToast('error', 'Failed to delete violation');
      }
    } catch {
      showToast('error', 'Cannot connect to server');
    } finally {
      setConfirmDelete({ show: false, violation: null, loading: false });
    }
  };

  const handleMarkAsPaid = async (violationId) => {
    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');

    try {
      const response = await fetch(`/api/violations/${violationId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'paid' })
      });

      if (response.ok) {
        showToast('success', 'Violation marked as paid!');
        setCurrentPage(1);
        setRefreshTrigger(prev => prev + 1);
        setShowViewModal(false);
      }
    } catch (err) {
      console.error('Error marking as paid:', err);
    }
  };

  const handleSendNotice = async (violation) => {
    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');
    const fine = parseFloat(violation.fine || violation.penalty || 0);
    const fineText = fine > 0 ? `Fine: ₱${fine}.` : 'This is a warning notice. No fine has been imposed.';
    const violationType = violation.violationType || 'Violation';
    const title = fine > 0 ? `Violation Notice: ${violationType}` : `Warning Notice: ${violationType}`;

    try {
      const response = await fetch('/api/send-notice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lot_number: violation.lotNumber,
          block: violation.block,
          title,
          message: `This is a notice regarding your ${fine > 0 ? 'violation' : 'warning'} (Ref: ${violation.referenceNumber || 'N/A'}). Type: ${violationType}. ${fineText} Due date: ${violation.dueDate || 'N/A'}.`,
          send_to_all: false
        })
      });

      if (response.ok) {
        showToast('success', 'Notice sent to homeowner successfully!');
      } else {
        const data = await response.json();
        showToast('error', data.error || 'Failed to send notice');
      }
    } catch (err) {
      console.error('Error sending notice:', err);
      showToast('error', 'Failed to send notice');
    }
  };

  const handleReject = async (violation) => {
    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');

    try {
      const response = await fetch(`/api/violations/${violation.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected' })
      });

      if (response.ok) {
        showToast('success', 'Violation marked as rejected!');
        setCurrentPage(1);
        setRefreshTrigger(prev => prev + 1);
        setShowViewModal(false);
      }
    } catch (err) {
      console.error('Error rejecting violation:', err);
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

  const startEntry = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalCount);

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
          subtitle="Manage and monitor community policy infractions"
          actions={
            <Button onClick={() => setShowAddModal(true)} icon="plus">Create Violation</Button>
          }
        />
      )}

      {/* In embedded mode, the Create Violation button is hoisted to the Dashboard PageHeader */}

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search violations..."
        filters={[
          {
            type: 'select',
            label: 'Block',
            value: filterBlock,
            onChange: setFilterBlock,
            options: [...new Set(residents.map(r => r.block).filter(Boolean))].sort()
          },
          {
            type: 'select',
            label: 'Lot',
            value: filterLot,
            onChange: setFilterLot,
            options: filterBlock
              ? [...new Set(residents.filter(r => r.block === filterBlock).map(r => r.lotNumber).filter(Boolean))].sort()
              : [],
            disabled: !filterBlock
          },
          {
            type: 'select',
            label: 'Type',
            value: filterType,
            onChange: setFilterType,
            options: violationTypes
          },
          {
            type: 'date',
            label: 'Date Issued',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={clearFilters}
      />
      <ViolationTable
        violations={violations}
        isLoading={isLoading}
        error={error}
        formatDate={formatDate}
        onView={handleViewViolation}
        onEdit={handleEditViolation}
        onDelete={handleDeleteViolation}
        showDelete
        title="Violations"
        emptyTitle="No Reports Found"
        emptyMessage="There are no violation reports matching your filters."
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
            <div className="vt-pagination-pages">
              {getPageNumbers(currentPage, totalPages).map((page, idx) =>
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
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ViewViolationsModal
        show={showViewModal}
        violation={selectedViolation}
        payment={selectedPayment}
        variant={isAdmin ? 'admin' : 'staff'}
        formatDate={formatDate}
        onClose={() => setShowViewModal(false)}
        onMarkAsPaid={handleMarkAsPaid}
        onSendNotice={handleSendNotice}
        onReject={handleReject}
      />

      <ChangeViolationsModal
        show={showEditModal}
        formData={formData}
        submitting={submitting}
        uniqueBlocks={uniqueBlocks}
        filteredResidents={filteredResidents}
        violationTypes={violationTypes}
        editingViolation={selectedViolation}
        onChange={handleChange}
        onBlockChange={handleBlockChange}
        onLotChange={handleLotChange}
        onSubmit={handleUpdateSubmit}
        onClose={() => setShowEditModal(false)}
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
        title="Delete Violation"
        message={`Are you sure you want to delete this violation? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteViolation}
        onCancel={() => setConfirmDelete({ show: false, violation: null, loading: false })}
      />
    </div>
  );
}

export default ViolationsPage;
