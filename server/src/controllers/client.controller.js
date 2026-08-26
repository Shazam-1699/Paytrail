import { z } from 'zod';
import { Client } from '../models/Client.js';
import { Invoice } from '../models/Invoice.js';
import { ApiError } from '../utils/ApiError.js';

export const clientSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  company: z.string().trim().max(120).optional().default(''),
});

export async function listClients(req, res) {
  const clients = await Client.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();

  // One grouped aggregate beats N per-client queries for the list view.
  const stats = await Invoice.aggregate([
    { $match: { userId: req.user._id } },
    {
      $group: {
        _id: '$clientId',
        invoiceCount: { $sum: 1 },
        totalPaid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$total', 0] } },
      },
    },
  ]);
  const statsByClient = new Map(stats.map((s) => [s._id.toString(), s]));

  res.json({
    clients: clients.map((client) => ({
      ...client,
      invoiceCount: statsByClient.get(client._id.toString())?.invoiceCount ?? 0,
      totalPaid: statsByClient.get(client._id.toString())?.totalPaid ?? 0,
    })),
  });
}

export async function createClient(req, res) {
  const client = await Client.create({ ...req.body, userId: req.user._id });
  res.status(201).json({ client });
}

export async function updateClient(req, res) {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true },
  );
  if (!client) throw ApiError.notFound('Client not found');
  res.json({ client });
}

export async function deleteClient(req, res) {
  const invoiceCount = await Invoice.countDocuments({
    clientId: req.params.id,
    userId: req.user._id,
  });
  if (invoiceCount > 0) {
    throw ApiError.badRequest(
      `This client has ${invoiceCount} invoice${invoiceCount === 1 ? '' : 's'}. Delete those first.`,
    );
  }

  const client = await Client.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!client) throw ApiError.notFound('Client not found');
  res.json({ ok: true });
}
