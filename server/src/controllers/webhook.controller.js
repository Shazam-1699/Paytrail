import { env } from '../config/env.js';
import { stripe } from '../services/stripe.js';
import { Invoice } from '../models/Invoice.js';
import { User } from '../models/User.js';

/** A subscription counts as Pro while Stripe reports it in one of these states. */
const ACTIVE_SUBSCRIPTION_STATUSES = new Set(['active', 'trialing']);

/**
 * Stripe moved `current_period_end` onto subscription items in newer API
 * versions, so read whichever one this account's version returns.
 */
function periodEndOf(subscription) {
  const seconds = subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end;
  return seconds ? new Date(seconds * 1000) : null;
}

async function markInvoicePaid(session) {
  const invoiceId = session.metadata?.invoiceId;
  if (!invoiceId) {
    console.warn('[webhook] invoice payment session without invoiceId metadata', session.id);
    return;
  }

  // The metadata only says which invoice this was for, not that it was enough.
  // Matching the amount inside the same query keeps check and write atomic, so
  // an edit landing in between cannot slip a new total past it. Conditioning on
  // status makes redelivery of the same event a no-op.
  const paid = await Invoice.findOneAndUpdate(
    {
      _id: invoiceId,
      status: { $ne: 'paid' },
      total: session.amount_total,
      currency: session.currency,
    },
    {
      status: 'paid',
      paidAt: new Date(),
      stripeCheckoutSessionId: session.id,
      checkoutUrl: null,
    },
    { new: true },
  );
  if (paid) {
    console.log(`[webhook] invoice ${paid.number} marked paid`);
    return;
  }

  await recordUnmatchedPayment(invoiceId, session);
}

/**
 * Money arrived that does not settle the invoice. It must not flip the status,
 * but it must not vanish either: the freelancer has to refund it or bill the rest.
 */
async function recordUnmatchedPayment(invoiceId, session) {
  const invoice = await Invoice.findOneAndUpdate(
    {
      _id: invoiceId,
      // The session that settled the invoice, redelivered, is not a new payment.
      $nor: [{ status: 'paid', stripeCheckoutSessionId: session.id }],
      'unmatchedPayments.sessionId': { $ne: session.id },
    },
    {
      $push: {
        unmatchedPayments: {
          sessionId: session.id,
          amount: session.amount_total,
          currency: session.currency,
          receivedAt: new Date(),
        },
      },
    },
    { new: true },
  );
  if (!invoice) {
    console.log(`[webhook] session ${session.id} already handled or invoice ${invoiceId} is gone`);
    return;
  }

  // That link is spent. Drop it so a new one can be created for the right amount.
  await Invoice.updateOne(
    { _id: invoiceId, status: 'sent', stripeCheckoutSessionId: session.id },
    { status: 'draft', stripeCheckoutSessionId: null, checkoutUrl: null },
  );

  console.warn(
    `[webhook] ${invoice.number}: received ${session.amount_total} ${session.currency}, ` +
      `total is ${invoice.total} ${invoice.currency}; not marking paid from ${session.id}`,
  );
}

async function activateProPlan(session) {
  const userId = session.metadata?.userId;
  if (!userId) {
    console.warn('[webhook] subscription session without userId metadata', session.id);
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(session.subscription);

  await User.findByIdAndUpdate(userId, {
    plan: 'pro',
    stripeCustomerId: session.customer,
    stripeSubscriptionId: subscription.id,
    planCurrentPeriodEnd: periodEndOf(subscription),
  });

  console.log(`[webhook] user ${userId} upgraded to Pro`);
}

/** Renewals, cancellations and payment failures all arrive here. */
async function syncSubscriptionState(subscription) {
  const user = await User.findOne({
    $or: [
      { stripeSubscriptionId: subscription.id },
      { stripeCustomerId: subscription.customer },
      { _id: subscription.metadata?.userId || null },
    ],
  });
  if (!user) {
    console.warn('[webhook] no user matched subscription', subscription.id);
    return;
  }

  const isActive = ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status);
  user.plan = isActive ? 'pro' : 'free';
  user.stripeSubscriptionId = isActive ? subscription.id : null;
  user.planCurrentPeriodEnd = isActive ? periodEndOf(subscription) : null;
  await user.save();

  console.log(`[webhook] user ${user._id} plan set to ${user.plan} (${subscription.status})`);
}

/**
 * Single Stripe webhook entry point for both invoice payments and Pro
 * subscriptions. Mounted with a raw body parser so the signature can be
 * verified against the exact bytes Stripe signed.
 */
export async function handleStripeWebhook(req, res) {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      env.stripe.webhookSecret,
    );
  } catch (err) {
    console.error('[webhook] signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.mode === 'subscription') {
          await activateProPlan(session);
        } else if (session.payment_status === 'paid') {
          await markInvoicePaid(session);
        }
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await syncSubscriptionState(event.data.object);
        break;

      default:
        // Everything else is acknowledged and ignored on purpose.
        break;
    }
  } catch (err) {
    // A 500 tells Stripe to retry, which is what we want for transient failures.
    console.error(`[webhook] failed handling ${event.type}:`, err);
    return res.status(500).json({ received: false });
  }

  res.json({ received: true });
}
