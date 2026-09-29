import React, { useMemo } from 'react';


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
  { name: 'Paid', color: '#10b981' }, // emerald-500
  { name: 'Unpaid', color: '#f59e0b' }, // amber-500
  { name: 'Overdue', color: '#ef4444' }, // red-500
  { name: 'Pending', color: '#64748b' }, // slate-500
];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
};

const BillStatusDonut = ({ data, billAmounts }) => {
  const chartData = useMemo(() => {
    const byName = {};
    (data || []).forEach((item) => {
      byName[item.name] = { count: item.value || 0, amount: parseFloat(item.amount) || 0 };
    });
    return BILL_STATUS_CONFIG.map((s) => ({
      name: s.name,
      count: byName[s.name]?.count || 0,
      value: byName[s.name]?.amount || 0, // value is now amount for pie sizing
      color: s.color,
    }));
  }, [data]);

  const totalAmount = billAmounts?.total || 0;
  const paidAmount = billAmounts?.paid || 0;
  const collectionRate = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;

  const displayChartData =
    totalAmount > 0 ? chartData : [{ name: 'No Invoices', value: 1, color: '#f1f5f9' }];

  return (
    <div className="adm-chart-card">
      
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#000000' }}>Bill Status Overview</h3><div className="adm-pie-chart-container">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie
              data={displayChartData}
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
              {displayChartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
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

      <div className="adm-chart-legend">
        {chartData.map((item, index) => {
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
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#000000' }}>Monthly Dues Collection</h3><div className="adm-bar-chart-container">
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={displayData} margin={{ top: 12, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} horizontal={false} />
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
            
            <Bar dataKey="billed" name="Billed" fill={BRAND_COLORS.slate} radius={[4, 4, 0, 0]} maxBarSize={32} />
            <Bar dataKey="collected" name="Collected" fill={BRAND_COLORS.emerald} radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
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
              fillOpacity={1}
              fill="url(#violationGradient)"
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
      return [{ name: 'No Data', value: 1, color: '#e2e8f0' }];
    }
    const colors = ['#e11d48', '#d97706', '#059669', '#3b82f6', '#8b5cf6'];
    return data.map((item, index) => ({
      ...item,
      color: colors[index % colors.length]
    }));
  }, [data]);

  const total = displayData.reduce((sum, item) => sum + (item.name !== 'No Data' ? item.value : 0), 0);

  return (
    <div className="adm-chart-card">
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#000000' }}>Top Violation Types</h3>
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
                formatter={(val, name) => [`${val} incident(s)`, name]}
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
            {total > 0 ? 'Total Violations' : 'No Data'}
          </span>
        </div>
      </div>
      <div className="adm-chart-legend">
        {displayData.map((item, index) => {
          if (item.name === 'No Data') return null;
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
    
    <div>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#1e293b' }}>Financial & Billing Overview</h3>
      <div className="adm-charts-section" style={{ marginBottom: '32px' }}>
        <BillStatusDonut data={billStatusData} billAmounts={data?.billAmounts} />
        <MonthlyCollectionBar data={revenueData} />
      </div>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#1e293b' }}>Payments & Operations</h3>
      <div className="adm-charts-section">
        <PaymentMethodPie data={paymentMethodData} />
        <ViolationTypesDonut data={data?.violationsByType} />
      </div>
    </div>

  );
};

export default DashboardCharts;







