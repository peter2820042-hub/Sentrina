// ============ PROFILE ROUTES ============
// Get and update profiles for admin, staff, and homeowners

import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import { passwordChangeSchema, homeownerProfileUpdateSchema, profileUpdateSchema, houseUpdateSchema, lotUpdateSchema, validate } from '../utils/validate.js';
import { logAudit } from '../utils/helpers.js';

const router = express.Router();

// ============ GET HOUSE PROFILE (combined house info, household members, vehicles) ============
router.get('/house/:id', async (req, res) => {
  const { id } = req.params;

  const authUser = req.jwtUser;
  const isOwner = authUser && String(authUser.id) === String(parseInt(id));
  const isAdminStaffOrGuard = authUser && ['admin', 'staff', 'guard'].includes(authUser.role);

  if (!isOwner && !isAdminStaffOrGuard) {
    return res.status(403).json({ error: 'Not authorized to access this information' });
  }

  try {
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Get homeowner profile with house-specific fields
    const homeownerResult = await pool.query(
      `SELECT id, username, full_name, lot_number, block, phase, email, phone, alt_phone,
              property_ownership_type, street, emergency_contact, emergency_relationship,
              emergency_phone, emergency_address, profile_image
       FROM homeowners WHERE id = $1`,
      [parsedId]
    );

    if (homeownerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }

    const homeowner = homeownerResult.rows[0];

    // Get household members
    const membersResult = await pool.query(
      `SELECT id, homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, block, lot, created_at, updated_at
       FROM household_members
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id`,
      [parsedId]
    );

    // Get vehicles
    const vehiclesResult = await pool.query(
      `SELECT id, homeowner_id, model, type, color, plate_number, make_model_color, cs_number, created_at, updated_at
       FROM vehicles
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id`,
      [parsedId]
    );

    // Build combined response
    const houseInfo = {
      // Property info
      property_ownership_type: homeowner.property_ownership_type,
      block: homeowner.block,
      lot: homeowner.lot_number,
      street: homeowner.street,
      phase: homeowner.phase,
      // Emergency contact
      emergency_contact: homeowner.emergency_contact,
      emergency_relationship: homeowner.emergency_relationship,
      emergency_phone: homeowner.emergency_phone,
      emergency_address: homeowner.emergency_address,
      // User info
      full_name: homeowner.full_name,
      email: homeowner.email,
      phone: homeowner.phone,
      alt_phone: homeowner.alt_phone,
      // Related data
      householdMembers: membersResult.rows,
      vehicles: vehiclesResult.rows
    };

    res.json({ houseInfo });
  } catch (error) {
    console.error('Error fetching house profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE HOMEOWNER HOUSE PROFILE ============
router.put('/house/:id', validate(houseUpdateSchema), async (req, res) => {
  const { id } = req.params;
  const {
    propertyOwnershipType,
    block,
    lot,
    street,
    emergencyContact,
    emergencyRelationship,
    emergencyPhone,
    emergency_address,
    householdMembers,
    vehicles
  } = req.validatedBody;

  // Authorization check: verify user can only update their own house info
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Not authorized to update this information' });
  }

  try {
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Get current homeowner data for defaults
    const homeownerResult = await pool.query(
      `SELECT block, lot_number FROM homeowners WHERE id = $1`,
      [parsedId]
    );
    const homeowner = homeownerResult.rows[0] || { block: '', lot_number: '' };

    // Update homeowner house profile fields (only update provided fields, preserve existing ones)
    await pool.query(
      `UPDATE homeowners
       SET property_ownership_type = COALESCE($1, property_ownership_type),
           block = COALESCE($2, block),
           lot_number = COALESCE($3, lot_number),
           street = COALESCE($4, street),
           emergency_contact = COALESCE($5, emergency_contact),
           emergency_relationship = COALESCE($6, emergency_relationship),
           emergency_phone = COALESCE($7, emergency_phone),
           emergency_address = COALESCE($8, emergency_address),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $9`,
      [propertyOwnershipType, block, lot, street, emergencyContact, emergencyRelationship, emergencyPhone, emergency_address, parsedId]
    );

    // Update household members (upsert - delete old, insert new)
    if (householdMembers !== undefined) {
      // Soft delete existing members
      await pool.query(
        `UPDATE household_members SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE homeowner_id = $1 AND deleted_at IS NULL`,
        [parsedId]
      );

      // Insert new members
      for (const member of householdMembers) {
        if (member.name && member.name.trim()) {
          await pool.query(
            `INSERT INTO household_members (homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, block, lot)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [parsedId, member.name, member.gender || null, member.age || null, member.relation || null,
             member.contact || null, member.is_pwd || false, member.civil_status || null,
             member.occupation || null, member.block || homeowner.block, member.lot || homeowner.lot_number]
          );
        }
      }
    }

    // Update vehicles (upsert - delete old, insert new)
    if (vehicles !== undefined) {
      // Soft delete existing vehicles
      await pool.query(
        `UPDATE vehicles SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE homeowner_id = $1 AND deleted_at IS NULL`,
        [parsedId]
      );

      // Insert new vehicles
      for (const vehicle of vehicles) {
        if ((vehicle.type && vehicle.type.trim()) || vehicle.plate || vehicle.cs_number || vehicle.makeModelColor) {
          await pool.query(
            `INSERT INTO vehicles (homeowner_id, model, type, color, plate_number, make_model_color, cs_number)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [parsedId, vehicle.makeModelColor || '', vehicle.type || 'N/A', vehicle.color || '', vehicle.plate || '',
             vehicle.makeModelColor || '', vehicle.cs_number || '']
          );
        }
      }
    }

    // Log the house profile update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: authUser?.role || 'homeowner', action: 'Update House Profile',
      module: 'House', description: 'Updated house profile information', ipAddress: clientIp,
    });

    // Fetch updated house info directly instead of making HTTP request
    const updatedHomeownerResult = await pool.query(
      `SELECT id, username, full_name, lot_number, block, phase, email, phone, alt_phone,
              property_ownership_type, street, emergency_contact, emergency_relationship,
              emergency_phone, emergency_address, profile_image
       FROM homeowners WHERE id = $1`,
      [parsedId]
    );

    const updatedHomeowner = updatedHomeownerResult.rows[0];

    const updatedMembersResult = await pool.query(
      `SELECT id, homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, block, lot, created_at, updated_at
       FROM household_members
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id`,
      [parsedId]
    );

    const updatedVehiclesResult = await pool.query(
      `SELECT id, homeowner_id, model, type, color, plate_number, make_model_color, cs_number, created_at, updated_at
       FROM vehicles
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id`,
      [parsedId]
    );

    const updatedHouseInfo = {
      property_ownership_type: updatedHomeowner.property_ownership_type,
      block: updatedHomeowner.block,
      lot: updatedHomeowner.lot_number,
      street: updatedHomeowner.street,
      phase: updatedHomeowner.phase,
      emergency_contact: updatedHomeowner.emergency_contact,
      emergency_relationship: updatedHomeowner.emergency_relationship,
      emergency_phone: updatedHomeowner.emergency_phone,
      emergency_address: updatedHomeowner.emergency_address,
      full_name: updatedHomeowner.full_name,
      email: updatedHomeowner.email,
      phone: updatedHomeowner.phone,
      alt_phone: updatedHomeowner.alt_phone,
      householdMembers: updatedMembersResult.rows,
      vehicles: updatedVehiclesResult.rows
    };

    res.json({ success: true, houseInfo: updatedHouseInfo });
  } catch (error) {
    console.error('Error updating house profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET PROFILE (general route) ============
router.get('/:id/:role', async (req, res) => {
  const { id, role } = req.params;

  try {
    let result;
    if (role === 'admin') {
      result = await pool.query('SELECT id, username, first_name, last_name, email, phone, profile_image, status, last_login, created_at FROM admins WHERE id = $1', [id]);
    } else if (role === 'staff') {
      result = await pool.query('SELECT id, username, first_name, last_name, email, phone, position, profile_image, status, last_login, created_at FROM staffs WHERE id = $1', [id]);
    } else if (role === 'guard') {
      result = await pool.query('SELECT id, username, first_name, last_name, email, phone, position, profile_image, status, last_login, created_at FROM guards WHERE id = $1', [id]);
    } else {
      result = await pool.query('SELECT id, username, first_name, last_name, lot_number, block, phase, email, phone, alt_phone, profile_image, status, last_login, created_at FROM homeowners WHERE id = $1', [id]);
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Build response based on role
    let responseUser = {};
    if (role === 'admin' || role === 'staff' || role === 'guard') {
      responseUser = {
        id: user.id,
        username: user.username,
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        fullName: `${user.first_name} ${user.last_name}`,
        email: user.email,
        phone: user.phone,
        position: user.position || null,
        profileImage: user.profile_image || null,
        status: user.status,
        lastLogin: user.last_login,
        createdAt: user.created_at
      };
    } else {
      responseUser = {
        id: user.id,
        username: user.username,
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        email: user.email,
        phone: user.phone,
        altPhone: user.alt_phone || null,
        lotNumber: user.lot_number,
        block: user.block,
        phase: user.phase,
        profileImage: user.profile_image || null,
        status: user.status,
        lastLogin: user.last_login,
        createdAt: user.created_at
      };
    }

    res.json(responseUser);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CHANGE PASSWORD ============
router.put('/:id/:role/password', validate(passwordChangeSchema), async (req, res) => {
  const { id, role } = req.params;
  const { current_password, new_password } = req.validatedBody;

  // Authorization check
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Not authorized to change this password' });
  }

// Determine the table name based on role
  let tableName;
  let idColumn;
  let passwordColumn;
    if (role === 'admin') {
    tableName = 'admins';
    idColumn = 'id';
    passwordColumn = 'password_hash';
    } else if (role === 'staff') {
    tableName = 'staffs';
    idColumn = 'id';
    passwordColumn = 'password_hash';
    } else if (role === 'guard') {
    tableName = 'guards';
    idColumn = 'id';
    passwordColumn = 'password_hash';
    } else if (role === 'homeowner') {
    tableName = 'homeowners';
    idColumn = 'id';
    passwordColumn = 'password_hash';
    } else {
    return res.status(400).json({ error: 'Invalid role' });
    }

  try {
    // Validate inputs
    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    if (new_password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    // Fetch current password hash
    const userResult = await pool.query(
      `SELECT ${passwordColumn} FROM ${tableName} WHERE ${idColumn} = $1`,
      [id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const validPassword = await bcrypt.compare(current_password, userResult.rows[0][passwordColumn]);
    if (!validPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // Update password
    await pool.query(
      `UPDATE ${tableName} SET ${passwordColumn} = $1, updated_at = CURRENT_TIMESTAMP WHERE ${idColumn} = $2`,
      [hashedPassword, id]
    );

    // Log the password change action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: role, action: 'Change Password',
      module: 'Profile', description: 'Changed password', ipAddress: clientIp,
    });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE HOMEOWNER PROFILE ============
router.put('/homeowner/:id', validate(homeownerProfileUpdateSchema), async (req, res) => {
  const { id } = req.params;
  const { username, first_name, last_name, email, phone, alt_phone, profile_image, lot_number, block } = req.validatedBody;

   // Authorization check: verify user can only update their own profile
   const authUser = req.jwtUser;
   if (!authUser || String(authUser.id) !== String(parseInt(id))) {
     return res.status(403).json({ error: 'Not authorized to update this profile' });
   }

  try {
    // Check if id is valid
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Check if profile_image is valid - limit 5MB for base64 (~3.75MB actual image)
    if (profile_image && profile_image.length > 5000000) {
      return res.status(400).json({ error: 'Image size too large. Please use a smaller image (max 3.75MB).' });
    }

    // Check for duplicate email across all user tables (excluding current user)
    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1 AND id != $2
         UNION SELECT email FROM staffs WHERE email = $1 AND id != $2
         UNION SELECT email FROM homeowners WHERE email = $1 AND id != $2
         UNION SELECT email FROM signed_accounts WHERE email = $1
         UNION SELECT email FROM guards WHERE email = $1`,
        [email, parsedId]
      );
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }

    // Check for duplicate block + lot combination (only active homeowners, excluding current user)
    if (block && lot_number) {
      const checkDup = await pool.query(
        'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3 AND id != $4',
        [block, lot_number, 'active', parsedId]
      );
      if (checkDup.rows.length > 0) {
        return res.status(400).json({ error: `Block ${block}, Lot ${lot_number} already has an active homeowner` });
      }
    }

    // Try update
    const full_name_computed = (first_name && last_name) ? (first_name + ' ' + last_name) : (first_name || last_name || null);
      const result = await pool.query(
        `UPDATE homeowners SET username = $1, first_name = $2, last_name = $3, full_name = $4, email = $5, phone = $6, alt_phone = $7, profile_image = $8, lot_number = $9, block = $10, updated_at = CURRENT_TIMESTAMP
         WHERE id = $11 RETURNING id, username, first_name, last_name, full_name, lot_number, block, phase, email, phone, alt_phone, profile_image`,
        [username, first_name, last_name, full_name_computed, email, phone, alt_phone || null, profile_image, lot_number || null, block || null, parsedId]
      );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }

    // Log the profile update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: username || authUser?.username || 'unknown', userRole: authUser?.role || 'homeowner', action: 'Update Profile',
      module: 'Profile', description: 'Updated profile', ipAddress: clientIp,
      profileImage: profile_image || null,
    });


    const userdata = result.rows[0];
    res.json({
      success: true,
      user: {
        id: userdata.id,
        username: userdata.username,
        firstName: userdata.first_name,
        lastName: userdata.last_name,
        fullName: userdata.full_name,
        lotNumber: userdata.lot_number,
        block: userdata.block,
        phase: userdata.phase,
        email: userdata.email,
        phone: userdata.phone,
        altPhone: userdata.alt_phone || null,
        profileImage: userdata.profile_image || null
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE HOMEOWNER LOT INFORMATION ============
router.put('/homeowner-lot/:id', validate(lotUpdateSchema), async (req, res) => {
  const { id } = req.params;
  const { lot_number, block, phase } = req.validatedBody;
  
  // Authorization check: verify user can only update their own lot info
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Not authorized to update this information' });
  }
  
  try {
    // Check if id is valid
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    
    // Validate required fields
    if (!lot_number || !block || !phase) {
      return res.status(400).json({ error: 'Lot number, block, and phase are required' });
    }
    
    // Update lot information
    const result = await pool.query(
      `UPDATE homeowners
       SET lot_number = $1, block = $2, phase = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, username, full_name, lot_number, block, phase, email, phone`,
      [lot_number, block, phase, parsedId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    
    // Log the lot info update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: authUser?.role || 'homeowner', action: 'Update Lot Information',
      module: 'House', description: `Updated lot info to Lot ${lot_number}, Block ${block}, Phase ${phase}`, ipAddress: clientIp,
    });

    
    const userdata = result.rows[0];
    res.json({
      success: true,
      user: {
        id: userdata.id,
        username: userdata.username,
        fullName: userdata.full_name,
        lotNumber: userdata.lot_number,
        block: userdata.block,
        phase: userdata.phase,
        email: userdata.email,
        phone: userdata.phone
      }
    });
  } catch (error) {
    console.error('Error updating lot information:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE ADMIN PROFILE ============
router.put('/admin/:id', validate(profileUpdateSchema), async (req, res) => {
    const { id } = req.params;
    const { username, first_name, last_name, email, phone, profile_image } = req.validatedBody;
  
  // Authorization check: verify admin can only update their own profile
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Unauthorized: You can only update your own profile' });
  }

  try {
    // Check if profile_image is valid - limit 5MB for base64 (~3.75MB actual image)
    if (profile_image && profile_image.length > 5000000) {
      return res.status(400).json({ error: 'Image size too large. Please use a smaller image (max 3.75MB).' });
    }
    
    const parsedId = parseInt(id);

    // Check for duplicate email across all user tables (excluding current user)
    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1 AND id != $2
         UNION SELECT email FROM staffs WHERE email = $1 AND id != $2
         UNION SELECT email FROM homeowners WHERE email = $1
         UNION SELECT email FROM signed_accounts WHERE email = $1
         UNION SELECT email FROM guards WHERE email = $1`,
        [email, parsedId]
      );
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }
    
    // Update using the ID from URL params, not from user object
    const result = await pool.query(
      `UPDATE admins SET username = $1, first_name = $2, last_name = $3, email = $4, phone = $5, profile_image = $6, updated_at = CURRENT_TIMESTAMP
         WHERE id = $7 RETURNING id, username, first_name, last_name, email, phone, profile_image`,
        [username, first_name, last_name, email, phone, profile_image, parsedId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Admin not found' });
    }
    

    
    // Log the profile update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: authUser?.role || 'admin', action: 'Update Profile',
      module: 'Profile', description: 'Updated profile', ipAddress: clientIp,
      profileImage: profile_image || null,
    });

    
    const userdata = result.rows[0];
    res.json({
      success: true,
      user: {
        id: userdata.id,
        username: userdata.username,
        fullName: userdata.username,
        email: userdata.email,
        phone: userdata.phone,
        profileImage: userdata.profile_image || null
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE STAFF PROFILE ============
router.put('/staff/:id', validate(profileUpdateSchema), async (req, res) => {
    const { id } = req.params;
    const { username, first_name, last_name, email, phone, profile_image } = req.validatedBody;
  
  // Authorization check: verify staff can only update their own profile
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Unauthorized: You can only update your own profile' });
  }
  
  try {
    // Check if profile_image is valid - limit 5MB for base64 (~3.75MB actual image)
    if (profile_image && profile_image.length > 5000000) {
      return res.status(400).json({ error: 'Image size too large. Please use a smaller image (max 3.75MB).' });
    }
    
    const parsedId = parseInt(id);

    // Check for duplicate email across all user tables (excluding current user)
    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1 AND id != $2
         UNION SELECT email FROM staffs WHERE email = $1 AND id != $2
         UNION SELECT email FROM homeowners WHERE email = $1
         UNION SELECT email FROM signed_accounts WHERE email = $1
         UNION SELECT email FROM guards WHERE email = $1 AND id != $2`,
        [email, parsedId]
      );
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }
    
    const result = await pool.query(
      `UPDATE staffs SET username = $1, first_name = $2, last_name = $3, email = $4, phone = $5, profile_image = $6, updated_at = CURRENT_TIMESTAMP
         WHERE id = $7 RETURNING id, username, first_name, last_name, email, phone, position, profile_image`,
        [username, first_name, last_name, email, phone, profile_image, parsedId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }
    

    
    // Log the profile update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: authUser?.role || 'staff', action: 'Update Profile',
      module: 'Profile', description: 'Updated profile', ipAddress: clientIp,
      profileImage: profile_image || null,
    });

    
    const userdata = result.rows[0];
    res.json({
      success: true,
      user: {
        id: userdata.id,
        username: userdata.username,
        fullName: userdata.username,
        email: userdata.email,
        phone: userdata.phone,
        profileImage: userdata.profile_image || null
       }
    });
  } catch (error) {
    console.error('Error updating staff profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE GUARD PROFILE ============
router.put('/guard/:id', validate(profileUpdateSchema), async (req, res) => {
    const { id } = req.params;
    const { username, first_name, last_name, email, phone, profile_image } = req.validatedBody;
  
  // Authorization check: verify guard can only update their own profile
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Unauthorized: You can only update your own profile' });
  }
  
  try {
    // Check if profile_image is valid - limit 5MB for base64 (~3.75MB actual image)
    if (profile_image && profile_image.length > 5000000) {
      return res.status(400).json({ error: 'Image size too large. Please use a smaller image (max 3.75MB).' });
    }
    
    const parsedId = parseInt(id);

    // Check for duplicate email across all user tables (excluding current user)
    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1 AND id != $2
         UNION SELECT email FROM staffs WHERE email = $1 AND id != $2
         UNION SELECT email FROM homeowners WHERE email = $1
         UNION SELECT email FROM signed_accounts WHERE email = $1
         UNION SELECT email FROM guards WHERE email = $1 AND id != $2`,
        [email, parsedId]
      );
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }
    
    const result = await pool.query(
      `UPDATE guards SET username = $1, first_name = $2, last_name = $3, email = $4, phone = $5, profile_image = $6, updated_at = CURRENT_TIMESTAMP
         WHERE id = $7 RETURNING id, username, first_name, last_name, email, phone, position, profile_image`,
        [username, first_name, last_name, email, phone, profile_image, parsedId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Guard not found' });
    }
    

    
    // Log the profile update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: authUser?.role || 'guard', action: 'Update Profile',
      module: 'Profile', description: 'Updated profile', ipAddress: clientIp,
      profileImage: profile_image || null,
    });

    
    const userdata = result.rows[0];
    res.json({
      success: true,
      user: {
        id: userdata.id,
        username: userdata.username,
        fullName: userdata.username,
        email: userdata.email,
        phone: userdata.phone,
        profileImage: userdata.profile_image || null
       }
    });
  } catch (error) {
    console.error('Error updating guard profile:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;







