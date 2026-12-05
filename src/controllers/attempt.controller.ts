// src/controllers/attempt.controller.ts
import { NextFunction, Request, Response } from 'express';
import {
  getAttemptResult,
  getUnansweredQuestions,
  saveAttemptAnswer,
  startQuizAttempt,
  submitQuizAttempt,listUserAttempts
} from '../services/attempt.service';

export async function startAttempt(req: Request, res: Response, next: NextFunction) {
  try {
    const attempt = await startQuizAttempt(req.user!.id, req.body.quiz_id);
    res.status(201).json({ attempt });
  } catch (err) {
    next(err);
  }
}

export async function fetchUnanswered(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getUnansweredQuestions(req.params.attemptId, req.user!.id);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function autoSaveAnswer(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await saveAttemptAnswer(req.params.attemptId, req.user!.id, req.body);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function submitAttempt(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await submitQuizAttempt(req.params.attemptId, req.user!.id);
    res.status(200).json({ result });
  } catch (err) {
    next(err);
  }
}

export async function getResult(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getAttemptResult(req.params.attemptId, req.user!.id);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function getUserAttempts(req: Request, res: Response, next: NextFunction) {
  try {
    const attempts = await listUserAttempts(req.user!.id);
    res.status(200).json({ attempts });
  } catch (err) {
    next(err);
  }
}