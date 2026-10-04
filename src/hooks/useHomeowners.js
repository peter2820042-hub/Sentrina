import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useHomeowners() {
  const [homeowners, setHomeowners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const { showToast } = useToast();

  const fetchHomeowners = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/homeowners');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      const homeownersData = Array.isArray(data) ? data : (data.homeowners || []);
      setHomeowners(homeownersData);
    } catch (error) {
      console.error('Error fetching homeowners:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running on port 3001.'
        : error.message);
    } finally {
      setLoading(false);
      setInitialLoadDone(true);
    }
  }, [showToast]);

  useEffect(() => {
    fetchHomeowners();
  }, [fetchHomeowners]);

  const addHomeowner = async (formData) => {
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
        showToast('success', 'Homeowner added successfully!');
        fetchHomeowners();
        return { success: true };
      } else {
        showToast('error', data.error || data.message || 'Failed to add homeowner');
        return { success: false };
      }
    } catch (error) {
      console.error('Error adding homeowner:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : 'An error occurred. Please try again.');
      return { success: false };
    }
  };

  const deleteHomeowner = async (id) => {
    try {
      const response = await fetch(`/api/homeowners/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', 'Homeowner deleted successfully!');
        fetchHomeowners();
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to delete homeowner');
        return { success: false };
      }
    } catch (error) {
      console.error('Error deleting homeowner:', error);
      showToast('error', 'An error occurred. Please try again.');
      return { success: false };
    }
  };

  return {
    homeowners,
    loading,
    initialLoadDone,
    fetchHomeowners,
    addHomeowner,
    deleteHomeowner
  };
}
