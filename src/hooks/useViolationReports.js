import { useState, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useViolationReports() {
  const [reports, setReports] = useState([]);
  const [residents, setResidents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const { showToast } = useToast();

  const fetchResidents = useCallback(async () => {
    try {
      const residentsRes = await fetch('/api/homeowners');
      if (!residentsRes.ok) throw new Error('Failed to fetch homeowners');
      const residentsData = await residentsRes.json();
      const residentsArray = Array.isArray(residentsData) ? residentsData : (residentsData.homeowners || []);
      setResidents(residentsArray);
      return residentsArray;
    } catch (err) {
      console.error('Error fetching homeowners:', err);
      return [];
    }
  }, []);

  const fetchReports = useCallback(async (params) => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set('page', params.currentPage);
      queryParams.set('limit', params.itemsPerPage);
      if (params.filterStatus) queryParams.set('status', params.filterStatus);
      if (params.filterBlock) queryParams.set('block', params.filterBlock);
      if (params.filterLot) queryParams.set('lotNumber', params.filterLot);
      if (params.filterType) queryParams.set('type', params.filterType);
      if (params.filterDate) queryParams.set('date', params.filterDate);
      if (params.searchQuery?.trim()) queryParams.set('q', params.searchQuery.trim());
      if (params.isArchived) queryParams.set('is_archived', 'true');

      const token = sessionStorage.getItem('jwt_token');
      const response = await fetch(`/api/violations/reports?${queryParams.toString()}`, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (response.status === 401) {
        window.dispatchEvent(new CustomEvent('unauthorized_session'));
        return;
      }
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
  }, []);

  const reviewReport = async (reportId, action, reviewNotes, penalty, offenseCount) => {
    try {
      const token = sessionStorage.getItem('jwt_token');
      const endpoint = action === 'approve' ? `/api/violations/reports/${reportId}/approve` : `/api/violations/reports/${reportId}/reject`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reviewNotes, penalty, offenseCount })
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', action === 'approve' ? 'Report approved and violation created!' : 'Report rejected successfully.');
        return { success: true };
      } else {
        showToast('error', data.error || `Failed to ${action} report`);
        return { success: false, error: data.error };
      }
    } catch {
      showToast('error', 'Failed to connect to server');
      return { success: false };
    }
  };

  const deleteReport = async (reportId) => {
    try {
      const token = sessionStorage.getItem('jwt_token');
      const response = await fetch(`/api/violations/reports/${reportId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast('deleted', data.message || 'Violation report removed successfully!');
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to remove report');
        return { success: false };
      }
    } catch {
      showToast('error', 'Failed to connect to server');
      return { success: false };
    }
  };

  const restoreReport = async (reportId) => {
    try {
      const token = sessionStorage.getItem('jwt_token');
      const response = await fetch(`/api/violations/reports/${reportId}/restore`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast('success', 'Violation report restored successfully!');
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to restore report');
        return { success: false };
      }
    } catch {
      showToast('error', 'Failed to connect to server');
      return { success: false };
    }
  };

  return {
    reports,
    residents,
    isLoading,
    error,
    totalPages,
    totalCount,
    fetchResidents,
    fetchReports,
    reviewReport,
    deleteReport,
    restoreReport
  };
}
