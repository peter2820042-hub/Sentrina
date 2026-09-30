import React, { useState, useEffect, useMemo } from 'react';
import ViolationReportsTable from '../table/ViolationReportsTable';

import SearchFilter from '../../components/shared/SearchFilter';
import PageHeader from '../../layouts/PageHeader';
import ReviewViolationReportModal from '../modals/ReviewViolationReportModal';
import Button from '../../components/buttons/Button';
import { useToast } from '../../contexts/ToastContext';
import './ViolationReports.css';
import ConfirmDialog from './ConfirmDialog';
import '../table/Table.css';

const getViolationTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('parking')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('waste')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('pet')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('noise')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('damage')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('construction')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


const violationTypes = ['Illegal Parking', 'Waste Disposal', 'Pet Violation', 'Noise after hours', 'Property Damage', 'Unauthorized Construction', 'Other'];

function ViolationReportsPage({ isEmbedded = false }) {
  const { showToast } = useToast();

  const [reports, setReports] = useState([]);
  const [residents, setResidents] = useState([]);
  const [filteredResidents, setFilteredResidents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [selectedReport, setSelectedReport] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({ show: false, id: null });

  useEffect(() => {
    const fetchResidents = async () => {
      try {
        const residentsRes = await fetch('/api/homeowners');
        if (!residentsRes.ok) throw new Error('Failed to fetch homeowners');
        const residentsData = await residentsRes.json();
        const residentsArray = Array.isArray(residentsData) ? residentsData : (residentsData.homeowners || []);
        setResidents(residentsArray);
        setFilteredResidents(residentsArray);
      } catch (err) {
        console.error('Error fetching homeowners:', err);
      }
    };

    const fetchReports = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set('page', currentPage);
        params.set('limit', itemsPerPage);
        if (filterStatus) params.set('status', filterStatus);
        if (filterBlock) params.set('block', filterBlock);
        if (filterLot) params.set('lotNumber', filterLot);
        if (filterType) params.set('type', filterType);
        if (filterDate) params.set('date', filterDate);
        if (searchQuery.trim()) params.set('q', searchQuery.trim());

        const response = await fetch(`/api/violations/reports?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch violation reports');
        const data = await response.json();
        const reportsArray = Array.isArray(data?.data) ? data.data : [];
        setReports(reportsArray);
        setTotalPages(data?.pagination?.totalPages || 1);
        setTotalCount(data?.pagination?.total || 0);
      } catch (err) {
        console.error('Error fetching violation reports:', err);
        setError('Failed to load data. Please check if the server is running.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchResidents();
    fetchReports();
  }, [currentPage, itemsPerPage, filterBlock, filterLot, filterType, filterDate, filterStatus, searchQuery]);

  const uniqueBlocks = useMemo(() => [...new Set(residents.map(r => r.block).filter(Boolean))].sort(), [residents]);

  const clearFilters = () => {
    setFilterBlock('');
    setFilterLot('');
    setFilterType('');
    setFilterDate('');
    setFilterStatus('');
    setCurrentPage(1);
  };

  const handleBlockChange = (e) => {
    const selectedBlock = e.target.value;
    setFilterBlock(selectedBlock);
    if (selectedBlock) {
      setFilteredResidents(residents.filter(r => r.block === selectedBlock));
    } else {
      setFilteredResidents(residents);
    }
    setCurrentPage(1);
  };

  const handleLotChange = (e) => {
    setFilterLot(e.target.value);
    setCurrentPage(1);
  };

  const handleReview = (report) => {
    setSelectedReport(report);
    setShowReviewModal(true);
  };

  const handleReviewSubmit = async (reportId, action, reviewNotes) => {
    setActionLoading(true);
    try {
      const endpoint = action === 'approve' ? `/api/violations/reports/${reportId}/approve` : `/api/violations/reports/${reportId}/reject`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewNotes })
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', action === 'approve' ? 'Report approved and violation created!' : 'Report rejected successfully.');
        setShowReviewModal(false);
        setSelectedReport(null);
        setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: action === 'approve' ? 'approved' : 'rejected', review_notes: reviewNotes } : r));
      } else {
        showToast('error', data.error || `Failed to ${action} report`);
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteReport = (reportId) => {
    setConfirmDelete({ show: true, id: reportId });
  };

  const confirmDeleteReport = async () => {
    const reportId = confirmDelete.id;
    setConfirmDelete({ show: false, id: null });
    setActionLoading(true);
    try {
      const response = await fetch(`/api/violations/reports/${reportId}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', 'Violation report deleted successfully');
        setReports(prev => prev.filter(r => r.id !== reportId));
      } else {
        showToast('error', data.error || 'Failed to delete report');
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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

  const statusClass = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'pending': return 'vt-status-pending';
      case 'approved': return 'vt-status-paid'; // approved translates to green/paid visual
      case 'rejected': return 'vt-status-rejected';
      default: return 'vt-status-pending';
    }
  };

  return (
    <div className={`vr-container ${isEmbedded ? 'vr-embedded' : ''}`}>
      {!isEmbedded && (
        <PageHeader
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          infoNotice={{ label: 'Community Reporting Notice', text: 'Review resident-submitted complaints and verify evidence before issuing official violation tickets.' }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          }
          title="Violation Reports"
          subtitle="Review and verify homeowner-submitted violation reports"
        />
      )}

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search reports..."
        filters={[
          {
            type: 'select',
            label: 'Status',
            value: filterStatus,
            onChange: setFilterStatus,
            options: ['pending', 'approved', 'rejected']
          },
          {
            type: 'select',
            label: 'Block',
            value: filterBlock,
            onChange: handleBlockChange,
            options: uniqueBlocks
          },
          {
            type: 'select',
            label: 'Lot',
            value: filterLot,
            onChange: handleLotChange,
            options: filterBlock ? [...new Set(filteredResidents.filter(r => r.block === filterBlock).map(r => r.lotNumber).filter(Boolean))].sort() : [],
            disabled: !filterBlock
          },
          {
            type: 'select',
            label: 'Type',
            value: filterType,
            onChange: setFilterType,
            options: violationTypes
          },
          {
            type: 'date',
            label: 'Incident Date',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={clearFilters}
      />

      {isLoading ? (
        <div className="vr-empty-card">
          <div className="vr-spinner"></div>
          <p>Loading violation reports...</p>
        </div>
      ) : error ? (
        <div className="vr-empty-card">
          <p>{error}</p>
        </div>
      ) : reports.length === 0 ? (
        <section className="vt-table-section">
          <div className="vt-section-header">
            <h3 className="vt-section-title">Reported Violations</h3>
          </div>
          <div className="vt-table-container">
            <table className="vt-table">
              <tbody>
                <tr>
                  <td colSpan={9} className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">No Reports Found</p>
                        <p className="vt-empty-message">There are no violation reports matching your filters.</p>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          </section>
        ) : (
        <section className="vt-table-section">
          <div className="vt-section-header">
            <h3 className="vt-section-title">Reported Violations</h3>
          </div>
          <div className="vt-table-container">
            <table className="vt-table">
              <thead>
                <tr>
                  <th>Ref No.</th>
                  <th>Resident Name</th>
                  <th>Block</th>
                  <th>Lot</th>
                  <th>Violation Type</th>
                  <th>Incident Date</th>
                  <th>Status</th>
                  <th>Date Reported</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => {
                  const isPending = report.status === 'pending';
                  return (
                    <tr key={report.id} className={!isPending ? 'row-resolved' : ''}>
                      <td>
                        <span className="vt-ref-number">{report.reference_number || `VR - ${report.id}`}</span>
                      </td>
                      <td>{report.resident_name || '-'}</td>
                      <td>{report.block || '-'}</td>
                      <td>{report.lot_number || '-'}</td>
                      <td>
                        <span className="vt-type-badge" style={{ backgroundColor: getViolationTypeColor(report.violation_type).bg, color: getViolationTypeColor(report.violation_type).text }}>{report.violation_type}</span>
                      </td>
                      <td>{formatDate(report.incident_date)}</td>
                      <td>
                        <span className={`vt-status-badge ${statusClass(report.status)}`}>
                          {(report.status || 'pending').toLowerCase()}
                        </span>
                      </td>
                      <td>{formatDate(report.created_at)}</td>
                      <td>
                        <Button
                          item={report}
                          onView={isPending ? () => handleReview(report) : undefined}
                          showView={isPending}
                          viewLabel="View"
                          onDelete={() => handleDeleteReport(report.id)}
                          showDelete={true}
                          variant="violation"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </section>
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

      <ConfirmDialog
        show={confirmDelete.show}
        title="Delete Report"
        message="Are you sure you want to delete this report? This cannot be undone."
        onConfirm={confirmDeleteReport}
        onCancel={() => setConfirmDelete({ show: false, id: null })}
        confirmText="Delete"
        variant="danger"
      />

      <ReviewViolationReportModal
        show={showReviewModal}
        report={selectedReport}
        loading={actionLoading}
        onClose={() => {
          setShowReviewModal(false);
          setSelectedReport(null);
        }}
        onSubmit={handleReviewSubmit}
      />
    </div>
  );
}

export default ViolationReportsPage;
