// src/routes/index.ts
import { Router } from 'express';
import authRoutes from './auth.routes';
import quizRoutes from './quiz.routes';
import attemptRoutes from './attempt.routes';
import analyticsRoutes from './analytics.routes';
import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

const router = Router();
router.use('/auth', authRoutes);
router.use('/quizzes', quizRoutes);
router.use('/attempts', attemptRoutes);
router.use('/analytics', analyticsRoutes);
router.get('/health/stats', async (_req, res, next) => {
  try {
    const [[counts]] = await pool.query<RowDataPacket[]>(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM quizzes) AS quizzes,
        (SELECT COUNT(*) FROM questions) AS questions,
        (SELECT COUNT(*) FROM quiz_attempts) AS quiz_attempts,
        (SELECT COUNT(*) FROM user_answers) AS user_answers
    `);
    res.status(200).json({ status: 'connected', database: 'MySQL', counts });
  } catch (err) {
    next(err);
  }
});

export default router;