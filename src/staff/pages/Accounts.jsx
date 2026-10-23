import React, { useState, useEffect, useMemo } from 'react';

import Button, { ViewModeToggle } from '../../components/buttons/Button';
import './Accounts.css';
import CreateHomeownerModal from '../../components/modals/CreateHomeownerModal';
import HomeownerTable from '../../components/table/HomeownerTable';
import ViewHomeownersDetailsModal from '../../components/modals/ViewHomeownersDetailsModal';
import ViewSignedAccountModal from '../../components/modals/ViewSignedAccountModal';
import SignedAccountsTable from '../../components/table/SignedAccountsTable';
import ChangeCredentialsModal from '../../components/modals/ChangeCredentialsModal';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import { HomeownerCardGrid, SignedAccountsCardGrid } from '../../components/cards/AccountsCards';
import { useToast } from '../../contexts/ToastContext';
import { RESIDENTIAL_BLOCKS, getLotsForBlock, TOTAL_RESIDENTIAL_LOTS } from '../../constants/subdivisionLots';

function Accounts() {
  const { showToast } = useToast();
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedResident, setSelectedResident] = useState(null);
  const [selectedHouseInfo, setSelectedHouseInfo] = useState(null);
  const [selectedBills, setSelectedBills] = useState([]);
  const [selectedViolations, setSelectedViolations] = useState([]);
  const [loadingResidentDetails, setLoadingResidentDetails] = useState(false);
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
  const [approvalSubTab, setApprovalSubTab] = useState('all');
  const [selectedSignedAccount, setSelectedSignedAccount] = useState(null);
  const [showViewSignedAccount, setShowViewSignedAccount] = useState(false);
  const [selectedSignedAccountForView, setSelectedSignedAccountForView] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterOwnership, setFilterOwnership] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' (cards) or 'table'

  const clearFilters = () => {
    setSearchQuery('');
    setFilterBlock('');
    setFilterLot('');
    setFilterOwnership('');
    setFilterPriority('');
    setApprovalSubTab('all');
  };

// Staff directory is strictly Read-Only Gate Lookup

  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [submittingHomeowner, setSubmittingHomeowner] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);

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
    loading: false,
    reason: ''
  });

  const handleDeleteHomeowner = (resident) => {
    setConfirmDelete({
      show: true,
      item: resident,
      type: 'homeowner',
      loading: false,
      reason: ''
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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: confirmDelete.reason || '' })
        });
        const data = await response.json();
        if (response.ok) {
          showToast('deleted', data.message || 'Account registration rejected.', { title: 'Rejected' });
          fetchSignedAccounts();
        } else {
          showToast('error', data.error || 'Failed to reject account');
        }
      }
      setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false, reason: '' });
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
    setLoadingResidentDetails(true);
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
    } finally {
      setLoadingResidentDetails(false);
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
      loading: false,
      reason: ''
    });
  };

  const handleViewSignedAccount = (account) => {
    setSelectedSignedAccountForView(account);
    setShowViewSignedAccount(true);
  };

  // Master Calamba Sentrina blocks & lots (#10) + Demographic & Occupancy summary (#15)
  const availableBlocks = useMemo(() => {
    return RESIDENTIAL_BLOCKS.map(b => String(b.block));
  }, []);

  const availableLots = useMemo(() => {
    if (filterBlock) {
      return getLotsForBlock(filterBlock);
    }
    const lots = new Set();
    [...residents, ...signedAccounts].forEach(item => {
      const lot = item.lotNumber || item.lot_number;
      if (lot) lots.add(String(lot));
    });
    return Array.from(lots).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [residents, signedAccounts, filterBlock]);

  const subdivisionCensus = useMemo(() => {
    const activeResidents = residents.filter(r => (r.status || 'active') === 'active');
    const occupiedLotsSet = new Set();
    let totalPopulation = 0;
    let totalSeniors = 0;
    let totalPwds = 0;

    activeResidents.forEach(r => {
      if (r.block && r.lotNumber) {
        occupiedLotsSet.add(`${r.block}-${r.lotNumber}`);
      }
      totalPopulation += Math.max(1, parseInt(r.totalOccupants || 1, 10));
      totalSeniors += Math.max(0, parseInt(r.seniorCount || 0, 10));
      totalPwds += Math.max(0, parseInt(r.pwdCount || 0, 10));
    });

    return {
      occupiedLots: occupiedLotsSet.size,
      totalLots: TOTAL_RESIDENTIAL_LOTS,
      occupancyRate: Math.round((occupiedLotsSet.size / TOTAL_RESIDENTIAL_LOTS) * 100),
      totalPopulation,
      totalSeniors,
      totalPwds
    };
  }, [residents]);

  const filteredResidents = useMemo(() => {
    let result = residents;
    if (filterBlock) result = result.filter(r => String(r.block) === filterBlock);
    if (filterLot) result = result.filter(r => String(r.lotNumber) === filterLot);
    if (filterOwnership) {
      result = result.filter(r => (r.propertyOwnershipType || 'Homeowner').toLowerCase() === filterOwnership.toLowerCase());
    }
    if (filterPriority === 'senior') {
      result = result.filter(r => parseInt(r.seniorCount || 0, 10) > 0);
    } else if (filterPriority === 'pwd') {
      result = result.filter(r => parseInt(r.pwdCount || 0, 10) > 0);
    } else if (filterPriority === 'no_emergency') {
      result = result.filter(r => !((r.emergencyContact || '').trim() || (r.emergencyPhone || '').trim()));
    } else if (filterPriority === 'inactive') {
      result = result.filter(r => (r.status || 'active').toLowerCase() === 'inactive');
    } else if (filterPriority === 'active') {
      result = result.filter(r => (r.status || 'active').toLowerCase() === 'active');
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(r =>
        (r.fullName || '').toLowerCase().includes(q) ||
        (r.username || '').toLowerCase().includes(q) ||
        (r.block || '').toLowerCase().includes(q) ||
        (r.lotNumber || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [residents, searchQuery, filterBlock, filterLot, filterOwnership, filterPriority]);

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
    if (!approvalSubTab || approvalSubTab === 'all') return filteredSignedAccounts;
    return filteredSignedAccounts.filter(acc => (acc.status || 'pending').toLowerCase() === approvalSubTab.toLowerCase());
  }, [filteredSignedAccounts, approvalSubTab]);

  return (
    <div className="adm-reports-container">
      {/* #15 Subdivision Occupancy, Population & Vulnerability Census Summary */}
      {accountTab === 'homeowners' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            marginBottom: '16px'
          }}
        >
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Subdivision Lot Occupancy
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0B2239' }}>
                {subdivisionCensus.occupiedLots} / {subdivisionCensus.totalLots}
              </span>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#16a34a' }}>
                ({subdivisionCensus.occupancyRate}% Occupied)
              </span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px' }}>
              Blocks 1–16 (Block 5 Amenities Excluded)
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Registered Population
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0B2239', marginTop: '4px' }}>
              {subdivisionCensus.totalPopulation} <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>Occupants</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px' }}>
              Total headcount across active households
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Senior Citizens (60+)
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#d97706', marginTop: '4px' }}>
              {subdivisionCensus.totalSeniors} <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>Seniors</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px' }}>
              Priority emergency &amp; disaster assistance
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              PWD Occupants
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>
              {subdivisionCensus.totalPwds} <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>Persons w/ Disability</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px' }}>
              Specialized evacuation &amp; response registry
            </div>
          </div>
        </div>
      )}

      <div className="account-tabs-row">
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button
            active={accountTab === 'homeowners'}
            variant={accountTab === 'homeowners' ? 'primary' : 'secondary'}
            count={residents.length}
            onClick={() => { setAccountTab('homeowners'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            Homeowners
          </Button>
          <Button
            active={accountTab === 'approvals'}
            variant={accountTab === 'approvals' ? 'primary' : 'secondary'}
            count={signedAccounts.length}
            onClick={() => { setAccountTab('approvals'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            Registrations & Approvals
          </Button>
        </div>

        {accountTab === 'approvals' && selectedSignedAccount && (
          <div className="account-actions">
            <button
              className="account-action-btn approve"
              onClick={() => { handleApprove(selectedSignedAccount); setSelectedSignedAccount(null); }}
            >
              Approve Selected
            </button>
            <button
              className="account-action-btn reject"
              onClick={() => { handleReject(selectedSignedAccount); setSelectedSignedAccount(null); }}
            >
              Reject Selected
            </button>
          </div>
        )}

        <div className="account-top-actions" style={{ display: 'flex', gap: '10px', alignItems: 'center', marginLeft: 'auto' }}>
          <Button onClick={() => setShowModal(true)}>
            Create Homeowner
          </Button>
        </div>
      </div>

      {/* View Mode Toggle Bar */}
      <ViewModeToggle
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showArchive={false}
      />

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
          },
          ...(accountTab === 'approvals'
            ? [
                {
                  label: 'Approval Status',
                  type: 'select',
                  value: approvalSubTab,
                  onChange: setApprovalSubTab,
                  options: [
                    { label: `All Applications (${signedAccounts.length})`, value: 'all' },
                    { label: `Pending Review (${pendingCount})`, value: 'pending' },
                    { label: `Approved (${approvedCount})`, value: 'approved' },
                    { label: `Rejected (${rejectedCount})`, value: 'rejected' }
                  ]
                }
              ]
            : []),
          ...(accountTab === 'homeowners'
            ? [
                {
                  label: 'Ownership Type',
                  type: 'select',
                  value: filterOwnership,
                  onChange: setFilterOwnership,
                  options: [
                    { label: 'All Residency Types', value: '' },
                    { label: 'Homeowner (Primary)', value: 'Homeowner' },
                    { label: 'Tenant / Renting', value: 'Tenant' },
                    { label: 'Family Member', value: 'Family Member' },
                    { label: 'Caretaker', value: 'Caretaker' }
                  ]
                },
                {
                  label: 'Census & Priority',
                  type: 'select',
                  value: filterPriority,
                  onChange: setFilterPriority,
                  options: [
                    { label: 'All Households', value: '' },
                    { label: 'With Senior Citizens (60+)', value: 'senior' },
                    { label: 'With PWD Occupants', value: 'pwd' },
                    { label: 'Missing Emergency Contact', value: 'no_emergency' },
                    { label: 'Active Residents Only', value: 'active' },
                    { label: 'Moved Out / Inactive', value: 'inactive' }
                  ]
                }
              ]
            : [])
        ]}
        onClear={clearFilters}
      />

      {accountTab === 'homeowners' && (
        viewMode === 'grid' ? (
          <HomeownerCardGrid
            items={filteredResidents}
            loading={loading}
            onView={handleView}
            onChangeCredentials={null}
            onDelete={null}
          />
        ) : (
          <HomeownerTable
            items={filteredResidents}
            loading={loading}
            initialLoadDone={initialLoadDone}
            onView={handleView}
            onChangeCredentials={null}
            onDelete={null}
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
        loadingDetails={loadingResidentDetails}
        totalResidentsCount={filteredResidents.length}
        currentResidentIndex={filteredResidents.findIndex(r => r.id === selectedResident?.id)}
        onNavigateResident={(idx) => {
          const target = filteredResidents[idx];
          if (target) handleView(target);
        }}
        onClose={() => setShowViewModal(false)}
        onRefresh={() => {
          fetchResidents();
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
        onCancel={() => setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false, reason: '' })}
      >
        {confirmDelete.type === 'signedAccount' && (
          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label htmlFor="staff_rejection_reason" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>
              Reason for Rejection (sent via email to applicant)
            </label>
            <textarea
              id="staff_rejection_reason"
              rows={3}
              value={confirmDelete.reason}
              onChange={(e) => setConfirmDelete(prev => ({ ...prev, reason: e.target.value }))}
              placeholder="e.g. Uploaded ID does not match Block/Lot or lot is already occupied..."
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                fontSize: '13px',
                fontFamily: 'inherit',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

export default Accounts;
