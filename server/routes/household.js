// ============ HOUSEHOLD MEMBER ROUTES ============

import express from 'express';
import pool from '../config/db.js';
import { validate, householdMemberCreateSchema, householdMemberUpdateSchema } from '../utils/validate.js';
import { assertHomeownerIdAccess } from '../middlewares/auth.js';

const router = express.Router();

const authorizeRecordOwner = async (req, res, table, recordId) => {
  const result = await pool.query(`SELECT homeowner_id FROM ${table} WHERE id = $1`, [recordId]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Record not found' });
    return false;
  }
  return !assertHomeownerIdAccess(req, res, result.rows[0].homeowner_id);
};

// ============ HOUSEHOLD MEMBERS ============

// GET all household members for a homeowner (excludes soft-deleted)
router.get('/household-members/:homeowner_id', async (req, res) => {
  const accessError = assertHomeownerIdAccess(req, res, req.params.homeowner_id);
  if (accessError) return;
  try {
    const result = await pool.query(
      `SELECT hm.id, hm.homeowner_id, hm.name, hm.gender, hm.age, hm.relation, 
              hm.contact, hm.is_pwd, hm.civil_status, hm.occupation,
              hm.created_at, hm.updated_at
       FROM household_members hm
       WHERE hm.homeowner_id = $1 AND hm.deleted_at IS NULL
       ORDER BY hm.id`,
      [req.params.homeowner_id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching household members:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST create a household member
router.post('/household-members', validate(householdMemberCreateSchema), async (req, res) => {
  const { homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, block, lot } = req.validatedBody;
  const accessError = assertHomeownerIdAccess(req, res, homeowner_id);
  if (accessError) return;

  try {
    const result = await pool.query(
      `INSERT INTO household_members (homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, created_at, updated_at`,
      [homeowner_id, name.trim(), gender || null, age || null, relation || null, contact || null, is_pwd || false, civil_status || null, occupation || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating household member:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT update a household member
router.put('/household-members/:id', validate(householdMemberUpdateSchema), async (req, res) => {
  const { name, gender, age, relation, contact, is_pwd, civil_status, occupation, block, lot } = req.validatedBody;

  try {
    if (!(await authorizeRecordOwner(req, res, 'household_members', req.params.id))) return;
    const result = await pool.query(
      `UPDATE household_members
       SET name = $1, gender = $2, age = $3, relation = $4, contact = $5, is_pwd = $6, civil_status = $7, occupation = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9 AND deleted_at IS NULL
       RETURNING id, homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, created_at, updated_at`,
      [name.trim(), gender || null, age || null, relation || null, contact || null, is_pwd || false, civil_status || null, occupation || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Household member not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating household member:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE a household member (soft delete)
router.delete('/household-members/:id', async (req, res) => {
  try {
    if (!(await authorizeRecordOwner(req, res, 'household_members', req.params.id))) return;
    const result = await pool.query(
      `UPDATE household_members
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Household member not found' });
    }
    res.json({ success: true, message: 'Household member deleted' });
  } catch (error) {
    console.error('Error deleting household member:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;