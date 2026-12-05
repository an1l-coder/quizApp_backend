export interface JwtUserPayload {
  id: string;
  email: string;
  role: 'Creator' | 'Student';
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}