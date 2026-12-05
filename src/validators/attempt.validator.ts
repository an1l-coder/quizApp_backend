import { z } from 'zod';

export const startAttemptSchema = z.object({
  quiz_id: z.string().trim().min(1)
});

export const saveAnswerSchema = z.object({
  question_id: z.string().trim().min(1),
  selected_option: z.enum(['A', 'B', 'C', 'D'])
});