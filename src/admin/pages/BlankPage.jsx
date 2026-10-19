import React, { useState } from 'react';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import { ClipboardListIcon } from '../../assets/Icons';
import './BlankPage.css';

function BlankPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const handleClear = () => {
    setSearchQuery('');
    setFilterMethod('');
    setFilterStatus('');
    setFilterBlock('');
    setFilterLot('');
    setFilterDate('');
  };

  const paymentFilters = [
    {
      label: 'Payment Method',
      type: 'select',
      value: filterMethod,
      onChange: setFilterMethod,
      options: [
        { label: 'All Methods', value: '' },
        { label: 'Cash', value: 'cash' },
        { label: 'GCash', value: 'gcash' },
        { label: 'PayMongo', value: 'paymongo' },
        { label: 'Bank Transfer', value: 'bank_transfer' },
      ]
    },
    {
      label: 'Status',
      type: 'select',
      value: filterStatus,
      onChange: setFilterStatus,
      options: [
        { label: 'All Statuses', value: '' },
        { label: 'Paid', value: 'paid' },
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ]
    },
    {
      label: 'Block',
      type: 'select',
      value: filterBlock,
      onChange: setFilterBlock,
      options: [
        { label: 'All Blocks', value: '' },
        { label: 'Block 1', value: '1' },
        { label: 'Block 2', value: '2' },
        { label: 'Block 3', value: '3' },
        { label: 'Block 4', value: '4' },
      ]
    },
    {
      label: 'Lot',
      type: 'select',
      value: filterLot,
      onChange: setFilterLot,
      options: [
        { label: 'All Lots', value: '' },
        ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
      ]
    },
    {
      label: 'Month & Year',
      type: 'month',
      value: filterDate,
      onChange: setFilterDate
    }
  ];

  return (
    <div className="blank-page-container">
      <PageHeader
        icon={<ClipboardListIcon />}
        title="Payment SearchFilter Preview"
        subtitle="SearchFilter layout customized for the Payments Page"
      />

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search payments by resident, lot, PayMongo reference..."
        filters={paymentFilters}
        onClear={handleClear}
      />

      <div className="blank-page-content">
        <div className="sf-preview-info">
          <h4>Payment Filters Preview &amp; Active Values</h4>
          <div className="sf-preview-values">
            <p><strong>Search Query:</strong> {searchQuery || 'None'}</p>
            <p><strong>Payment Method:</strong> {filterMethod || 'All'}</p>
            <p><strong>Status:</strong> {filterStatus || 'All'}</p>
            <p><strong>Block:</strong> {filterBlock ? `Block ${filterBlock}` : 'All'}</p>
            <p><strong>Lot:</strong> {filterLot ? `Lot ${filterLot}` : 'All'}</p>
            <p><strong>Month &amp; Year:</strong> {filterDate || 'None'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BlankPage;
