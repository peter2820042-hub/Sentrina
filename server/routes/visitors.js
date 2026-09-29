import express from 'express';
import pool from '../config/db.js';
import { visitorRegisterSchema, visitorWalkInSchema, validate } from '../utils/validate.js';

const router = express.Router();

// GET all visitors for a specific resident / lot
router.get('/user/:lotNumber', async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const result = await pool.query(
      'SELECT * FROM expected_visitors WHERE lot_number = $1 ORDER BY id DESC',
      [lotNumber]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching homeowner visitors:', error);
    res.status(500).json({ error: 'Failed to fetch visitors' });
  }
});

// GET all visitors (for Guard & Staff & Admin)
router.get('/all', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (req.query.status) {
      conditions.push(`status = $${idx++}`);
      values.push(req.query.status);
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(visitor_name) LIKE $${idx++} OR
        LOWER(resident_name) LIKE $${idx++} OR
        LOWER(lot_number) LIKE $${idx++} OR
        LOWER(plate_number) LIKE $${idx++} OR
        LOWER(purpose) LIKE $${idx++}
      )`);
      values.push(q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM expected_visitors ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT *
      FROM expected_visitors
      ${whereClause}
      ORDER BY expected_date DESC, id DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    res.json({
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching all visitors:', error);
    res.status(500).json({ error: 'Failed to fetch visitors' });
  }
});

// POST register expected visitor (by Homeowner)
router.post('/register', validate(visitorRegisterSchema), async (req, res) => {
  try {
    const {
      lot_number,
      resident_name,
      visitor_name,
      visitor_phone,
      expected_date,
      purpose,
      plate_number,
    } = req.validatedBody;

    const result = await pool.query(
      `INSERT INTO expected_visitors 
       (lot_number, resident_name, visitor_name, visitor_phone, expected_date, purpose, plate_number, status)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE), $6, $7, 'expected')
       RETURNING *`,
      [lot_number, resident_name, visitor_name, visitor_phone, expected_date || null, purpose, plate_number]
    );

    res.json({ message: 'Visitor registered successfully!', visitor: result.rows[0] });
  } catch (error) {
    console.error('Error registering visitor:', error);
    res.status(500).json({ error: 'Failed to register visitor' });
  }
});

// POST Guard walk-in visitor entry
router.post('/walk-in', validate(visitorWalkInSchema), async (req, res) => {
  try {
    const {
      lot_number,
      resident_name,
      visitor_name,
      visitor_phone,
      purpose,
      plate_number,
    } = req.validatedBody;

    const result = await pool.query(
      `INSERT INTO expected_visitors 
       (lot_number, resident_name, visitor_name, visitor_phone, expected_date, purpose, plate_number, status, time_in)
       VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6, 'arrived', CURRENT_TIMESTAMP)
       RETURNING *`,
      [lot_number, resident_name, visitor_name, visitor_phone, purpose, plate_number]
    );

    res.json({ message: 'Walk-in visitor logged in!', visitor: result.rows[0] });
  } catch (error) {
    console.error('Error logging walk-in visitor:', error);
    res.status(500).json({ error: 'Failed to log walk-in visitor' });
  }
});

// PUT Guard time-in
router.put('/:id/time-in', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE expected_visitors 
       SET time_in = CURRENT_TIMESTAMP, status = 'arrived' 
       WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Visitor not found' });
    }

    res.json({ message: 'Visitor marked as Arrived (Time-in logged)', visitor: result.rows[0] });
  } catch (error) {
    console.error('Error updating visitor time-in:', error);
    res.status(500).json({ error: 'Failed to record time-in' });
  }
});

// PUT Guard time-out
router.put('/:id/time-out', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE expected_visitors 
       SET time_out = CURRENT_TIMESTAMP, status = 'departed' 
       WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Visitor not found' });
    }

    res.json({ message: 'Visitor marked as Departed (Time-out logged)', visitor: result.rows[0] });
  } catch (error) {
    console.error('Error updating visitor time-out:', error);
    res.status(500).json({ error: 'Failed to record time-out' });
  }
});

// DELETE cancel visitor
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM expected_visitors WHERE id = $1', [id]);
    res.json({ message: 'Visitor record removed' });
  } catch (error) {
    console.error('Error deleting visitor record:', error);
    res.status(500).json({ error: 'Failed to delete visitor' });
  }
});

export default router;
