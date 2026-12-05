// src/routes/attempt.routes.ts
import { Router } from 'express';
import {
  autoSaveAnswer,
  fetchUnanswered,
  getResult,
  startAttempt,
  submitAttempt,getUserAttempts
} from '../controllers/attempt.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { saveAnswerSchema, startAttemptSchema } from '../validators/attempt.validator';

const router = Router();
router.post('/', requireAuth, validateBody(startAttemptSchema), startAttempt);
router.get('/:attemptId/unanswered', requireAuth, fetchUnanswered);
router.put('/:attemptId/answers', requireAuth, validateBody(saveAnswerSchema), autoSaveAnswer);
router.post('/:attemptId/submit', requireAuth, submitAttempt);
router.get('/:attemptId/result', requireAuth, getResult);
router.get('/', requireAuth, getUserAttempts);

export default router;