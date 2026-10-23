import { z } from 'zod';

const billAmount = z.coerce.number().positive('Amount must be a positive number').max(1000000, 'Bill amount exceeds maximum allowed value');
const paymentAmount = z.coerce.number().positive('Amount must be a positive number').max(10000000, 'Payment amount exceeds maximum allowed value');
const penaltyAmount = z.coerce.number().nonnegative('Penalty cannot be negative').max(100000, 'Penalty exceeds maximum allowed value');
const nonEmptyString = z.string().min(1, 'This field is required');

export const billTypeEnum = z.enum(['Monthly Dues', 'Maintenance Fee', 'Security Fee', 'Association Fee']);

export const billCreateSchema = z.object({
  lotNumber: nonEmptyString,
  block: nonEmptyString,
  residentName: nonEmptyString,
  billType: billTypeEnum,
  billingPeriod: z.string().nullable().optional(),
  amount: billAmount,
  dueDate: z.string().nullable().optional(),
  dateIssued: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
}).refine((data) => {
  if (!data.dateIssued || !data.dueDate) return true;
  return new Date(data.dueDate) > new Date(data.dateIssued);
}, {
  message: 'Due date must be after date issued',
  path: ['dueDate']
}).refine((data) => {
  if (!data.dateIssued || !data.billingPeriod) return true;
  const issued = new Date(data.dateIssued);
  const issuedPeriod = `${issued.getFullYear()}-${String(issued.getMonth() + 1).padStart(2, '0')}`;
  return data.billingPeriod === issuedPeriod;
}, {
  message: 'Billing period must match the month of the date issued',
  path: ['billingPeriod']
});

export const billUpdateSchema = z.object({
  cash_tendered: z.number().nullable().optional(),
  change_amount: z.number().nullable().optional(),
  lotNumber: z.string().nullable().optional(),
  block: z.string().nullable().optional(),
  residentName: z.string().nullable().optional(),
  billType: billTypeEnum.nullable().optional(),
  amount: billAmount.nullable().optional(),
  dueDate: z.string().nullable().optional(),
  dateIssued: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  billingPeriod: z.string().nullable().optional(),
});

export const generateDuesSchema = z.object({
  billingPeriod: nonEmptyString,
  dueDate: nonEmptyString,
  amount: billAmount,
  billType: billTypeEnum.optional(),
  block: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export const paymentCreateSchema = z.object({
  lot_number: nonEmptyString,
  resident_name: z.string().optional(),
  bill_reference: z.string().optional(),
  amount: paymentAmount,
  payment_date: z.string().optional(),
  payment_method: z.string().optional(),
  status: z.string().optional(),
});

export const paymentUpdateSchema = z.object({
  lot_number: z.string().nullable().optional(),
  resident_name: z.string().nullable().optional(),
  bill_reference: z.string().nullable().optional(),
  amount: paymentAmount.nullable().optional(),
  payment_date: z.string().nullable().optional(),
  payment_method: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  approved_date: z.string().nullable().optional(),
});

export const paymentMultiSchema = z.object({
  lot_number: nonEmptyString,
  resident_name: z.string().optional(),
  amount: z.coerce.number().positive().max(1000000, 'Item amount exceeds maximum allowed value'),
  payment_method: z.string().optional(),
  items: z.array(z.object({
    billNumber: z.string(),
    type: z.string(),
    amount: z.coerce.number().positive().max(1000000, 'Item amount exceeds maximum allowed value'),
    billId: z.union([z.string(), z.number()]).optional(),
  })).min(1, 'At least one item is required'),
});


export const violationCreateSchema = z.object({
  lotNumber: nonEmptyString,
  block: nonEmptyString,
  residentName: nonEmptyString,
  violationType: nonEmptyString,
  description: z.string().min(1, 'Description is required'),
  dateIssued: z.string().optional(),
  status: z.string().optional(),
  penalty: penaltyAmount,
  image: z.string().min(1, 'Proof / picture evidence is required'),
});

export const violationUpdateSchema = z.object({
  lotNumber: z.string().nullable().optional(),
  residentName: z.string().nullable().optional(),
  violationType: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  penalty: penaltyAmount.nullable().optional(),
  image: z.string().nullable().optional(),
  cashTendered: z.coerce.number().nonnegative('Cash tendered cannot be negative').max(1000000, 'Cash tendered exceeds maximum allowed value').nullable().optional(),
  changeAmount: z.coerce.number().nonnegative('Change amount cannot be negative').max(1000000, 'Change amount exceeds maximum allowed value').nullable().optional(),
});

export const violationReportSchema = z.object({
  violationType: nonEmptyString,
  description: z.string().min(1, 'Description is required'),
  incidentDate: z.string().optional(),
  block: nonEmptyString,
  lotNumber: nonEmptyString,
  image: z.string().min(1, 'Proof / picture evidence is required'),
});

export const loginSchema = z.object({
  username: nonEmptyString,
  password: nonEmptyString,
});

export const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  first_name: z.string().optional().nullable(),
  last_name: z.string().optional().nullable(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'staff', 'homeowner'], { required_error: 'Role is required' }),
  lot_number: z.string().optional(),
  block: z.string().optional(),
  email: z.string().email('Invalid email format').optional().nullable(),
  phone: z.string().regex(/^09\d{9}$/, 'Phone must be 11 digits starting with 09').optional().nullable(),
  position: z.string().optional().nullable(),
  full_name: z.string().optional().nullable(),
  property_ownership_type: z.enum(['Homeowner', 'Tenant', 'Family Member', 'Caretaker']).optional().nullable(),
  proof_document: z.string().max(6000000, 'Proof document is too large (max ~4.5MB)').optional().nullable(),
});

export const checkBlockLotSchema = z.object({
  block: nonEmptyString,
  lot_number: nonEmptyString,
});

export const updateAccountSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').optional(),
  email: z.string().email('Invalid email format').optional().nullable(),
  phone: z.string().regex(/^09\d{9}$/, 'Phone must be 11 digits starting with 09').optional().nullable(),
  position: z.string().min(2, 'Position must be at least 2 characters').optional(),
  status: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
});

export const visitorRegisterSchema = z.object({
  lot_number: nonEmptyString,
  resident_name: nonEmptyString,
  visitor_name: nonEmptyString,
  visitor_phone: z.string().optional(),
  expected_date: z.string().optional(),
  purpose: z.string().optional(),
  plate_number: z.string().optional(),
});

export const visitorWalkInSchema = z.object({
  lot_number: nonEmptyString,
  resident_name: nonEmptyString,
  visitor_name: nonEmptyString,
  visitor_phone: z.string().optional(),
  purpose: z.string().optional(),
  plate_number: z.string().optional(),
});

export const emergencyCreateSchema = z.object({
  title: nonEmptyString,
  description: nonEmptyString,
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  location: z.string().optional(),
  block: z.string().optional(),
  lotNumber: z.string().optional(),
  userType: z.string().optional(),
  alertedBy: z.string().optional(),
});

export const emergencyStatusSchema = z.object({
  status: z.enum(['active', 'acknowledged', 'resolved', 'pending'], { required_error: 'Status is required' }),
});

export const sendNoticeSchema = z.object({
  lot_number: z.string().optional(),
  block: z.string().optional(),
  title: nonEmptyString,
  message: nonEmptyString,
  send_to_all: z.boolean().optional(),
});

export const profileUpdateSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  email: z.string().email('Invalid email format').optional().nullable(),
  phone: z.string().regex(/^09\d{9}$/, 'Phone must be 11 digits starting with 09').optional().nullable(),
  profile_image: z.string().optional().nullable(),
  alt_phone: z.string().regex(/^09\d{9}$/, 'Phone must be 11 digits starting with 09').optional().nullable(),
  lot_number: z.string().optional(),
  block: z.string().optional(),
});

export const homeownerProfileUpdateSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email('Invalid email format').optional().nullable(),
  phone: z.string().optional().nullable(),
  alt_phone: z.string().optional().nullable(),
  profile_image: z.string().optional().nullable(),
  lot_number: z.string().optional(),
  lotNumber: z.string().optional(),
  block: z.string().optional(),
});

export const passwordChangeSchema = z.object({
  current_password: nonEmptyString,
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
});

export const houseUpdateSchema = z.object({
  propertyOwnershipType: z.string().optional(),
  block: z.string().optional(),
  lot: z.string().optional(),
  street: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyRelationship: z.string().optional(),
  emergencyPhone: z.string().optional(),
  emergency_address: z.string().optional(),
  totalMembers: z.coerce.number().int().nonnegative().optional(),
  seniorCount: z.coerce.number().int().nonnegative().optional(),
  pwdCount: z.coerce.number().int().nonnegative().optional(),
  householdMembers: z.array(z.object({
    name: z.string().optional().default("Resident"),
    gender: z.string().nullable().optional(),
    age: z.coerce.number().int().nonnegative().nullable().optional(),
    relation: z.string().nullable().optional(),
    contact: z.string().nullable().optional(),
    is_pwd: z.boolean().optional(),
    civil_status: z.string().nullable().optional(),
    occupation: z.string().nullable().optional(),
    block: z.string().nullable().optional(),
    lot: z.string().nullable().optional(),
  })).optional(),
  vehicles: z.array(z.object({
    makeModelColor: z.string().optional(),
    type: z.string(),
    color: z.string().optional(),
    plate: z.string().optional(),
    cs_number: z.string().optional(),
  })).optional(),
});

export const lotUpdateSchema = z.object({
  lot_number: nonEmptyString,
  block: nonEmptyString,
});

export const householdMemberCreateSchema = z.object({
  homeowner_id: nonEmptyString,
  name: nonEmptyString,
  gender: z.string().nullable().optional(),
  age: z.coerce.number().int().nonnegative().nullable().optional(),
  relation: z.string().nullable().optional(),
  contact: z.string().nullable().optional(),
  is_pwd: z.boolean().optional(),
  civil_status: z.string().nullable().optional(),
  occupation: z.string().nullable().optional(),
  block: z.string().nullable().optional(),
  lot: z.string().nullable().optional(),
});

export const householdMemberUpdateSchema = z.object({
  name: nonEmptyString,
  gender: z.string().nullable().optional(),
  age: z.coerce.number().int().nonnegative().nullable().optional(),
  relation: z.string().nullable().optional(),
  contact: z.string().nullable().optional(),
  is_pwd: z.boolean().optional(),
  civil_status: z.string().nullable().optional(),
  occupation: z.string().nullable().optional(),
  block: z.string().nullable().optional(),
  lot: z.string().nullable().optional(),
});

export const vehicleCreateSchema = z.object({
  homeowner_id: nonEmptyString,
  model: z.string().min(1, 'Model is required'),
  type: z.string().min(1, 'Type is required'),
  color: z.string().nullable().optional(),
  plate_number: z.string().nullable().optional(),
  make_model_color: z.string().nullable().optional(),
  cs_number: z.string().nullable().optional(),
});

export const vehicleUpdateSchema = z.object({
  model: z.string().min(1, 'Model is required'),
  type: z.string().min(1, 'Type is required'),
  color: z.string().nullable().optional(),
  plate_number: z.string().nullable().optional(),
  make_model_color: z.string().nullable().optional(),
  cs_number: z.string().nullable().optional(),
});

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map(err => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    req.validatedBody = result.data;
    next();
  };
}
