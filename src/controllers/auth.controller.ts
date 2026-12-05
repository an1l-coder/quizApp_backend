import { NextFunction, Request, Response } from 'express';
import { getUserProfile, loginUser, registerUser } from '../services/auth.service';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await registerUser(req.body);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loginUser(req.body);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function profile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await getUserProfile(req.user!.id);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}