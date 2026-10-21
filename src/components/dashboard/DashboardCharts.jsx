import React, { useState, useEffect, useMemo } from 'react';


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



const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [], violationsByBlock = [] }) => {
  const [viewTab, setViewTab] = useState('infractions'); // 'infractions' | 'hotspots' | 'statusMix'
  const [periodTab, setPeriodTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly'
  const [governanceData, setGovernanceData] = useState(null);

  useEffect(() => {
    const fetchGov = async () => {
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const res = await fetch('/api/violations/analytics', {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (res.ok) {
          const json = await res.json();
          setGovernanceData(json);
        }
      } catch (e) {
        console.warn('Failed to load violation analytics:', e.message);
      }
    };
    fetchGov();
  }, []);

  const activePeriodData = useMemo(() => {
    if (viewTab === 'hotspots') {
      if (governanceData?.hotspotBlocks && governanceData.hotspotBlocks.length > 0) {
        return governanceData.hotspotBlocks.map(b => ({
          name: b.block_name,
          value: b.count
        }));
      }
      return violationsByBlock || [];
    }
    if (viewTab === 'statusMix') {
      return (governanceData?.statusDistribution || []).map(item => ({
        name: item.status_group,
        value: item.count,
        amount: item.amount
      }));
    }
    if (periodTab === 'daily') return topViolationsPeriod?.daily || [];
    if (periodTab === 'weekly') return topViolationsPeriod?.weekly || [];
    if (periodTab === 'monthly') return topViolationsPeriod?.monthly || [];
    return topViolationsPeriod?.allTime || violationsByType || [];
  }, [viewTab, periodTab, topViolationsPeriod, violationsByType, violationsByBlock, governanceData]);

  const totalPeriodIncidents = useMemo(() => {
    return (activePeriodData || []).reduce((sum, item) => sum + (item.value || 0), 0);
  }, [activePeriodData]);

  // Distinct vibrant color palette for each violation type
  const VIOLATION_TYPE_COLORS = {
    'Illegal Parking': '#e11d48',       // Rose / Crimson Red
    'Waste Disposal': '#059669',        // Emerald Green
    'Noise after hours': '#d97706',     // Amber / Warm Orange
    'Noise Disturbance': '#d97706',     // Amber
    'Unauthorized Construction': '#7c3aed', // Purple
    'Pet Violation': '#0284c7',         // Sky Blue
    'Speeding': '#ea580c',              // Deep Orange
    'Block 1': '#0284c7',               // Ocean Blue
    'Block 2': '#059669',               // Emerald
    'Block 3': '#d97706',               // Amber
    'Block 4': '#7c3aed',               // Purple
    'Block 5': '#e11d48',               // Crimson
  };

  const FALLBACK_PALETTE = ['#e11d48', '#0284c7', '#059669', '#d97706', '#7c3aed', '#db2777', '#0d9488'];

  const getViolationColor = (name, index) => {
    if (VIOLATION_TYPE_COLORS[name]) return VIOLATION_TYPE_COLORS[name];
    // Check partial matches (e.g. "Parking" in "Illegal Parking")
    const lower = (name || '').toLowerCase();
    if (lower.includes('park')) return '#e11d48';
    if (lower.includes('waste') || lower.includes('trash')) return '#059669';
    if (lower.includes('noise')) return '#d97706';
    if (lower.includes('pet')) return '#0284c7';
    if (lower.includes('speed')) return '#ea580c';
    if (lower.includes('construct')) return '#7c3aed';
    return FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
  };

  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month'
  };

  const getSubLabel = () => {
    if (viewTab === 'hotspots') return 'Subdivision Infractions Grouped by Block';
    if (viewTab === 'statusMix') return 'Collection & Status Distribution Breakdown';
    return `${periodLabels[periodTab]}: ${totalPeriodIncidents} Recorded`;
  };

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>
            {viewTab === 'hotspots' ? 'Subdivision Hotspot Blocks' : viewTab === 'statusMix' ? 'Collection & Status Mix' : 'Top Community Violations'}
          </h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            {viewTab === 'infractions' ? (
              <>{periodLabels[periodTab]}: <strong style={{ color: '#e11d48' }}>{totalPeriodIncidents} Recorded</strong></>
            ) : (
              getSubLabel()
            )}
          </p>
        </div>

        {/* TOP TABS: Mode switch */}
        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={`adm-chart-tab-btn ${viewTab === 'infractions' ? 'active' : ''}`}
            onClick={() => setViewTab('infractions')}
          >
            Infractions
          </button>
          <button
            type="button"
            className={`adm-chart-tab-btn ${viewTab === 'hotspots' ? 'active' : ''}`}
            onClick={() => setViewTab('hotspots')}
          >
            Hotspots
          </button>
          <button
            type="button"
            className={`adm-chart-tab-btn ${viewTab === 'statusMix' ? 'active' : ''}`}
            onClick={() => setViewTab('statusMix')}
          >
            Status Mix
          </button>
        </div>
      </div>

      <div style={{ minHeight: '230px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        {activePeriodData.length === 0 || totalPeriodIncidents === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 0', color: '#94a3b8', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <svg width="36" height="36" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ margin: '0 auto 8px', opacity: 0.5 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: 500 }}>No violations recorded for this period</p>
            <span style={{ fontSize: '11px', color: '#cbd5e1' }}>Community is clear &amp; safe</span>
          </div>
        ) : (
          <div>
            <div style={{ width: '100%', height: '190px' }}>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart
                  data={activePeriodData.slice(0, 5)}
                  margin={{ top: 12, right: 20, left: -15, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                    interval={0}
                    tickFormatter={(val) => {
                      if (!val) return '';
                      if (val.length > 13) return `${val.substring(0, 11)}...`;
                      return val;
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    domain={[0, 'auto']}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(241, 245, 249, 0.6)' }}
                    formatter={(val) => [`${val} incident(s)`, 'Count']}
                    labelFormatter={(name) => `Violation: ${name}`}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[6, 6, 0, 0]}
                    barSize={40}
                  >
                    {activePeriodData.slice(0, 5).map((entry, index) => (
                      <Cell 
                        key={`bar-${index}`} 
                        fill={getViolationColor(entry.name, index)} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Color Legend Bar beneath the chart */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
              {activePeriodData.slice(0, 5).map((item, index) => {
                const itemColor = getViolationColor(item.name, index);
                const pct = totalPeriodIncidents > 0 ? ((item.value / totalPeriodIncidents) * 100).toFixed(0) : 0;
                return (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#475569' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: itemColor, display: 'inline-block' }} />
                    <span style={{ fontWeight: 500 }}>{item.name}:</span>
                    <strong style={{ color: '#0f172a' }}>{item.value}</strong>
                    <span style={{ color: '#94a3b8' }}>({pct}%)</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Tabs Selection: ALWAYS VISIBLE even if 0 records */}
        {viewTab === 'infractions' && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '14px', paddingTop: '8px', borderTop: '1px solid #f8fafc' }}>
            <div className="adm-chart-tabs-pill">
              <button
                type="button"
                className={`adm-chart-tab-btn ${periodTab === 'daily' ? 'active' : ''}`}
                onClick={() => setPeriodTab('daily')}
              >
                Daily
              </button>
              <button
                type="button"
                className={`adm-chart-tab-btn ${periodTab === 'weekly' ? 'active' : ''}`}
                onClick={() => setPeriodTab('weekly')}
              >
                Weekly
              </button>
              <button
                type="button"
                className={`adm-chart-tab-btn ${periodTab === 'monthly' ? 'active' : ''}`}
                onClick={() => setPeriodTab('monthly')}
              >
                Monthly
              </button>
            </div>
          </div>
        )}
      </div>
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


// =============================================================
// Standalone Governance Section: Hotspots & Status Mix (No KPIs)
// =============================================================
const ViolationGovernanceCards = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGov = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const res = await fetch('/api/violations/analytics', {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (res.ok) {
          const json = await res.json();
          setAnalytics(json);
        }
      } catch (e) {
        console.warn('Failed to load violation analytics:', e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchGov();

    window.addEventListener('dashboard_update', fetchGov);
    return () => window.removeEventListener('dashboard_update', fetchGov);
  }, []);

  const hotspotBlocks = analytics?.hotspotBlocks || [];
  const statusDistribution = analytics?.statusDistribution || [];

  const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#64748b'];

  if (loading && !analytics) {
    return null;
  }

  return (
    <div className="adm-charts-section" style={{ marginTop: 0 }}>
      {/* Card 1: Subdivision Hotspot Blocks */}
      <div className="adm-chart-card">
        <div className="adm-chart-header" style={{ marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Subdivision Hotspot Blocks</h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              Infraction incidents aggregated by block location
            </p>
          </div>
        </div>

        <div style={{ height: '210px', width: '100%' }}>
          {hotspotBlocks.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px' }}>
              No block infractions recorded yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hotspotBlocks} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="block_name" tick={{ fontSize: 11, fill: '#64748b' }} angle={-25} textAnchor="end" />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B2239', color: '#fff', borderRadius: '8px', border: 'none', fontSize: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={22} name="Violations" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Card 2: Collection & Status Mix */}
      <div className="adm-chart-card">
        <div className="adm-chart-header" style={{ marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Collection &amp; Status Mix</h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              Paid vs Unpaid vs Warning distribution
            </p>
          </div>
        </div>

        <div style={{ height: '210px', width: '100%' }}>
          {statusDistribution.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px' }}>
              No status records available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="count"
                  nameKey="status_group"
                  cx="50%"
                  cy="45%"
                  innerRadius={46}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {statusDistribution.map((entry, index) => (
                    <Cell key={`gov-cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name, item) => [
                    `${val} citation(s) (₱${(item.payload.amount || 0).toLocaleString()})`,
                    name
                  ]}
                  contentStyle={{ backgroundColor: '#0B2239', color: '#fff', borderRadius: '8px', border: 'none', fontSize: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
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
          topViolationsPeriod={data?.topViolationsPeriod}
          violationsByType={data?.violationsByType} 
          violationsByBlock={data?.violationsByBlock}
        />
      </div>
    </div>
  );
};

export default DashboardCharts;







