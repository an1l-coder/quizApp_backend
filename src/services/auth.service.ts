import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

interface UserRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'Creator' | 'Student';
  created_at: Date;
}

function signToken(user: { id: string; email: string; role: 'Creator' | 'Student' }): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: 'Creator' | 'Student';
}) {
  const emailLower = input.email.toLowerCase();
  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [emailLower]
  );
  if (existing.length > 0) {
    throw new AppError('Email already registered', 409);
  }

  const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
  const hashedPassword = await bcrypt.hash(input.password, 10);

  await pool.query(
    'INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [id, input.name, emailLower, hashedPassword, input.role]
  );

  const user = { id, name: input.name, email: emailLower, role: input.role };
  return { user, token: signToken(user) };
}

export async function loginUser(input: { email: string; password: string }) {
  const emailLower = input.email.toLowerCase();
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, password, role, created_at FROM users WHERE email = ? LIMIT 1',
    [emailLower]
  );
  const userRow = rows[0];
  if (!userRow) {
    throw new AppError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(input.password, userRow.password);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const publicUser = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    created_at: userRow.created_at
  };

  return { user: publicUser, token: signToken(publicUser) };
}

export async function getUserProfile(userId: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  if (!rows[0]) {
    throw new AppError('User not found', 404);
  }
  return rows[0];
}