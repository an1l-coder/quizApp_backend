import { z } from 'zod';

export const createQuizSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional().default(''),
  subject: z.string().trim().min(1).max(80).default('General'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Medium')
});

export const updateQuizSchema = createQuizSchema.partial();

export const questionSchema = z.object({
  type: z.enum(['MCQ', 'TF']).default('MCQ'),
  question_text: z.string().trim().min(3),
  option_a: z.string().trim().min(1),
  option_b: z.string().trim().min(1),
  option_c: z.string().trim().optional().default(''),
  option_d: z.string().trim().optional().default(''),
  correct_answer: z.enum(['A', 'B', 'C', 'D']),
  explanation: z.string().trim().optional().default('')
});

export const importJsonQuizSchema = z.object({
  quizTitle: z.string().trim().min(2).max(200),
  subject: z.string().trim().min(1).max(80).optional().default('General'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional().default('Medium'),
  description: z.string().trim().max(2000).optional().default('Bulk imported via JSON'),
  questions: z.array(questionSchema).min(1)
});