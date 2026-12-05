// src/controllers/analytics.controller.ts
import { NextFunction, Request, Response } from 'express';
import { getUserAnalyticsDashboard } from '../services/analytics.service';

export async function dashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getUserAnalyticsDashboard(req.user!.id);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}