import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { requireAuth, requirePro } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

import * as auth from '../controllers/auth.controller.js';
import * as clients from '../controllers/client.controller.js';
import * as invoices from '../controllers/invoice.controller.js';
import * as billing from '../controllers/billing.controller.js';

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

// --- Clients ---
router
  .route('/clients')
  .get(requireAuth, clients.listClients)
  .post(requireAuth, validate(clients.clientSchema), clients.createClient);

router
  .route('/clients/:id')
  .put(requireAuth, validate(clients.clientSchema), clients.updateClient)
  .delete(requireAuth, clients.deleteClient);

// --- Invoices ---
// Declared before "/invoices/:id" so the literal path is not read as an id.
router.get('/invoices/summary', requireAuth, invoices.getSummary);

router
  .route('/invoices')
  .get(requireAuth, validate(invoices.listQuerySchema, 'query'), invoices.listInvoices)
  .post(requireAuth, validate(invoices.createInvoiceSchema), invoices.createInvoice);

router
  .route('/invoices/:id')
  .get(requireAuth, invoices.getInvoice)
  .put(requireAuth, validate(invoices.updateInvoiceSchema), invoices.updateInvoice)
  .delete(requireAuth, invoices.deleteInvoice);

router.post('/invoices/:id/checkout', requireAuth, invoices.createCheckoutSession);
router.get('/invoices/:id/pdf', requireAuth, requirePro, invoices.downloadInvoicePdf);

// --- Billing ---
router.post('/billing/upgrade', requireAuth, billing.createUpgradeSession);
router.post('/billing/portal', requireAuth, billing.createPortalSession);

export default router;
