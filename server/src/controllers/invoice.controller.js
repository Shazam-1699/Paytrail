import { z } from 'zod';
import { Invoice } from '../models/Invoice.js';
import { Client } from '../models/Client.js';
import { User } from '../models/User.js';
import { getUsage } from '../services/usage.js';
import { ApiError } from '../utils/ApiError.js';

const lineItemSchema = z.object({
  description: z.string().trim().min(1, 'Describe the line item').max(200),
  quantity: z.coerce.number().int().min(1).max(10000),
  unitPrice: z.coerce.number().int().min(0).max(100000000), // cents
});

export const createInvoiceSchema = z.object({
  clientId: z.string().min(1, 'Pick a client'),
  lineItems: z.array(lineItemSchema).min(1, 'Add at least one line item'),
  notes: z.string().trim().max(500).optional().default(''),
  dueDate: z.coerce.date().nullish(),
});

export const updateInvoiceSchema = createInvoiceSchema.partial();

export const listQuerySchema = z.object({
  status: z.enum(['draft', 'sent', 'paid']).optional(),
  clientId: z.string().optional(),
});

/** Atomic counter on the user document keeps invoice numbers unique per account. */
async function nextInvoiceNumber(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { invoiceCounter: 1 } },
    { new: true, select: 'invoiceCounter' },
  );
  return `INV-${String(user.invoiceCounter).padStart(4, '0')}`;
}

async function findOwnedInvoice(req) {
  const invoice = await Invoice.findOne({ _id: req.params.id, userId: req.user._id }).populate(
    'clientId',
    'name email company',
  );
  if (!invoice) throw ApiError.notFound('Invoice not found');
  return invoice;
}

export async function listInvoices(req, res) {
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.clientId) filter.clientId = req.query.clientId;

  const invoices = await Invoice.find(filter)
    .populate('clientId', 'name email company')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ invoices });
}

export async function getInvoice(req, res) {
  res.json({ invoice: await findOwnedInvoice(req) });
}

export async function createInvoice(req, res) {
  const usage = await getUsage(req.user);
  if (!usage.canCreateInvoice) {
    throw ApiError.planLimit(
      `The free plan allows ${usage.activeInvoiceLimit} open invoices at a time. Upgrade to Pro for unlimited invoices.`,
      { upgrade: true, ...usage },
    );
  }

  const client = await Client.findOne({ _id: req.body.clientId, userId: req.user._id });
  if (!client) throw ApiError.badRequest('That client does not exist');

  const invoice = await Invoice.create({
    ...req.body,
    userId: req.user._id,
    number: await nextInvoiceNumber(req.user._id),
  });

  await invoice.populate('clientId', 'name email company');
  res.status(201).json({ invoice });
}

export async function updateInvoice(req, res) {
  const invoice = await findOwnedInvoice(req);
  if (invoice.status === 'paid') {
    throw ApiError.badRequest('A paid invoice can no longer be edited');
  }

  if (req.body.clientId) {
    const client = await Client.findOne({ _id: req.body.clientId, userId: req.user._id });
    if (!client) throw ApiError.badRequest('That client does not exist');
  }

  Object.assign(invoice, req.body);

  // Editing the amounts invalidates any payment link already handed out.
  if (req.body.lineItems && invoice.stripeCheckoutSessionId) {
    invoice.stripeCheckoutSessionId = null;
    invoice.checkoutUrl = null;
    invoice.status = 'draft';
  }

  await invoice.save();
  await invoice.populate('clientId', 'name email company');
  res.json({ invoice });
}

export async function deleteInvoice(req, res) {
  const invoice = await Invoice.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!invoice) throw ApiError.notFound('Invoice not found');
  res.json({ ok: true });
}

export async function getSummary(req, res) {
  const [rows] = await Invoice.aggregate([
    { $match: { userId: req.user._id } },
    {
      $group: {
        _id: null,
        collected: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$total', 0] } },
        outstanding: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, '$total', 0] } },
        drafted: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, '$total', 0] } },
        invoiceCount: { $sum: 1 },
        paidCount: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } },
      },
    },
  ]);

  const summary = rows ?? {
    collected: 0,
    outstanding: 0,
    drafted: 0,
    invoiceCount: 0,
    paidCount: 0,
  };
  delete summary._id;

  const clientCount = await Client.countDocuments({ userId: req.user._id });

  res.json({ summary: { ...summary, clientCount }, usage: await getUsage(req.user) });
}
