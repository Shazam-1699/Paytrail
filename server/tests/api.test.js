/**
 * End-to-end API tests against a real (in-memory) MongoDB.
 *
 * Stripe itself is never called: the two places the code touches it are stubbed
 * on the shared client instance, which lets the webhook path be tested exactly
 * as it runs in production, signature verification aside.
 *
 *   npm test
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo;
let app;
let stripe;
let server;
let baseUrl;

async function call(method, path, { body, token, expect } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => ({}));
  if (expect !== undefined) {
    assert.equal(res.status, expect, `${method} ${path} → ${res.status}: ${JSON.stringify(payload)}`);
  }
  return { status: res.status, ...payload };
}

before(async () => {
  mongo = await MongoMemoryServer.create();

  process.env.MONGO_URI = mongo.getUri('paytrail-test');
  process.env.JWT_SECRET = 'test-secret';
  process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_fake';
  process.env.STRIPE_PRO_PRICE_ID = 'price_fake';
  process.env.FREE_PLAN_INVOICE_LIMIT = '2';
  // Deliberately a list with a trailing slash: the first entry is canonical for
  // Stripe redirects, every entry is allowed by CORS.
  process.env.CLIENT_URL = 'http://localhost:5173/, https://paytrail.example.app';

  ({ stripe } = await import('../src/services/stripe.js'));
  const { connectDatabase } = await import('../src/config/db.js');
  ({ createApp: app } = await import('../src/app.js'));

  await connectDatabase();
  server = app().listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  const { disconnectDatabase } = await import('../src/config/db.js');
  await disconnectDatabase();
  await mongo?.stop();
});

describe('auth', () => {
  it('rejects a weak password', async () => {
    const res = await call('POST', '/auth/register', {
      body: { email: 'weak@test.dev', password: 'short' },
      expect: 400,
    });
    assert.equal(res.error.details[0].field, 'password');
  });

  it('registers, then returns the same user from /me', async () => {
    const registered = await call('POST', '/auth/register', {
      body: { email: 'Alex@Test.dev', password: 'supersecret1', name: 'Alex' },
      expect: 201,
    });
    assert.equal(registered.user.email, 'alex@test.dev', 'email should be normalised');
    assert.equal(registered.user.plan, 'free');
    assert.ok(registered.token);

    const me = await call('GET', '/auth/me', { token: registered.token, expect: 200 });
    assert.equal(me.user.id, registered.user.id);
    assert.equal(me.usage.activeInvoiceLimit, 2);
  });

  it('refuses a wrong password without revealing which field failed', async () => {
    const res = await call('POST', '/auth/login', {
      body: { email: 'alex@test.dev', password: 'wrongpassword' },
      expect: 401,
    });
    assert.equal(res.error.message, 'Incorrect email or password');
  });

  it('refuses to register the same email twice', async () => {
    await call('POST', '/auth/register', {
      body: { email: 'alex@test.dev', password: 'supersecret1' },
      expect: 400,
    });
  });

  it('blocks protected routes without a token', async () => {
    await call('GET', '/invoices', { expect: 401 });
  });
});

describe('clients and invoices', () => {
  let token;
  let clientId;

  before(async () => {
    const registered = await call('POST', '/auth/register', {
      body: { email: 'owner@test.dev', password: 'supersecret1', name: 'Owner' },
      expect: 201,
    });
    token = registered.token;
  });

  it('creates a client', async () => {
    const res = await call('POST', '/clients', {
      token,
      body: { name: 'Nadia Osei', email: 'nadia@brightfold.co', company: 'Brightfold' },
      expect: 201,
    });
    clientId = res.client._id;
    assert.equal(res.client.name, 'Nadia Osei');
  });

  it('totals line items in cents and numbers the invoice', async () => {
    const res = await call('POST', '/invoices', {
      token,
      body: {
        clientId,
        lineItems: [
          { description: 'Design', quantity: 2, unitPrice: 150000 },
          { description: 'Revisions', quantity: 3, unitPrice: 25000 },
        ],
      },
      expect: 201,
    });
    assert.equal(res.invoice.total, 2 * 150000 + 3 * 25000);
    assert.equal(res.invoice.number, 'INV-0001');
    assert.equal(res.invoice.status, 'draft');
  });

  it('enforces the free plan cap on open invoices', async () => {
    await call('POST', '/invoices', {
      token,
      body: { clientId, lineItems: [{ description: 'Second', quantity: 1, unitPrice: 5000 }] },
      expect: 201,
    });

    const blocked = await call('POST', '/invoices', {
      token,
      body: { clientId, lineItems: [{ description: 'Third', quantity: 1, unitPrice: 5000 }] },
      expect: 402,
    });
    assert.match(blocked.error.message, /Upgrade to Pro/);
  });

  it('refuses to delete a client that still has invoices', async () => {
    const res = await call('DELETE', `/clients/${clientId}`, { token, expect: 400 });
    assert.match(res.error.message, /Delete those first/);
  });

  it('keeps one account out of another account’s data', async () => {
    const other = await call('POST', '/auth/register', {
      body: { email: 'stranger@test.dev', password: 'supersecret1' },
      expect: 201,
    });
    const list = await call('GET', '/invoices', { token: other.token, expect: 200 });
    assert.equal(list.invoices.length, 0);

    const mine = await call('GET', '/invoices', { token, expect: 200 });
    await call('GET', `/invoices/${mine.invoices[0]._id}`, { token: other.token, expect: 404 });
  });
});

describe('stripe checkout and webhooks', () => {
  let token;
  let userId;
  let invoice;

  before(async () => {
    const registered = await call('POST', '/auth/register', {
      body: { email: 'payee@test.dev', password: 'supersecret1' },
      expect: 201,
    });
    token = registered.token;
    userId = registered.user.id;

    const client = await call('POST', '/clients', {
      token,
      body: { name: 'Marcus Lee', email: 'marcus@northarrow.io' },
      expect: 201,
    });
    const created = await call('POST', '/invoices', {
      token,
      body: {
        clientId: client.client._id,
        lineItems: [{ description: 'API work', quantity: 10, unitPrice: 9500 }],
      },
      expect: 201,
    });
    invoice = created.invoice;
  });

  it('creates a checkout session and moves the invoice to sent', async () => {
    let capturedParams;
    stripe.checkout.sessions.create = async (params) => {
      capturedParams = params;
      return { id: 'cs_test_123', url: 'https://checkout.stripe.test/cs_test_123' };
    };

    const res = await call('POST', `/invoices/${invoice._id}/checkout`, { token, expect: 200 });

    assert.equal(res.url, 'https://checkout.stripe.test/cs_test_123');
    assert.equal(res.invoice.status, 'sent');
    assert.equal(capturedParams.mode, 'payment');
    assert.equal(capturedParams.metadata.invoiceId, invoice._id);
    assert.equal(capturedParams.line_items[0].price_data.unit_amount, 9500);
    assert.equal(capturedParams.line_items[0].quantity, 10);

    // A multi-origin CLIENT_URL must still yield one valid redirect URL.
    assert.equal(
      capturedParams.success_url,
      `http://localhost:5173/pay/success?invoice=${invoice.number}`,
    );
    assert.doesNotThrow(() => new URL(capturedParams.success_url));
    assert.doesNotThrow(() => new URL(capturedParams.cancel_url));
  });

  it('marks the invoice paid from checkout.session.completed', async () => {
    stripe.webhooks.constructEvent = () => ({
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_123',
          mode: 'payment',
          payment_status: 'paid',
          amount_total: 95000,
          currency: 'usd',
          metadata: { type: 'invoice_payment', invoiceId: invoice._id, userId },
        },
      },
    });

    const res = await fetch(`${baseUrl}/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'test' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 200);

    const refreshed = await call('GET', `/invoices/${invoice._id}`, { token, expect: 200 });
    assert.equal(refreshed.invoice.status, 'paid');
    assert.ok(refreshed.invoice.paidAt);
  });

  it('ignores a redelivered payment event', async () => {
    const before = await call('GET', `/invoices/${invoice._id}`, { token, expect: 200 });

    const res = await fetch(`${baseUrl}/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'test' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 200);

    const after_ = await call('GET', `/invoices/${invoice._id}`, { token, expect: 200 });
    assert.equal(after_.invoice.paidAt, before.invoice.paidAt, 'paidAt should not be overwritten');
  });

  it('refuses to edit or re-charge a paid invoice', async () => {
    await call('PUT', `/invoices/${invoice._id}`, {
      token,
      body: { notes: 'too late' },
      expect: 400,
    });
    await call('POST', `/invoices/${invoice._id}/checkout`, { token, expect: 400 });
  });

  it('upgrades the account to pro from a subscription event', async () => {
    stripe.subscriptions.retrieve = async () => ({
      id: 'sub_test_1',
      status: 'active',
      current_period_end: Math.floor(Date.now() / 1000) + 2592000,
    });
    stripe.webhooks.constructEvent = () => ({
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_sub',
          mode: 'subscription',
          customer: 'cus_test_1',
          subscription: 'sub_test_1',
          metadata: { type: 'pro_subscription', userId },
        },
      },
    });

    await fetch(`${baseUrl}/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'test' },
      body: JSON.stringify({}),
    });

    const me = await call('GET', '/auth/me', { token, expect: 200 });
    assert.equal(me.user.plan, 'pro');
    assert.equal(me.usage.activeInvoiceLimit, null);
    assert.equal(me.usage.canCreateInvoice, true);
  });

  it('serves a PDF once the account is pro', async () => {
    const res = await fetch(`${baseUrl}/invoices/${invoice._id}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), '%PDF-');
  });

  it('drops back to free when the subscription is cancelled', async () => {
    stripe.webhooks.constructEvent = () => ({
      type: 'customer.subscription.deleted',
      data: {
        object: { id: 'sub_test_1', status: 'canceled', customer: 'cus_test_1', metadata: { userId } },
      },
    });

    await fetch(`${baseUrl}/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'test' },
      body: JSON.stringify({}),
    });

    const me = await call('GET', '/auth/me', { token, expect: 200 });
    assert.equal(me.user.plan, 'free');
  });

  it('rejects a webhook whose signature does not verify', async () => {
    stripe.webhooks.constructEvent = () => {
      throw new Error('No signatures found matching the expected signature');
    };

    const res = await fetch(`${baseUrl}/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'bad' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  });
});

describe('cors', () => {
  const originHeader = async (origin) => {
    const res = await fetch(`${baseUrl}/health`, { headers: { Origin: origin } });
    return res.headers.get('access-control-allow-origin');
  };

  it('allows every origin listed in CLIENT_URL', async () => {
    assert.equal(await originHeader('http://localhost:5173'), 'http://localhost:5173');
    assert.equal(
      await originHeader('https://paytrail.example.app'),
      'https://paytrail.example.app',
    );
  });

  it('blocks an origin that is not listed', async () => {
    assert.equal(await originHeader('https://evil.example.com'), null);
  });
});
