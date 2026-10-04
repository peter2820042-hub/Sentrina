import { useState, useCallback, useMemo } from 'react';
import { useToast } from '../contexts/ToastContext';

export function useAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showToast } = useToast();

  const fetchAuditLogs = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/audit-logs');
      if (!response.ok) throw new Error('Failed to fetch audit logs');
      const data = await response.json();
      
      const mappedLogs = (Array.isArray(data) ? data : []).map(log => ({
        id: log.id,
        user: log.user_name || 'System',
        userRole: log.user_role || 'N/A',
        action: log.action || 'Unknown',
        module: log.module || 'General',
        description: log.description || '',
        status: log.status || 'success',
        timestamp: log.timestamp,
        profileImage: log.profile_image
      }));
      
      setLogs(mappedLogs);
      setError(null);
    } catch (err) {
      setError('Failed to fetch audit logs');
      console.error('Error fetching audit logs:', err);
      showToast('error', 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const moduleOptions = useMemo(() => {
    return [...new Set(logs.map(l => l.module).filter(Boolean))].sort();
  }, [logs]);

  const roleOptions = useMemo(() => {
    return [...new Set(logs.map(l => l.userRole).filter(Boolean))].sort();
  }, [logs]);

  const statusOptions = useMemo(() => {
    return [...new Set(logs.map(l => (l.status || '').toLowerCase()).filter(Boolean))].sort();
  }, [logs]);

  return {
    logs,
    loading,
    error,
    moduleOptions,
    roleOptions,
    statusOptions,
    fetchAuditLogs
  };
}
