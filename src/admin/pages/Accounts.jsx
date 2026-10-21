import React, { useState, useMemo } from 'react';

import './Accounts.css';
import { CreateHomeownerModal } from '../../components/modals/UnifiedCreateModal';
import HomeownerTable from '../../components/table/HomeownerTable';
import ViewHomeownersDetailsModal from '../../components/modals/ViewHomeownersDetailsModal';
import { ViewSignedAccountModal } from '../../components/modals/UnifiedViewModal';
import { ChangeCredentialsModal } from '../../components/modals/UnifiedChangeModal';
import StaffTable from '../../components/table/StaffTable';
import SignedAccountsTable from '../../components/table/SignedAccountsTable';
import { CreateStaffModal } from '../../components/modals/UnifiedCreateModal';
import Button from '../../components/buttons/Button';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import { HomeownerCardGrid, StaffCardGrid } from '../../components/cards/AccountsCards';

import { useHomeowners } from '../../hooks/useHomeowners';
import { useAccounts } from '../../hooks/useAccounts';
import { useSignedAccounts } from '../../hooks/useSignedAccounts';
import { useToast } from '../../contexts/ToastContext';

function Accounts() {
  const { showToast } = useToast();

  const {
    homeowners,
    loading,
    initialLoadDone,
    addHomeowner,
    deleteHomeowner,
    fetchHomeowners,
    error: homeownersError
  } = useHomeowners();

  const {
    accounts,
    accountsLoading,
    registerAccount,
    updateAccount,
    deleteAccount,
    generateNextUsername,
    accountsError
  } = useAccounts();

  const {
    signedAccounts,
    signedAccountsLoading,
    approveAccount,
    rejectAccount,
    error: signedAccountsError
  } = useSignedAccounts();

  // Tabs state
  const [accountTab, setAccountTab] = useState('homeowners');
  const [approvalSubTab, setApprovalSubTab] = useState('pending');

  // Homeowner Modal State
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedHomeowner, setSelectedHomeowner] = useState(null);
  const [selectedHouseInfo, setSelectedHouseInfo] = useState(null);
  const [selectedBills, setSelectedBills] = useState([]);
  const [selectedViolations, setSelectedViolations] = useState([]);
  const [formData, setFormData] = useState({
    username: '', password: '', first_name: '', last_name: '', email: '', phone: '', block: '', lot_number: ''
  });
  const [submittingHomeowner, setSubmittingHomeowner] = useState(false);

  // Staff Modal State
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountsFormData, setAccountsFormData] = useState({
    username: '', password: '', email: '', phone: '', position: '', role: 'staff'
  });
  const [accountsSubmitting, setAccountsSubmitting] = useState(false);

  // Edit Account Modal State
  const [editingAccount, setEditingAccount] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Signed Account State
  const [selectedSignedAccount, setSelectedSignedAccount] = useState(null);
  const [showViewSignedAccount, setShowViewSignedAccount] = useState(false);
  const [selectedSignedAccountForView, setSelectedSignedAccountForView] = useState(null);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' (cards) or 'table'

  const clearFilters = () => {
    setSearchQuery('');
    setFilterBlock('');
    setFilterLot('');
  };

  // Dynamic unique blocks and lots
  const availableBlocks = useMemo(() => {
    const blocks = new Set();
    homeowners.forEach(h => { if (h.block) blocks.add(String(h.block)); });
    signedAccounts.forEach(a => { if (a.block) blocks.add(String(a.block)); });
    return Array.from(blocks).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [homeowners, signedAccounts]);

  const availableLots = useMemo(() => {
    const lots = new Set();
    const sourceList = filterBlock
      ? [...homeowners.filter(h => String(h.block) === filterBlock), ...signedAccounts.filter(a => String(a.block) === filterBlock)]
      : [...homeowners, ...signedAccounts];
    sourceList.forEach(item => {
      const lot = item.lotNumber || item.lot_number;
      if (lot) lots.add(String(lot));
    });
    return Array.from(lots).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [homeowners, signedAccounts, filterBlock]);

  // Homeowner Handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUsernameGenerated = (username) => setFormData(prev => ({ ...prev, username }));
  const handlePasswordGenerated = (password) => setFormData(prev => ({ ...prev, password }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingHomeowner) return;
    setSubmittingHomeowner(true);
    const result = await addHomeowner(formData);
    if (result.success) {
      setFormData({ username: '', password: '', first_name: '', last_name: '', email: '', phone: '', block: '', lot_number: '' });
      setTimeout(() => setShowModal(false), 1500);
    }
    setSubmittingHomeowner(false);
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

      let billsData = [];
      if (billsRes.ok) {
        const data = await billsRes.json();
        billsData = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
      }

      // Fallback: If billsData is empty, fetch from main bills endpoint by block & lot
      if (billsData.length === 0 && homeowner.lotNumber) {
        try {
          const fallbackRes = await fetch(`/api/bills?lotNumber=${encodeURIComponent(homeowner.lotNumber)}${homeowner.block ? `&block=${encodeURIComponent(homeowner.block)}` : ''}&limit=100`);
          if (fallbackRes.ok) {
            const fbData = await fallbackRes.json();
            const list = Array.isArray(fbData) ? fbData : (Array.isArray(fbData?.data) ? fbData.data : []);
            if (list.length > 0) billsData = list;
          }
        } catch (e) {
          console.error('Fallback bills fetch error:', e);
        }
      }

      setSelectedBills(billsData);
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

  // Staff Handlers
  const handleAccountInputChange = (e) => setAccountsFormData(prev => ({ ...prev, [name]: e.target.value, name: e.target.name }));
  const handleAccountPasswordGenerated = (password) => setAccountsFormData(prev => ({ ...prev, password }));

  const handleAddStaffClick = async () => {
    const nextUsername = await generateNextUsername('staff');
    setAccountsFormData({ username: nextUsername, password: '', email: '', phone: '', position: '', role: 'staff' });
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
    const result = await registerAccount(accountsFormData);
    if (result.success) setTimeout(() => setShowAccountModal(false), 1500);
    setAccountsSubmitting(false);
  };

  const handleEditAccount = (account) => {
    setEditingAccount(account);
    setShowEditModal(true);
  };

  const handleSaveEditedAccount = async (updatedData) => {
    setEditSubmitting(true);
    const targetRole = updatedData.role || (editingAccount?.role) || 'staff';
    const result = await updateAccount(updatedData, targetRole);
    if (result.success) {
      setShowEditModal(false);
      setEditingAccount(null);
      // Refresh homeowners list as well so table shows new credentials/names if needed
      fetchHomeowners();
    }
    setEditSubmitting(false);
  };

  // Delete Confirmation State
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    item: null,
    type: 'homeowner', // 'homeowner' | 'staff' | 'signedAccount'
    loading: false
  });

  const handleDeleteAccount = (account) => {
    setConfirmDelete({
      show: true,
      item: account,
      type: 'staff',
      loading: false
    });
  };

  const handleDeleteHomeowner = (resident) => {
    setConfirmDelete({
      show: true,
      item: resident,
      type: 'homeowner',
      loading: false
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete.item) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    try {
      if (confirmDelete.type === 'homeowner') {
        await deleteHomeowner(confirmDelete.item.id);
      } else if (confirmDelete.type === 'staff') {
        await deleteAccount(confirmDelete.item.id, confirmDelete.item.role);
      } else if (confirmDelete.type === 'signedAccount') {
        await rejectAccount(confirmDelete.item);
      }
      setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false });
    } catch {
      setConfirmDelete(prev => ({ ...prev, loading: false }));
    }
  };

  // Signed Account Handlers
  const pendingCount = signedAccounts.filter(acc => acc.status === 'pending').length;
  const approvedCount = signedAccounts.filter(acc => acc.status === 'approved').length;
  const rejectedCount = signedAccounts.filter(acc => acc.status === 'rejected').length;

  const handleApprove = async (account) => {
    await approveAccount(account);
  };

  const handleReject = (account) => {
    setConfirmDelete({
      show: true,
      item: account,
      type: 'signedAccount',
      loading: false
    });
  };

  const handleViewSignedAccount = (account) => {
    setSelectedSignedAccountForView(account);
    setShowViewSignedAccount(true);
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'staff': return 'status-staff';
      default: return 'status-default';
    }
  };

  // Memos for filtering
  const filteredHomeowners = useMemo(() => {
    let result = homeowners;
    if (filterBlock) result = result.filter(h => String(h.block) === filterBlock);
    if (filterLot) result = result.filter(h => String(h.lotNumber) === filterLot);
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

  const filteredSignedAccounts = useMemo(() => {
    let result = signedAccounts;
    if (filterBlock) result = result.filter(a => String(a.block) === filterBlock);
    if (filterLot) result = result.filter(a => String(a.lotNumber) === filterLot);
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        }
        title="Accounts & Resident Management"
        subtitle="Manage subdivision homeowners, authorized staff personnel, and registrations"
        actions={
          <>
            {accountTab === 'homeowners' && (
              <Button onClick={() => setShowModal(true)} icon="plus">Create Homeowner</Button>
            )}
            {accountTab === 'staff' && (
              <Button onClick={handleAddStaffClick} icon="plus">Create Staff Member</Button>
            )}

          </>
        }
      />

      <div className="account-tabs-row">
        <div className="account-tabs-unified" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={accountTab === 'homeowners'}
            className={`account-tab-btn ${accountTab === 'homeowners' ? 'active' : ''}`}
            onClick={() => { setAccountTab('homeowners'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            <svg className="account-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span className="account-tab-label">Homeowners</span>
            <span className="account-tab-count">{homeowners.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={accountTab === 'staff'}
            className={`account-tab-btn ${accountTab === 'staff' ? 'active' : ''}`}
            onClick={() => { setAccountTab('staff'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            <svg className="account-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span className="account-tab-label">Staff Personnel</span>
            <span className="account-tab-count">{accounts.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={accountTab === 'approvals'}
            className={`account-tab-btn ${accountTab === 'approvals' ? 'active' : ''}`}
            onClick={() => { setAccountTab('approvals'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            <svg className="account-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span className="account-tab-label">Registrations &amp; Approvals</span>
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

      {accountTab === 'approvals' && (
        <div className="approvals-subtabs-row">
          <div className="approvals-subtabs">
            <button
              type="button"
              className={`subtab-btn ${approvalSubTab === 'pending' ? 'active' : ''}`}
              onClick={() => { setApprovalSubTab('pending'); setSelectedSignedAccount(null); }}
            >
              <span className="subtab-label">Pending Verification</span>
              <span className={`subtab-badge ${pendingCount > 0 ? 'alert' : ''}`}>{pendingCount}</span>
            </button>
            <button
              type="button"
              className={`subtab-btn ${approvalSubTab === 'approved' ? 'active' : ''}`}
              onClick={() => { setApprovalSubTab('approved'); setSelectedSignedAccount(null); }}
            >
              <span className="subtab-label">Approved Accounts</span>
              <span className="subtab-badge">{approvedCount}</span>
            </button>
            <button
              type="button"
              className={`subtab-btn ${approvalSubTab === 'rejected' ? 'active' : ''}`}
              onClick={() => { setApprovalSubTab('rejected'); setSelectedSignedAccount(null); }}
            >
              <span className="subtab-label">Rejected</span>
              <span className="subtab-badge">{rejectedCount}</span>
            </button>
          </div>
        </div>
      )}

      {/* Unified Search Filter with Dynamic Blocks & Lots */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          accountTab === 'homeowners'
            ? 'Search homeowners by name, block, lot, phone...'
            : accountTab === 'staff'
            ? 'Search staff by name, username, position...'
            : 'Search registrations by name, lot, phone...'
        }
        filters={
          accountTab === 'staff'
            ? []
            : [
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
                    ...availableBlocks.map(b => ({ label: `Block ${b}`, value: b }))
                  ]
                },
                {
                  label: 'Lot',
                  type: 'select',
                  value: filterLot,
                  onChange: setFilterLot,
                  options: [
                    { label: 'All Lots', value: '' },
                    ...availableLots.map(l => ({ label: `Lot ${l}`, value: l }))
                  ]
                }
              ]
        }
        onClear={clearFilters}
      />

      {/* Toggle View: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar">
        <div className="acc-view-stats">
          Showing <strong>{Math.min(12, accountTab === 'homeowners' ? filteredHomeowners.length : accountTab === 'staff' ? filteredAccounts.length : displayedSignedAccounts.length)}</strong> of <strong>{accountTab === 'homeowners' ? filteredHomeowners.length : accountTab === 'staff' ? filteredAccounts.length : displayedSignedAccounts.length}</strong> {accountTab === 'homeowners' ? 'homeowners' : accountTab === 'staff' ? 'staff members' : 'registrations'}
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

      {accountTab === 'homeowners' && (
        viewMode === 'grid' ? (
          <HomeownerCardGrid
            items={filteredHomeowners}
            loading={loading}
            onView={handleView}
            onChangeCredentials={handleEditAccount}
            onDelete={handleDeleteHomeowner}
          />
        ) : (
          <HomeownerTable
            items={filteredHomeowners}
            loading={loading}
            initialLoadDone={initialLoadDone}
            error={homeownersError}
            onView={handleView}
            onChangeCredentials={handleEditAccount}
            onDelete={handleDeleteHomeowner}
            showContactColumns={false}
          />
        )
      )}

      {accountTab === 'staff' && (
        viewMode === 'grid' ? (
          <StaffCardGrid
            accounts={filteredAccounts}
            loading={accountsLoading}
            onEdit={handleEditAccount}
            onDelete={handleDeleteAccount}
          />
        ) : (
          <StaffTable
            accounts={filteredAccounts}
            loading={accountsLoading}
            error={accountsError}
            onEdit={handleEditAccount}
            onDelete={handleDeleteAccount}
            getRoleBadgeClass={getRoleBadgeClass}
            showEmailColumn={true}
            showPositionColumn={true}
          />
        )
      )}

      {accountTab === 'approvals' && (
        <SignedAccountsTable
          accounts={displayedSignedAccounts}
          loading={signedAccountsLoading}
          initialLoadDone={!signedAccountsLoading}
          error={signedAccountsError}
          onApprove={handleApprove}
          onReject={handleReject}
          onView={handleViewSignedAccount}
          onRowClick={setSelectedSignedAccount}
          showActions={true}
        />
      )}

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
        onRefresh={() => {
          if (selectedHomeowner) handleView(selectedHomeowner);
        }}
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
        onInputChange={(e) => setAccountsFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))}
        onPasswordGenerated={handleAccountPasswordGenerated}
        formData={accountsFormData}
        loading={accountsSubmitting}
        title="Create New Staff Account"
        submitLabel="Create Account"
      />

      <ChangeCredentialsModal
        show={showEditModal}
        account={editingAccount}
        onClose={() => { setShowEditModal(false); setEditingAccount(null); }}
        onSave={handleSaveEditedAccount}
        loading={editSubmitting}
        role={editingAccount?.role || 'staff'}
      />

      {/* Modern Sentrina Confirmation Dialog */}
      <ConfirmDialog
        show={confirmDelete.show}
        title={
          confirmDelete.type === 'homeowner'
            ? 'Delete Homeowner Account'
            : confirmDelete.type === 'staff'
            ? 'Delete Staff Account'
            : 'Reject Registration Application'
        }
        message={
          confirmDelete.type === 'homeowner'
            ? `Are you sure you want to delete ${confirmDelete.item?.fullName || confirmDelete.item?.username || 'this homeowner'}? This will remove their profile and records.`
            : confirmDelete.type === 'staff'
            ? `Are you sure you want to delete staff account @${confirmDelete.item?.username || ''}? This action cannot be undone.`
            : `Are you sure you want to reject the registration application for ${confirmDelete.item?.fullName || 'this resident'}?`
        }
        confirmText={confirmDelete.type === 'signedAccount' ? 'Reject Application' : 'Delete Account'}
        cancelText="Cancel"
        confirmVariant="danger"
        loading={confirmDelete.loading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false })}
      />
    </div>
  );
}

export default Accounts;
