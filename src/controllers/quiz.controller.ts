import { NextFunction, Request, Response } from 'express';
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  deleteQuiz,
  getQuizById,
  importQuizFromJson,
  listQuizzes,
  updateQuestion,
  updateQuiz
} from '../services/quiz.service';

export async function getAllQuizzes(req: Request, res: Response, next: NextFunction) {
  try {
    const quizzes = await listQuizzes({
      subject: typeof req.query.subject === 'string' ? req.query.subject : undefined,
      difficulty: typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined
    });
    res.status(200).json({ quizzes });
  } catch (err) {
    next(err);
  }
}

export async function getSingleQuiz(req: Request, res: Response, next: NextFunction) {
  try {
    const quiz = await getQuizById(req.params.quizId);
    res.status(200).json({ quiz });
  } catch (err) {
    next(err);
  }
}

export async function createNewQuiz(req: Request, res: Response, next: NextFunction) {
  try {
    const quiz = await createQuiz(req.user!.id, req.body);
    res.status(201).json({ quiz });
  } catch (err) {
    next(err);
  }
}

export async function editQuiz(req: Request, res: Response, next: NextFunction) {
  try {
    const quiz = await updateQuiz(req.params.quizId, req.user!.id, req.body);
    res.status(200).json({ quiz });
  } catch (err) {
    next(err);
  }
}

export async function removeQuiz(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteQuiz(req.params.quizId, req.user!.id);
    res.status(200).json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function createQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const question = await addQuestion(req.params.quizId, req.user!.id, req.body);
    res.status(201).json({ question });
  } catch (err) {
    next(err);
  }
}

export async function editQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const question = await updateQuestion(req.params.questionId, req.user!.id, req.body);
    res.status(200).json({ question });
  } catch (err) {
    next(err);
  }
}

export async function removeQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteQuestion(req.params.questionId, req.user!.id);
    res.status(200).json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function importJson(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await importQuizFromJson(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}