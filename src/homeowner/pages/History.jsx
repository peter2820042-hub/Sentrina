import React, { useState, useEffect } from 'react';
import HomeownerHistoryTable from '../../components/table/HomeownerHistoryTable';
import PageHeader from '../../layouts/PageHeader';
import './History.css';

function History({ user, defaultTab = 'bills' }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [bills, setBills] = useState([]);
  const [payments, setPayments] = useState([]);

  // Get user's lot number
  const lotNumber = user?.lotNumber;

   // Fetch all data from API
   useEffect(() => {
     if (!lotNumber) return;

     const fetchData = async () => {
       try {
         // Fetch bills
         const billsRes = await fetch(`/api/bills/user/${encodeURIComponent(lotNumber)}`);
         const billsData = await billsRes.json();
         setBills(billsData || []);

         // Fetch payments
         const paymentsRes = await fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}`);
         const paymentsData = await paymentsRes.json();
         setPayments(paymentsData || []);
       } catch (err) {
         console.error('Error fetching data:', err);
       }
     };

     fetchData();
   }, [lotNumber]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount || 0);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="history-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
        title="Billing & Payment History"
        subtitle="Review records of your previous billing statements and completed payments"
      />
      {/* Tabs */}
      <div className="history-tabs">
        <button
          className={`history-tab-btn ${activeTab === 'bills' ? 'active' : ''}`}
          onClick={() => setActiveTab('bills')}
        >
          Bills ({bills.length})
        </button>
        <button
          className={`history-tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          Payments ({payments.length})
        </button>
      </div>

      {/* Table Section */}
      <div className="history-table-section">
        {activeTab === 'bills' && (
          <HomeownerHistoryTable type="bills" data={bills} formatCurrency={formatCurrency} formatDate={formatDate} />
        )}

        {activeTab === 'payments' && (
          <HomeownerHistoryTable type="payments" data={payments} formatCurrency={formatCurrency} formatDate={formatDate} />
        )}
      </div>
    </div>
  );
}

export default History;