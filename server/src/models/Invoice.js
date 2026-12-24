import mongoose from 'mongoose';

/**
 * Money is stored in minor units (cents) everywhere on the server.
 * Stripe expects cents, and integer math avoids floating-point drift on totals.
 * The API converts at the boundary only for display in the client.
 */
const lineItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }, // cents
  },
  { _id: false },
);

/** A completed Stripe payment that did not match the invoice total. */
const unmatchedPaymentSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true },
    amount: { type: Number, required: true }, // cents
    currency: { type: String, required: true },
    receivedAt: { type: Date, required: true },
  },
  { _id: false },
);

const invoiceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },

    number: { type: String, required: true }, // e.g. "INV-0007", unique per user
    lineItems: {
      type: [lineItemSchema],
      validate: [(items) => items.length > 0, 'An invoice needs at least one line item'],
    },
    total: { type: Number, required: true, min: 0 }, // cents, derived from lineItems
    currency: { type: String, default: 'usd' },

    status: { type: String, enum: ['draft', 'sent', 'paid'], default: 'draft', index: true },
    notes: { type: String, trim: true, default: '' },
    dueDate: { type: Date, default: null },

    stripeCheckoutSessionId: { type: String, default: null, index: true },
    checkoutUrl: { type: String, default: null },
    paidAt: { type: Date, default: null },
    unmatchedPayments: { type: [unmatchedPaymentSchema], default: [] },
  },
  { timestamps: true },
);

invoiceSchema.index({ userId: 1, createdAt: -1 });
invoiceSchema.index({ userId: 1, number: 1 }, { unique: true });

invoiceSchema.pre('validate', function recalculateTotal(next) {
  if (this.lineItems?.length) {
    this.total = this.lineItems.reduce(
      (sum, item) => sum + Math.round(item.quantity * item.unitPrice),
      0,
    );
  }
  next();
});

export const Invoice = mongoose.model('Invoice', invoiceSchema);
