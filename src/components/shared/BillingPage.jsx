import React, { useState, useEffect, useMemo, useCallback } from 'react';

import Button from '../../components/buttons/Button';
import CreateBillModal from '../../components/modals/CreateBillModal';
import GenerateBillsModal from '../../components/modals/GenerateBillsModal';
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

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showPayCashModal, setShowPayCashModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [editingBill, setEditingBill] = useState(null);

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [genPeriod, setGenPeriod] = useState('');
  const [genAmount, setGenAmount] = useState('');
  const [genBillType, setGenBillType] = useState('Monthly Dues');
  const [genDueDate, setGenDueDate] = useState('');
  const [genBlock, setGenBlock] = useState('ALL');
  const [generating, setGenerating] = useState(false);
  const [previewCount, setPreviewCount] = useState(null);
  const [genReferenceDay, setGenReferenceDay] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState({ show: false, bill: null, loading: false });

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

  const closeModal = () => {
    const today = new Date().toISOString().split('T')[0];
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowViewModal(false);
    setSelectedBill(null);
    setEditingBill(null);
    setFormData({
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
    });
  };

  const openAddBillModal = () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const billingPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setEditingBill(null);
    setFormData({
      lotNumber: '',
      block: '',
      residentName: '',
      billType: genBillType,
      amount: '',
      dateIssued: today,
      dueDate: getNextMonthDate(today),
      billingPeriod,
      status: 'pending'
    });
    setShowCreateModal(true);
  };

  const openGenerateModal = () => {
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
    setGenReferenceDay(now.getDate());
    setShowGenerateModal(true);
  };

  const closeGenerateModal = () => {
    setShowGenerateModal(false);
    setPreviewCount(null);
  };

  useEffect(() => {
    if (!showGenerateModal || !genPeriod) {
      return;
    }
    const [year, month] = genPeriod.split('-').map(Number);
    const referenceDay = genReferenceDay || new Date().getDate();
    const lastDay = new Date(year, month, 0).getDate();
    const day = Math.min(referenceDay, lastDay);
    const dueDate = new Date(year, month, day);
    setGenDueDate(`${dueDate.getFullYear()}-${String(dueDate.getMonth() + 1).padStart(2, '0')}-${String(dueDate.getDate()).padStart(2, '0')}`);
  }, [showGenerateModal, genPeriod, genReferenceDay]);

  useEffect(() => {
    if (!showGenerateModal || !genPeriod || !genAmount) {
      setPreviewCount(null);
      return;
    }
    let cancelled = false;
    const fetchPreview = async () => {
      try {
        const params = new URLSearchParams();
        params.set('status', 'active');
        if (genBlock && genBlock !== 'ALL') {
          params.set('block', genBlock);
        }
        const response = await fetch(`/api/homeowners?${params.toString()}`);
        const data = await response.json();
        if (!cancelled) {
          setPreviewCount(Array.isArray(data) ? data.length : 0);
        }
      } catch {
        if (!cancelled) {
          setPreviewCount(null);
        }
      }
    };
    fetchPreview();
    return () => {
      cancelled = true;
    };
  }, [showGenerateModal, genPeriod, genAmount, genBlock]);

  const handleGenerateDues = async () => {
    if (!genPeriod || !genDueDate || !genAmount) {
      showToast('error', 'Please fill period, amount, and due date');
      return;
    }
    setGenerating(true);
    try {
      const blockParam = genBlock && genBlock !== 'ALL' ? genBlock : 'ALL';
      const idempotencyKey = `dues:${genPeriod}:${blockParam}:${genBillType}`;
      const response = await fetch('/api/bills/generate-dues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          billingPeriod: genPeriod,
          amount: parseFloat(genAmount),
          dueDate: genDueDate,
          billType: genBillType,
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
        closeGenerateModal();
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
        <div className="billing-pagination">
          <button className="pagination-btn" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="11 17 6 12 11 7" />
              <polyline points="18 17 13 12 18 7" />
            </svg>
          </button>
          <button className="pagination-btn" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div className="pagination-info">
            Page {currentPage} of {totalPages}
          </div>

          <button className="pagination-btn" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <button className="pagination-btn" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="13 17 18 12 13 7" />
              <polyline points="6 17 11 12 6 7" />
            </svg>
          </button>

          <select
            className="items-per-page"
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
        submitText={editingBill ? 'Update' : 'Create'}
      />

      {showGenerateModal && (
        <GenerateBillsModal
          show={showGenerateModal}
          onClose={closeGenerateModal}
          onSubmit={handleGenerateDues}
          loading={generating}
          genPeriod={genPeriod}
          setGenPeriod={setGenPeriod}
          genAmount={genAmount}
          setGenAmount={setGenAmount}
          genDueDate={genDueDate}
          setGenDueDate={setGenDueDate}
          genBlock={genBlock}
          setGenBlock={setGenBlock}
          genBillType={genBillType}
          setGenBillType={setGenBillType}
          billTypes={billTypes}
          uniqueBlocks={uniqueBlocks}
          previewCount={previewCount}
        />
      )}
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



