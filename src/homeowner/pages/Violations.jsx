import React, { useState, useEffect } from 'react';
import HomeownerViolationsTable from '../../components/table/HomeownerViolationsTable';
import { useNavigate } from 'react-router-dom';
import './Violations.css';
import { useToast } from '../../contexts/ToastContext';
import PageHeader from '../../layouts/PageHeader';
import { ViolationsIcon } from '../../assets/Icons';
import CreateReportViolationModal from '../../components/modals/CreateReportViolationModal';
import ViewViolationsModal from '../../components/modals/ViewViolationsModal';
import PayViolationModal from '../../components/modals/PayViolationModal';
import Button from '../../components/buttons/Button';
import '../../components/table/Table.css';

function Violations({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState(null);
  const [violationToPay, setViolationToPay] = useState(null);

  const lotNumber = user?.lotNumber;

  const fetchViolations = async () => {
    if (!lotNumber) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`/api/violations/user/${encodeURIComponent(lotNumber)}`);
      const data = await response.json();

      if (response.ok) {
        setViolations(Array.isArray(data) ? data : []);
      } else {
        showToast('error', data.error || 'Failed to fetch violations');
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchViolations();
    window.addEventListener('dashboard_update', fetchViolations);
    return () => window.removeEventListener('dashboard_update', fetchViolations);
  }, [lotNumber]);

  const handleReportSubmit = async (formData) => {
    try {
      const response = await fetch('/api/violations/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        showToast('success', data.message || 'Violation report submitted successfully!');
        setShowReportModal(false);
        fetchViolations();
      } else {
        showToast('error', data.error || 'Failed to submit report');
      }
    } catch {
      showToast('error', 'Failed to connect to server');
    }
  };

  const formatCurrency = (amt) => {
    const num = Number(amt) || 0;
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(num);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Removed unused stats variables

  const filteredViolations = violations;

  return (
    <div className="violations-container">
      <PageHeader
        icon={<ViolationsIcon />}
        title="My Violations"
        subtitle="Review community notices, penalties, and submit incident concerns"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowReportModal(true)}>Report a Violation</Button>
        }
      />

      {/* Content Section */}
      {!lotNumber ? (
        <div className="hv-empty-card">
          <p>No property / lot number assigned to your account. Please consult the admin office.</p>
        </div>
      ) : loading ? (
        <div className="hv-empty-card">
          <div className="hv-spinner"></div>
          <p>Loading your violation records...</p>
        </div>
      ) : (
        <HomeownerViolationsTable violations={filteredViolations} formatDate={formatDate} formatCurrency={formatCurrency} onView={setSelectedViolation} onPay={(v) => setViolationToPay(v)} />
      )}

      {/* Details Modal */}
      <ViewViolationsModal
        show={!!selectedViolation}
        violation={selectedViolation}
        variant="homeowner"
        formatDate={formatDate}
        onClose={() => setSelectedViolation(null)}
        onPay={(violation) => {
          setSelectedViolation(null);
          setViolationToPay(violation);
        }}
      />

      {/* Report Modal */}
      <CreateReportViolationModal
        show={showReportModal}
        user={user}
        onClose={() => setShowReportModal(false)}
        onSubmit={handleReportSubmit}
      />

      {/* Pay Violation Modal */}
      <PayViolationModal
        show={!!violationToPay}
        violation={violationToPay}
        onClose={() => setViolationToPay(null)}
        onSubmit={(data) => {
          showToast('success', data.message || 'Payment submitted successfully!');
          fetchViolations();
        }}
      />
    </div>
  );
}

export default Violations;
