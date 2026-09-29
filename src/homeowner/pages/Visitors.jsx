import React, { useState, useEffect } from 'react';
import PreRegisterVisitorModal from '../../components/modals/PreRegisterVisitorModal';
import HomeownerVisitorTable from '../../components/table/HomeownerVisitorTable';
import '../../components/table/ViolationTable.css';
import '../../components/modals/CreateViolationModal.css';
import Button from '../../components/buttons/Button';
import './Visitors.css';
import { useToast } from '../../contexts/ToastContext';
import PageHeader from '../../layouts/PageHeader';
import { DashboardIcon } from '../../assets/Icons';

function Visitors({ user }) {
  const { showToast } = useToast();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State    
  const lotNumber = user?.lotNumber;
  const residentName = user?.fullName || user?.username || 'Resident';

  const fetchVisitors = async () => {
    if (!lotNumber) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`/api/visitors/user/${encodeURIComponent(lotNumber)}`);
      const data = await res.json();
      if (res.ok) {
        setVisitors(Array.isArray(data) ? data : []);
      } else {
        showToast('error', data.error || 'Failed to fetch expected visitors');
      }
    } catch {
      showToast('error', 'Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
  }, [lotNumber]);

  const handleRegisterVisitor = async (data) => {
    if (!data.visitorName.trim()) {
      showToast('error', 'Visitor name is required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/visitors/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_number: lotNumber,
          resident_name: residentName,
          visitor_name: data.visitorName,
          visitor_phone: data.contactNumber,
          expected_date: data.expectedDate,
          purpose: data.purpose,
          plate_number: data.plateNumber,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        showToast('success', 'Visitor pass registered! Guard station notified.');
        setShowModal(false);
        fetchVisitors();
      } else {
        showToast('error', resData.error || 'Failed to register visitor');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Connection error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelVisitor = async (id) => {
    if (!window.confirm('Cancel this visitor pass?')) return;

    try {
      const res = await fetch(`/api/visitors/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('info', 'Visitor record cancelled');
        fetchVisitors();
      } else {
        showToast('error', 'Failed to cancel visitor');
      }
    } catch {
      showToast('error', 'Failed to delete record');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '-';
    return new Date(timeStr).toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="visitors-page">
      <PageHeader
        icon={<DashboardIcon />}
        title="Expected Visitors"
        subtitle="Pre-register your upcoming guests so security can facilitate their entry smoothly"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowModal(true)}>Pre-register Visitor</Button>
        }
      />

      <div className="hvis-info-banner">
        <div className="banner-text">
          <strong>Gate Clearance Notice:</strong> Pre-registering your visitors allows guards to identify and grant entry without having to call or delay your guests at the gate.
        </div>
      </div>

      {loading ? (
        <div className="hvis-empty">
          <div className="hvis-spinner"></div>
          <p>Loading your visitor passes...</p>
        </div>
      ) : visitors.length === 0 ? (
        <div className="hvis-empty">
          <h3>No Expected Visitors</h3>
          <p>You have not logged any upcoming visitors. Click "+ Pre-register Visitor" whenever you are expecting guests or deliveries.</p>
        </div>
      ) : (
        
          <HomeownerVisitorTable 
            visitors={visitors} 
            formatDate={formatDate} 
            formatTime={formatTime} 
            onCancel={handleCancelVisitor} 
          />
    
      )}

      {/* Pre-register Modal */}
      <PreRegisterVisitorModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleRegisterVisitor}
        loading={submitting}
      />
    </div>
  );
}

export default Visitors;
