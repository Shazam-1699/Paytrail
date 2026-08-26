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

/**
 * CLIENT_URL carries two jobs that need different shapes: CORS wants a list of
 * allowed origins, while Stripe redirect URLs need exactly one base. Accept a
 * comma-separated list, treat the first entry as canonical, and allow them all.
 * Trailing slashes are stripped so an origin string matches what browsers send.
 */
function parseClientUrls(value) {
  const urls = value
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (urls.length === 0) {
    throw new Error('CLIENT_URL must contain at least one URL');
  }
  return urls;
}

const clientUrls = parseClientUrls(optional('CLIENT_URL', 'http://localhost:5173'));

export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: Number(optional('PORT', 5000)),
  mongoUri: required('MONGO_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: optional('JWT_EXPIRES_IN', '7d'),

  // Canonical app URL, used to build every Stripe redirect.
  clientUrl: clientUrls[0],
  // Every origin allowed to call the API from a browser.
  corsOrigins: clientUrls,

  stripe: {
    secretKey: required('STRIPE_SECRET_KEY'),
    webhookSecret: required('STRIPE_WEBHOOK_SECRET'),
    proPriceId: required('STRIPE_PRO_PRICE_ID'),
  },

  freePlanInvoiceLimit: Number(optional('FREE_PLAN_INVOICE_LIMIT', 3)),
};

export const isProduction = env.nodeEnv === 'production';
