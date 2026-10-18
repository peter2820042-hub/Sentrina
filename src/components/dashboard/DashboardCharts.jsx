import React, { useState, useMemo } from 'react';


import {
  PieChart,
  Pie,
  Cell,
  LineChart, Line, AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import './DashboardCharts.css';

const BRAND_COLORS = {
  navy: '#0B2239',
  blue: '#3b82f6', // stronger blue
  sky: '#0284c7',
  emerald: '#059669',
  amber: '#d97706',
  rose: '#e11d48', // stronger red
  slate: '#94a3b8',// stronger slate
};

const BILL_STATUS_CONFIG = [
  { name: 'Paid', color: '#10b981' }, // Emerald green
  { name: 'Pending', color: '#f59e0b' }, // Amber / Yellow
  { name: 'Unpaid', color: '#ea580c' }, // Orange / Amber
  { name: 'Overdue', color: '#ef4444' }, // Red
];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
};

const DistributionDonutTabs = ({ billStatusData, billAmounts, paymentMethodData }) => {
  const [activeTab, setActiveTab] = useState('billStatus');

  // Bill Status Data calculation
  const billChartData = useMemo(() => {
    const byName = {};
    (billStatusData || []).forEach((item) => {
      byName[item.name] = { count: item.value || 0, amount: parseFloat(item.amount) || 0 };
    });
    return BILL_STATUS_CONFIG.map((s) => ({
      name: s.name,
      count: byName[s.name]?.count || 0,
      value: byName[s.name]?.amount || 0,
      color: s.color,
    }));
  }, [billStatusData]);

  const totalAmount = billAmounts?.total || 0;
  const paidAmount = billAmounts?.paid || 0;
  const collectionRate = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;
  const displayBillChartData = totalAmount > 0 ? billChartData : [{ name: 'No Invoices', value: 1, color: '#f1f5f9' }];

  // Payment Method Data calculation (GCash and Cash only)
  const PAYMENT_METHOD_COLORS = {
    'GCash': '#0ea5e9',
    'Cash': '#eab308'
  };

  const paymentChartData = useMemo(() => {
    const counts = { 'GCash': 0, 'Cash': 0 };
    (paymentMethodData || []).forEach(item => {
      const name = item.name;
      if (name === 'GCash' || (name || '').toLowerCase().includes('gcash')) {
        counts['GCash'] += (item.value || 0);
      } else {
        counts['Cash'] += (item.value || 0);
      }
    });

    return [
      { name: 'GCash', value: counts['GCash'], color: PAYMENT_METHOD_COLORS['GCash'] },
      { name: 'Cash', value: counts['Cash'], color: PAYMENT_METHOD_COLORS['Cash'] }
    ];
  }, [paymentMethodData]);

  const totalPayments = paymentChartData.reduce((sum, item) => sum + item.value, 0);
  const displayPaymentData = totalPayments > 0 ? paymentChartData : [{ name: 'No Payments', value: 1, color: '#f1f5f9' }];

  return (
    <div className="adm-chart-card">
      <div className="adm-chart-tab-header">
        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={`adm-chart-tab-btn ${activeTab === 'billStatus' ? 'active' : ''}`}
            onClick={() => setActiveTab('billStatus')}
          >
            Bill Status Overview
          </button>
          <button
            type="button"
            className={`adm-chart-tab-btn ${activeTab === 'paymentMethods' ? 'active' : ''}`}
            onClick={() => setActiveTab('paymentMethods')}
          >
            Payment Methods
          </button>
        </div>
      </div>

      {activeTab === 'billStatus' ? (
        <div className="adm-donut-body">
          <div className="adm-pie-chart-container">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={displayBillChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={totalAmount > 0 ? 3 : 0}
                  dataKey="value"
                  nameKey="name"
                  label={false}
                  stroke="none"
                >
                  {displayBillChartData.map((entry, index) => (
                    <Cell key={`bill-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {totalAmount > 0 && (
                  <Tooltip
                    formatter={(val, name) => [formatCurrency(val).replace('PHP', '₱').trim(), name]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#333333',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.2)',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#333333' }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="adm-donut-center">
              <span className="adm-donut-total">{collectionRate}%</span>
              <span className="adm-donut-label">
                {totalAmount > 0
                  ? `${formatCurrency(paidAmount).replace('PHP', '₱').trim()} / ${formatCurrency(totalAmount).replace('PHP', '₱').trim()}`
                  : 'Zero Active Invoices'}
              </span>
            </div>
          </div>

          <div className="adm-donut-legend-right">
            {billChartData.map((item, index) => {
              const pct = totalAmount > 0 ? ((item.value / totalAmount) * 100).toFixed(0) : 0;
              return (
                <div key={index} className="adm-legend-item">
                  <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="adm-legend-text">
                    {item.name}: <strong>{formatCurrency(item.value).replace('PHP', '₱').trim()}</strong> <small>({pct}%)</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="adm-donut-body">
          <div className="adm-pie-chart-container">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={displayPaymentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={totalPayments > 0 ? 3 : 0}
                  dataKey="value"
                  nameKey="name"
                  label={false}
                  stroke="none"
                >
                  {displayPaymentData.map((entry, index) => (
                    <Cell key={`pay-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {totalPayments > 0 && (
                  <Tooltip
                    formatter={(val, name) => [`${val} transaction(s)`, name]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#333333',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.2)',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#333333' }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="adm-donut-center">
              <span className="adm-donut-total">{totalPayments}</span>
              <span className="adm-donut-label">
                {totalPayments > 0 ? 'Total Transactions' : 'No Payments Yet'}
              </span>
            </div>
          </div>

          <div className="adm-donut-legend-right">
            {paymentChartData.map((item, index) => {
              const pct = totalPayments > 0 ? ((item.value / totalPayments) * 100).toFixed(0) : 0;
              return (
                <div key={index} className="adm-legend-item">
                  <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="adm-legend-text">
                    {item.name}: <strong>{item.value}</strong> <small>({pct}%)</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const MonthlyCollectionBar = ({ data }) => {
  const displayData = useMemo(() => {
    if (data && data.length > 0) return data;
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' }),
        billed: 0,
        collected: 0,
      });
    }
    return months;
  }, [data]);

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#000000' }}>Monthly Dues Collection</h3>
        <div style={{ display: 'flex', gap: '14px', fontSize: '12px', fontWeight: '500' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#059669' }}></span>
            <span style={{ color: '#475569' }}>Collected</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#38bdf8' }}></span>
            <span style={{ color: '#475569' }}>Billed</span>
          </div>
        </div>
      </div>
      <div className="adm-bar-chart-container">
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={displayData} margin={{ top: 12, right: 10, left: -10, bottom: 0 }}>
            <defs>
              {/* Billed: fades out gently before reaching bottom so green underneath stays vibrant and crisp */}
              <linearGradient id="colorBilledWave" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.28} />
                <stop offset="55%" stopColor="#38bdf8" stopOpacity={0.08} />
                <stop offset="90%" stopColor="#38bdf8" stopOpacity={0.0} />
              </linearGradient>
              {/* Collected: solid vibrant emerald green */}
              <linearGradient id="colorCollectedWave" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#059669" stopOpacity={0.35} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} horizontal={true} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#333333' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#333333' }}
              axisLine={false}
              tickLine={false}
              domain={[0, 'auto']}
              tickFormatter={(value) => formatCurrency(value).replace('₱', '')}
            />
            <Tooltip
              formatter={(value, name) => [
                formatCurrency(value),
                name === 'billed' ? 'Billed' : 'Collected',
              ]}
              labelFormatter={(label) => `Month: ${label}`}
              contentStyle={{
                backgroundColor: '#ffffff',
                color: '#333333',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(11,34,57,0.12)',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#333333' }}
              labelStyle={{ color: '#475569', fontWeight: 600, marginBottom: 4 }}
            />
            <Area
              type="monotone"
              dataKey="billed"
              name="billed"
              stroke="#0284c7"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorBilledWave)"
              dot={{ r: 3, fill: '#0284c7', strokeWidth: 1, stroke: '#ffffff' }}
              activeDot={{ r: 6, fill: '#0369a1', stroke: '#ffffff', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="collected"
              name="collected"
              stroke="#059669"
              strokeWidth={3.5}
              fillOpacity={1}
              fill="url(#colorCollectedWave)"
              dot={{ r: 4, fill: '#059669', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 7, fill: '#047857', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};


const PaymentMethodPie = ({ data }) => {
  const PAYMENT_METHOD_COLORS = {
    'GCash': '#0ea5e9',
    'Cash': '#eab308'
  };

  const chartData = useMemo(() => {
    const counts = { 'GCash': 0, 'Cash': 0 };
    (data || []).forEach(item => {
      const name = item.name;
      if (name === 'GCash' || (name || '').toLowerCase().includes('gcash')) {
        counts['GCash'] += (item.value || 0);
      } else {
        counts['Cash'] += (item.value || 0);
      }
    });

    return [
      { name: 'GCash', value: counts['GCash'], color: PAYMENT_METHOD_COLORS['GCash'] },
      { name: 'Cash', value: counts['Cash'], color: PAYMENT_METHOD_COLORS['Cash'] }
    ];
  }, [data]);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);
  const displayData = total > 0 ? chartData : [{ name: 'No Payments', value: 1, color: '#f1f5f9' }];

  return (
    <div className="adm-chart-card">
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#000000' }}>Payment Method Breakdown</h3>
      <div className="adm-pie-chart-container">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie
              data={displayData}
              cx="50%"
              cy="50%"
              innerRadius={65}
              outerRadius={88}
              paddingAngle={total > 0 ? 3 : 0}
              dataKey="value"
              nameKey="name"
              label={false}
              stroke="none"
            >
              {displayData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            {total > 0 && (
              <Tooltip
                formatter={(val, name) => [`${val} transaction(s)`, name]}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  color: '#333333',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 8px 24px rgba(11,34,57,0.2)',
                  fontSize: '12px',
                }}
                itemStyle={{ color: '#333333' }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="adm-donut-center">
          <span className="adm-donut-total">{total}</span>
          <span className="adm-donut-label">
            {total > 0 ? 'Total Collection' : 'No Payments Yet'}
          </span>
        </div>
      </div>
      <div className="adm-chart-legend">
        {chartData.map((item, index) => {
          const pct = total > 0 ? ((item.value / total) * 100).toFixed(0) : 0;
          return (
            <div key={index} className="adm-legend-item">
              <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
              <span className="adm-legend-text">
                {item.name}: <strong>{item.value}</strong> <small>({pct}%)</small>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};


const ViolationTrendArea = ({ data }) => {
  const displayData = useMemo(() => {
    if (!data || data.length === 0) {
      const months = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({
          label: d.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' }),
          count: 0,
        });
      }
      return months;
    }
    return data.map((item) => ({
      label: item.label || item.period,
      count: item.count || 0,
    }));
  }, [data]);

  const maxCount = Math.max(...displayData.map((d) => d.count), 1);

  return (
    <div className="adm-chart-card dark-theme">
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#ffffff', letterSpacing: '0.5px' }}>Violation Trends</h3>
      <div className="adm-line-chart-container">
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={displayData} margin={{ top: 12, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="violationGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#e11d48" stopOpacity={0.5} />
                <stop offset="95%" stopColor="#e11d48" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} horizontal={true} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              domain={[0, maxCount + 1]}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(11, 34, 57, 0.95)',
                color: '#ffffff',
                border: '1px solid rgba(225, 29, 72, 0.3)',
                borderRadius: '8px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#e11d48', fontWeight: 'bold' }}
              formatter={(value) => [`${value} incident(s)`, 'Violations']}
              labelStyle={{ color: '#94a3b8', fontWeight: 500, marginBottom: 4 }}
            />
            <Area
              type="monotone"
              dataKey="count"
              name="Violations"
              stroke="#e11d48"
              strokeWidth={3}
              fillOpacity={0.3}
              fill="#e11d48"
              activeDot={{ r: 6, fill: '#0B2239', stroke: '#e11d48', strokeWidth: 2 }}
              dot={{ r: 4, fill: '#0B2239', stroke: '#e11d48', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};



const ViolationBreakdownPie = ({ violationsByType = [], violationsByBlock = [] }) => {
  const [activeTab, setActiveTab] = useState('byType');

  const TYPE_PALETTE = ['#e11d48', '#f43f5e', '#fb7185', '#fda4af', '#e2e8f0'];
  const BLOCK_PALETTE = ['#0B2239', '#2563eb', '#0284c7', '#0d9488', '#10b981', '#f59e0b', '#8b5cf6'];

  const typeData = useMemo(() => {
    if (violationsByType && violationsByType.length > 0) {
      return violationsByType.map((item, idx) => ({
        name: item.name || 'Other',
        value: item.value || 0,
        color: TYPE_PALETTE[idx % TYPE_PALETTE.length]
      }));
    }
    return [
      { name: 'Parking', value: 0, color: '#e11d48' },
      { name: 'Noise', value: 0, color: '#f43f5e' },
      { name: 'Trash', value: 0, color: '#fb7185' }
    ];
  }, [violationsByType]);

  const blockData = useMemo(() => {
    if (violationsByBlock && violationsByBlock.length > 0) {
      return violationsByBlock.map((item, idx) => ({
        name: item.name || 'Unassigned',
        value: item.value || 0,
        color: BLOCK_PALETTE[idx % BLOCK_PALETTE.length]
      }));
    }
    return [{ name: 'Block 1', value: 0, color: BLOCK_PALETTE[0] }];
  }, [violationsByBlock]);

  const totalViolations = useMemo(() => {
    return (violationsByType || []).reduce((sum, item) => sum + (item.value || 0), 0);
  }, [violationsByType]);

  const hasTypeData = typeData.some(d => d.value > 0);
  const displayTypeData = hasTypeData ? typeData : [{ name: 'No Violations', value: 1, color: '#f1f5f9' }];

  const hasBlockData = blockData.some(d => d.value > 0);
  const displayBlockData = hasBlockData ? blockData : [{ name: 'No Violations', value: 1, color: '#f1f5f9' }];

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Community Violations Breakdown</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            Total Incidents: <strong style={{ color: '#e11d48' }}>{totalViolations}</strong>
          </p>
        </div>

        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={`adm-chart-tab-btn ${activeTab === 'byType' ? 'active' : ''}`}
            onClick={() => setActiveTab('byType')}
          >
            By Type
          </button>
          <button
            type="button"
            className={`adm-chart-tab-btn ${activeTab === 'byBlock' ? 'active' : ''}`}
            onClick={() => setActiveTab('byBlock')}
          >
            By Block
          </button>
        </div>
      </div>

      {activeTab === 'byType' && (
        <div className="adm-donut-body">
          <div className="adm-pie-chart-container" style={{ position: 'relative', height: 210 }}>
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={displayTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={hasTypeData ? 3 : 0}
                  dataKey="value"
                  stroke="none"
                >
                  {displayTypeData.map((entry, index) => (
                    <Cell key={`vtype-pie-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {hasTypeData && (
                  <Tooltip
                    formatter={(val, name) => [`${val} incident(s)`, name]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#333333',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.15)',
                      fontSize: '12px',
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="adm-donut-center">
              <span className="adm-donut-total" style={{ color: '#e11d48' }}>{totalViolations}</span>
              <span className="adm-donut-label">Violations</span>
            </div>
          </div>

          <div className="adm-donut-legend-right">
            {typeData.map((item, index) => {
              const pct = totalViolations > 0 ? ((item.value / totalViolations) * 100).toFixed(0) : 0;
              return (
                <div key={index} className="adm-legend-item">
                  <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="adm-legend-text">
                    {item.name}: <strong>{item.value}</strong> <small>({pct}%)</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'byBlock' && (
        <div className="adm-donut-body">
          <div className="adm-pie-chart-container" style={{ position: 'relative', height: 210 }}>
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={displayBlockData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={hasBlockData ? 3 : 0}
                  dataKey="value"
                  stroke="none"
                >
                  {displayBlockData.map((entry, index) => (
                    <Cell key={`vblock-pie-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {hasBlockData && (
                  <Tooltip
                    formatter={(val, name) => [`${val} incident(s)`, name]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#333333',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.15)',
                      fontSize: '12px',
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="adm-donut-center">
              <span className="adm-donut-total" style={{ color: '#e11d48' }}>{totalViolations}</span>
              <span className="adm-donut-label">Violations</span>
            </div>
          </div>

          <div className="adm-donut-legend-right">
            {blockData.map((item, index) => {
              const pct = totalViolations > 0 ? ((item.value / totalViolations) * 100).toFixed(0) : 0;
              return (
                <div key={index} className="adm-legend-item">
                  <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="adm-legend-text">
                    {item.name}: <strong>{item.value}</strong> <small>({pct}%)</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};


const ResidentPopulationCharts = ({ demographics = {} }) => {
  const [activeTab, setActiveTab] = useState('byType');

  const totalResidents = demographics?.totalResidents || 0;
  const totalHomeowners = demographics?.totalHomeowners || 0;
  const totalMembers = demographics?.totalHouseholdMembers || 0;

  // Tab 1: Total Community Composition (Homeowners vs Residents)
  const TYPE_COLORS = {
    'Homeowners': '#0B2239',
    'Resident': '#3b82f6'
  };

  const typeData = useMemo(() => [
    { name: 'Homeowners', value: totalHomeowners, color: TYPE_COLORS['Homeowners'] },
    { name: 'Resident', value: totalMembers, color: TYPE_COLORS['Resident'] }
  ], [totalHomeowners, totalMembers]);

  const hasTypeData = totalResidents > 0;
  const displayTypeData = hasTypeData ? typeData : [{ name: 'No Residents', value: 1, color: '#f1f5f9' }];

  // Tab 2: Entire Community Age Demographics
  const AGE_COLORS = {
    'Children (<13)': '#94a3b8',
    'Teens (13-17)': '#0284c7',
    'Adults (18-59)': '#10b981',
    'Seniors (60+)': '#f59e0b',
  };

  const ageData = useMemo(() => [
    { name: 'Children (<13)', value: demographics?.children || 0, color: AGE_COLORS['Children (<13)'] },
    { name: 'Teens (13-17)', value: demographics?.teens || 0, color: AGE_COLORS['Teens (13-17)'] },
    { name: 'Adults (18-59)', value: (demographics?.adults || 0) + (totalHomeowners || 0), color: AGE_COLORS['Adults (18-59)'] },
    { name: 'Seniors (60+)', value: demographics?.seniors || 0, color: AGE_COLORS['Seniors (60+)'] },
  ], [demographics, totalHomeowners]);

  const hasAgeData = ageData.some(d => d.value > 0);
  const displayAgeData = hasAgeData ? ageData : [{ name: 'No Data', value: 1, color: '#f1f5f9' }];

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>
            Total Community Residents
          </h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            Total Population in Sentrina: <strong style={{ color: '#0B2239' }}>{totalResidents}</strong>
          </p>
        </div>

        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={`adm-chart-tab-btn ${activeTab === 'byType' ? 'active' : ''}`}
            onClick={() => setActiveTab('byType')}
          >
            Resident Types
          </button>
          <button
            type="button"
            className={`adm-chart-tab-btn ${activeTab === 'byAge' ? 'active' : ''}`}
            onClick={() => setActiveTab('byAge')}
          >
            Age Groups
          </button>
        </div>
      </div>

      {activeTab === 'byType' && (
        <div className="adm-donut-body">
          <div className="adm-pie-chart-container" style={{ position: 'relative', height: 210 }}>
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={displayTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={hasTypeData ? 3 : 0}
                  dataKey="value"
                  stroke="none"
                >
                  {displayTypeData.map((entry, index) => (
                    <Cell key={`type-pie-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {hasTypeData && (
                  <Tooltip
                    formatter={(val, name) => [`${val} resident(s)`, name]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#333333',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.15)',
                      fontSize: '12px',
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="adm-donut-center">
              <span className="adm-donut-total">{totalResidents}</span>
              <span className="adm-donut-label">Total Residents</span>
            </div>
          </div>

          <div className="adm-donut-legend-right">
            {typeData.map((item, index) => {
              const pct = totalResidents > 0 ? ((item.value / totalResidents) * 100).toFixed(0) : 0;
              return (
                <div key={index} className="adm-legend-item">
                  <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="adm-legend-text">
                    {item.name}: <strong>{item.value}</strong> <small>({pct}%)</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'byAge' && (
        <div className="adm-donut-body">
          <div className="adm-pie-chart-container" style={{ position: 'relative', height: 210 }}>
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={displayAgeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={hasAgeData ? 3 : 0}
                  dataKey="value"
                  stroke="none"
                >
                  {displayAgeData.map((entry, index) => (
                    <Cell key={`age-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {hasAgeData && (
                  <Tooltip
                    formatter={(val, name) => [`${val} resident(s)`, name]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#333333',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.15)',
                      fontSize: '12px',
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="adm-donut-center">
              <span className="adm-donut-total">{totalResidents}</span>
              <span className="adm-donut-label">Total Residents</span>
            </div>
          </div>

          <div className="adm-donut-legend-right">
            {ageData.map((item, index) => {
              const pct = totalResidents > 0 ? ((item.value / totalResidents) * 100).toFixed(0) : 0;
              return (
                <div key={index} className="adm-legend-item">
                  <span className="adm-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="adm-legend-text">
                    {item.name}: <strong>{item.value}</strong> <small>({pct}%)</small>
                  </span>
                </div>
              );
            })}
            {demographics?.pwds > 0 && (
              <div className="adm-legend-item" style={{ marginTop: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span className="adm-legend-dot" style={{ backgroundColor: '#7c3aed' }} />
                <span className="adm-legend-text">
                  PWD Members: <strong style={{ color: '#7c3aed' }}>{demographics.pwds}</strong>
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DashboardCharts = ({ data }) => {
  const billStatusData = useMemo(() => {
    if (!data?.billStatusDistribution) return [];
    return data.billStatusDistribution;
  }, [data?.billStatusDistribution]);

  const revenueData = useMemo(() => {
    if (!data?.revenueTrend) return [];
    return data.revenueTrend.map((item) => ({
      label: item.label || item.period,
      billed: item.billed || 0,
      collected: item.paid || 0,
    }));
  }, [data?.revenueTrend]);

  const paymentMethodData = useMemo(() => {
    if (!data?.paymentsByMethod) return [];
    return data.paymentsByMethod;
  }, [data?.paymentsByMethod]);

  if (!data) {
    return (
      <div className="adm-charts-section">
        <div className="adm-chart-card"><div className="adm-no-data">Loading charts...</div></div>
        <div className="adm-chart-card"><div className="adm-no-data">Loading charts...</div></div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="adm-charts-section" style={{ marginTop: 0 }}>
        <DistributionDonutTabs 
          billStatusData={billStatusData} 
          billAmounts={data?.billAmounts} 
          paymentMethodData={paymentMethodData} 
        />
        <MonthlyCollectionBar data={revenueData} />
      </div>

      <div className="adm-charts-section" style={{ marginTop: 0 }}>
        <ResidentPopulationCharts 
          demographics={data?.residentDemographics} 
        />
        <ViolationBreakdownPie 
          violationsByType={data?.violationsByType} 
          violationsByBlock={data?.violationsByBlock} 
        />
      </div>
    </div>
  );
};

export default DashboardCharts;







