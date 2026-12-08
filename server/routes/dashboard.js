// ============ DASHBOARD ROUTES ============
// Dashboard statistics and data clearing endpoints

import express from 'express';
import pool from '../config/db.js';
import { requireAdmin, requireAdminOrStaff } from '../middlewares/auth.js';

const router = express.Router();

// Shared helper for dashboard statistics
const getDashboardStats = async () => {
  const totalHomeowners = await pool.query('SELECT COUNT(*) as count FROM homeowners');
  const totalMembers = await pool.query('SELECT COUNT(*) as count FROM household_members WHERE deleted_at IS NULL');
  const totalResidentsCount = parseInt(totalHomeowners.rows[0].count, 10) + parseInt(totalMembers.rows[0].count, 10);

  const totalViolations = await pool.query('SELECT COUNT(*) as count, COALESCE(SUM(penalty), 0) as total FROM violations WHERE deleted_at IS NULL');
  const totalBills = await pool.query('SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM bills WHERE deleted_at IS NULL');
  const activeBills = await pool.query("SELECT COUNT(*) as count FROM bills WHERE status != 'paid' AND deleted_at IS NULL");
  const activeViolations = await pool.query("SELECT COUNT(*) as count FROM violations WHERE status NOT IN ('paid', 'resolved') AND deleted_at IS NULL");
  const totalPaymentsCount = await pool.query('SELECT COUNT(*) as count FROM payments WHERE status = $1', ['paid']);
  const totalPaymentsAmount = await pool.query('SELECT COALESCE(SUM(COALESCE(paymongo_net_amount, amount)), 0) as total FROM payments WHERE status = $1', ['paid']);
  const pendingPayments = await pool.query('SELECT COUNT(*) as count FROM payments WHERE status = $1', ['pending']);
  const overdueBills = await pool.query('SELECT COUNT(*) as count FROM bills WHERE status = $1 AND deleted_at IS NULL', ['overdue']);
  const pendingBills = await pool.query('SELECT COUNT(*) as count FROM bills WHERE status = $1 AND deleted_at IS NULL', ['pending']);
  const pendingViolations = await pool.query('SELECT COUNT(*) as count FROM violations WHERE status = $1 AND deleted_at IS NULL', ['pending']);

  return {
    totalResidents: totalResidentsCount,
    totalHomeowners: parseInt(totalHomeowners.rows[0].count, 10),
    totalHouseholdMembers: parseInt(totalMembers.rows[0].count, 10),
    totalViolations: parseInt(totalViolations.rows[0].count),
    totalViolationsAmount: parseFloat(totalViolations.rows[0].total) || 0,
    activeViolations: parseInt(activeViolations.rows[0].count),
    totalBills: parseInt(totalBills.rows[0].count),
    totalBillsAmount: parseFloat(totalBills.rows[0].total) || 0,
    activeBills: parseInt(activeBills.rows[0].count),
    totalPayments: parseFloat(totalPaymentsAmount.rows[0].total),
    totalPaymentsCount: parseInt(totalPaymentsCount.rows[0].count),
    pendingPayments: parseInt(pendingPayments.rows[0].count),
    overdueBills: parseInt(overdueBills.rows[0].count),
    pendingBills: parseInt(pendingBills.rows[0].count),
    pendingViolations: parseInt(pendingViolations.rows[0].count),
  };
};

// ============ GET DASHBOARD STATS ============
router.get('/stats', requireAdminOrStaff, async (req, res) => {
  try {
    res.json(await getDashboardStats());
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET AGGREGATED DASHBOARD DATA ============
// Single endpoint for all dashboard chart/KPI data to reduce API calls
router.get('/data', requireAdminOrStaff, async (req, res) => {
  try {
    const [stats, bills, payments, violations, residents, payerRankings, residentsByBlockRes, residentAgeGroupsRes, occupiedHomeownersRes, occupiedSignedRes] = await Promise.all([
      getDashboardStats(),
      pool.query('SELECT id, billing_period, date_issued, amount, status FROM bills WHERE deleted_at IS NULL'),
      pool.query('SELECT COALESCE(paymongo_net_amount, amount) as amount, payment_date, status, payment_method FROM payments WHERE status = $1', ['paid']),
      pool.query('SELECT v.id, v.violation_type, h.block, h.lot_number, v.date_issued, v.status, v.penalty FROM violations v JOIN homeowners h ON v.homeowner_id = h.id WHERE v.deleted_at IS NULL'),
      pool.query('SELECT COUNT(*) as total FROM homeowners'),
      pool.query(`
        SELECT 
          h.id, 
          h.full_name, 
          h.block, 
          h.lot_number,
          COALESCE(SUM(CASE WHEN p.status = 'paid' THEN COALESCE(p.paymongo_net_amount, p.amount) ELSE 0 END), 0) AS total_paid,
          COUNT(CASE WHEN p.status = 'paid' THEN 1 END) AS paid_count
        FROM homeowners h
        LEFT JOIN payments p ON h.id = p.homeowner_id
        GROUP BY h.id, h.full_name, h.block, h.lot_number
      `),
      pool.query(`
        SELECT 
          COALESCE(h.block, '1') as block_name,
          COUNT(DISTINCT h.id) as homeowners_count,
          COUNT(m.id) as household_members_count,
          (COUNT(DISTINCT h.id) + COUNT(m.id)) as total_residents
        FROM homeowners h
        LEFT JOIN household_members m ON h.id = m.homeowner_id AND m.deleted_at IS NULL
        GROUP BY h.block
        ORDER BY h.block
      `),
      pool.query(`
        SELECT 
          COUNT(CASE WHEN age < 13 THEN 1 END) as children,
          COUNT(CASE WHEN age >= 13 AND age <= 17 THEN 1 END) as teens,
          COUNT(CASE WHEN age >= 18 AND age <= 59 THEN 1 END) as adults,
          COUNT(CASE WHEN age >= 60 THEN 1 END) as seniors,
          COUNT(CASE WHEN is_pwd = true THEN 1 END) as pwds
        FROM household_members
        WHERE deleted_at IS NULL
      `),
      pool.query("SELECT DISTINCT block, lot_number FROM homeowners WHERE status = 'active' AND block IS NOT NULL AND lot_number IS NOT NULL"),
      pool.query("SELECT DISTINCT block, lot_number FROM signed_accounts WHERE status != 'rejected' AND block IS NOT NULL AND lot_number IS NOT NULL")
    ]);

    const monthlyData = {};
    const getMonthKey = (dateStr) => {
      if (!dateStr) return null;
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return null;
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    };
    const formatMonthLabel = (monthKey) => {
      if (!monthKey) return '';
      const [year, month] = monthKey.split('-');
      const date = new Date(year, month - 1);
      return date.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
    };

    bills.rows.forEach(bill => {
      const monthKey = getMonthKey(bill.billing_period || bill.date_issued);
      if (!monthKey) return;
      if (!monthlyData[monthKey]) monthlyData[monthKey] = { month: monthKey, billed: 0, paid: 0 };
      monthlyData[monthKey].billed += parseFloat(bill.amount) || 0;
    });
    payments.rows.forEach(payment => {
      const monthKey = getMonthKey(payment.payment_date);
      if (!monthKey) return;
      if (!monthlyData[monthKey]) monthlyData[monthKey] = { month: monthKey, billed: 0, paid: 0 };
      monthlyData[monthKey].paid += parseFloat(payment.amount) || 0;
    });
    const sortedKeys = Object.keys(monthlyData).sort();
    const lastKey = sortedKeys[sortedKeys.length - 1];
    const filledKeys = [];
    if (lastKey) {
      const [year, month] = lastKey.split('-').map(Number);
      for (let i = 5; i >= 0; i--) {
        const d = new Date(year, month - 1 - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyData[key]) monthlyData[key] = { month: key, billed: 0, paid: 0 };
        filledKeys.push(key);
      }
    }
    const revenueTrend = filledKeys.map(key => ({ ...monthlyData[key], label: formatMonthLabel(key) }));

      const billStatusCounts = { paid: 0, unpaid: 0, overdue: 0 };
      const billStatusAmounts = { paid: 0, unpaid: 0, overdue: 0 };
      bills.rows.forEach(bill => {
        const status = bill.status?.toLowerCase();
        const chartStatus = status === 'pending' ? 'unpaid' : status;
        if (['paid', 'unpaid', 'overdue'].includes(chartStatus)) {
          billStatusCounts[chartStatus] += 1;
          if (chartStatus !== 'paid') {
            billStatusAmounts[chartStatus] += parseFloat(bill.amount) || 0;
          }
        }
      });
      // Use net payments amount for paid status
      payments.rows.forEach(payment => {
        billStatusAmounts.paid += parseFloat(payment.amount) || 0;
      });
      const billStatusDistribution = [
        { name: 'Paid', value: billStatusCounts.paid, amount: billStatusAmounts.paid, color: '#10b981' },
        { name: 'Unpaid', value: billStatusCounts.unpaid, amount: billStatusAmounts.unpaid, color: '#f59e0b' },
        { name: 'Overdue', value: billStatusCounts.overdue, amount: billStatusAmounts.overdue, color: '#ef4444' }
      ];

    const residentsByBlock = (residentsByBlockRes?.rows || []).map(r => ({
      block: `Block ${r.block_name}`,
      homeowners: parseInt(r.homeowners_count, 10) || 0,
      members: parseInt(r.household_members_count, 10) || 0,
      total: parseInt(r.total_residents, 10) || 0
    }));

    const ageStats = residentAgeGroupsRes?.rows[0] || {};
    const residentDemographics = {
      totalResidents: stats.totalResidents,
      totalHomeowners: stats.totalHomeowners,
      totalHouseholdMembers: stats.totalHouseholdMembers,
      children: parseInt(ageStats.children, 10) || 0,
      teens: parseInt(ageStats.teens, 10) || 0,
      adults: parseInt(ageStats.adults, 10) || 0,
      seniors: parseInt(ageStats.seniors, 10) || 0,
      pwds: parseInt(ageStats.pwds, 10) || 0
    };

    const billAmounts = {
      paid: billStatusAmounts.paid,
      unpaid: billStatusAmounts.unpaid,
      overdue: billStatusAmounts.overdue,
      pending: billStatusAmounts.pending,
      total: Object.values(billStatusAmounts).reduce((s, v) => s + v, 0),
    };

    const violationPeriods = {};
    violations.rows.forEach(v => {
      const date = new Date(v.date_issued);
      if (isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      violationPeriods[key] = (violationPeriods[key] || 0) + 1;
    });
    const sortedViolationKeys = Object.keys(violationPeriods).sort().slice(-12);
    const violationTrends = sortedViolationKeys.map(key => ({
      period: key,
      count: violationPeriods[key]
    }));

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const dailyCounts = {};
    const weeklyCounts = {};
    const monthlyCounts = {};
    const allTimeCounts = {};
    const violationBlockCounts = {};
    const periodViolationCounts = {
      weekly: { types: {}, blocks: {}, lots: {} },
      monthly: { types: {}, blocks: {}, lots: {} }
    };

    violations.rows.forEach(v => {
      const type = String(v.violation_type || '').trim() || 'Other';
      const block = String(v.block || '').trim() || 'Unknown';
      const lot = String(v.lot_number || '').trim() || 'Unknown';

      const dateIssued = v.date_issued ? new Date(v.date_issued) : null;

      // All-time count
      allTimeCounts[type] = (allTimeCounts[type] || 0) + 1;
      violationBlockCounts[block] = (violationBlockCounts[block] || 0) + 1;

      if (dateIssued && !isNaN(dateIssued.getTime())) {
        if (dateIssued >= todayStart) {
          dailyCounts[type] = (dailyCounts[type] || 0) + 1;
        }
        if (dateIssued >= weekStart) {
          weeklyCounts[type] = (weeklyCounts[type] || 0) + 1;
          periodViolationCounts.weekly.types[type] = (periodViolationCounts.weekly.types[type] || 0) + 1;
          periodViolationCounts.weekly.blocks[block] = (periodViolationCounts.weekly.blocks[block] || 0) + 1;
          const lotName = `Block ${block} · Lot ${lot}`;
          periodViolationCounts.weekly.lots[lotName] = (periodViolationCounts.weekly.lots[lotName] || 0) + 1;
        }
        if (dateIssued >= monthStart) {
          monthlyCounts[type] = (monthlyCounts[type] || 0) + 1;
          periodViolationCounts.monthly.types[type] = (periodViolationCounts.monthly.types[type] || 0) + 1;
          periodViolationCounts.monthly.blocks[block] = (periodViolationCounts.monthly.blocks[block] || 0) + 1;
          const lotName = `Block ${block} · Lot ${lot}`;
          periodViolationCounts.monthly.lots[lotName] = (periodViolationCounts.monthly.lots[lotName] || 0) + 1;
        }
      }
    });

    const formatRankedList = (countsMap) => {
      return Object.entries(countsMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
    };

    const topViolationsPeriod = {
      daily: formatRankedList(dailyCounts),
      weekly: formatRankedList(weeklyCounts),
      monthly: formatRankedList(monthlyCounts),
      allTime: formatRankedList(allTimeCounts)
    };
    const violationChartData = Object.fromEntries(
      Object.entries(periodViolationCounts).map(([period, groups]) => [
        period,
        {
          types: formatRankedList(groups.types),
          blocks: formatRankedList(groups.blocks).map(item => ({ ...item, name: `Block ${item.name}` })),
          lots: formatRankedList(groups.lots)
        }
      ])
    );

    const violationsByType = formatRankedList(allTimeCounts);
    const violationsByBlock = Object.entries(violationBlockCounts)
      .map(([name, value]) => ({ name: `Block ${name}`, value }))
      .sort((a, b) => b.value - a.value);

    const paymentMethodCounts = { 'GCash': 0, 'Cash': 0 };
    payments.rows.forEach(p => {
      const raw = (p.payment_method || '').trim().toLowerCase();
      if (raw.includes('gcash') || raw.includes('paymongo') || raw.includes('online')) {
        paymentMethodCounts['GCash'] += 1;
      } else if (raw.includes('cash')) {
        paymentMethodCounts['Cash'] += 1;
      } else {
        // Default unclassified payments to Cash
        paymentMethodCounts['Cash'] += 1;
      }
    });
    const paymentsByMethod = [
      { name: 'GCash', value: paymentMethodCounts['GCash'] },
      { name: 'Cash', value: paymentMethodCounts['Cash'] }
    ];

    const residentStatusCounts = { active: 0, inactive: 0 };
    residents.rows.forEach(r => {
      const status = (r.status || 'active').toLowerCase();
      if (status === 'inactive') residentStatusCounts.inactive += 1;
      else residentStatusCounts.active += 1;
    });
    const residentStatus = Object.entries(residentStatusCounts)
      .map(([name, value]) => ({ name: name === 'active' ? 'Active' : 'Inactive', value }))
      .filter(item => item.value > 0);

    const mappedPayers = (payerRankings?.rows || []).map(r => ({
      id: r.id,
      name: r.full_name || `Lot ${r.lot_number}`,
      block: r.block,
      lotNumber: r.lot_number,
      totalPaid: parseFloat(r.total_paid || 0),
      paidCount: parseInt(r.paid_count || 0)
    }));

    const sortedByPaidDesc = [...mappedPayers].sort((a, b) => b.totalPaid - a.totalPaid);
    const sortedByPaidAsc = [...mappedPayers].sort((a, b) => a.totalPaid - b.totalPaid);

    const topPayers = sortedByPaidDesc.slice(0, 5);
    const leastPayers = sortedByPaidAsc.slice(0, 5);

    const TOTAL_RESIDENTIAL_LOTS = 307;

    const occupiedLotKeys = new Set();
    occupiedHomeownersRes.rows.forEach((r) => {
      if (r.block && r.lot_number) occupiedLotKeys.add(`${r.block}-${r.lot_number}`);
    });
    occupiedSignedRes.rows.forEach((r) => {
      if (r.block && r.lot_number) occupiedLotKeys.add(`${r.block}-${r.lot_number}`);
    });
    const totalOccupiedLots = occupiedLotKeys.size;
    const occupancyPercent = TOTAL_RESIDENTIAL_LOTS > 0
      ? Math.round((totalOccupiedLots / TOTAL_RESIDENTIAL_LOTS) * 100)
      : 0;

    const seniorCount = parseInt(ageStats.seniors, 10) || 0;
    const pwdCount = parseInt(ageStats.pwds, 10) || 0;

    res.json({
      kpis: stats,
      revenueTrend,
      billStatusDistribution,
      billAmounts,
      residentDemographics,
      residentsByBlock,
      violationTrends,
      violationsByType,
      violationsByBlock,
      topViolationsPeriod,
      violationChartData,
      paymentsByMethod,
      residentStatus,
      topPayers,
      leastPayers,
      totals: { residents: stats.totalResidents },
      lotOccupancy: {
        occupied: totalOccupiedLots,
        total: TOTAL_RESIDENTIAL_LOTS,
        percent: occupancyPercent
      },
      registeredPopulation: stats.totalResidents,
      seniorCount,
      pwdCount
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CLEAR VIOLATIONS DATA ============
router.delete('/clear-violations', requireAdmin, async (req, res) => {
  try {
    await pool.query('UPDATE violations SET deleted_at = CURRENT_TIMESTAMP WHERE deleted_at IS NULL');
    res.json({ success: true, message: 'Violations data soft cleared successfully' });
  } catch (error) {
    console.error('Error clearing violations:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CLEAR AUDIT LOGS DATA ============
router.delete('/clear-audit-logs', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM audit_logs');
    await pool.query('ALTER SEQUENCE audit_logs_id_seq RESTART WITH 1');
    
    res.json({ success: true, message: 'Audit logs data cleared successfully' });
  } catch (error) {
    console.error('Error clearing audit logs:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CLEAR ALL DATA (Admin only) ============
// Clear all data from tables except admins and homeowners (for testing/reset)
router.delete('/clear-all-data', requireAdmin, async (req, res) => {
  // Authorization check: only admins can clear all data
  const authUser = req.jwtUser;
  if (!authUser || authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Unauthorized: Only admins can clear all data' });
  }
  
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      await client.query(`
        TRUNCATE TABLE
          signed_accounts,
          password_reset_tokens,
          staffs,
          household_members,
          violations,
          payments,
          bills,
          notifications,
          expected_visitors,
          audit_logs,
          violation_reports
        RESTART IDENTITY CASCADE
      `);
      
      await client.query('COMMIT');
      
      res.json({ success: true, message: 'All data cleared successfully (admins and homeowners preserved)' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error clearing data:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET PA CENTER FINANCIAL SUMMARY ============
// Combined financial summary from bills and payments (for both staff and admin)
router.get('/pa-center', requireAdminOrStaff, async (req, res) => {
  try {
    // Get total billed from bills table
    const billedResult = await pool.query('SELECT COALESCE(SUM(amount), 0) as total FROM bills');
    const totalBilled = parseFloat(billedResult.rows[0].total);
    
    // Get total paid from payments table (only paid payments)
    const paidResult = await pool.query('SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = $1', ['paid']);
    const totalPaid = parseFloat(paidResult.rows[0].total);
    
    // Also get paid from bills table for comparison (bills marked as paid)
    const billsPaidResult = await pool.query('SELECT COALESCE(SUM(amount), 0) as total FROM bills WHERE status = $1', ['paid']);
    const totalPaidFromBills = parseFloat(billsPaidResult.rows[0].total);
    
    // Get outstanding from bills (unpaid + overdue)
    const outstandingResult = await pool.query('SELECT COALESCE(SUM(amount), 0) as total FROM bills WHERE status != $1', ['paid']);
    const outstanding = parseFloat(outstandingResult.rows[0].total);
    
    // Alternative outstanding calculation: Total Billed - Total Paid
    const outstandingAlt = totalBilled - totalPaid;
    
    // Get bill counts by status
    const paidBillsCount = await pool.query('SELECT COUNT(*) as count FROM bills WHERE status = $1', ['paid']);
    const unpaidBillsCount = await pool.query('SELECT COUNT(*) as count FROM bills WHERE status = $1', ['unpaid']);
    const overdueBillsCount = await pool.query('SELECT COUNT(*) as count FROM bills WHERE status = $1', ['overdue']);
    
    // Get payment counts by status
    const approvedPaymentsCount = await pool.query('SELECT COUNT(*) as count FROM payments WHERE status = $1', ['paid']);
    const pendingPaymentsCount = await pool.query('SELECT COUNT(*) as count FROM payments WHERE status = $1', ['pending']);
    const rejectedPaymentsCount = await pool.query('SELECT COUNT(*) as count FROM payments WHERE status = $1', ['rejected']);
    
    // Get violations count
    const totalViolations = await pool.query('SELECT COUNT(*) as count FROM violations');
    const pendingViolations = await pool.query('SELECT COUNT(*) as count FROM violations WHERE status = $1', ['pending']);
    
    res.json({
      // Financial totals
      totalBilled: totalBilled,
      totalPaid: totalPaid,
      totalPaidFromBills: totalPaidFromBills,
      outstanding: outstanding,
      outstandingAlt: outstandingAlt > 0 ? outstandingAlt : 0,
      // Bill counts
      billsCount: {
        paid: parseInt(paidBillsCount.rows[0].count),
        unpaid: parseInt(unpaidBillsCount.rows[0].count),
        overdue: parseInt(overdueBillsCount.rows[0].count),
        total: parseInt(paidBillsCount.rows[0].count) + parseInt(unpaidBillsCount.rows[0].count) + parseInt(overdueBillsCount.rows[0].count)
      },
      // Payment counts
      paymentsCount: {
        approved: parseInt(approvedPaymentsCount.rows[0].count),
        pending: parseInt(pendingPaymentsCount.rows[0].count),
        rejected: parseInt(rejectedPaymentsCount.rows[0].count)
      },
      // Violations counts
      violationsCount: {
        total: parseInt(totalViolations.rows[0].count),
        pending: parseInt(pendingViolations.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Error fetching PA center financial summary:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
