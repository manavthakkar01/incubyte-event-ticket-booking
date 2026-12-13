const { z } = require('zod');
const { trimmedString } = require('./common');

const email = z
  .string({ required_error: 'Email is required', invalid_type_error: 'Email must be text' })
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .email('Email must be a valid email address');

// bcrypt only uses the first 72 bytes of a password, so longer ones are rejected.
const password = z
  .string({ required_error: 'Password is required', invalid_type_error: 'Password must be text' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');

// Note: there is deliberately no `role` field. Public registration always creates a USER.
const registerSchema = z.object({
  name: trimmedString('Name', 2, 80),
  email,
  password,
});

const loginSchema = z.object({
  email,
  password: z
    .string({ required_error: 'Password is required', invalid_type_error: 'Password must be text' })
    .min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema };
