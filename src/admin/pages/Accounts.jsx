import React, { useState, useMemo } from 'react';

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
import SearchFilter from '../../components/shared/SearchFilter';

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
  } = useHomeowners();

  const {
    accounts,
    accountsLoading,
    guardAccounts,
    guardAccountsLoading,
    registerAccount,
    updateAccount,
    deleteAccount,
    generateNextUsername
  } = useAccounts();

  const {
    signedAccounts,
    signedAccountsLoading,
    approveAccount,
    rejectAccount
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

  // Guard Modal State
  const [showGuardModal, setShowGuardModal] = useState(false);
  const [guardFormData, setGuardFormData] = useState({
    username: '', password: '', email: '', phone: '', position: '', role: 'guard'
  });
  const [guardSubmitting, setGuardSubmitting] = useState(false);

  // Edit Staff / Guard Modal State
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

  const clearFilters = () => {
    setSearchQuery('');
    setFilterBlock('');
    setFilterLot('');
  };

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

  // Staff / Guard Handlers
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

  const handleGuardInputChange = (e) => setGuardFormData(prev => ({ ...prev, [name]: e.target.value, name: e.target.name }));
  const handleGuardPasswordGenerated = (password) => setGuardFormData(prev => ({ ...prev, password }));

  const handleAddGuardClick = async () => {
    const nextUsername = await generateNextUsername('guard');
    setGuardFormData({ username: nextUsername, password: '', email: '', phone: '', position: '', role: 'guard' });
    setShowGuardModal(true);
  };

  const handleGuardSubmit = async (e) => {
    e.preventDefault();
    setGuardSubmitting(true);
    if (guardFormData.password.length < 6) {
      showToast('error', 'Password must be at least 6 characters');
      setGuardSubmitting(false);
      return;
    }
    const result = await registerAccount(guardFormData);
    if (result.success) setTimeout(() => setShowGuardModal(false), 1500);
    setGuardSubmitting(false);
  };

  const handleEditAccount = (account) => {
    setEditingAccount(account);
    setShowEditModal(true);
  };

  const handleSaveEditedAccount = async (updatedData) => {
    setEditSubmitting(true);
    const role = updatedData.role || (accountTab === 'guard' ? 'guard' : 'staff');
    const result = await updateAccount(updatedData, role);
    if (result.success) {
      setShowEditModal(false);
      setEditingAccount(null);
    }
    setEditSubmitting(false);
  };

  const handleDeleteAccount = async (account) => {
    const role = account.role || (accountTab === 'guard' ? 'guard' : 'staff');
    if (window.confirm(`Are you sure you want to delete @${account.username}? This action cannot be undone.`)) {
      await deleteAccount(account.id, role);
    }
  };

  // Signed Account Handlers
  const pendingCount = signedAccounts.filter(acc => acc.status === 'pending').length;
  const approvedCount = signedAccounts.filter(acc => acc.status === 'approved').length;
  const rejectedCount = signedAccounts.filter(acc => acc.status === 'rejected').length;

  const handleApprove = async (account) => {
    await approveAccount(account);
  };

  const handleReject = async (account) => {
    if (window.confirm('Are you sure you want to reject this account?')) {
      await rejectAccount(account);
    }
  };

  const handleViewSignedAccount = (account) => {
    setSelectedSignedAccountForView(account);
    setShowViewSignedAccount(true);
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'staff': return 'status-staff';
      case 'guard': return 'status-guard';
      default: return 'status-default';
    }
  };

  // Memos for filtering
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
        onInputChange={(e) => setAccountsFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))}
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
        onInputChange={(e) => setGuardFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))}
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
