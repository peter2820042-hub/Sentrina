// ============ PROFILE ROUTES ============
// Get and update profiles for admin, staff, and homeowners

import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import { passwordChangeSchema, homeownerProfileUpdateSchema, profileUpdateSchema, houseUpdateSchema, lotUpdateSchema, validate } from '../utils/validate.js';
import { logAudit } from '../utils/helpers.js';

const router = express.Router();

// ============ GET HOUSE PROFILE (combined house info, household members) ============
router.get('/house/:id', async (req, res) => {
  const { id } = req.params;

  const authUser = req.jwtUser;
  const isOwner = authUser && String(authUser.id) === String(parseInt(id));
  const isAdminOrStaff = authUser && ['admin', 'staff'].includes(authUser.role);

  if (!isOwner && !isAdminOrStaff) {
    return res.status(403).json({ error: 'Not authorized to access this information' });
  }

  try {
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Get homeowner profile with house-specific fields
    const homeownerResult = await pool.query(
      `SELECT id, username, full_name, lot_number, block, email, phone, alt_phone,
              property_ownership_type, street, emergency_contact, emergency_relationship,
              emergency_phone, emergency_address, profile_image,
              total_members, senior_count, pwd_count
       FROM homeowners WHERE id = $1`,
      [parsedId]);

    if (homeownerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }

    const homeowner = homeownerResult.rows[0];

    // Get household members
    const membersResult = await pool.query(
      `SELECT id, homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, created_at, updated_at
       FROM household_members
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id`,
      [parsedId]);

    const members = membersResult.rows;
    const computedTotal = homeowner.total_members !== null && homeowner.total_members !== undefined
      ? homeowner.total_members
      : (members.length > 0 ? members.length : 1);
    const computedSeniors = homeowner.senior_count !== null && homeowner.senior_count !== undefined
      ? homeowner.senior_count
      : members.filter(m => (m.age && parseInt(m.age, 10) >= 60) || m.relation === 'Senior').length;
    const computedPwds = homeowner.pwd_count !== null && homeowner.pwd_count !== undefined
      ? homeowner.pwd_count
      : members.filter(m => Boolean(m.is_pwd)).length;

    // Build combined response
    const houseInfo = {
      // Property info
      property_ownership_type: homeowner.property_ownership_type,
      block: homeowner.block,
      lot: homeowner.lot_number,
      street: homeowner.street,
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
      // Census & Related data
      totalMembers: computedTotal,
      seniorCount: computedSeniors,
      pwdCount: computedPwds,
      householdMembers: members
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
    totalMembers,
    seniorCount,
    pwdCount
  } = req.validatedBody;

  // Authorization check: verify user can only update their own house info
  const authUser = req.jwtUser;
  const isOwner = authUser && String(authUser.id) === String(parseInt(id));
  const isAdminOrStaff = authUser && ['admin', 'staff'].includes(authUser.role);
  if (!isOwner && !isAdminOrStaff) {
    return res.status(403).json({ error: 'Not authorized to update this information' });
  }

  try {
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Get current homeowner data for defaults (#6 lock Block & Lot from self-service changes)
    const homeownerResult = await pool.query(
      `SELECT block, lot_number, total_members, senior_count, pwd_count FROM homeowners WHERE id = $1`,
      [parsedId]);
    const homeowner = homeownerResult.rows[0] || { block: '', lot_number: '', total_members: 1, senior_count: 0, pwd_count: 0 };

    const totalVal = totalMembers !== undefined ? Math.max(1, parseInt(totalMembers) || 1) : homeowner.total_members;
    const seniorVal = seniorCount !== undefined ? Math.min(totalVal, Math.max(0, parseInt(seniorCount) || 0)) : homeowner.senior_count;
    const pwdVal = pwdCount !== undefined ? Math.min(totalVal, Math.max(0, parseInt(pwdCount) || 0)) : homeowner.pwd_count;

    // Update homeowner house profile fields (#6 keep existing block & lot_number; #8 store census counts directly)
    await pool.query(
      `UPDATE homeowners
       SET property_ownership_type = COALESCE($1, property_ownership_type),
           street = COALESCE($2, street),
           emergency_contact = COALESCE($3, emergency_contact),
           emergency_relationship = COALESCE($4, emergency_relationship),
           emergency_phone = COALESCE($5, emergency_phone),
           emergency_address = COALESCE($6, emergency_address),
           total_members = COALESCE($7, total_members),
           senior_count = COALESCE($8, senior_count),
           pwd_count = COALESCE($9, pwd_count),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $10`,
      [propertyOwnershipType, street, emergencyContact, emergencyRelationship, emergencyPhone, emergency_address, totalVal, seniorVal, pwdVal, parsedId]);

    // Update household members (#8 preserve named members if they exist; only sync generic Occupant rows if no named members)
    if (totalMembers !== undefined || seniorCount !== undefined || pwdCount !== undefined) {
      const existingNamedRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM household_members
         WHERE homeowner_id = $1 AND deleted_at IS NULL AND name NOT LIKE 'Occupant %'`,
        [parsedId]
      );
      const hasNamedMembers = (existingNamedRes.rows[0]?.cnt || 0) > 0;

      if (!hasNamedMembers) {
        await pool.query(
          'UPDATE household_members SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE homeowner_id = $1 AND deleted_at IS NULL',
          [parsedId]
        );

        for (let i = 1; i <= totalVal; i++) {
          const isSenior = i <= seniorVal;
          const isPwd = i <= pwdVal;
          const relation = isSenior ? 'Senior' : 'Resident';
          const age = isSenior ? 60 : 30;
          await pool.query(
            'INSERT INTO household_members (homeowner_id, name, gender, age, relation, is_pwd) VALUES ($1, $2, $3, $4, $5, $6)',
            [parsedId, 'Occupant ' + i, 'Undisclosed', age, relation, isPwd]
          );
        }
      }
    } else if (householdMembers !== undefined) {
      // Soft delete existing members
      await pool.query(
        `UPDATE household_members SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE homeowner_id = $1 AND deleted_at IS NULL`,
      [parsedId]);

      // Insert new members
      for (const member of householdMembers) {
        const memberName = member.name && member.name.trim() ? member.name.trim() : (member.relation ? member.relation : 'Resident');
        await pool.query(
          `INSERT INTO household_members (homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [parsedId, memberName, member.gender || null, member.age || null, member.relation || null, member.contact || null, member.is_pwd || false, member.civil_status || null, member.occupation || null]);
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
      `SELECT id, username, full_name, lot_number, block, email, phone, alt_phone,
              property_ownership_type, street, emergency_contact, emergency_relationship,
              emergency_phone, emergency_address, profile_image,
              total_members, senior_count, pwd_count
       FROM homeowners WHERE id = $1`,
      [parsedId]);

    const updatedHomeowner = updatedHomeownerResult.rows[0];

    const updatedMembersResult = await pool.query(
      `SELECT id, homeowner_id, name, gender, age, relation, contact, is_pwd, civil_status, occupation, created_at, updated_at
       FROM household_members
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id`,
      [parsedId]);

    const updatedHouseInfo = {
      property_ownership_type: updatedHomeowner.property_ownership_type,
      block: updatedHomeowner.block,
      lot: updatedHomeowner.lot_number,
      street: updatedHomeowner.street,
      emergency_contact: updatedHomeowner.emergency_contact,
      emergency_relationship: updatedHomeowner.emergency_relationship,
      emergency_phone: updatedHomeowner.emergency_phone,
      emergency_address: updatedHomeowner.emergency_address,
      full_name: updatedHomeowner.full_name,
      email: updatedHomeowner.email,
      phone: updatedHomeowner.phone,
      alt_phone: updatedHomeowner.alt_phone,
      totalMembers: updatedHomeowner.total_members ?? updatedMembersResult.rows.length,
      seniorCount: updatedHomeowner.senior_count ?? 0,
      pwdCount: updatedHomeowner.pwd_count ?? 0,
      householdMembers: updatedMembersResult.rows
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
  const authUser = req.jwtUser;
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!['admin', 'staff', 'homeowner'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  const isAdminOrStaff = ['admin', 'staff'].includes(authUser.role);
  if (!isAdminOrStaff && (authUser.role !== role || String(authUser.id) !== String(parseInt(id, 10)))) {
    return res.status(403).json({ error: 'Not authorized to access this profile' });
  }

  try {
    let result;
    if (role === 'admin') {
      result = await pool.query('SELECT id, username, first_name, last_name, email, phone, profile_image, status, last_login, created_at FROM admins WHERE id = $1', [id]);
    } else if (role === 'staff') {
      result = await pool.query('SELECT id, username, first_name, last_name, email, phone, position, profile_image, status, last_login, created_at FROM staffs WHERE id = $1', [id]);
    } else {
      result = await pool.query('SELECT id, username, first_name, last_name, lot_number, block, email, phone, alt_phone, profile_image, status, last_login, created_at FROM homeowners WHERE id = $1', [id]);
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Build response based on role
    let responseUser = {};
    if (role === 'admin' || role === 'staff') {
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
  const authUser = req.jwtUser;
  if (!authUser || authUser.role !== role || String(authUser.id) !== String(parseInt(id, 10))) {
    return res.status(403).json({ error: 'You can only change your own password' });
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
      [id]);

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

    // Update password (#4 clear must_change_password for homeowners)
    if (role === 'homeowner') {
      await pool.query(
        `UPDATE ${tableName} SET ${passwordColumn} = $1, must_change_password = FALSE, updated_at = CURRENT_TIMESTAMP WHERE ${idColumn} = $2`,
        [hashedPassword, id]
      );
    } else {
      await pool.query(
        `UPDATE ${tableName} SET ${passwordColumn} = $1, updated_at = CURRENT_TIMESTAMP WHERE ${idColumn} = $2`,
        [hashedPassword, id]
      );
    }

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

// ============ UPDATE PROFILE (ROLE-AWARE) ============
router.put('/:id/:role', async (req, res, next) => {
  const { role } = req.params;
  if (role === 'homeowner') {
    return router.handle({ ...req, url: `/homeowner/${req.params.id}` }, res, next);
  } else if (role === 'admin') {
    return router.handle({ ...req, url: `/admin/${req.params.id}` }, res, next);
  } else if (role === 'staff') {
    return router.handle({ ...req, url: `/staff/${req.params.id}` }, res, next);
  }
  next();
});

// ============ UPDATE HOMEOWNER PROFILE ============
router.put('/homeowner/:id', validate(homeownerProfileUpdateSchema), async (req, res) => {
  const { id } = req.params;
  const body = req.validatedBody;
  const username = body.username;
  const first_name = body.first_name || body.firstName;
  const last_name = body.last_name || body.lastName;
  const email = body.email;
  const phone = body.phone;
  const alt_phone = body.alt_phone;
  const profile_image = body.profile_image;
  const lot_number = body.lot_number || body.lotNumber;
  const block = body.block;

   // Authorization check: verify user can only update their own profile (or Admin/Staff)
   const authUser = req.jwtUser;
   const isAdminOrStaff = authUser && ['admin', 'staff'].includes(authUser.role);
   if (!authUser || (!isAdminOrStaff && String(authUser.id) !== String(parseInt(id)))) {
     return res.status(403).json({ error: 'Not authorized to update this profile' });
   }

  try {
    // Check if id is valid
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const currentRes = await pool.query('SELECT block, lot_number FROM homeowners WHERE id = $1', [parsedId]);
    if (currentRes.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    const currentHomeowner = currentRes.rows[0];

    // #6 Only Admin/Staff can reassign Block & Lot; homeowners keep their verified Block & Lot
    const targetBlock = isAdminOrStaff && block ? block : currentHomeowner.block;
    const targetLot = isAdminOrStaff && lot_number ? lot_number : currentHomeowner.lot_number;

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
         UNION SELECT email FROM signed_accounts WHERE email = $1 AND status != 'rejected'`,
      [email, parsedId]);
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }

    // Check for duplicate block + lot combination (only active homeowners, excluding current user)
    if (targetBlock && targetLot) {
      const checkDup = await pool.query(
        'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3 AND id != $4',
      [targetBlock, targetLot, 'active', parsedId]);
      if (checkDup.rows.length > 0) {
        return res.status(400).json({ error: `Block ${targetBlock}, Lot ${targetLot} already has an active homeowner` });
      }
    }

    // Try update
    const full_name_computed = (first_name && last_name) ? (first_name + ' ' + last_name) : (first_name || last_name || null);
      const result = await pool.query(
        `UPDATE homeowners SET username = COALESCE($1, username), first_name = COALESCE($2, first_name), last_name = COALESCE($3, last_name), full_name = COALESCE($4, full_name), email = COALESCE($5, email), phone = COALESCE($6, phone), alt_phone = COALESCE($7, alt_phone), profile_image = COALESCE($8, profile_image), lot_number = $9, block = $10, updated_at = CURRENT_TIMESTAMP
         WHERE id = $11 RETURNING id, username, first_name, last_name, full_name, lot_number, block, email, phone, alt_phone, profile_image`,
      [username || null, first_name || null, last_name || null, full_name_computed, email || null, phone || null, alt_phone || null, profile_image || null, targetLot || null, targetBlock || null, parsedId]);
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

// ============ UPDATE HOMEOWNER LOT INFORMATION (#6 Restricted to Admin/Staff) ============
router.put('/homeowner-lot/:id', validate(lotUpdateSchema), async (req, res) => {
  const { id } = req.params;
  const { lot_number, block } = req.validatedBody;
  
  // Authorization check: only Admin or Staff can directly change a homeowner's assigned Block & Lot
  const authUser = req.jwtUser;
  const isAdminOrStaff = authUser && ['admin', 'staff'].includes(authUser.role);
  if (!isAdminOrStaff) {
    return res.status(403).json({ error: 'Block and Lot reassignment requires HOA Admin or Staff authorization' });
  }
  
  try {
    // Check if id is valid
    const parsedId = parseInt(id);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    
    // Validate required fields
    if (!lot_number || !block) {
      return res.status(400).json({ error: 'Lot number and block are required' });
    }
    
    // Update lot information
    const result = await pool.query(
      `UPDATE homeowners
       SET lot_number = $1, block = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, username, full_name, lot_number, block, email, phone`,
      [lot_number, block, parsedId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    
    // Log the lot info update action
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    await logAudit({
      userName: authUser?.username || 'unknown', userRole: authUser?.role || 'homeowner', action: 'Update Lot Information',
      module: 'House', description: `Updated lot info to Lot ${lot_number}, Block ${block}`, ipAddress: clientIp,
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
  
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Unauthorized: You can only update your own profile' });
  }

  try {
    if (profile_image && profile_image.length > 5000000) {
      return res.status(400).json({ error: 'Image size too large. Please use a smaller image (max 3.75MB).' });
    }
    
    const parsedId = parseInt(id);

    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1 AND id != $2
         UNION SELECT email FROM staffs WHERE email = $1 AND id != $2
         UNION SELECT email FROM homeowners WHERE email = $1
         UNION SELECT email FROM signed_accounts WHERE email = $1`,
      [email, parsedId]);
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }
    
    const result = await pool.query(
      `UPDATE admins SET username = $1, first_name = $2, last_name = $3, email = $4, phone = $5, profile_image = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 RETURNING id, username, first_name, last_name, email, phone, profile_image`,
      [username, first_name, last_name, email, phone, profile_image, parsedId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Admin not found' });
    }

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
  
  const authUser = req.jwtUser;
  if (!authUser || String(authUser.id) !== String(parseInt(id))) {
    return res.status(403).json({ error: 'Unauthorized: You can only update your own profile' });
  }
  
  try {
    if (profile_image && profile_image.length > 5000000) {
      return res.status(400).json({ error: 'Image size too large. Please use a smaller image (max 3.75MB).' });
    }
    
    const parsedId = parseInt(id);

    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1 AND id != $2
         UNION SELECT email FROM staffs WHERE email = $1 AND id != $2
         UNION SELECT email FROM homeowners WHERE email = $1
         UNION SELECT email FROM signed_accounts WHERE email = $1`,
      [email, parsedId]);
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }
    
    const result = await pool.query(
      `UPDATE staffs SET username = $1, first_name = $2, last_name = $3, email = $4, phone = $5, profile_image = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 RETURNING id, username, first_name, last_name, email, phone, position, profile_image`,
      [username, first_name, last_name, email, phone, profile_image, parsedId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }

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

export default router;
