import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import './ViolationAnalytics.css';

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#64748b'];

export default function ViolationAnalytics({ analyticsData, loading }) {
  if (loading) {
    return (
      <div className="va-container">
        <div style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '36px',
          textAlign: 'center',
          color: '#64748b'
        }}>
          <div style={{
            display: 'inline-block',
            width: '24px',
            height: '24px',
            border: '2px solid #e2e8f0',
            borderTopColor: '#0B2239',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            marginBottom: '8px'
          }} />
          <p style={{ margin: 0, fontSize: '13px', fontWeight: 500 }}>Loading violation analytics...</p>
        </div>
      </div>
    );
  }

  if (!analyticsData) return null;

  const { topViolations = [], hotspotBlocks = [], statusDistribution = [], summary = {} } = analyticsData;
  const collectionRate = summary.collectionPercentage ?? 0;

  return (
    <div className="va-container">
      {/* 1. Standard KPI Header Metric Cards */}
      <div className="va-kpi-grid">
        {/* Total Citations */}
        <div className="va-kpi-card citations">
          <div className="va-kpi-icon citations">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </div>
          <div className="va-kpi-content">
            <span className="va-kpi-label">Total Citations</span>
            <div className="va-kpi-val-row">
              <span className="va-kpi-value">{summary.totalViolations || 0}</span>
              <span className="va-kpi-subtext blue">All-Time</span>
            </div>
          </div>
        </div>

        {/* Collection Rate */}
        <div className="va-kpi-card collection">
          <div className="va-kpi-icon collection">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 21V4h6a5 5 0 0 1 0 10H7" />
              <line x1="5" y1="8" x2="16" y2="8" />
              <line x1="5" y1="12" x2="16" y2="12" />
            </svg>
          </div>
          <div className="va-kpi-content">
            <span className="va-kpi-label">Collection Rate</span>
            <div className="va-kpi-val-row">
              <span className="va-kpi-value" style={{ color: '#059669' }}>{collectionRate}%</span>
              <span className="va-kpi-subtext green">
                ₱{(summary.totalCollected || 0).toLocaleString()} Paid
              </span>
            </div>
          </div>
        </div>

        {/* Outstanding Fines */}
        <div className="va-kpi-card outstanding">
          <div className="va-kpi-icon outstanding">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div className="va-kpi-content">
            <span className="va-kpi-label">Outstanding Fines</span>
            <div className="va-kpi-val-row">
              <span className="va-kpi-value" style={{ color: '#dc2626' }}>
                ₱{(summary.totalOutstanding || 0).toLocaleString()}
              </span>
              <span className="va-kpi-subtext red">Uncollected</span>
            </div>
          </div>
        </div>

        {/* Active Summons */}
        <div className="va-kpi-card summons">
          <div className="va-kpi-icon summons">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div className="va-kpi-content">
            <span className="va-kpi-label">Active Summons</span>
            <div className="va-kpi-val-row">
              <span className="va-kpi-value" style={{ color: '#d97706' }}>{summary.activeSummons || 0}</span>
              <span className="va-kpi-subtext amber">Hearing Orders</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Visual Analytics Charts */}
      <div className="va-charts-grid">
        {/* Chart 1: Top Infraction Types */}
        <div className="va-chart-card">
          <div className="va-chart-header">
            <div>
              <h4 className="va-chart-title">Top Infraction Types</h4>
              <p className="va-chart-subtitle">Frequency by violation category</p>
            </div>
          </div>
          <div className="va-chart-body">
            {topViolations.length === 0 ? (
              <span className="va-empty-chart">No infraction records found</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topViolations} layout="vertical" margin={{ top: 5, right: 15, left: 15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11, fill: '#334155' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B2239', color: '#fff', borderRadius: '8px', border: 'none', fontSize: '12px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="count" fill="#0B2239" radius={[0, 4, 4, 0]} barSize={14} name="Occurrences" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Subdivision Hotspot Blocks */}
        <div className="va-chart-card">
          <div className="va-chart-header">
            <div>
              <h4 className="va-chart-title">Subdivision Hotspot Blocks</h4>
              <p className="va-chart-subtitle">Violations grouped by block</p>
            </div>
          </div>
          <div className="va-chart-body">
            {hotspotBlocks.length === 0 ? (
              <span className="va-empty-chart">No hotspot block data yet</span>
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
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={20} name="Violations" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 3: Collection & Status Mix */}
        <div className="va-chart-card">
          <div className="va-chart-header">
            <div>
              <h4 className="va-chart-title">Collection &amp; Status Mix</h4>
              <p className="va-chart-subtitle">Paid vs Unpaid vs Warning</p>
            </div>
          </div>
          <div className="va-chart-body">
            {statusDistribution.length === 0 ? (
              <span className="va-empty-chart">No status distribution records</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="count"
                    nameKey="status_group"
                    cx="50%"
                    cy="45%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name, item) => [
                      `${val} tickets (₱${(item.payload.amount || 0).toLocaleString()})`,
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
    </div>
  );
}
