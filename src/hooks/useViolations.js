import { useState, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useViolations() {
  const [violations, setViolations] = useState([]);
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
      showToast('error', 'Unable to load registered homeowners. Please try again.');
      return [];
    }
  }, [showToast]);

  const fetchViolations = useCallback(async (params) => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set('page', params.currentPage);
      queryParams.set('limit', params.itemsPerPage);
      if (!params.isAdmin && !params.isStaff) queryParams.set('status', 'pending');
      if (params.filterBlock) queryParams.set('block', params.filterBlock);
      if (params.filterLot) queryParams.set('lotNumber', params.filterLot);
      if (params.filterType) queryParams.set('type', params.filterType);
      if (params.filterDate) queryParams.set('date', params.filterDate);
      if (params.searchQuery?.trim()) queryParams.set('q', params.searchQuery.trim());
      if (params.isArchived) queryParams.set('is_archived', 'true');

      const token = sessionStorage.getItem('jwt_token');
      const response = await fetch(`/api/violations?${queryParams.toString()}`, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (response.status === 401) {
        window.dispatchEvent(new CustomEvent('unauthorized_session'));
        return;
      }
      if (!response.ok) throw new Error('Failed to fetch violations');
      const data = await response.json();
      const violationsArray = Array.isArray(data?.data) ? data.data : [];
      setViolations(violationsArray);
      setTotalPages(data?.pagination?.totalPages || 1);
      setTotalCount(data?.pagination?.total || 0);
    } catch (err) {
      console.error('Error fetching violations:', err);
      setError('Failed to fetch violations');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveViolation = async (violationData, editingId = null) => {
    try {
      const url = editingId ? `/api/violations/${editingId}` : '/api/violations';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(violationData)
      });
      const data = await response.json();
      
      if (response.ok) {
        showToast(editingId ? 'updated' : 'success', editingId ? 'Violation record updated successfully!' : 'Violation record created successfully!');
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to save violation');
        return { success: false };
      }
    } catch (err) {
      console.error('Save violation error:', err);
      showToast('error', err.message === 'Failed to fetch' ? 'Cannot connect to server' : (err.message || 'Failed to save violation'));
      return { success: false };
    }
  };

  const deleteViolation = async (id) => {
    try {
      const response = await fetch(`/api/violations/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast('deleted', data.message || 'Violation removed successfully!');
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to remove violation');
        return { success: false };
      }
    } catch (err) {
      console.error('Delete violation network error:', err);
      showToast('error', 'Cannot connect to server');
      return { success: false };
    }
  };

  const restoreViolation = async (id) => {
    try {
      const response = await fetch(`/api/violations/${id}/restore`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast('success', 'Violation restored to active list successfully!');
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to restore violation');
        return { success: false };
      }
    } catch (err) {
      console.error('Restore violation network error:', err);
      showToast('error', 'Cannot connect to server');
      return { success: false };
    }
  };

  const updateViolationStatus = async (id, status) => {
    try {
      const response = await fetch(`/api/violations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        showToast('success', `Violation marked as ${status}!`);
        return { success: true };
      } else {
        const data = await response.json();
        showToast('error', data.error || `Failed to mark as ${status}`);
        return { success: false };
      }
    } catch (err) {
      console.error(`Error marking as ${status}:`, err);
      showToast('error', 'Cannot connect to server');
      return { success: false };
    }
  };

  const sendNotice = async (payload) => {
    try {
      const response = await fetch('/api/send-notice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        showToast('success', 'Notice sent to homeowner successfully!');
        return { success: true };
      } else {
        const data = await response.json();
        showToast('error', data.error || 'Failed to send notice');
        return { success: false };
      }
    } catch (err) {
      console.error('Error sending notice:', err);
      showToast('error', 'Failed to send notice');
      return { success: false };
    }
  };

  return {
    violations,
    residents,
    isLoading,
    error,
    totalPages,
    totalCount,
    fetchResidents,
    fetchViolations,
    saveViolation,
    deleteViolation,
    restoreViolation,
    updateViolationStatus,
    sendNotice
  };
}
