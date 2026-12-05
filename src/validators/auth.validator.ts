import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().max(190).pipe(z.email()),
  password: z.string().min(6).max(128),
  role: z.enum(['Creator', 'Student']).optional().default('Student')
});

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1)
});
