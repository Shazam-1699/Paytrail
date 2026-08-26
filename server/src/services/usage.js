import { Invoice } from '../models/Invoice.js';
import { env } from '../config/env.js';

/**
 * The free plan caps how many invoices can be open (draft or sent) at once.
 * Paid invoices never count against the cap — otherwise the app would punish
 * users for actually getting paid.
 */
export async function getUsage(user) {
  const activeInvoices = await Invoice.countDocuments({
    userId: user._id,
    status: { $in: ['draft', 'sent'] },
  });

  const limit = user.plan === 'pro' ? null : env.freePlanInvoiceLimit;

  return {
    activeInvoices,
    activeInvoiceLimit: limit,
    canCreateInvoice: limit === null || activeInvoices < limit,
  };
}
