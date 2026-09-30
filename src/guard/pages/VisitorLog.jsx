import React, { useState, useEffect } from 'react';
import SearchFilter from '../../components/shared/SearchFilter';
import VisitorLogTable from '../../components/table/VisitorLogTable';
import '../../components/table/Table.css';
import LogWalkInModal from '../../components/modals/LogWalkInModal';
import '../../components/modals/CreateViolationModal.css';
import Button from '../../components/buttons/Button';
import './VisitorLog.css';
import { useToast } from '../../contexts/ToastContext';
import PageHeader from '../../layouts/PageHeader';
import { DashboardIcon } from '../../assets/Icons';

function VisitorLog({ user }) {
  const { showToast } = useToast();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [homeowners, setHomeowners] = useState([]);
  const [uniqueBlocks, setUniqueBlocks] = useState([]);
  

  
  
  
  
  
  

  
  const fetchHomeowners = async () => {
    try {
      const res = await fetch('/api/homeowners');
      if (res.ok) {
        const data = await res.json();
        setHomeowners(data);
        const blocks = [...new Set(data.map(h => h.block).filter(Boolean))].sort((a, b) => a - b);
        setUniqueBlocks(blocks);
      }
    } catch (err) {
      console.error('Error fetching homeowners:', err);
    }
  };

  useEffect(() => {
    fetchHomeowners();
  }, []);

  const fetchVisitors = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', currentPage);
      params.set('limit', itemsPerPage);
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      if (searchTerm.trim()) params.set('q', searchTerm.trim());

      const res = await fetch(`/api/visitors/all?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        const visitorsArray = Array.isArray(data?.data) ? data.data : [];
        setVisitors(visitorsArray);
        setTotalPages(data?.pagination?.totalPages || 1);
        setTotalCount(data?.pagination?.total || 0);
      } else {
        showToast('error', data.error || 'Failed to fetch visitor logs');
      }
    } catch {
      showToast('error', 'Cannot reach server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
  }, [currentPage, itemsPerPage, statusFilter, searchTerm]);

  const handleTimeIn = async (id, name) => {
    try {
      const res = await fetch(`/api/visitors/${id}/time-in`, { method: 'PUT' });
      const data = await res.json();
      if (res.ok) {
        showToast('success', `${name} granted entry. Time-in recorded!`);
        fetchVisitors();
      } else {
        showToast('error', data.error || 'Failed to record entry');
      }
    } catch {
      showToast('error', 'Server error');
    }
  };

  const handleTimeOut = async (id, name) => {
    try {
      const res = await fetch(`/api/visitors/${id}/time-out`, { method: 'PUT' });
      const data = await res.json();
      if (res.ok) {
        showToast('info', `${name} marked as departed. Time-out recorded!`);
        fetchVisitors();
      } else {
        showToast('error', data.error || 'Failed to record exit');
      }
    } catch {
      showToast('error', 'Server error');
    }
  };

  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    if (!lotNumber || !visitorName) {
      showToast('error', 'Lot Number and Visitor Name are required');
      return;
    }

    try {
      const res = await fetch('/api/visitors/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_number: lotNumber,
          resident_name: residentName,
          visitor_name: visitorName,
          visitor_phone: visitorPhone,
          purpose,
          plate_number: plateNumber,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast('success', 'Walk-in visitor granted entry & logged!');
        setShowWalkInModal(false);
        setLotNumber('');
        setResidentName('');
        setVisitorName('');
        setVisitorPhone('');
        setPurpose('');
        setPlateNumber('');
        fetchVisitors();
      } else {
        showToast('error', data.error || 'Failed to log walk-in visitor');
      }
    } catch {
      showToast('error', 'Error recording walk-in');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '-';
    return new Date(timeStr).toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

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

  const filteredVisitors = visitors.filter((v) => {
    const matchesSearch =
      v.visitor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.lot_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.plate_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.resident_name?.toLowerCase().includes(searchTerm.toLowerCase());

    if (statusFilter === 'all') return matchesSearch;
    return matchesSearch && v.status === statusFilter;
  });

  return (
    <div className="guard-visitor-page">
      <PageHeader
        icon={<DashboardIcon 
          infoNotice={{ label: 'Gate Clearance Notice', text: 'Verify visitor identities against pre-registered lists before granting subdivision access.' }}/>}
        title="Gate Visitor Management"
        subtitle="Verify pre-registered visitors, register walk-in guests, and log entry/exit times"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowWalkInModal(true)}>Log Walk-in Visitor</Button>
        }
      />

      {/* Control bar */}
      
        <SearchFilter 
          searchQuery={searchTerm}
          onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
          searchPlaceholder="Search visitor name, lot number, plate number..."
          filters={[
            {
              type: 'select',
              label: 'Visitor Status',
              value: statusFilter,
              onChange: (val) => { setStatusFilter(val); setCurrentPage(1); },
              options: [
                { label: 'All Logs', value: 'all' },
                { label: 'Expected (Pending Entry)', value: 'expected' },
                { label: 'Inside Subdivision', value: 'arrived' },
                { label: 'Departed (Cleared)', value: 'departed' }
              ]
            }
          ]}
        />
    {loading ? (
        <div className="gv-empty">
          <div className="gv-spinner"></div>
          <p>Loading gate records...</p>
        </div>
      ) : (
        
        <VisitorLogTable 
          visitors={filteredVisitors}
          formatDate={formatDate}
          formatTime={formatTime}
          onTimeIn={handleTimeIn}
          onTimeOut={handleTimeOut}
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
              <option value={10}>10 / page</option>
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

      
      <LogWalkInModal
        show={showWalkInModal}
        onClose={() => setShowWalkInModal(false)}
        onSuccess={() => { showToast('Walk-in entry logged', 'success'); fetchVisitors(); }}
        homeowners={homeowners}
        uniqueBlocks={uniqueBlocks}
      />
    </div>
  );
}


export default VisitorLog;
