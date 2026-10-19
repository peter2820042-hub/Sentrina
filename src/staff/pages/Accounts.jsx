import React, { useState, useEffect, useMemo } from 'react';

import Button from '../../components/buttons/Button';
import './Accounts.css';
import CreateHomeownerModal from '../../components/modals/CreateHomeownerModal';
import HomeownerTable from '../../components/table/HomeownerTable';
import ViewHomeownersDetailsModal from '../../components/modals/ViewHomeownersDetailsModal';
import ViewSignedAccountModal from '../../components/modals/ViewSignedAccountModal';
import SignedAccountsTable from '../../components/table/SignedAccountsTable';
import StaffTable from '../../components/table/StaffTable';
import CreateStaffModal from '../../components/modals/CreateStaffModal';
import ChangeCredentialsModal from '../../components/modals/ChangeCredentialsModal';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { useAccounts } from '../../hooks/useAccounts';

function Accounts() {
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedResident, setSelectedResident] = useState(null);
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

  const {
    accounts,
    accountsLoading,
    registerAccount,
    updateAccount,
    deleteAccount,
    generateNextUsername,
    accountsError
  } = useAccounts();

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

  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [submittingHomeowner, setSubmittingHomeowner] = useState(false);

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
      fetchResidents();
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
        const response = await fetch(`/api/homeowners/${confirmDelete.item.id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (response.ok) {
          showToast('deleted', 'Resident deleted successfully!', { title: 'Deleted' });
          fetchResidents();
        } else {
          showToast('error', data.error || 'Failed to delete resident');
        }
      } else if (confirmDelete.type === 'staff') {
        await deleteAccount(confirmDelete.item.id, confirmDelete.item.role);
      } else if (confirmDelete.type === 'signedAccount') {
        const response = await fetch(`/api/signed-accounts/${confirmDelete.item.id}/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (response.ok) {
          showToast('deleted', data.message || 'Account registration rejected.', { title: 'Rejected' });
          fetchSignedAccounts();
        } else {
          showToast('error', data.error || 'Failed to reject account');
        }
      }
      setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false });
    } catch (err) {
      console.error('Delete error:', err);
      showToast('error', 'An error occurred. Please try again.');
      setConfirmDelete(prev => ({ ...prev, loading: false }));
    }
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'staff': return 'status-staff';
      default: return 'status-default';
    }
  };

  const fetchResidents = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/homeowners');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      const residentsData = Array.isArray(data) ? data : (data.homeowners || []);
      setResidents(residentsData);
    } catch (error) {
      console.error('Error fetching residents:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running on port 3001.'
        : error.message);
    } finally {
      setLoading(false);
      setInitialLoadDone(true);
    }
  };

  useEffect(() => {
    fetchResidents();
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
        showToast('success', 'Resident added successfully!');
        setFormData({ username: '', password: '', first_name: '', last_name: '', email: '', phone: '', block: '', lot_number: '' });
        fetchResidents();
        setTimeout(() => setShowModal(false), 1500);
      } else {
        showToast('error', data.error || data.message || 'Failed to Add Resident');
      }
    } catch (error) {
      console.error('Error adding resident:', error);
      showToast('error', 'An error occurred. Please try again.');
    } finally {
      setSubmittingHomeowner(false);
    }
  };

  const handleDelete = (resident) => {
    handleDeleteHomeowner(resident);
  };

  const handleView = async (resident) => {
    setSelectedResident(resident);
    setSelectedHouseInfo(null);
    setSelectedBills([]);
    setSelectedViolations([]);
    setShowViewModal(true);
    try {
      const [billsRes, violationsRes, houseRes] = await Promise.all([
        fetch(`/api/bills/user/${resident.lotNumber}`),
        fetch(`/api/violations/user/${resident.lotNumber}`),
        fetch(`/api/profile/house/${resident.id}`)
      ]);

      let billsData = [];
      if (billsRes.ok) {
        const data = await billsRes.json();
        billsData = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
      }

      // Fallback: If billsData is empty, fetch from main bills endpoint by block & lot
      if (billsData.length === 0 && resident.lotNumber) {
        try {
          const fallbackRes = await fetch(`/api/bills?lotNumber=${encodeURIComponent(resident.lotNumber)}${resident.block ? `&block=${encodeURIComponent(resident.block)}` : ''}&limit=100`);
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
      console.error('Error fetching resident details:', error);
    }
  };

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
      } else {
        showToast('error', data.error || 'Failed to approve account');
      }
    } catch (error) {
      console.error('Error approving account:', error);
      showToast('error', 'An error occurred. Please try again.');
    }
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

  const filteredResidents = useMemo(() => {
    let result = residents;
    if (filterBlock) result = result.filter(r => r.block === filterBlock);
    if (filterLot) result = result.filter(r => r.lotNumber === filterLot);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(r =>
        (r.fullName || '').toLowerCase().includes(q) ||
        (r.block || '').toLowerCase().includes(q) ||
        (r.lotNumber || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [residents, searchQuery, filterBlock, filterLot]);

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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        }
        title="Accounts & Resident Management"
        subtitle="Manage subdivision homeowners and registrations"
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
            <span className="account-tab-count">{residents.length}</span>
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

      {/* Unified Search Filter */}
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
                  onChange: setFilterBlock,
                  options: [
                    { label: 'All Blocks', value: '' },
                    { label: 'Block 1', value: '1' },
                    { label: 'Block 2', value: '2' },
                    { label: 'Block 3', value: '3' },
                    { label: 'Block 4', value: '4' },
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
                }
              ]
        }
        onClear={clearFilters}
      />

      {accountTab === 'homeowners' && (
        <HomeownerTable
          items={filteredResidents}
          loading={loading}
          initialLoadDone={initialLoadDone}
          onView={handleView}
          onChangeCredentials={handleEditAccount}
          onDelete={(resident) => handleDeleteHomeowner(resident)}
          showContactColumns={false}
        />
      )}
      {accountTab === 'staff' && (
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
            resident={selectedResident}
            houseInfo={selectedHouseInfo}
            bills={selectedBills}
            violations={selectedViolations}
            onClose={() => setShowViewModal(false)}
            onRefresh={() => {
              if (selectedResident) handleView(selectedResident);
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
