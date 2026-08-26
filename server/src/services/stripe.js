import Stripe from 'stripe';
import { env } from '../config/env.js';

export const stripe = new Stripe(env.stripe.secretKey, {
  appInfo: { name: 'PayTrail', version: '1.0.0' },
});

/**
 * Every user gets one Stripe customer, created lazily on their first billing
 * action and reused afterwards so subscriptions stay attached to one record.
 */
export async function ensureStripeCustomer(user) {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name || undefined,
    metadata: { userId: user._id.toString() },
  });

  user.stripeCustomerId = customer.id;
  await user.save();
  return customer.id;
}
