import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useSignedAccounts(onHomeownerAdded) {
  const [signedAccounts, setSignedAccounts] = useState([]);
  const [signedAccountsLoading, setSignedAccountsLoading] = useState(true);
  const { showToast } = useToast();

  const [error, setError] = useState(null);

  const fetchSignedAccounts = useCallback(async () => {
    setSignedAccountsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/signed-accounts');
      if (!response.ok) {
        throw new Error('Failed to fetch signed accounts');
      }
      const data = await response.json();
      const allAccounts = Array.isArray(data.accounts) ? data.accounts : [];
      setSignedAccounts(allAccounts);
    } catch (err) {
      console.error('Error fetching signed accounts:', err);
      setError('Failed to fetch signed accounts');
    } finally {
      setSignedAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSignedAccounts();
  }, [fetchSignedAccounts]);

  const approveAccount = async (account) => {
    try {
      const response = await fetch(`/api/signed-accounts/${account.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', data.message || 'Account approved successfully!');
        fetchSignedAccounts();
        if (onHomeownerAdded) {
          onHomeownerAdded();
        }
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to approve account');
        return { success: false };
      }
    } catch (error) {
      console.error('Error approving account:', error);
      showToast('error', 'An error occurred. Please try again.');
      return { success: false };
    }
  };

  const rejectAccount = async (account, reason = '') => {
    try {
      const response = await fetch(`/api/signed-accounts/${account.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      const data = await response.json();
      if (response.ok) {
        showToast('deleted', data.message || 'Account registration rejected.', { title: 'Rejected' });
        fetchSignedAccounts();
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to reject account');
        return { success: false };
      }
    } catch (error) {
      console.error('Error rejecting account:', error);
      showToast('error', 'An error occurred. Please try again.');
      return { success: false };
    }
  };

  return {
    signedAccounts,
    signedAccountsLoading,
    fetchSignedAccounts,
    approveAccount,
    rejectAccount,
    error
  };
}
