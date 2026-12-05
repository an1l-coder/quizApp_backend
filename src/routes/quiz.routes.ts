// src/routes/quiz.routes.ts
import { Router } from 'express';
import {
  createNewQuiz,
  createQuestion,
  editQuestion,
  editQuiz,
  getAllQuizzes,
  getSingleQuiz,
  importJson,
  removeQuestion,
  removeQuiz
} from '../controllers/quiz.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  createQuizSchema,
  importJsonQuizSchema,
  questionSchema,
  updateQuizSchema
} from '../validators/quiz.validator';

const router = Router();
router.get('/', getAllQuizzes);
router.get('/:quizId', getSingleQuiz);
router.post('/', requireAuth, validateBody(createQuizSchema), createNewQuiz);
router.put('/:quizId', requireAuth, validateBody(updateQuizSchema), editQuiz);
router.delete('/:quizId', requireAuth, removeQuiz);

router.post('/:quizId/questions', requireAuth, validateBody(questionSchema), createQuestion);
router.put('/questions/:questionId', requireAuth, validateBody(questionSchema), editQuestion);
router.delete('/questions/:questionId', requireAuth, removeQuestion);

router.post('/import-json', requireAuth, validateBody(importJsonQuizSchema), importJson);

export default router;