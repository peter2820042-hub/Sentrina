import React, { useState, useEffect, useMemo } from 'react';

import Button from '../../components/buttons/Button';
import './Accounts.css';
import { CreateHomeownerModal } from '../../components/modals/UnifiedCreateModal';
import HomeownerTable from '../../components/table/HomeownerTable';
import ViewHomeownersDetailsModal from '../../components/modals/ViewHomeownersDetailsModal';
import { ViewSignedAccountModal } from '../../components/modals/UnifiedViewModal';
import SignedAccountsTable from '../../components/table/SignedAccountsTable';
import { ChangeCredentialsModal } from '../../components/modals/UnifiedChangeModal';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import { HomeownerCardGrid, SignedAccountsCardGrid } from '../../components/cards/AccountsCards';
import { useToast } from '../../contexts/ToastContext';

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
  const [viewMode, setViewMode] = useState('grid'); // 'grid' (cards) or 'table'

  const clearFilters = () => {
    setSearchQuery('');
    setFilterBlock('');
    setFilterLot('');
  };

  // Edit Homeowner Modal State
  const [editingAccount, setEditingAccount] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [submittingHomeowner, setSubmittingHomeowner] = useState(false);

  const handleEditAccount = (account) => {
    setEditingAccount(account);
    setShowEditModal(true);
  };

  const handleSaveEditedAccount = async (updatedData) => {
    setEditSubmitting(true);
    try {
      const response = await fetch(`/api/profile/${updatedData.role || 'homeowner'}/${updatedData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      if (response.ok) {
        showToast('success', 'Homeowner updated successfully!');
        setShowEditModal(false);
        setEditingAccount(null);
        fetchResidents();
      } else {
        const err = await response.json().catch(() => ({}));
        showToast('error', err.error || 'Failed to update homeowner');
      }
    } catch {
      showToast('error', 'Error updating homeowner credentials');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Delete Confirmation State
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    item: null,
    type: 'homeowner', // 'homeowner' | 'signedAccount'
    loading: false
  });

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
        fetchResidents();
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

  // Dynamic unique blocks and lots
  const availableBlocks = useMemo(() => {
    const blocks = new Set();
    residents.forEach(r => { if (r.block) blocks.add(String(r.block)); });
    signedAccounts.forEach(a => { if (a.block) blocks.add(String(a.block)); });
    return Array.from(blocks).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [residents, signedAccounts]);

  const availableLots = useMemo(() => {
    const lots = new Set();
    const sourceList = filterBlock
      ? [...residents.filter(r => String(r.block) === filterBlock), ...signedAccounts.filter(a => String(a.block) === filterBlock)]
      : [...residents, ...signedAccounts];
    sourceList.forEach(item => {
      const lot = item.lotNumber || item.lot_number;
      if (lot) lots.add(String(lot));
    });
    return Array.from(lots).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [residents, signedAccounts, filterBlock]);

  const filteredResidents = useMemo(() => {
    let result = residents;
    if (filterBlock) result = result.filter(r => String(r.block) === filterBlock);
    if (filterLot) result = result.filter(r => String(r.lotNumber) === filterLot);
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
    return filteredSignedAccounts;
  }, [filteredSignedAccounts]);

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
          accountTab === 'homeowners' ? (
            <Button onClick={() => setShowModal(true)} icon="plus">Create Homeowner</Button>
          ) : null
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
            aria-selected={accountTab === 'approvals'}
            className={`account-tab-btn ${accountTab === 'approvals' ? 'active' : ''}`}
            onClick={() => { setAccountTab('approvals'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            <svg className="account-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span className="account-tab-label">Registrations &amp; Approvals</span>
            <span className="account-tab-count">{signedAccounts.length}</span>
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

      {/* Unified Search Filter with Dynamic Blocks & Lots */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          accountTab === 'homeowners'
            ? 'Search homeowners by name, block, lot, phone...'
            : 'Search registrations by name, lot, phone...'
        }
        filters={[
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
        ]}
        onClear={clearFilters}
      />

      {/* Toggle View: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar">
        <div className="acc-view-stats">
          Showing <strong>{accountTab === 'homeowners' ? filteredResidents.length : displayedSignedAccounts.length}</strong> of <strong>{accountTab === 'homeowners' ? filteredResidents.length : displayedSignedAccounts.length}</strong> {accountTab === 'homeowners' ? 'homeowners' : 'registrations'}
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
            items={filteredResidents}
            loading={loading}
            onView={handleView}
            onChangeCredentials={handleEditAccount}
            onDelete={(resident) => handleDeleteHomeowner(resident)}
          />
        ) : (
          <HomeownerTable
            items={filteredResidents}
            loading={loading}
            initialLoadDone={initialLoadDone}
            onView={handleView}
            onChangeCredentials={handleEditAccount}
            onDelete={(resident) => handleDeleteHomeowner(resident)}
            showContactColumns={false}
          />
        )
      )}

      {accountTab === 'approvals' && (
        viewMode === 'grid' ? (
          <SignedAccountsCardGrid
            accounts={displayedSignedAccounts}
            loading={signedAccountsLoading}
            onApprove={handleApprove}
            onReject={handleReject}
            onView={handleViewSignedAccount}
            onCardClick={setSelectedSignedAccount}
            selectedId={selectedSignedAccount?.id}
            showActions={true}
          />
        ) : (
          <SignedAccountsTable
            accounts={displayedSignedAccounts}
            loading={signedAccountsLoading}
            initialLoadDone={!signedAccountsLoading}
            onApprove={handleApprove}
            onReject={handleReject}
            onView={handleViewSignedAccount}
            onRowClick={setSelectedSignedAccount}
            showActions={false}
          />
        )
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

      <ChangeCredentialsModal
        show={showEditModal}
        account={editingAccount}
        onClose={() => { setShowEditModal(false); setEditingAccount(null); }}
        onSave={handleSaveEditedAccount}
        loading={editSubmitting}
        role="homeowner"
      />

      {/* Modern Sentrina Confirmation Dialog */}
      <ConfirmDialog
        show={confirmDelete.show}
        title={
          confirmDelete.type === 'homeowner'
            ? 'Delete Homeowner Account'
            : 'Reject Registration Application'
        }
        message={
          confirmDelete.type === 'homeowner'
            ? `Are you sure you want to delete ${confirmDelete.item?.fullName || confirmDelete.item?.username || 'this homeowner'}? This will remove their profile and records.`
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
