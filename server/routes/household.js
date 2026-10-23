// ============ HOUSEHOLD & VEHICLE ROUTES ============
// CRUD for household_members and vehicles tables (homeowner profile form)

import express from 'express';
import pool from '../config/db.js';
import { validate, householdMemberCreateSchema, householdMemberUpdateSchema, vehicleCreateSchema, vehicleUpdateSchema } from '../utils/validate.js';
import { checkSanctions } from '../middlewares/checkSanctions.js';

const router = express.Router();

// ============ HOUSEHOLD MEMBERS ============

// GET all household members for a homeowner (excludes soft-deleted)
router.get('/household-members/:homeowner_id', async (req, res) => {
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

// ============ VEHICLES ============

// GET all vehicles for a homeowner (excludes soft-deleted; safely returns [] if vehicles table was dropped)
router.get('/vehicles/:homeowner_id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.homeowner_id, v.model, v.type, v.color, v.plate_number, v.make_model_color, v.cs_number,
              v.created_at, v.updated_at
       FROM vehicles v
       WHERE v.homeowner_id = $1 AND v.deleted_at IS NULL
       ORDER BY v.id`,
      [req.params.homeowner_id]
    );
    res.json(result.rows);
  } catch (error) {
    if (error.code === '42P01') {
      return res.json([]);
    }
    console.error('Error fetching vehicles:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST create a vehicle (Sanctioned if active summon / overdue violation)
router.post('/vehicles', checkSanctions, validate(vehicleCreateSchema), async (req, res) => {
  const { homeowner_id, model, type, color, plate_number, make_model_color, cs_number } = req.validatedBody;

  try {
    const vehicleModel = model || make_model_color || '';
    const vehicleColor = color || '';

    const result = await pool.query(
      `INSERT INTO vehicles (homeowner_id, model, type, color, plate_number, make_model_color, cs_number)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, homeowner_id, model, type, color, plate_number, make_model_color, cs_number, created_at, updated_at`,
      [homeowner_id, vehicleModel, type || null, vehicleColor, plate_number || null, make_model_color || null, cs_number || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating vehicle:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT update a vehicle
router.put('/vehicles/:id', validate(vehicleUpdateSchema), async (req, res) => {
  const { model, type, color, plate_number, make_model_color, cs_number } = req.validatedBody;

  try {
    const vehicleModel = model || make_model_color || '';
    const vehicleColor = color || '';

    const result = await pool.query(
      `UPDATE vehicles
       SET model = $1, type = $2, color = $3, plate_number = $4, make_model_color = $5, cs_number = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND deleted_at IS NULL
       RETURNING id, homeowner_id, model, type, color, plate_number, make_model_color, cs_number, created_at, updated_at`,
      [vehicleModel, type || null, vehicleColor, plate_number || null, make_model_color || null, cs_number || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating vehicle:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE a vehicle (soft delete)
router.delete('/vehicles/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE vehicles
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json({ success: true, message: 'Vehicle deleted' });
  } catch (error) {
    console.error('Error deleting vehicle:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;