import React, { useState, useEffect, useMemo } from 'react';

import Button, { ViewModeToggle } from '../../components/buttons/Button';
import NotifyUnpaidButton from '../buttons/NotifyUnpaidButton';
import CreateBillModal from '../../components/modals/CreateBillModal';
import BillingTable from '../../components/table/BillingTable';
import SearchFilter from '../../components/shared/SearchFilter';
import ViewBillsModal from '../../components/modals/ViewBillsModal';
import ViewPaymentModal from '../../components/modals/ViewPaymentModal';
import PayBillModal from '../../components/modals/PayBillModal';
import AdvancePaymentModal from '../../components/modals/AdvancePaymentModal';
import { BillsCardGrid } from '../cards/OperationsCards';
import { BillingIcon } from '../../assets/Icons';
import '../cards/AccountsCards.css';

import PageHeader from '../../layouts/PageHeader';
import KpiCards from '../dashboard/KpiCards';
import ConfirmDialog from './ConfirmDialog';
import { RESIDENTIAL_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';
import { getRegisteredBlocks, getRegisteredResidents, getRegisteredResidentsForBlock, getResidentLot } from '../../utils/registeredResidences';

import { useBilling } from '../../hooks/useBilling';
import { useToast } from '../../contexts/ToastContext';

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
  const { showToast } = useToast();

  const {
    bills,
    residents,
    loading,
    totalPages,
    totalCount,
    summary,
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
  const [itemsPerPage, setItemsPerPage] = useState(20);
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
  const [previewAutoSettle, setPreviewAutoSettle] = useState(0);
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
      try {
        await fetch('/api/bills/run-overdue', { method: 'POST' });
      } catch {
        // ignore background overdue check errors
      }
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

  const uniqueBlocks = useMemo(() => {
    const blocks = getRegisteredBlocks(residents);
    if (editingBill?.block && !blocks.includes(String(editingBill.block).trim())) {
      blocks.push(String(editingBill.block).trim());
      blocks.sort((a, b) => Number(a) - Number(b));
    }
    return blocks;
  }, [residents, editingBill]);

  const filterLotOptions = useMemo(() => {
    if (filterBlock) {
      return getLotsForBlock(filterBlock).map(l => ({ label: `Lot ${l}`, value: l }));
    }
    return Array.from({ length: 59 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }));
  }, [filterBlock]);

  const billingStats = useMemo(() => {
    if (summary) {
      return {
        collectedTotal: summary.collectedTotal || 0,
        outstandingTotal: summary.outstandingTotal || 0,
        overdueCount: summary.overdueCount || 0,
        overdueTotal: summary.overdueTotal || 0,
        paidCount: summary.paidCount || 0,
        unpaidCount: summary.unpaidCount || 0,
        totalCountPage: summary.total || 0,
        collectionRate: summary.collectionRate || 0
      };
    }

    let collectedTotal = 0;
    let outstandingTotal = 0;
    let overdueCount = 0;
    let overdueTotal = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    bills.forEach((b) => {
      const st = (b.status || 'unpaid').toLowerCase();
      const base = Number(b.amount || 0);
      const pen = Number(b.penaltyAmount || b.penalty_amount || 0);
      const grand = b.grandTotal !== undefined ? Number(b.grandTotal) : (base + pen);

      if (st === 'paid' || st === 'approved') {
        paidCount++;
        collectedTotal += Number(b.amountPaid || grand || base);
      } else {
        unpaidCount++;
        outstandingTotal += grand;
        if (st === 'overdue') {
          overdueCount++;
          overdueTotal += grand;
        }
      }
    });

    const totalCountPage = bills.length;
    const collectionRate = totalCountPage > 0 ? Math.round((paidCount / totalCountPage) * 100) : 0;

    return {
      collectedTotal,
      outstandingTotal,
      overdueCount,
      overdueTotal,
      paidCount,
      unpaidCount,
      totalCountPage,
      collectionRate
    };
  }, [bills, summary]);

  const filteredResidents = editingBill
    ? (formData.block
      ? residents.filter(r => String(r.block || '').trim() === String(formData.block).trim())
      : residents)
    : (formData.block
      ? getRegisteredResidentsForBlock(residents, formData.block)
      : getRegisteredResidents(residents));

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
      setPreviewCount(null); setPreviewExisting(null); setPreviewAutoSettle(0); return;
    }
    let cancelled = false;
    const fetchPreview = async () => {
      try {
        const response = await fetch('/api/homeowners?status=active');
        const data = await response.json();
        if (!cancelled) {
          const allActive = Array.isArray(data) ? data : [];
          const targetList = genBlock && genBlock !== 'ALL'
            ? allActive.filter(r => String(r.block) === String(genBlock))
            : allActive;
          setPreviewCount(targetList.length);
          const dueAmt = parseFloat(formData.amount || 0);
          const withEnoughCredit = targetList.filter(r => parseFloat(r.creditBalance || 0) >= dueAmt).length;
          setPreviewAutoSettle(withEnoughCredit);

          if (formData.billType && formData.billingPeriod) {
            const dupParams = new URLSearchParams();
            dupParams.set('billType', formData.billType);
            dupParams.set('billingPeriod', formData.billingPeriod);
            if (genBlock && genBlock !== 'ALL') dupParams.set('block', genBlock);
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
          setPreviewCount(null); setPreviewExisting(null); setPreviewAutoSettle(0);
        }
      }
    };
    fetchPreview();
    return () => { cancelled = true; };
  }, [showCreateModal, billMode, formData.billingPeriod, formData.amount, formData.billType, genBlock]);

  useEffect(() => {
    if (!showCreateModal || billMode !== 'single' || editingBill || !formData.block || !formData.lotNumber || !formData.billType || !formData.billingPeriod) {
      setDuplicateExists(false);
      setDuplicateBill(null);
      return;
    }
    let cancelled = false;
    const checkSingleDuplicate = async () => {
      try {
        setCheckingDuplicate(true);
        const dupParams = new URLSearchParams({
          block: formData.block,
          lotNumber: formData.lotNumber,
          billType: formData.billType,
          billingPeriod: formData.billingPeriod
        });
        const res = await fetch(`/api/bills/check-duplicate?${dupParams.toString()}`);
        const data = await res.json();
        if (!cancelled && res.ok) {
          setDuplicateExists(!!data.exists || (typeof data.count === 'number' && data.count > 0));
          setDuplicateBill(data.bill || (data.exists || data.count > 0 ? { id: data.billId || 'Existing', billReference: data.billReference } : null));
        }
      } catch {
        if (!cancelled) {
          setDuplicateExists(false);
          setDuplicateBill(null);
        }
      } finally {
        if (!cancelled) setCheckingDuplicate(false);
      }
    };
    checkSingleDuplicate();
    return () => { cancelled = true; };
  }, [showCreateModal, billMode, editingBill, formData.block, formData.lotNumber, formData.billType, formData.billingPeriod]);

  const handleGenerateDues = async () => {
    if (!formData.billingPeriod || !formData.dueDate || !formData.amount) return;
    setGenerating(true);
    const blockParam = genBlock || 'ALL';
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
      fetchResidents();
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

  const handleWaivePenalty = async (bill) => {
    if (!bill?.id) return;
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`/api/bills/${bill.id}/waive-penalty`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to waive late penalty');
      }
      showToast('success', data.message || 'Late penalty waived!');
      if (data.bill) {
        setSelectedBill(data.bill);
      }
      fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery });
    } catch (err) {
      showToast('error', err.message || 'Could not waive late penalty');
    }
  };

  const handleExportCsv = () => {
    if (!bills || bills.length === 0) {
      showToast('warning', 'No bills available to export.');
      return;
    }
    const headers = ['Ref No.', 'Homeowner', 'Block', 'Lot', 'Bill Type', 'Billing Period', 'Base Amount', 'Late Penalty', 'Grand Total', 'Due Date', 'Status', 'Payment Method', 'Date Paid'];
    const rows = bills.map((b) => {
      const base = Number(b.amount || 0);
      const pen = Number(b.penaltyAmount || 0);
      const grand = b.grandTotal !== undefined ? Number(b.grandTotal) : (base + pen);
      return [
        b.billReference || `B - ${b.id}`,
        `"${String(b.residentName || b.recipientName || '').replace(/"/g, '""')}"`,
        b.block || '',
        b.lotNumber || '',
        `"${String(b.billType || '').replace(/"/g, '""')}"`,
        b.billingPeriod || '',
        base.toFixed(2),
        pen.toFixed(2),
        grand.toFixed(2),
        b.dueDate ? String(b.dueDate).split('T')[0] : '',
        (b.status || 'unpaid').toUpperCase(),
        b.paymentMethod || '',
        b.datePaid ? String(b.datePaid).split('T')[0] : ''
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Sentrina_Billing_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', 'Billing statement report exported to CSV.');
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
      {/* Minimalist Financial Summary Strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px',
        marginBottom: '16px'
      }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Collected</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>{formatCurrency(billingStats.collectedTotal)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>{billingStats.paidCount} settled statement(s)</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Outstanding Collectible</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{formatCurrency(billingStats.outstandingTotal)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>{billingStats.unpaidCount} unpaid / overdue statement(s)</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Overdue Accounts</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: billingStats.overdueCount > 0 ? '#dc2626' : '#0f172a', marginTop: '4px' }}>
            {billingStats.overdueCount} <span style={{ fontSize: '13px', fontWeight: 600, color: '#64748b' }}>({formatCurrency(billingStats.overdueTotal)})</span>
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Includes late penalties</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Collection Efficiency</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{billingStats.collectionRate}%</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Of {totalCount} total filtered statements</div>
        </div>
      </div>

      {/* Toggle View: Visual Cards vs Table */}
      <ViewModeToggle
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showArchive={false}
         rightActions={
           <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'transparent', padding: '8px 12px', borderRadius: '8px' }}>
             <Button variant="secondary" onClick={handleExportCsv}>
               Export CSV
             </Button>
             <NotifyUnpaidButton onCompleted={fetchBills} />
             {(isAdmin || role === 'staff') && (
               <>
                 <Button variant="secondary" onClick={openAddBillModal}>
                   Create Bill
                 </Button>
                 <Button onClick={openGenerateModal}>
                   Generate Bills
                 </Button>
               </>
             )}
           </div>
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
              ...RESIDENTIAL_BLOCKS.map(b => ({ label: b.label, value: b.block }))
            ]
          },
          {
            label: 'Lot',
            type: 'select',
            value: filterLot,
            onChange: setFilterLot,
            options: [
              { label: 'All Lots', value: '' },
              ...filterLotOptions
            ]
          },
          {
            label: 'Status',
            type: 'select',
            value: filterStatus,
            onChange: setFilterStatus,
            options: [
              { label: 'All Statements', value: '' },
              { label: 'Unpaid', value: 'unpaid' },
              { label: 'Overdue', value: 'overdue' },
              { label: 'Paid', value: 'paid' },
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
            <Button
              size="sm"
              active={activeTab === 'archive'}
              variant={activeTab === 'archive' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab(activeTab === 'bills' ? 'archive' : 'bills')}
            >
              {activeTab === 'archive' ? 'Back' : 'Archive'}
            </Button>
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
        onEdit={openEditModal}
        onDelete={handleDeleteBill}
        onRestore={handleRestoreBill}
        showDelete={true}
        showRestore={activeTab === 'archive'}
        title={activeTab === 'archive' ? 'Archived Bills' : 'Bills'}
        emptyTitle={activeTab === 'archive' ? 'No Archived Bills' : 'No Bills Found'}
        emptyMessage={activeTab === 'archive' ? 'There are no archived bills.' : 'There are no bills matching your filters.'}
        headerRight={
          <Button
            size="sm"
            active={activeTab === 'archive'}
            variant={activeTab === 'archive' ? 'primary' : 'secondary'}
            onClick={() => setActiveTab(activeTab === 'bills' ? 'archive' : 'bills')}
          >
            {activeTab === 'archive' ? 'Back' : 'Archive'}
          </Button>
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
        submitText={editingBill ? 'Save Changes' : (billMode === 'batch' ? 'Generate' : 'Create')}
        mode={editingBill ? 'single' : billMode}
        checkingDuplicate={checkingDuplicate}
        duplicateExists={duplicateExists}
        duplicateBill={duplicateBill}
        genBlock={genBlock}
        onGenBlockChange={setGenBlock}
        previewCount={previewCount}
        previewExisting={previewExisting}
        previewAutoSettle={previewAutoSettle}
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
        isAdmin={isAdmin}
        onWaivePenalty={handleWaivePenalty}
        onSettledWithAdvance={() => {
          fetchResidents();
          fetchBills({ currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterStatus, filterDate, searchQuery });
        }}
      />

      <ViewPaymentModal
        show={showReceiptModal}
        payment={selectedReceipt}
        variant={isAdmin ? 'admin' : 'staff'}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={closeModal}
      />
    </div>
  );
}

export default BillingPage;
