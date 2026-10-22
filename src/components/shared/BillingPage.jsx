import React, { useState, useEffect, useMemo } from 'react';

import Button from '../../components/buttons/Button';
import NotifyUnpaidButton from '../buttons/NotifyUnpaidButton';
import { CreateBillModal } from '../../components/modals/UnifiedCreateModal';
import BillingTable from '../../components/table/BillingTable';
import SearchFilter from '../../components/shared/SearchFilter';
import { ViewBillsModal } from '../../components/modals/UnifiedViewModal';
import { ViewPaymentModal } from '../../components/modals/UnifiedViewModal';
import PayBillModal from '../../components/modals/PayBillModal';
import AdvancePaymentModal from '../../components/modals/AdvancePaymentModal';
import { BillsCardGrid } from '../cards/OperationsCards';
import { BillingIcon } from '../../assets/Icons';
import '../cards/AccountsCards.css';

import PageHeader from '../../layouts/PageHeader';
import KpiCards from '../dashboard/KpiCards';
import ConfirmDialog from './ConfirmDialog';

import { useBilling } from '../../hooks/useBilling';

const getEndOfMonthDate = (baseDate = new Date()) => {
  const d = typeof baseDate === 'string' ? new Date(baseDate) : baseDate;
  const year = d.getFullYear();
  const month = d.getMonth();
  // Setting day to 0 of the following month gets the last day of the current month
  const lastDay = new Date(year, month + 1, 0).getDate();
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
};

const getNextMonthDate = (dateIssued) => {
  if (!dateIssued) return '';
  return getEndOfMonthDate(dateIssued);
};

function BillingPage({ user, role }) {
  const isAdmin = role === 'admin';

  const {
    bills,
    residents,
    loading,
    totalPages,
    totalCount,
    fetchResidents,
    fetchBills,
    saveBill,
    deleteBill,
    restoreBill,
    generateDues,
    payCash,
    sendNotice,
    error
  } = useBilling();

  const [activeTab, setActiveTab] = useState('bills');
  const [viewMode, setViewMode] = useState('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [searchQuery, setSearchQuery] = useState('');

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showPayBillModal, setShowPayBillModal] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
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
  const [confirmRestore, setConfirmRestore] = useState({ show: false, bill: null, loading: false });

  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [duplicateExists, setDuplicateExists] = useState(false);
  const [duplicateBill, setDuplicateBill] = useState(null);

  const FIXED_MONTHLY_DUES = 1000;

  // Fixed subdivision rates based on Sentrina HOA standard rates
  const FIXED_BILL_RATES = {
    'Monthly Dues': 1000,
    'Association Fee': 1000,
    'Security Fee': 500,
    'Maintenance Fee': 450
  };

  const [formData, setFormData] = useState(() => {
    const today = new Date().toISOString().split('T')[0];
    const defaultType = genBillType || 'Monthly Dues';
    const defaultAmount = (FIXED_BILL_RATES[defaultType] || 1000).toString();
    return {
      lotNumber: '', block: '', residentName: '', billType: defaultType,
      amount: defaultAmount,
      dateIssued: today, dueDate: getNextMonthDate(today),
      billingPeriod: '', status: 'pending', cashTendered: '', changeAmount: ''
    };
  });
  const [submitting, setSubmitting] = useState(false);

  const billTypes = ['Monthly Dues', 'Association Fee', 'Maintenance Fee', 'Security Fee'];

  const formatCurrency = (amount) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  const formatDate = (dateString) => dateString ? new Date(dateString).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '-';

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

  useEffect(() => {
    const loadData = async () => {
      await fetchResidents();
    };
    loadData();
  }, [fetchResidents]);

  useEffect(() => {
    const handleDashboardUpdate = () => {
      fetchBills({
        currentPage, itemsPerPage, filterBlock, filterLot,
        filterType, filterStatus, filterDate, searchQuery,
        isArchived: activeTab === 'archive'
      });
    };
    handleDashboardUpdate();
    window.addEventListener('dashboard_update', handleDashboardUpdate);
    return () => window.removeEventListener('dashboard_update', handleDashboardUpdate);
  }, [fetchBills, currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery, activeTab]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterBlock, filterLot, filterType, filterStatus, filterDate, activeTab]);

  const uniqueBlocks = useMemo(() => [...new Set(residents.map(r => r.block).filter(Boolean))].sort(), [residents]);

  const filteredResidents = formData.block ? residents.filter(r => r.block === formData.block) : residents;

  const clearFilters = () => {
    setFilterBlock(''); setFilterLot(''); setFilterType(''); setFilterStatus(''); setFilterDate('');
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
    setGenAmount(FIXED_MONTHLY_DUES.toString());
    setGenBlock('ALL');
    setPreviewCount(null);
    setPreviewExisting(null);
    setFormData({
      lotNumber: '', block: '', residentName: '', billType: 'Monthly Dues',
      amount: FIXED_MONTHLY_DUES.toString(), dateIssued: today, dueDate: getNextMonthDate(today),
      billingPeriod, status: 'pending'
    });
    setShowCreateModal(true);
  };

  const openGenerateModal = () => {
    setBillMode('batch');
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    // Due date is strictly end of the billing month
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const dueDate = getEndOfMonthDate(nextMonth);
    setGenPeriod(ym); setGenAmount(FIXED_MONTHLY_DUES.toString()); setGenBillType('Monthly Dues');
    setGenDueDate(dueDate); setGenBlock('ALL'); setPreviewCount(null);
    setPreviewExisting(null); setGenReferenceDay(now.getDate());
    setEditingBill(null); setDuplicateExists(false); setDuplicateBill(null);
    setFormData({
      lotNumber: '', block: '', residentName: '', billType: 'Monthly Dues',
      amount: FIXED_MONTHLY_DUES.toString(), dateIssued: now.toISOString().split('T')[0], dueDate,
      billingPeriod: ym, status: 'pending'
    });
    setShowCreateModal(true);
  };

  const closeModal = () => {
    const today = new Date().toISOString().split('T')[0];
    setShowCreateModal(false); setShowEditModal(false); setShowViewModal(false);
    setShowReceiptModal(false); setSelectedReceipt(null);
    setSelectedBill(null); setEditingBill(null); setDuplicateExists(false);
    setDuplicateBill(null); setPreviewCount(null); setPreviewExisting(null);
    setFormData({
      lotNumber: '', block: '', residentName: '', billType: 'Monthly Dues',
      amount: FIXED_MONTHLY_DUES.toString(), dateIssued: today, dueDate: getNextMonthDate(today),
      billingPeriod: '', status: 'pending', cashTendered: '', changeAmount: ''
    });
  };

  useEffect(() => {
    if (!showCreateModal || billMode !== 'batch' || !formData.billingPeriod || !formData.amount) {
      setPreviewCount(null); setPreviewExisting(null); return;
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
          setPreviewCount(null); setPreviewExisting(null);
        }
      }
    };
    fetchPreview();
    return () => { cancelled = true; };
  }, [showCreateModal, billMode, formData.billingPeriod, formData.amount, formData.billType]);

  const handleGenerateDues = async () => {
    if (!formData.billingPeriod || !formData.dueDate || !formData.amount) return;
    setGenerating(true);
    const blockParam = 'ALL';
    const idempotencyKey = `dues:${formData.billingPeriod}:${blockParam}:${formData.billType}`;
    const result = await generateDues({
      billingPeriod: formData.billingPeriod,
      amount: parseFloat(formData.amount),
      dueDate: formData.dueDate,
      billType: formData.billType,
      block: blockParam,
      idempotencyKey
    });
    if (result.success) {
      closeModal();
      fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery });
    }
    setGenerating(false);
  };

  const openEditModal = (bill) => {
    setEditingBill(bill);
    setFormData({
      lotNumber: bill.lotNumber || '', block: bill.block || '', residentName: bill.residentName || '',
      billType: bill.billType || 'Monthly Dues', amount: bill.amount?.toString() || '',
      dateIssued: bill.dateIssued ? bill.dateIssued.split('T')[0] : '',
      dueDate: bill.dueDate?.split('T')[0] || '', billingPeriod: bill.billingPeriod || '',
      status: bill.status?.toLowerCase() || 'pending', cashTendered: '', changeAmount: ''
    });
    setShowEditModal(true);
  };

  const viewBillDetails = async (bill) => {
    const isPaid = (bill.status || '').toLowerCase() === 'paid';
    if (isPaid) {
      try {
        const res = await fetch(`/api/payments/bill/${bill.id}`);
        const data = await res.json();
        if (data) {
          setSelectedReceipt({
            ...data,
            residentName: bill.residentName || data.residentName,
            block: bill.block || data.block,
            lotNumber: bill.lotNumber || data.lotNumber,
            billType: bill.billType || data.billType,
            billReference: bill.billReference || `B - ${String(bill.id).padStart(2, '0')}`,
            paymentMethod: data.paymentMethod || bill.paymentMethod || 'Cash',
            amount: data.amount || bill.amountPaid || bill.amount,
            paymentDate: data.paymentDate || bill.datePaid || bill.updatedAt || bill.dueDate,
            cashTendered: data.cashTendered || bill.cashTendered,
            changeAmount: data.changeAmount || bill.changeAmount
          });
          setShowReceiptModal(true);
          return;
        }
      } catch (err) {
        console.error('Error fetching payment for bill:', err);
      }

      // Fallback receipt data from bill if endpoint returns null or fails
      setSelectedReceipt({
        id: bill.id,
        amount: bill.amountPaid || bill.amount,
        paymentMethod: bill.paymentMethod || 'Cash',
        paymentDate: bill.datePaid || bill.dueDate,
        status: 'paid',
        approvedDate: bill.datePaid || bill.dueDate,
        residentName: bill.residentName,
        block: bill.block,
        lotNumber: bill.lotNumber,
        billType: bill.billType,
        billReference: bill.billReference || `B - ${String(bill.id).padStart(2, '0')}`
      });
      setShowReceiptModal(true);
      return;
    }

    setSelectedBill(bill);
    setShowViewModal(true);
  };

  const handleBlockChange = (e) => {
    setFormData(prev => ({ ...prev, block: e.target.value, lotNumber: '', residentName: '' }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const nextFormData = { [name]: value };

    if (name === 'billType') {
      if (FIXED_BILL_RATES[value]) {
        nextFormData.amount = FIXED_BILL_RATES[value].toString();
      }
    } else if (name === 'dateIssued' && value) {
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
        setFormData(prev => ({ ...prev, residentName: selectedResident.fullName || selectedResident.name || '' }));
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
      lotNumber: formData.lotNumber, block: formData.block, residentName: formData.residentName,
      billType: formData.billType, amount: parseFloat(formData.amount), dateIssued: formData.dateIssued,
      dueDate: formData.dueDate, status: formData.status, billingPeriod: formData.billingPeriod,
      cash_tendered: formData.cashTendered ? parseFloat(formData.cashTendered) : undefined,
      change_amount: formData.changeAmount ? parseFloat(formData.changeAmount) : undefined
    };

    const result = await saveBill(billData, editingBill ? editingBill.id : null);
    if (result.success) {
      setTimeout(() => {
        closeModal();
        fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery });
      }, 1500);
    }
    setSubmitting(false);
  };

  const openPayBillModal = (bill) => {
    setSelectedBill(bill);
    setShowViewModal(false);
    setShowPayBillModal(true);
  };

  const handleConfirmCashPayment = async (bill, cashTendered, changeAmount) => {
    const result = await payCash(bill.id, cashTendered, changeAmount);
    if (result.success) {
      fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery });
      setShowPayBillModal(false);
    }
  };

  const handleDeleteBill = async (bill) => {
    setConfirmDelete({ show: true, bill, loading: false });
  };

  const confirmDeleteBill = async () => {
    if (!confirmDelete.bill) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    const result = await deleteBill(confirmDelete.bill.id);
    if (result.success) {
      fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery, isArchived: activeTab === 'archive' });
    }
    setConfirmDelete({ show: false, bill: null, loading: false });
  };

  const handleRestoreBill = (bill) => {
    if (!bill?.id) return;
    setConfirmRestore({ show: true, bill, loading: false });
  };

  const confirmRestoreBill = async () => {
    if (!confirmRestore.bill) return;
    setConfirmRestore(prev => ({ ...prev, loading: true }));
    const result = await restoreBill(confirmRestore.bill.id);
    if (result.success) {
      fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery, isArchived: activeTab === 'archive' });
    }
    setConfirmRestore({ show: false, bill: null, loading: false });
  };

  return (
    <div className="adm-reports-container">
      <PageHeader
        icon={
          <BillingIcon />
        }
        title="Billing"
        subtitle="Manage resident bills, payments, and financial records"
        actions={
          <>
            <NotifyUnpaidButton onCompleted={fetchBills} />
            {(isAdmin || role === 'staff') && (
              <>
                <Button
                  onClick={() => setShowAdvanceModal(true)}
                  icon="wallet"
                  style={{
                    marginLeft: 8,
                    background: '#059669',
                    borderColor: '#059669',
                    color: '#ffffff'
                  }}
                >
                  Accept Advance Payment
                </Button>
                <Button onClick={openGenerateModal} style={{ marginLeft: 8 }}>
                  Generate Monthly Dues
                </Button>
              </>
            )}
          </>
        }
      />

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search bills by resident name, lot, reference..."
        filters={[
          {
            label: 'Bill Type',
            type: 'select',
            value: filterType,
            onChange: setFilterType,
            options: [
              { label: 'All Bill Types', value: '' },
              { label: 'Monthly Dues', value: 'Monthly Dues' },
              { label: 'Association Fee', value: 'Association Fee' },
              { label: 'Security Fee', value: 'Security Fee' },
              { label: 'Maintenance Fee', value: 'Maintenance Fee' },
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
              { label: 'Paid', value: 'paid' },
              { label: 'Pending', value: 'pending' },
              { label: 'Unpaid', value: 'unpaid' },
              { label: 'Overdue', value: 'overdue' },
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={() => {
          setSearchQuery('');
          clearFilters();
        }}
      />

      {/* Toggle View: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar">
        <div className="acc-view-stats">
          Showing <strong>{Math.min(12, bills.length)}</strong> of <strong>{bills.length}</strong> {activeTab === 'archive' ? 'archived records' : 'active statements'}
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
        <BillsCardGrid
          bills={bills}
          loading={loading}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          onView={viewBillDetails}
          onDelete={handleDeleteBill}
          onRestore={handleRestoreBill}
          showRestore={activeTab === 'archive'}
          headerRight={
            activeTab === 'bills' ? (
              <button
                type="button"
                onClick={() => setActiveTab('archive')}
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
                title="View removed bills"
              >
                <span>Archive</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('bills')}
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
                title="Back to active bills"
              >
                <span>Back</span>
              </button>
            )
          }
        />
      ) : (
        <BillingTable
        bills={bills}
        loading={loading}
        error={error}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onView={viewBillDetails}
        onDelete={handleDeleteBill}
        onRestore={handleRestoreBill}
        showDelete={true}
        showRestore={activeTab === 'archive'}
        title={activeTab === 'archive' ? 'Archived Bills' : 'Bills'}
        emptyTitle={activeTab === 'archive' ? 'No Archived Bills' : 'No Bills Found'}
        emptyMessage={activeTab === 'archive' ? 'There are no archived bills.' : 'There are no bills matching your filters.'}
        headerRight={
          activeTab === 'bills' ? (
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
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
              title="View removed bills"
            >
              <span>Archive</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('bills')}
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
              title="Back to active bills"
            >
              <span>Back</span>
            </button>
          )
        }
      />

      )}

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
        onMarkAsPaid={openPayBillModal}
        onSendNotice={sendNotice}
      />

      <CreateBillModal
        show={showCreateModal}
        formData={formData}
        onInputChange={handleInputChange}
        onBlockChange={handleBlockChange}
        onSubmit={handleSubmit}
        onClose={closeModal}
        loading={submitting}
        uniqueBlocks={uniqueBlocks}
        filteredResidents={filteredResidents}
        billTypes={billTypes}
        submitText={billMode === 'batch' ? 'Generate' : 'Create'}
        mode={billMode}
        checkingDuplicate={checkingDuplicate}
        duplicateExists={duplicateExists}
        duplicateBill={duplicateBill}
      />
      <ConfirmDialog
        show={confirmDelete.show}
        title={activeTab === 'archive' ? "Permanently Delete Bill" : "Remove Bill"}
        message={
          activeTab === 'archive'
            ? "Are you sure you want to permanently delete this bill? This action cannot be undone."
            : "Are you sure you want to remove this bill? It will be moved to the Archive."
        }
        confirmText={activeTab === 'archive' ? "Delete" : "Confirm"}
        confirmVariant="danger"
        cancelText="Cancel"
        loading={confirmDelete.loading}
        onConfirm={confirmDeleteBill}
        onCancel={() => setConfirmDelete({ show: false, bill: null, loading: false })}
      />
      <ConfirmDialog
        show={confirmRestore.show}
        title="Restore Bill"
        message="Are you sure you want to restore this bill to the active list?"
        confirmText="Confirm"
        cancelText="Cancel"
        confirmVariant="success"
        loading={confirmRestore.loading}
        onConfirm={confirmRestoreBill}
        onCancel={() => setConfirmRestore({ show: false, bill: null, loading: false })}
      />

      <AdvancePaymentModal
        show={showAdvanceModal}
        onClose={() => setShowAdvanceModal(false)}
        residents={residents}
        onSuccess={() => {
          fetchResidents();
          fetchBills();
        }}
      />

      <PayBillModal
        show={showPayBillModal}
        bill={selectedBill}
        onClose={() => setShowPayBillModal(false)}
        onSubmit={handleConfirmCashPayment}
        onSettledWithAdvance={() => {
          fetchResidents();
          fetchBills();
        }}
      />

      <ViewPaymentModal
        show={showReceiptModal}
        payment={selectedReceipt}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={closeModal}
      />
    </div>
  );
}

export default BillingPage;
