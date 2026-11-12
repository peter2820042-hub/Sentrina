import React, { useState, useMemo, useCallback } from 'react';

import './Accounts.css';
import CreateHomeownerModal from '../../components/modals/CreateHomeownerModal';
import HomeownerTable from '../../components/table/HomeownerTable';
import ViewHomeownersDetailsModal from '../../components/modals/ViewHomeownersDetailsModal';
import ViewSignedAccountModal from '../../components/modals/ViewSignedAccountModal';
import ChangeCredentialsModal from '../../components/modals/ChangeCredentialsModal';
import StaffTable from '../../components/table/StaffTable';
import SignedAccountsTable from '../../components/table/SignedAccountsTable';
import CreateStaffModal from '../../components/modals/CreateStaffModal';
import Button, { ViewModeToggle } from '../../components/buttons/Button';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import { HomeownerCardGrid, StaffCardGrid, SignedAccountsCardGrid } from '../../components/cards/AccountsCards';

import { useHomeowners } from '../../hooks/useHomeowners';
import { useAccounts } from '../../hooks/useAccounts';
import { useSignedAccounts } from '../../hooks/useSignedAccounts';
import { useToast } from '../../contexts/ToastContext';
import { RESIDENTIAL_BLOCKS, getLotsForBlock, TOTAL_RESIDENTIAL_LOTS } from '../../constants/subdivisionLots';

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
  const [approvalSubTab, setApprovalSubTab] = useState('all');

  // Homeowner Modal State
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedHomeowner, setSelectedHomeowner] = useState(null);
  const [selectedHouseInfo, setSelectedHouseInfo] = useState(null);
  const [selectedBills, setSelectedBills] = useState([]);
  const [selectedViolations, setSelectedViolations] = useState([]);
  const [loadingHomeownerDetails, setLoadingHomeownerDetails] = useState(false);
  const [formData, setFormData] = useState({
    username: '', password: '', first_name: '', last_name: '', email: '', phone: '', block: '', lot_number: ''
  });
  const [submittingHomeowner, setSubmittingHomeowner] = useState(false);

  // Staff Modal State
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountsFormData, setAccountsFormData] = useState({
    username: '', password: '', first_name: '', last_name: '', email: '', phone: '', position: '', role: 'staff'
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

  // Master Calamba Sentrina blocks and lots (#10) + Demographic & Occupancy summary (#15)
  const availableBlocks = useMemo(() => {
    return RESIDENTIAL_BLOCKS.map(b => String(b.block));
  }, []);

  const availableLots = useMemo(() => {
    if (filterBlock) {
      return getLotsForBlock(filterBlock);
    }
    const lots = new Set();
    [...homeowners, ...signedAccounts].forEach(item => {
      const lot = item.lotNumber || item.lot_number;
      if (lot) lots.add(String(lot));
    });
    return Array.from(lots).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [homeowners, signedAccounts, filterBlock]);

  const subdivisionCensus = useMemo(() => {
    const activeHomeowners = homeowners.filter(h => (h.status || 'active') === 'active');
    const occupiedLotsSet = new Set();
    let totalPopulation = 0;
    let totalSeniors = 0;
    let totalPwds = 0;

    activeHomeowners.forEach(h => {
      if (h.block && h.lotNumber) {
        occupiedLotsSet.add(`${h.block}-${h.lotNumber}`);
      }
      totalPopulation += Math.max(1, parseInt(h.totalOccupants || 1, 10));
      totalSeniors += Math.max(0, parseInt(h.seniorCount || 0, 10));
      totalPwds += Math.max(0, parseInt(h.pwdCount || 0, 10));
    });

    return {
      occupiedLots: occupiedLotsSet.size,
      totalLots: TOTAL_RESIDENTIAL_LOTS,
      occupancyRate: Math.round((occupiedLotsSet.size / TOTAL_RESIDENTIAL_LOTS) * 100),
      totalPopulation,
      totalSeniors,
      totalPwds
    };
  }, [homeowners]);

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
    setLoadingHomeownerDetails(true);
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
    } finally {
      setLoadingHomeownerDetails(false);
    }
  };

  // Staff Handlers
  const handleAccountInputChange = (e) => setAccountsFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleAccountPasswordGenerated = useCallback(
    (password) => setAccountsFormData(prev => ({ ...prev, password })),
    []
  );

  const handleAddStaffClick = async () => {
    const nextUsername = await generateNextUsername('staff');
    setAccountsFormData({
      username: nextUsername,
      password: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      position: '',
      role: 'staff'
    });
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
    loading: false,
    reason: ''
  });

  const handleDeleteAccount = (account) => {
    setConfirmDelete({
      show: true,
      item: account,
      type: 'staff',
      loading: false,
      reason: ''
    });
  };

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
        await deleteHomeowner(confirmDelete.item.id);
      } else if (confirmDelete.type === 'staff') {
        await deleteAccount(confirmDelete.item.id, confirmDelete.item.role);
      } else if (confirmDelete.type === 'signedAccount') {
        await rejectAccount(confirmDelete.item, confirmDelete.reason);
      }
      setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false, reason: '' });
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
      loading: false,
      reason: ''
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
    if (filterOwnership) {
      result = result.filter(h => (h.propertyOwnershipType || 'Homeowner').toLowerCase() === filterOwnership.toLowerCase());
    }
    if (filterPriority === 'senior') {
      result = result.filter(h => parseInt(h.seniorCount || 0, 10) > 0);
    } else if (filterPriority === 'pwd') {
      result = result.filter(h => parseInt(h.pwdCount || 0, 10) > 0);
    } else if (filterPriority === 'no_emergency') {
      result = result.filter(h => !((h.emergencyContact || '').trim() || (h.emergencyPhone || '').trim()));
    } else if (filterPriority === 'inactive') {
      result = result.filter(h => (h.status || 'active').toLowerCase() === 'inactive');
    } else if (filterPriority === 'active') {
      result = result.filter(h => (h.status || 'active').toLowerCase() === 'active');
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(h =>
        (h.fullName || '').toLowerCase().includes(q) ||
        (h.username || '').toLowerCase().includes(q) ||
        (h.block || '').toLowerCase().includes(q) ||
        (h.lotNumber || '').toLowerCase().includes(q) ||
        (h.email || '').toLowerCase().includes(q) ||
        (h.phone || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [homeowners, searchQuery, filterBlock, filterLot, filterOwnership, filterPriority]);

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
    if (!approvalSubTab || approvalSubTab === 'all') return filteredSignedAccounts;
    return filteredSignedAccounts.filter(acc => (acc.status || 'pending').toLowerCase() === approvalSubTab.toLowerCase());
  }, [filteredSignedAccounts, approvalSubTab]);

  return (
      <div className="adm-reports-container">
        {/* #15 Subdivision Occupancy, Population & Vulnerability Census Summary */}
        <div
          className="mobile-kpi-grid"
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

        <div className="account-tabs-row">
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button
            active={accountTab === 'homeowners'}
            variant={accountTab === 'homeowners' ? 'primary' : 'secondary'}
            count={homeowners.length}
            onClick={() => { setAccountTab('homeowners'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            Homeowners
          </Button>
          <Button
            active={accountTab === 'staff'}
            variant={accountTab === 'staff' ? 'primary' : 'secondary'}
            count={accounts.length}
            onClick={() => { setAccountTab('staff'); setSelectedSignedAccount(null); clearFilters(); }}
          >
            Staff Personnel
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

        <ViewModeToggle
          className="accounts-view-mode-toggle"
          style={{ flex: 1, marginBottom: 0 }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showArchive={false}
          rightActions={
            <>
              <Button onClick={() => setShowModal(true)}>
                Create Homeowner
              </Button>
              <Button onClick={handleAddStaffClick} variant="secondary">
                Create Staff Member
              </Button>
            </>
          }
        />
      </div>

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
              ]
        }
        onClear={clearFilters}
      />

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
            error={signedAccountsError}
            onApprove={handleApprove}
            onReject={handleReject}
            onView={handleViewSignedAccount}
            onRowClick={setSelectedSignedAccount}
            showActions={true}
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
        resident={selectedHomeowner}
        houseInfo={selectedHouseInfo}
        bills={selectedBills}
        violations={selectedViolations}
        loadingDetails={loadingHomeownerDetails}
        totalResidentsCount={filteredHomeowners.length}
        currentResidentIndex={filteredHomeowners.findIndex(h => h.id === selectedHomeowner?.id)}
        onNavigateResident={(idx) => {
          const target = filteredHomeowners[idx];
          if (target) handleView(target);
        }}
        onClose={() => setShowViewModal(false)}
        onRefresh={() => {
          fetchHomeowners();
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
        onInputChange={handleAccountInputChange}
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
        onCancel={() => setConfirmDelete({ show: false, item: null, type: 'homeowner', loading: false, reason: '' })}
      >
        {confirmDelete.type === 'signedAccount' && (
          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label htmlFor="rejection_reason" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>
              Reason for Rejection (sent via email to applicant)
            </label>
            <textarea
              id="rejection_reason"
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
