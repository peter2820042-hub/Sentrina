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

  // Payment Method Data calculation
  const PAYMENT_METHOD_COLORS = {
    'GCash': '#0ea5e9',
    'Cash': '#eab308',
    'QR Ph': '#22c55e',
    'Card': '#ef4444',
    'Online': '#6366f1',
    'Other': '#94a3b8'
  };

  const paymentChartData = useMemo(() => {
    if (!paymentMethodData || paymentMethodData.length === 0) {
      return [
        { name: 'GCash', value: 0, color: PAYMENT_METHOD_COLORS['GCash'] },
        { name: 'Cash', value: 0, color: PAYMENT_METHOD_COLORS['Cash'] },
        { name: 'QR Ph', value: 0, color: PAYMENT_METHOD_COLORS['QR Ph'] },
        { name: 'Card', value: 0, color: PAYMENT_METHOD_COLORS['Card'] },
        { name: 'Online', value: 0, color: PAYMENT_METHOD_COLORS['Online'] },
      ];
    }
    return paymentMethodData.map((item) => ({
      ...item,
      color: PAYMENT_METHOD_COLORS[item.name] || '#e2e8f0',
    }));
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
              contentStyle={{
                backgroundColor: '#ffffff',
                color: '#333333',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(11,34,57,0.2)',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#333333' }}
              formatter={(value, name) => [
                formatCurrency(value),
                name === 'billed' ? 'Billed' : 'Collected',
              ]}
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
    'Cash': '#eab308',
    'QR Ph': '#22c55e',
    'Card': '#ef4444',
    'Online': '#6366f1',
    'Other': '#94a3b8'
  };

  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return [
        { name: 'GCash', value: 0, color: PAYMENT_METHOD_COLORS['GCash'] },
        { name: 'Cash', value: 0, color: PAYMENT_METHOD_COLORS['Cash'] },
        { name: 'QR Ph', value: 0, color: PAYMENT_METHOD_COLORS['QR Ph'] },
        { name: 'Card', value: 0, color: PAYMENT_METHOD_COLORS['Card'] },
        { name: 'Online', value: 0, color: PAYMENT_METHOD_COLORS['Online'] },
      ];
    }
    return data.map((item) => ({
      ...item,
      color: PAYMENT_METHOD_COLORS[item.name] || '#e2e8f0',
    }));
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



const ViolationTypesDonut = ({ data }) => {
  const displayData = useMemo(() => {
    if (!data || data.length === 0) {
      return [
        { name: 'Parking', value: 0 },
        { name: 'Noise', value: 0 },
        { name: 'Trash', value: 0 },
        { name: 'Pets', value: 0 },
        { name: 'Speeding', value: 0 }
      ];
    }
    return data.map((item) => ({
      name: item.name || 'Other',
      value: item.value || item.count || 0,
    }));
  }, [data]);

  const total = displayData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#000000' }}>Top Violation Types</h3>
        <span style={{ fontSize: '12px', fontWeight: '600', color: '#e11d48', background: '#ffe4e6', padding: '3px 9px', borderRadius: '12px' }}>
          {total} Total Reported
        </span>
      </div>
      <div className="adm-bar-chart-container">
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={displayData} margin={{ top: 12, right: 15, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} horizontal={true} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#333333' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
              padding={{ left: 20, right: 20 }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#333333' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              domain={[0, 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                color: '#333333',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(11,34,57,0.2)',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#e11d48', fontWeight: 600 }}
              formatter={(val) => [`${val} incident(s)`, 'Recorded']}
              labelStyle={{ color: '#475569', fontWeight: 600, marginBottom: 4 }}
            />
            <Area
              type="monotone"
              dataKey="value"
              name="Violations"
              stroke="#e11d48"
              strokeWidth={3}
              fillOpacity={0.3}
              fill="#e11d48"
              dot={{ r: 4, fill: '#e11d48', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 7, fill: '#e11d48', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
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

  const violationTrendData = useMemo(() => {
    if (!data?.violationTrends) return [];
    return data.violationTrends;
  }, [data?.violationTrends]);

  if (!data) {
    return (
      <div className="adm-charts-section">
        <div className="adm-chart-card"><div className="adm-no-data">Loading charts...</div></div>
        <div className="adm-chart-card"><div className="adm-no-data">Loading charts...</div></div>
        <div className="adm-chart-card"><div className="adm-no-data">Loading charts...</div></div>
        <div className="adm-chart-card"><div className="adm-no-data">Loading charts...</div></div>
      </div>
    );
  }

  return (
    
    <div className="adm-charts-section" style={{ marginTop: '0px', marginBottom: '24px' }}>
      <DistributionDonutTabs 
        billStatusData={billStatusData} 
        billAmounts={data?.billAmounts} 
        paymentMethodData={paymentMethodData} 
      />
      <MonthlyCollectionBar data={revenueData} />
    </div>
  );
};

export default DashboardCharts;







