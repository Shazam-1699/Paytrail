import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

import * as auth from '../controllers/auth.controller.js';

const router = Router();

// Credential endpoints are the only ones worth throttling in a demo app.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { message: 'Too many attempts. Try again in a few minutes.' } },
});

router.get('/health', (_req, res) => res.json({ ok: true, service: 'paytrail-api' }));

// --- Auth ---
router.post('/auth/register', authLimiter, validate(auth.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(auth.loginSchema), auth.login);
router.get('/auth/me', requireAuth, auth.me);

export default router;
