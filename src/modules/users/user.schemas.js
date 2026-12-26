import { z } from 'zod';

// bcrypt only reads the first 72 bytes of a password.
const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use at most 72 characters');

const address = z.string().trim().min(5, 'Enter your full delivery address').max(300, 'Use at most 300 characters');

export const signUpBody = z.object({
  userName: z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters')
    .max(30, 'Use at most 30 characters')
    .regex(/^[\p{L}\p{M}\p{N}._ -]+$/u, 'Use letters, numbers, spaces, dots, dashes or underscores'),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address')),
  password: newPassword,
  address,
});

export const loginBody = z.object({
  userName: z.string().trim().min(1, 'Enter your username').max(100),
  password: z.string().min(1, 'Enter your password').max(200),
});

export const addressBody = z.object({ address });

export const changePasswordBody = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(200),
    newPassword,
  })
  .refine((body) => body.currentPassword !== body.newPassword, {
    path: ['newPassword'],
    message: 'Choose a password you are not using now',
  });
