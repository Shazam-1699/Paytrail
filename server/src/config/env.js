import dotenv from 'dotenv';

dotenv.config();

/**
 * Reads an env var, failing fast at boot when a required one is missing.
 * A misconfigured server should refuse to start rather than 500 on first request.
 */
function required(key) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optional(key, fallback) {
  return process.env[key] || fallback;
}

export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: Number(optional('PORT', 5000)),
  mongoUri: required('MONGO_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: optional('JWT_EXPIRES_IN', '7d'),

  clientUrl: optional('CLIENT_URL', 'http://localhost:5173'),

  stripe: {
    secretKey: required('STRIPE_SECRET_KEY'),
    webhookSecret: required('STRIPE_WEBHOOK_SECRET'),
    proPriceId: required('STRIPE_PRO_PRICE_ID'),
  },

  freePlanInvoiceLimit: Number(optional('FREE_PLAN_INVOICE_LIMIT', 3)),
};

export const isProduction = env.nodeEnv === 'production';
