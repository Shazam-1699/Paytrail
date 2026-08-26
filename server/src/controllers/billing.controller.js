import { env } from '../config/env.js';
import { stripe, ensureStripeCustomer } from '../services/stripe.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Starts a Stripe Checkout Session in subscription mode for the Pro plan.
 * The user's plan is only written to the database by the webhook.
 */
export async function createUpgradeSession(req, res) {
  if (req.user.plan === 'pro') {
    throw ApiError.badRequest('You are already on the Pro plan');
  }

  const customerId = await ensureStripeCustomer(req.user);

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: env.stripe.proPriceId, quantity: 1 }],
    metadata: {
      type: 'pro_subscription',
      userId: req.user._id.toString(),
    },
    subscription_data: {
      metadata: { userId: req.user._id.toString() },
    },
    success_url: `${env.clientUrl}/app/billing?upgraded=1`,
    cancel_url: `${env.clientUrl}/app/billing`,
  });

  res.json({ url: session.url });
}

/**
 * Hands the user off to Stripe's hosted billing portal to cancel or update
 * their subscription. Cancellations come back to us as webhook events.
 */
export async function createPortalSession(req, res) {
  if (!req.user.stripeCustomerId) {
    throw ApiError.badRequest('You do not have a subscription to manage yet');
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: req.user.stripeCustomerId,
    return_url: `${env.clientUrl}/app/billing`,
  });

  res.json({ url: session.url });
}
