import { useState, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useBilling() {
  const [bills, setBills] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState(null);

  const { showToast } = useToast();

  const fetchResidents = useCallback(async () => {
    try {
      const response = await fetch('/api/homeowners');
      const data = await response.json();
      setResidents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching homeowners:', error);
    }
  }, []);

  const fetchBills = useCallback(async (params) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set('page', params.currentPage);
      queryParams.set('limit', params.itemsPerPage);
      if (params.filterBlock) queryParams.set('block', params.filterBlock);
      if (params.filterLot) queryParams.set('lotNumber', params.filterLot);
      if (params.filterType) queryParams.set('type', params.filterType);
      if (params.filterStatus) queryParams.set('status', params.filterStatus);
      if (params.filterDate) queryParams.set('date', params.filterDate);
      if (params.searchQuery?.trim()) queryParams.set('q', params.searchQuery.trim());

      const response = await fetch(`/api/bills?${queryParams.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch bills');
      const data = await response.json();
      const billsArray = Array.isArray(data?.data) ? data.data : [];
      setBills(billsArray);
      setTotalPages(data?.pagination?.totalPages || 1);
      setTotalCount(data?.pagination?.total || 0);
    } catch (error) {
      console.error('Error fetching bills:', error);
      setError('Failed to fetch bills');
      showToast('error', 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const saveBill = async (billData, editingId = null) => {
    try {
      const url = editingId ? `/api/bills/${editingId}` : '/api/bills';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(billData)
      });

      const result = await response.json();

      if (response.ok) {
        showToast(editingId ? 'updated' : 'success', editingId ? 'Bill updated successfully!' : 'Bill created successfully!');
        return { success: true };
      } else {
        showToast('error', result.error || 'Failed to save bill');
        return { success: false };
      }
    } catch (error) {
      console.error('Error saving bill:', error);
      showToast('error', 'Failed to save bill');
      return { success: false };
    }
  };

  const deleteBill = async (id) => {
    try {
      const response = await fetch(`/api/bills/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      const data = await response.json();
      if (response.ok) {
        showToast('deleted', data.message || 'Bill deleted successfully!');
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to delete bill');
        return { success: false };
      }
    } catch {
      showToast('error', 'Cannot connect to server');
      return { success: false };
    }
  };

  const generateDues = async (payload) => {
    try {
      const response = await fetch('/api/bills/generate-dues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', data.message || `Generated ${data.generated} bill(s)`);
        if (data.idempotent) {
          showToast('info', `Already generated: ${data.generated} bills exist for this period.`);
        }
        return { success: true };
      } else {
        showToast('error', data.error || 'Failed to generate dues');
        return { success: false };
      }
    } catch {
      showToast('error', 'Failed to connect to server');
      return { success: false };
    }
  };

  const payCash = async (billId, cashTendered, changeAmount) => {
    try {
      const response = await fetch(`/api/bills/${billId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'paid', cash_tendered: cashTendered, change_amount: changeAmount })
      });

      if (response.ok) {
        showToast('success', 'Cash payment confirmed and recorded successfully!');
        return { success: true };
      } else {
        const data = await response.json();
        showToast('error', data.error || 'Failed to process cash payment');
        return { success: false };
      }
    } catch (error) {
      console.error('Error recording cash payment:', error);
      showToast('error', 'An error occurred while processing the payment.');
      return { success: false };
    }
  };

  const sendNotice = async (bill) => {
    try {
      const response = await fetch('/api/notifications/send-notice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lot_number: bill.lotNumber,
          block: bill.block,
          title: `Bill Notice: ${bill.billType || 'Bill'}`,
          message: `This is a notice regarding your ${bill.billType || 'bill'} (Ref: ${bill.billReference || 'N/A'}) dated ${bill.dueDate || 'N/A'}. Amount: ₱${bill.amount || 0}.`,
          send_to_all: false
        })
      });

      if (response.ok) {
        showToast('success', 'Notice sent to homeowner successfully!');
        return { success: true };
      } else {
        const data = await response.json();
        showToast('error', data.error || 'Failed to send notice');
        return { success: false };
      }
    } catch (error) {
      console.error('Error sending notice:', error);
      showToast('error', 'Failed to send notice');
      return { success: false };
    }
  };

  return {
    bills,
    residents,
    loading,
    totalPages,
    totalCount,
    fetchResidents,
    fetchBills,
    saveBill,
    deleteBill,
    generateDues,
    payCash,
    sendNotice,
    error
  };
}
