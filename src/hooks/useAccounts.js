import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  
  const { showToast } = useToast();

  const [accountsError, setAccountsError] = useState(null);

  const fetchAccounts = useCallback(async () => {
    setAccountsLoading(true);
    setAccountsError(null);
    try {
      const response = await fetch('/api/accounts');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      let allAccounts = Array.isArray(data.accounts) ? data.accounts : [];
      const staffAccounts = allAccounts.filter(acc => acc.role === 'staff');
      setAccounts(staffAccounts);
    } catch (err) {
      console.error('Error fetching accounts:', err);
      setAccountsError('Failed to fetch accounts');
    } finally {
      setAccountsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const registerAccount = async (formData) => {
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', `${formData.role === 'staff' ? 'Staff' : 'Account'} created successfully!`);
        fetchAccounts();
        return { success: true };
      } else {
        showToast('error', data.error || data.message || 'Failed to create account');
        return { success: false };
      }
    } catch (error) {
      console.error('Error creating account:', error);
      showToast('error', error.message === 'Failed to fetch'
        ? 'Cannot connect to server. Please ensure the backend is running.'
        : 'An error occurred. Please try again.');
      return { success: false };
    }
  };

  const updateAccount = async (updatedData, role) => {
    try {
      const response = await fetch(`/api/accounts/${role}/${updatedData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });

      const data = await response.json();
      if (response.ok) {
        showToast('success', `${role.toUpperCase()} account updated successfully!`);
        fetchAccounts();
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to update account');
        return { success: false };
      }
    } catch (error) {
      console.error('Error updating account:', error);
      showToast('error', 'An error occurred. Please try again.');
      return { success: false };
    }
  };

  const deleteAccount = async (id, role) => {
    try {
      const response = await fetch(`/api/accounts/${role}/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (response.ok) {
        showToast('deleted', `Account deleted successfully.`, { title: 'Deleted' });
        fetchAccounts();
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to delete account');
        return { success: false };
      }
    } catch (error) {
      console.error('Error deleting account:', error);
      showToast('error', 'An error occurred while deleting account.');
      return { success: false };
    }
  };

  const generateNextUsername = async (role) => {
    try {
      const response = await fetch('/api/accounts');
      const data = await response.json();
      const accountsList = data.accounts.filter(acc => acc.role === role);
      const nextNum = accountsList.length + 1;
      return `${role}${nextNum}`;
    } catch (error) {
      console.error(`Error fetching ${role} count:`, error);
      return `${role}1`;
    }
  };

  return {
    accounts,
    accountsLoading,
    fetchAccounts,
    registerAccount,
    updateAccount,
    deleteAccount,
    generateNextUsername,
    accountsError
  };
}
