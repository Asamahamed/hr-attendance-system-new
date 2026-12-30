import mongoose from 'mongoose';
import { z } from 'zod';

const text = (label, max) => z.string({ error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} must be at most ${max} characters.`);
const optionalText = (label, max) => z.string().trim().max(max, `${label} must be at most ${max} characters.`).optional().default('');

const email = z.string({ error: 'Email is required.' }).trim().toLowerCase().email('Enter a valid email address.').max(120);
const phone = z
  .string()
  .trim()
  .max(20)
  .regex(/^[+\d][\d\s-]{6,19}$/, 'Enter a valid phone number, e.g. 0771234567 or +94771234567.')
  .or(z.literal(''))
  .optional()
  .default('');

export const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id.');
export const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must look like 2027-01.');

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.').max(200),
});

// New password: at least 8 characters with a letter and a number.
export const newPassword = z
  .string({ error: 'New password is required.' })
  .min(8, 'New password must be at least 8 characters.')
  .max(72, 'New password must be at most 72 characters.')
  .regex(/[A-Za-z]/, 'New password must contain a letter.')
  .regex(/\d/, 'New password must contain a number.');

export const changePasswordSchema = z
  .object({ currentPassword: z.string({ error: 'Current password is required.' }).min(1, 'Current password is required.'), newPassword })
  .refine((d) => d.currentPassword !== d.newPassword, { path: ['newPassword'], message: 'New password must be different from the current one.' });

const employeeFields = {
  fullName: text('Full name', 100),
  email,
  phone,
  department: optionalText('Department', 60),
  designation: optionalText('Designation', 60),
};

export const createEmployeeSchema = z.object(employeeFields).strict();
export const updateEmployeeSchema = z
  .object({
    fullName: employeeFields.fullName.optional(),
    email: email.optional(),
    phone: z.string().trim().max(20).regex(/^[+\d][\d\s-]{6,19}$/, 'Enter a valid phone number, e.g. 0771234567 or +94771234567.').or(z.literal('')).optional(),
    department: z.string().trim().max(60).optional(),
    designation: z.string().trim().max(60).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, 'Send at least one field to update.');

export const statusSchema = z.object({ isActive: z.boolean({ error: 'isActive must be true or false.' }) }).strict();

export const listEmployeesQuery = z.object({
  search: z.string().trim().max(100).optional().default(''),
  status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const idParams = z.object({ id: objectId });
export const historyQuery = z.object({ month: month.optional() });
export const reportQuery = z.object({ employeeId: objectId, month });
