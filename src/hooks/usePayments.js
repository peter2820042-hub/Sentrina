import { useState, useCallback } from 'react';

export function usePayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchPayments = useCallback(async (params) => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      queryParams.set('page', params.currentPage);
      queryParams.set('limit', params.itemsPerPage);
      if (params.filterMethod) queryParams.set('method', params.filterMethod);
      if (params.filterStatus) queryParams.set('status', params.filterStatus);
      if (params.filterBlock) queryParams.set('block', params.filterBlock);
      if (params.filterLot) queryParams.set('lotNumber', params.filterLot);
      if (params.filterDate) queryParams.set('date', params.filterDate);
      if (params.searchQuery?.trim()) queryParams.set('q', params.searchQuery.trim());

      const response = await fetch(`/api/payments?${queryParams.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch payments');
      const data = await response.json();
      const paymentsArray = Array.isArray(data?.data) ? data.data : [];
      setPayments(paymentsArray);
      setTotalPages(data?.pagination?.totalPages || 1);
      setTotalCount(data?.pagination?.total || 0);
      setError(null);
    } catch (err) {
      setError('Failed to fetch payments');
      console.error('Error fetching payments:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    payments,
    loading,
    error,
    totalPages,
    totalCount,
    fetchPayments
  };
}
