import React, { useState, useEffect, useMemo, useCallback } from 'react';

import Button from '../../components/buttons/Button';
import CreateBillModal from '../../components/modals/CreateBillModal';
import BillingTable from '../../components/table/BillingTable';
import SearchFilter from '../../components/shared/SearchFilter';
import ViewBillsModal from '../../components/modals/ViewBillsModal';
import PayCashModal from '../../components/modals/PayCashModal';

import PageHeader from '../../layouts/PageHeader';
import ConfirmDialog from './ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';

const getNextMonthDate = (dateIssued) => {
  if (!dateIssued) return '';
  const [year, month, day] = dateIssued.split('-').map(Number);
  const nextMonth = new Date(year, month, 1);
  const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
  const dueDay = Math.min(day, lastDay);
  const dueDate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), dueDay);
  return `${dueDate.getFullYear()}-${String(dueDate.getMonth() + 1).padStart(2, '0')}-${String(dueDate.getDate()).padStart(2, '0')}`;
};

function BillingPage({ user, role }) {
  const { showToast } = useToast();
  const isAdmin = role === 'admin';

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [bills, setBills] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showPayCashModal, setShowPayCashModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [editingBill, setEditingBill] = useState(null);

  const [billMode, setBillMode] = useState('single');
  const [genPeriod, setGenPeriod] = useState('');
  const [genAmount, setGenAmount] = useState('');
  const [genBillType, setGenBillType] = useState('Monthly Dues');
  const [genDueDate, setGenDueDate] = useState('');
  const [genBlock, setGenBlock] = useState('ALL');
  const [generating, setGenerating] = useState(false);
  const [previewCount, setPreviewCount] = useState(null);
  const [previewExisting, setPreviewExisting] = useState(null);
  const [genReferenceDay, setGenReferenceDay] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState({ show: false, bill: null, loading: false });

  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [duplicateExists, setDuplicateExists] = useState(false);
  const [duplicateBill, setDuplicateBill] = useState(null);

  const [formData, setFormData] = useState(() => {
    const today = new Date().toISOString().split('T')[0];
    return {
      lotNumber: '',
      block: '',
      residentName: '',
      billType: genBillType,
      amount: '',
      dateIssued: today,
      dueDate: getNextMonthDate(today),
      billingPeriod: '',
      status: 'pending',
      cashTendered: '',
      changeAmount: ''
    };
  });
  const [submitting, setSubmitting] = useState(false);

  const billTypes = ['Monthly Dues', 'Water Bill', 'Electricity Bill', 'Maintenance Fee', 'Security Fee', 'Association Fee', 'Utility Fee', 'Other'];

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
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

  const fetchResidents = useCallback(async () => {
    try {
      const response = await fetch('/api/homeowners');
      const data = await response.json();
      setResidents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching homeowners:', error);
    }
  }, []);

  const fetchBills = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', currentPage);
      params.set('limit', itemsPerPage);
      if (filterBlock) params.set('block', filterBlock);
      if (filterLot) params.set('lotNumber', filterLot);
      if (filterType) params.set('type', filterType);
      if (filterStatus) params.set('status', filterStatus);
      if (filterDate) params.set('date', filterDate);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const response = await fetch(`/api/bills?${params.toString()}`, {
        headers: {}
      });
      const data = await response.json();
      const billsArray = Array.isArray(data?.data) ? data.data : [];
      setBills(billsArray);
      setTotalPages(data?.pagination?.totalPages || 1);
      setTotalCount(data?.pagination?.total || 0);
    } catch {
      console.error('Error fetching bills:');
      showToast('error', 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, isAdmin, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery, showToast]);

  useEffect(() => {
    const loadData = async () => {
      await fetchResidents();
      await fetchBills();
    };
    loadData();
  }, [fetchResidents, fetchBills]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterBlock, filterLot, filterType, filterStatus, filterDate]);

  const uniqueBlocks = useMemo(() => [...new Set(residents.map(r => r.block).filter(Boolean))].sort(), [residents]);

  const filteredResidents = formData.block
    ? residents.filter(r => r.block === formData.block)
    : residents;

  const clearFilters = () => {
    setFilterBlock('');
    setFilterLot('');
    setFilterType('');
    setFilterStatus('');
    setFilterDate('');
  };

  const openAddBillModal = () => {
    setBillMode('single');
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const billingPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setEditingBill(null);
    setDuplicateExists(false);
    setDuplicateBill(null);
    setGenBillType('Monthly Dues');
    setGenPeriod('');
    setGenAmount('');
    setGenBlock('ALL');
    setPreviewCount(null);
    setPreviewExisting(null);
    setFormData({
      lotNumber: '',
      block: '',
      residentName: '',
      billType: 'Monthly Dues',
      amount: '',
      dateIssued: today,
      dueDate: getNextMonthDate(today),
      billingPeriod,
      status: 'pending'
    });
    setShowCreateModal(true);
  };

  const openGenerateModal = () => {
    setBillMode('batch');
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const dueDate = nextMonth.toISOString().split('T')[0];
    setGenPeriod(ym);
    setGenAmount('');
    setGenBillType('Monthly Dues');
    setGenDueDate(dueDate);
    setGenBlock('ALL');
    setPreviewCount(null);
    setPreviewExisting(null);
    setGenReferenceDay(now.getDate());
    setEditingBill(null);
    setDuplicateExists(false);
    setDuplicateBill(null);
    setFormData({
      lotNumber: '',
      block: '',
      residentName: '',
      billType: 'Monthly Dues',
      amount: '',
      dateIssued: now.toISOString().split('T')[0],
      dueDate,
      billingPeriod: ym,
      status: 'pending'
    });
    setShowCreateModal(true);
  };

  const closeModal = () => {
    const today = new Date().toISOString().split('T')[0];
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowViewModal(false);
    setSelectedBill(null);
    setEditingBill(null);
    setDuplicateExists(false);
    setDuplicateBill(null);
    setPreviewCount(null);
    setPreviewExisting(null);
    setFormData({
      lotNumber: '',
      block: '',
      residentName: '',
      billType: 'Monthly Dues',
      amount: '',
      dateIssued: today,
      dueDate: getNextMonthDate(today),
      billingPeriod: '',
      status: 'pending',
      cashTendered: '',
      changeAmount: ''
    });
  };

  useEffect(() => {
    if (!showCreateModal || billMode !== 'batch' || !formData.billingPeriod || !formData.amount) {
      setPreviewCount(null);
      setPreviewExisting(null);
      return;
    }
    let cancelled = false;
    const fetchPreview = async () => {
      try {
        const response = await fetch('/api/homeowners?status=active');
        const data = await response.json();
        if (!cancelled) {
          setPreviewCount(Array.isArray(data) ? data.length : 0);

          if (formData.billType && formData.billingPeriod) {
            const dupParams = new URLSearchParams();
            dupParams.set('billType', formData.billType);
            dupParams.set('billingPeriod', formData.billingPeriod);
            const dupResponse = await fetch(`/api/bills/check-duplicate?${dupParams.toString()}`);
            const dupData = await dupResponse.json();
            if (dupResponse.ok && typeof dupData.count === 'number') {
              setPreviewExisting(dupData.count);
            } else {
              setPreviewExisting(0);
            }
          } else {
            setPreviewExisting(0);
          }
        }
      } catch {
        if (!cancelled) {
          setPreviewCount(null);
          setPreviewExisting(null);
        }
      }
    };
    fetchPreview();
    return () => {
      cancelled = true;
    };
  }, [showCreateModal, billMode, formData.billingPeriod, formData.amount, formData.billType]);

  const handleGenerateDues = async () => {
    if (!formData.billingPeriod || !formData.dueDate || !formData.amount) {
      showToast('error', 'Please fill period, amount, and due date');
      return;
    }
    setGenerating(true);
    try {
      const blockParam = 'ALL';
      const idempotencyKey = `dues:${formData.billingPeriod}:${blockParam}:${formData.billType}`;
      const response = await fetch('/api/bills/generate-dues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          billingPeriod: formData.billingPeriod,
          amount: parseFloat(formData.amount),
          dueDate: formData.dueDate,
          billType: formData.billType,
          block: blockParam,
          idempotencyKey
        })
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', data.message || `Generated ${data.generated} bill(s)`);
        if (data.idempotent) {
          showToast('info', `Already generated: ${data.generated} bills exist for this period.`);
        }
        closeModal();
        fetchBills();
      } else {
        showToast('error', data.error || 'Failed to generate dues');
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    } finally {
      setGenerating(false);
    }
  };

  const openEditModal = (bill) => {
    setEditingBill(bill);
    setFormData({
      lotNumber: bill.lotNumber || '',
      block: bill.block || '',
      residentName: bill.residentName || '',
      billType: bill.billType || 'Monthly Dues',
      amount: bill.amount?.toString() || '',
      dateIssued: bill.dateIssued ? bill.dateIssued.split('T')[0] : '',
      dueDate: bill.dueDate?.split('T')[0] || '',
      billingPeriod: bill.billingPeriod || '',
      status: bill.status?.toLowerCase() || 'pending',
      cashTendered: '',
      changeAmount: ''
    });
    setShowEditModal(true);
  };

  const viewBillDetails = (bill) => {
    setSelectedBill(bill);
    setShowViewModal(true);
  };

  const handleBlockChange = (e) => {
    const selectedBlock = e.target.value;
    setFormData(prev => ({
      ...prev,
      block: selectedBlock,
      lotNumber: '',
      residentName: ''
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const nextFormData = { [name]: value };

    if (name === 'dateIssued' && value) {
      nextFormData.dueDate = getNextMonthDate(value);
      const d = new Date(value);
      nextFormData.billingPeriod = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    } else if (name === 'billingPeriod') {
      nextFormData.billingPeriod = value;
    } else if (name === 'cashTendered') {
      const cashValue = parseFloat(value);
      const amountValue = parseFloat(formData.amount || 0);
      if (!isNaN(cashValue) && !isNaN(amountValue) && cashValue >= amountValue) {
        nextFormData.changeAmount = (cashValue - amountValue).toFixed(2);
      } else if (value === '') {
        nextFormData.changeAmount = '';
      }
    }

    setFormData(prev => ({ ...prev, ...nextFormData }));

    if (name === 'lotNumber') {
      const selectedResident = residents.find(r => r.lotNumber === value && r.block === formData.block);
      if (selectedResident) {
        setFormData(prev => ({
          ...prev,
          residentName: selectedResident.fullName || selectedResident.name || ''
        }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    if (billMode === 'batch' && !editingBill) {
      await handleGenerateDues();
      setSubmitting(false);
      return;
    }

    const billData = {
      lotNumber: formData.lotNumber,
      block: formData.block,
      residentName: formData.residentName,
      billType: formData.billType,
      amount: parseFloat(formData.amount),
      dateIssued: formData.dateIssued,
      dueDate: formData.dueDate,
      status: formData.status,
      billingPeriod: formData.billingPeriod,
      cash_tendered: formData.cashTendered ? parseFloat(formData.cashTendered) : undefined,
      change_amount: formData.changeAmount ? parseFloat(formData.changeAmount) : undefined
    };

    try {
      const url = editingBill ? `/api/bills/${editingBill.id}` : '/api/bills';
      const method = editingBill ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...billData,
          billingPeriod: formData.billingPeriod
        })
      });

      const result = await response.json();

      if (response.ok) {
        showToast(editingBill ? 'updated' : 'success', editingBill ? 'Bill updated successfully!' : 'Bill created successfully!');
        setTimeout(() => {
          closeModal();
          fetchBills();
        }, 1500);
      } else {
        showToast('error', result.error || 'Failed to save bill');
      }
    } catch (error) {
      console.error('Error saving bill:', error);
      showToast('error', 'Failed to save bill');
    } finally {
      setSubmitting(false);
    }
  };

  const openPayCashModal = (bill) => {
    setSelectedBill(bill);
    setShowViewModal(false);
    setShowPayCashModal(true);
  };

  const handleConfirmCashPayment = async (bill, cashTendered, changeAmount) => {
    try {
      const response = await fetch(`/api/bills/${bill.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'paid', cash_tendered: cashTendered, change_amount: changeAmount })
      });

      if (response.ok) {
        fetchBills();
        showToast('success', 'Cash payment confirmed and recorded successfully!');
        setShowPayCashModal(false);
      } else {
        const data = await response.json();
        showToast('error', data.error || 'Failed to process cash payment');
      }
    } catch (error) {
      console.error('Error recording cash payment:', error);
      showToast('error', 'An error occurred while processing the payment.');
    }
  };

  const handleSendNotice = async (bill) => {
    try {
      const response = await fetch('/api/notifications/send-notice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lot_number: bill.lotNumber,
          block: bill.block,
          title: `Bill Notice: ${bill.billType || 'Bill'}`,
          message: `This is a notice regarding your ${bill.billType || 'bill'} (Ref: ${bill.billReference || 'N/A'}) dated ${bill.dueDate || 'N/A'}. Amount: ₱${bill.amount || 0}.`,
          send_to_all: false
        })
      });

      if (response.ok) {
        showToast('success', 'Notice sent to homeowner successfully!');
      } else {
        const data = await response.json();
        showToast('error', data.error || 'Failed to send notice');
      }
    } catch (error) {
      console.error('Error sending notice:', error);
      showToast('error', 'Failed to send notice');
    }
  };

  const handleDeleteBill = async (bill) => {
    setConfirmDelete({ show: true, bill, loading: false });
  };

  const confirmDeleteBill = async () => {
    if (!confirmDelete.bill) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    try {
      const response = await fetch(`/api/bills/${confirmDelete.bill.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('deleted', data.message || 'Bill deleted successfully!');
        fetchBills();
      } else {
        showToast('error', data.error || 'Failed to delete bill');
      }
    } catch {
      showToast('error', 'Cannot connect to server');
    } finally {
      setConfirmDelete({ show: false, bill: null, loading: false });
    }
  };

  return (
    <div className="adm-reports-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          infoNotice={{ label: 'Billing Notice', text: 'Generate and review monthly association dues before publishing them to homeowner accounts.' }}>
            <rect x="2" y="3" width="20" height="18" rx="2" />
            <line x1="2" y1="9" x2="22" y2="9" />
            <line x1="9" y1="21" x2="9" y2="9" />
          </svg>
        }
        title="Billing"
        subtitle="Manage resident bills, payments, and financial records"
        actions={
          <>
            <Button onClick={openAddBillModal} icon="plus">Create Bill</Button>
            {(isAdmin || role === 'staff') && (
                <Button onClick={openGenerateModal} icon="plus" style={{ marginLeft: 8 }}>
                  Generate Monthly Dues
                </Button>
              )}
          </>
        }
      />

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search bills..."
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
          options: billTypes
        },
        {
          type: 'select',
          label: 'Status',
          value: filterStatus,
          onChange: setFilterStatus,
          options: [
            { value: '', label: 'All Statuses' },
            { value: 'pending', label: 'Pending' },
            { value: 'paid', label: 'Paid' },
            { value: 'overdue', label: 'Overdue' },
            { value: 'unpaid', label: 'Unpaid' }
          ]
        },
        {
          type: 'date',
          label: 'Date',
          value: filterDate,
          onChange: setFilterDate
        }
      ]}
        onClear={clearFilters}
      />
      <BillingTable
        bills={bills}
        loading={loading}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onView={viewBillDetails}
        onEdit={openEditModal}
        onDelete={handleDeleteBill}
        showDelete
        title="Bills"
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

      <ViewBillsModal
        show={showViewModal}
        bill={selectedBill}
        payment={selectedPayment}
        variant={isAdmin ? 'admin' : 'staff'}
        formatDate={formatDate}
        onClose={closeModal}
        onMarkAsPaid={openPayCashModal}
        onSendNotice={handleSendNotice}
      />

            <CreateBillModal
        show={showCreateModal || showEditModal}
        formData={formData}
        onInputChange={handleInputChange}
        onBlockChange={handleBlockChange}
        onSubmit={handleSubmit}
        onClose={closeModal}
        loading={submitting}
        uniqueBlocks={uniqueBlocks}
        filteredResidents={filteredResidents}
        billTypes={billTypes}
        editingBill={editingBill}
        submitText={editingBill ? 'Update' : (billMode === 'batch' ? 'Generate' : 'Create')}
        mode={billMode}
        checkingDuplicate={checkingDuplicate}
        duplicateExists={duplicateExists}
        duplicateBill={duplicateBill}
      />
      <ConfirmDialog
        show={confirmDelete.show}
        title="Delete Bill"
        message={`Are you sure you want to delete this bill? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteBill}
        onCancel={() => setConfirmDelete({ show: false, bill: null, loading: false })}
      />

      <PayCashModal
        show={showPayCashModal}
        bill={selectedBill}
        onClose={() => setShowPayCashModal(false)}
        onSubmit={handleConfirmCashPayment}
      />
    </div>
  );
}

export default BillingPage;



