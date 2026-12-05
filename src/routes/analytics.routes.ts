// src/routes/analytics.routes.ts
import { Router } from 'express';
import { dashboard } from '../controllers/analytics.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();
router.get('/dashboard', requireAuth, dashboard);

export default router;