import React, { useState, useEffect, useMemo } from 'react';

import './Accounts.css';
import CreateHomeownerModal from '../../components/modals/CreateHomeownerModal';
import HomeownerTable from '../../components/table/HomeownerTable';
import ViewHomeownersDetailsModal from '../../components/modals/ViewHomeownersDetailsModal';
import ViewSignedAccountModal from '../../components/modals/ViewSignedAccountModal';
import ChangeStaffModal from '../../components/modals/ChangeStaffModal';
import StaffTable from '../../components/table/StaffTable';
import SignedAccountsTable from '../../components/table/SignedAccountsTable';
import CreateStaffModal from '../../components/modals/CreateStaffModal';
import Button from '../../components/buttons/Button';
import PageHeader from '../../layouts/PageHeader';
import { useToast } from '../../contexts/ToastContext';
import SearchFilter from '../../components/shared/SearchFilter';

function Accounts() {
  const [homeowners, setHomeowners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedHomeowner, setSelectedHomeowner] = useState(null);
  const [selectedHouseInfo, setSelectedHouseInfo] = useState(null);
  const [selectedBills, setSelectedBills] = useState([]);
  const [selectedViolations, setSelectedViolations] = useState([]);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    block: '',
    lot_number: ''
  });

  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountsFormData, setAccountsFormData] = useState({
    username: '',
    password: '',
    email: '',
    phone: '',
    position: '',
    role: 'staff'
  });
  const [accountsSubmitting, setAccountsSubmitting] = useState(false);

  const [guardAccounts, setGuardAccounts] = useState([]);
  const [guardAccountsLoading, setGuardAccountsLoading] = useState(true);
  const [showGuardModal, setShowGuardModal] = useState(false);
  const [guardFormData, setGuardFormData] = useState({
    username: '',
    password: '',
    email: '',
    phone: '',
    position: '',
    role: 'guard'
  });
  const [guardSubmitting, setGuardSubmitting] = useState(false);

  // Edit Staff / Guard Modal State
  const [editingAccount, setEditingAccount] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [signedAccounts, setSignedAccounts] = useState([]);
  const [signedAccountsLoading, setSignedAccountsLoading] = useState(true);
  const [accountTab, setAccountTab] = useState('homeowners');
  const [approvalSubTab, setApprovalSubTab] = useState('pending');
  const [selectedSignedAccount, setSelectedSignedAccount] = useState(null);
  const [showViewSignedAccount, setShowViewSignedAccount] = useState(false);
  const [selectedSignedAccountForView, setSelectedSignedAccountForView] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');

  const clearFilters = () => {
    setSearchQuery('');
    setFilterBlock('');
    setFilterLot('');
  };

  const { showToast } = useToast();

  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [submittingHomeowner, setSubmittingHomeowner] = useState(false);

  const fetchHomeowners = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/homeowners');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      const homeownersData = Array.isArray(data) ? data : (data.homeowners || []);
      setHomeowners(homeownersData);
    } catch (error) {
      console.error('Error fetching homeowners:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running on port 3001.'
        : error.message);
    } finally {
      setLoading(false);
      setInitialLoadDone(true);
    }
  };

  useEffect(() => {
    fetchHomeowners();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUsernameGenerated = (username) => {
    setFormData(prev => ({ ...prev, username }));
  };

  const handlePasswordGenerated = (password) => {
    setFormData(prev => ({ ...prev, password }));
  };

  const handleAccountPasswordGenerated = (password) => {
    setAccountsFormData(prev => ({ ...prev, password }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingHomeowner) return;
    setSubmittingHomeowner(true);

    try {
      const response = await fetch('/api/homeowners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          full_name: `${formData.first_name} ${formData.last_name}`.trim()
        })
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', 'Homeowner added successfully!');
        setFormData({ username: '', password: '', first_name: '', last_name: '', email: '', phone: '', block: '', lot_number: '' });
        fetchHomeowners();
        setTimeout(() => setShowModal(false), 1500);
      } else {
        showToast('error', data.error || data.message || 'Failed to add homeowner');
      }
    } catch (error) {
      console.error('Error adding homeowner:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : 'An error occurred. Please try again.');
    } finally {
      setSubmittingHomeowner(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this homeowner? This action cannot be undone.')) {
      return;
    }
    try {
      const response = await fetch(`/api/homeowners/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', 'Homeowner deleted successfully!');
        fetchHomeowners();
      } else {
        showToast('error', data.error || 'Failed to delete homeowner');
      }
    } catch (error) {
      console.error('Error deleting homeowner:', error);
      showToast('error', 'An error occurred. Please try again.');
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      let allAccounts = Array.isArray(data.accounts) ? data.accounts : [];
      const staffAccounts = allAccounts.filter(acc => acc.role === 'staff');
      setAccounts(staffAccounts);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : error.message);
    } finally {
      setAccountsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchGuards = async () => {
    try {
      const response = await fetch('/api/accounts?role=guard');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      let allAccounts = Array.isArray(data.accounts) ? data.accounts : [];
      const guardAccountsList = allAccounts.filter(acc => acc.role === 'guard');
      setGuardAccounts(guardAccountsList);
    } catch (error) {
      console.error('Error fetching guard accounts:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : error.message);
    } finally {
      setGuardAccountsLoading(false);
    }
  };

  useEffect(() => {
    fetchGuards();
  }, []);

  const fetchSignedAccounts = async () => {
    try {
      const response = await fetch('/api/signed-accounts');
      if (!response.ok) {
        throw new Error('Failed to fetch signed accounts');
      }
      const data = await response.json();
      const allAccounts = Array.isArray(data.accounts) ? data.accounts : [];
      setSignedAccounts(allAccounts);
    } catch (error) {
      console.error('Error fetching signed accounts:', error);
    } finally {
      setSignedAccountsLoading(false);
    }
  };

  useEffect(() => {
    fetchSignedAccounts();
  }, []);

  const pendingCount = signedAccounts.filter(acc => acc.status === 'pending').length;
  const approvedCount = signedAccounts.filter(acc => acc.status === 'approved').length;
  const rejectedCount = signedAccounts.filter(acc => acc.status === 'rejected').length;

  const handleApprove = async (account) => {
    try {
      const response = await fetch(`/api/signed-accounts/${account.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', data.message || 'Account approved successfully!');
        fetchSignedAccounts();
        fetchHomeowners();
      } else {
        showToast('error', data.error || 'Failed to approve account');
      }
    } catch (error) {
      console.error('Error approving account:', error);
      showToast('error', 'An error occurred. Please try again.');
    }
  };

  const handleReject = async (account) => {
    if (!window.confirm('Are you sure you want to reject this account?')) {
      return;
    }
    try {
      const response = await fetch(`/api/signed-accounts/${account.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', data.message || 'Account rejected successfully!');
        fetchSignedAccounts();
      } else {
        showToast('error', data.error || 'Failed to reject account');
      }
    } catch (error) {
      console.error('Error rejecting account:', error);
      showToast('error', 'An error occurred. Please try again.');
    }
  };

  const handleViewSignedAccount = (account) => {
    setSelectedSignedAccountForView(account);
    setShowViewSignedAccount(true);
  };

  const handleAccountInputChange = (e) => {
    const { name, value } = e.target;
    setAccountsFormData(prev => ({ ...prev, [name]: value }));
  };

  const generateNextStaffUsername = async () => {
    try {
      const response = await fetch('/api/accounts');
      const data = await response.json();
      const staffAccounts = data.accounts.filter(acc => acc.role === 'staff');
      const nextNum = staffAccounts.length + 1;
      return `staff${nextNum}`;
    } catch (error) {
      console.error('Error fetching staff count:', error);
      return 'staff1';
    }
  };

  const handleAddStaffClick = async () => {
    const nextUsername = await generateNextStaffUsername();
    setAccountsFormData(prev => ({ 
      ...prev, 
      username: nextUsername,
      password: ''
    }));
    setShowAccountModal(true);
  };

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    setAccountsSubmitting(true);

    if (accountsFormData.password.length < 6) {
      showToast('error', 'Password must be at least 6 characters');
      setAccountsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accountsFormData)
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', 'Staff account created successfully!');
        setAccountsFormData({ username: '', password: '', email: '', phone: '', position: '', role: 'staff' });
        fetchAccounts();
        setTimeout(() => setShowAccountModal(false), 1500);
      } else {
        showToast('error', data.error || data.message || 'Failed to create account');
      }
    } catch (error) {
      console.error('Error creating account:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : 'An error occurred. Please try again.');
    } finally {
      setAccountsSubmitting(false);
    }
  };

  const generateNextGuardUsername = async () => {
    try {
      const response = await fetch('/api/accounts?role=guard');
      const data = await response.json();
      const guardAccounts = data.accounts.filter(acc => acc.role === 'guard');
      const nextNum = guardAccounts.length + 1;
      return `guard${nextNum}`;
    } catch (error) {
      console.error('Error fetching guard count:', error);
      return 'guard1';
    }
  };

  const handleAddGuardClick = async () => {
    const nextUsername = await generateNextGuardUsername();
    setGuardFormData(prev => ({ 
      ...prev, 
      username: nextUsername,
      password: ''
    }));
    setShowGuardModal(true);
  };

  const handleGuardPasswordGenerated = (password) => {
    setGuardFormData(prev => ({ ...prev, password }));
  };

  const handleGuardInputChange = (e) => {
    const { name, value } = e.target;
    setGuardFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleGuardSubmit = async (e) => {
    e.preventDefault();
    setGuardSubmitting(true);

    if (guardFormData.password.length < 6) {
      showToast('error', 'Password must be at least 6 characters');
      setGuardSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guardFormData)
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', 'Guard account created successfully!');
        setGuardFormData({ username: '', password: '', email: '', phone: '', position: '', role: 'guard' });
        fetchGuards();
        setTimeout(() => setShowGuardModal(false), 1500);
      } else {
        showToast('error', data.error || data.message || 'Failed to create account');
      }
    } catch (error) {
      console.error('Error creating guard account:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : 'An error occurred. Please try again.');
    } finally {
      setGuardSubmitting(false);
    }
  };

  // Staff / Guard Edit Handler
  const handleEditAccount = (account) => {
    setEditingAccount(account);
    setShowEditModal(true);
  };

  const handleSaveEditedAccount = async (updatedData) => {
    setEditSubmitting(true);
    try {
      const role = updatedData.role || (accountTab === 'guard' ? 'guard' : 'staff');
      const response = await fetch(`/api/accounts/${role}/${updatedData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });

      const data = await response.json();
      if (response.ok) {
        showToast('success', `${role.toUpperCase()} account updated successfully!`);
        setShowEditModal(false);
        setEditingAccount(null);
        if (role === 'guard') {
          fetchGuards();
        } else {
          fetchAccounts();
        }
      } else {
        showToast('error', data.error || 'Failed to update account');
      }
    } catch (error) {
      console.error('Error updating account:', error);
      showToast('error', 'An error occurred. Please try again.');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Staff / Guard Delete Handler
  const handleDeleteAccount = async (account) => {
    const role = account.role || (accountTab === 'guard' ? 'guard' : 'staff');
    if (!window.confirm(`Are you sure you want to delete @${account.username}? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/accounts/${role}/${account.id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', `@${account.username} deleted successfully.`);
        if (role === 'guard') {
          fetchGuards();
        } else {
          fetchAccounts();
        }
      } else {
        showToast('error', data.error || 'Failed to delete account');
      }
    } catch (error) {
      console.error('Error deleting account:', error);
      showToast('error', 'An error occurred while deleting account.');
    }
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'staff': return 'status-staff';
      case 'guard': return 'status-guard';
      default: return 'status-default';
    }
  };

  const handleView = async (homeowner) => {
    setSelectedHomeowner(homeowner);
    setSelectedHouseInfo(null);
    setSelectedBills([]);
    setSelectedViolations([]);
    setShowViewModal(true);
    try {
      const [billsRes, violationsRes, houseRes] = await Promise.all([
        fetch(`/api/bills/user/${homeowner.lotNumber}`),
        fetch(`/api/violations/user/${homeowner.lotNumber}`),
        fetch(`/api/profile/house/${homeowner.id}`)
      ]);

      if (billsRes.ok) {
        const billsData = await billsRes.json();
        setSelectedBills(Array.isArray(billsData) ? billsData : []);
      }
      if (violationsRes.ok) {
        const violationsData = await violationsRes.json();
        setSelectedViolations(Array.isArray(violationsData) ? violationsData : []);
      }
      if (houseRes.ok) {
        const houseData = await houseRes.json();
        setSelectedHouseInfo(houseData.houseInfo || null);
      }
    } catch (error) {
      console.error('Error fetching homeowner details:', error);
    }
  };

  const filteredHomeowners = useMemo(() => {
    let result = homeowners;
    if (filterBlock) result = result.filter(h => h.block === filterBlock);
    if (filterLot) result = result.filter(h => h.lotNumber === filterLot);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(h =>
        (h.fullName || '').toLowerCase().includes(q) ||
        (h.block || '').toLowerCase().includes(q) ||
        (h.lotNumber || '').toLowerCase().includes(q) ||
        (h.email || '').toLowerCase().includes(q) ||
        (h.phone || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [homeowners, searchQuery, filterBlock, filterLot]);

  const filteredAccounts = useMemo(() => {
    let result = accounts;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(a =>
        (a.fullName || '').toLowerCase().includes(q) ||
        (a.username || '').toLowerCase().includes(q) ||
        (a.role || '').toLowerCase().includes(q) ||
        (a.position || '').toLowerCase().includes(q) ||
        (a.email || '').toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [accounts, searchQuery]);

  const filteredGuards = useMemo(() => {
    let result = guardAccounts;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(a =>
        (a.fullName || '').toLowerCase().includes(q) ||
        (a.username || '').toLowerCase().includes(q) ||
        (a.role || '').toLowerCase().includes(q) ||
        (a.position || '').toLowerCase().includes(q) ||
        (a.email || '').toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [guardAccounts, searchQuery]);

  const filteredSignedAccounts = useMemo(() => {
    let result = signedAccounts;
    if (filterBlock) result = result.filter(a => a.block === filterBlock);
    if (filterLot) result = result.filter(a => a.lotNumber === filterLot);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(a =>
        (a.fullName || '').toLowerCase().includes(q) ||
        (a.block || '').toLowerCase().includes(q) ||
        (a.lotNumber || '').toLowerCase().includes(q) ||
        (a.email || '').toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [signedAccounts, searchQuery, filterBlock, filterLot]);

  const displayedSignedAccounts = useMemo(() => {
    let result = filteredSignedAccounts;
    if (approvalSubTab === 'pending') {
      result = result.filter(a => a.status === 'pending');
    } else if (approvalSubTab === 'approved') {
      result = result.filter(a => a.status === 'approved');
    } else if (approvalSubTab === 'rejected') {
      result = result.filter(a => a.status === 'rejected');
    }
    return result;
  }, [filteredSignedAccounts, approvalSubTab]);

  return (
    <div className="adm-reports-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          infoNotice={{ label: 'Account Management Notice', text: 'Ensure all homeowner accounts are verified with their lot numbers before granting system access.' }}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        }
        title="Accounts & Resident Management"
        subtitle="Manage subdivision homeowners, authorized staff personnel, security guards, and registrations"
        actions={
          <>
            {accountTab === 'homeowners' && (
              <Button onClick={() => setShowModal(true)} icon="plus">Create Homeowner</Button>
            )}
            {accountTab === 'staff' && (
              <Button onClick={handleAddStaffClick} icon="plus">Create Staff Member</Button>
            )}
            {accountTab === 'guard' && (
              <Button onClick={handleAddGuardClick} icon="plus">Create Security Guard</Button>
            )}
          </>
        }
      />

      {/* Main Unified Navigation Tabs */}
      <div className="account-tabs-row">
        <div className="account-tabs-unified">
          <button
            className={`account-tab-btn ${accountTab === 'homeowners' ? 'active' : ''}`}
            onClick={() => { setAccountTab('homeowners'); setSelectedSignedAccount(null); }}
          >
            Homeowners
            <span className="account-tab-count">{homeowners.length}</span>
          </button>
          <button
            className={`account-tab-btn ${accountTab === 'staff' ? 'active' : ''}`}
            onClick={() => { setAccountTab('staff'); setSelectedSignedAccount(null); }}
          >
            Staff
            <span className="account-tab-count">{accounts.length}</span>
          </button>
          <button
            className={`account-tab-btn ${accountTab === 'guard' ? 'active' : ''}`}
            onClick={() => { setAccountTab('guard'); setSelectedSignedAccount(null); }}
          >
            Security Guards
            <span className="account-tab-count">{guardAccounts.length}</span>
          </button>
          <button
            className={`account-tab-btn ${accountTab === 'approvals' ? 'active' : ''}`}
            onClick={() => { setAccountTab('approvals'); setSelectedSignedAccount(null); }}
          >
            Registrations &amp; Approvals
            {pendingCount > 0 ? (
              <span className="account-tab-count alert">{pendingCount}</span>
            ) : (
              <span className="account-tab-count">{signedAccounts.length}</span>
            )}
          </button>
        </div>

        {accountTab === 'approvals' && selectedSignedAccount && (
          <div className="account-actions">
            <button
              className="account-action-btn approve"
              onClick={() => { handleApprove(selectedSignedAccount); setSelectedSignedAccount(null); }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Approve Selected
            </button>
            <button
              className="account-action-btn reject"
              onClick={() => { handleReject(selectedSignedAccount); setSelectedSignedAccount(null); }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Reject Selected
            </button>
          </div>
        )}
      </div>

      {/* Sub-Filters for Approvals Tab */}
      {accountTab === 'approvals' && (
        <div className="approvals-subtabs-row">
          <div className="approvals-subtabs">
            <button
              className={`subtab-btn ${approvalSubTab === 'pending' ? 'active' : ''}`}
              onClick={() => { setApprovalSubTab('pending'); setSelectedSignedAccount(null); }}
            >
              Pending Verification ({pendingCount})
            </button>
            <button
              className={`subtab-btn ${approvalSubTab === 'approved' ? 'active' : ''}`}
              onClick={() => { setApprovalSubTab('approved'); setSelectedSignedAccount(null); }}
            >
              Approved Accounts ({approvedCount})
            </button>
            <button
              className={`subtab-btn ${approvalSubTab === 'rejected' ? 'active' : ''}`}
              onClick={() => { setApprovalSubTab('rejected'); setSelectedSignedAccount(null); }}
            >
              Rejected ({rejectedCount})
            </button>
          </div>
        </div>
      )}

      {/* Search & Block/Lot Filters Row */}
      {(accountTab === 'homeowners' || accountTab === 'approvals') && (
        <div className="account-filters-row">
          <SearchFilter
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={`Search ${accountTab === 'homeowners' ? 'homeowners by name, lot...' : 'registration applications...'}`}
            filters={[
              {
                type: 'select',
                label: 'Block',
                value: filterBlock,
                onChange: setFilterBlock,
                options: [...new Set((accountTab === 'homeowners' ? homeowners : signedAccounts).map(r => r.block).filter(Boolean))].sort()
              },
              {
                type: 'select',
                label: 'Lot',
                value: filterLot,
                onChange: setFilterLot,
                options: filterBlock
                  ? [...new Set((accountTab === 'homeowners' ? homeowners : signedAccounts).filter(r => r.block === filterBlock).map(r => r.lotNumber).filter(Boolean))].sort()
                  : [],
                disabled: !filterBlock
              }
            ]}
            onClear={clearFilters}
          />
        </div>
      )}

      {(accountTab === 'staff' || accountTab === 'guard') && (
        <div className="account-filters-row">
          <SearchFilter
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={`Search ${accountTab === 'staff' ? 'staff by name, position...' : 'guards by username, contact...'}`}
            onClear={clearFilters}
          />
        </div>
      )}

      {/* Main Table Display */}
      <div className="sr-table-card">
        {accountTab === 'homeowners' && (
          <HomeownerTable
            items={filteredHomeowners}
            loading={loading}
            initialLoadDone={initialLoadDone}
            onView={handleView}
            showContactColumns={false}
          />
        )}

        {accountTab === 'staff' && (
          <StaffTable
            accounts={filteredAccounts}
            loading={accountsLoading}
            onEdit={handleEditAccount}
            onDelete={handleDeleteAccount}
            getRoleBadgeClass={getRoleBadgeClass}
            showEmailColumn={true}
            showPositionColumn={true}
          />
        )}

        {accountTab === 'guard' && (
          <StaffTable
            accounts={filteredGuards}
            loading={guardAccountsLoading}
            onEdit={handleEditAccount}
            onDelete={handleDeleteAccount}
            getRoleBadgeClass={getRoleBadgeClass}
            showEmailColumn={true}
            showPositionColumn={false}
          />
        )}

        {accountTab === 'approvals' && (
          <SignedAccountsTable
            accounts={displayedSignedAccounts}
            loading={signedAccountsLoading}
            initialLoadDone={!signedAccountsLoading}
            onApprove={handleApprove}
            onReject={handleReject}
            onView={handleViewSignedAccount}
            onRowClick={setSelectedSignedAccount}
            showActions={true}
          />
        )}
      </div>

      {/* Modals */}
      <CreateHomeownerModal
        show={showModal}
        formData={formData}
        onInputChange={handleInputChange}
        onSubmit={handleSubmit}
        onClose={() => setShowModal(false)}
        loading={submittingHomeowner}
        onUsernameGenerated={handleUsernameGenerated}
        onPasswordGenerated={handlePasswordGenerated}
      />

      <ViewHomeownersDetailsModal
        show={showViewModal}
        resident={selectedHomeowner}
        houseInfo={selectedHouseInfo}
        bills={selectedBills}
        violations={selectedViolations}
        onClose={() => setShowViewModal(false)}
      />

      <ViewSignedAccountModal
        show={showViewSignedAccount}
        account={selectedSignedAccountForView}
        onClose={() => setShowViewSignedAccount(false)}
      />

      <CreateStaffModal
        show={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        onSubmit={handleAccountSubmit}
        onInputChange={handleAccountInputChange}
        onPasswordGenerated={handleAccountPasswordGenerated}
        formData={accountsFormData}
        loading={accountsSubmitting}
        title="Create New Staff Account"
        submitLabel="Create Account"
      />

      <CreateStaffModal
        show={showGuardModal}
        onClose={() => setShowGuardModal(false)}
        onSubmit={handleGuardSubmit}
        onInputChange={handleGuardInputChange}
        onPasswordGenerated={handleGuardPasswordGenerated}
        formData={guardFormData}
        loading={guardSubmitting}
        title="Create New Guard Account"
        submitLabel="Create Account"
      />

      <ChangeStaffModal
        show={showEditModal}
        account={editingAccount}
        onClose={() => { setShowEditModal(false); setEditingAccount(null); }}
        onSave={handleSaveEditedAccount}
        loading={editSubmitting}
        role={editingAccount?.role || (accountTab === 'guard' ? 'guard' : 'staff')}
      />
    </div>
  );
}

export default Accounts;
