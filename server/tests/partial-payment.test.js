/**
 * An invoice may only show as paid when Stripe collected its full, current total.
 *
 * Stripe is replaced by a small stateful stand-in: a session is open, expired or
 * complete, only an open one can be paid or expired, and amount_total is derived
 * from the line items the app sent. Everything else, database included, is real.
 */
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo;
let server;
let baseUrl;
let stripe;
let Invoice;
let token;
let clientId;
let sessions;

async function call(method, path, { body, expect } = {}) {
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
  return payload;
}

const items = (unitPrice) => [{ description: 'Website', quantity: 1, unitPrice }];

/** Delivers a genuinely signed event, so signature verification runs for real. */
async function deliver(session) {
  const payload = JSON.stringify({
    id: `evt_${session.id}`,
    object: 'event',
    type: 'checkout.session.completed',
    data: { object: session },
  });
  const res = await fetch(`${baseUrl}/webhooks/stripe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'stripe-signature': stripe.webhooks.generateTestHeaderString({
        payload,
        secret: 'whsec_fake',
      }),
    },
    body: payload,
  });
  assert.equal(res.status, 200);
}

/** The client pays on Stripe's page. Returns false if Stripe would refuse. */
function payOnStripe(id) {
  const session = sessions.get(id);
  if (session.status !== 'open') return false;
  Object.assign(session, { status: 'complete', payment_status: 'paid', url: null });
  return true;
}

async function sentInvoice(unitPrice) {
  const { invoice } = await call('POST', '/invoices', {
    body: { clientId, lineItems: items(unitPrice) },
    expect: 201,
  });
  const res = await call('POST', `/invoices/${invoice._id}/checkout`, { expect: 200 });
  return res.invoice;
}

const read = async (id) => (await call('GET', `/invoices/${id}`, { expect: 200 })).invoice;

before(async () => {
  mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGO_URI: mongo.getUri('paytrail-partial'),
    JWT_SECRET: 'test-secret',
    STRIPE_SECRET_KEY: 'sk_test_fake',
    STRIPE_WEBHOOK_SECRET: 'whsec_fake',
    STRIPE_PRO_PRICE_ID: 'price_fake',
    FREE_PLAN_INVOICE_LIMIT: '100',
    CLIENT_URL: 'http://localhost:5173',
  });
  ({ stripe } = await import('../src/services/stripe.js'));
  ({ Invoice } = await import('../src/models/Invoice.js'));
  const { connectDatabase } = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  await connectDatabase();
  server = createApp().listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const registered = await call('POST', '/auth/register', {
    body: { email: 'partial@test.dev', password: 'supersecret1' },
    expect: 201,
  });
  token = registered.token;
  const created = await call('POST', '/clients', {
    body: { name: 'Marcus Lee', email: 'marcus@northarrow.io' },
    expect: 201,
  });
  clientId = created.client._id;
});

after(async () => {
  server?.close();
  const { disconnectDatabase } = await import('../src/config/db.js');
  await disconnectDatabase();
  await mongo?.stop();
});

beforeEach(() => {
  sessions = new Map();
  let next = 1;
  const api = stripe.checkout.sessions;

  api.create = async (params) => {
    const id = `cs_test_${next++}_${Date.now()}`;
    const session = {
      id,
      mode: params.mode,
      status: 'open',
      payment_status: 'unpaid',
      currency: params.line_items[0].price_data.currency,
      amount_total: params.line_items.reduce(
        (sum, item) => sum + item.quantity * item.price_data.unit_amount,
        0,
      ),
      metadata: params.metadata,
      url: `https://checkout.stripe.test/${id}`,
    };
    sessions.set(id, session);
    return { ...session };
  };
  api.retrieve = async (id) => ({ ...sessions.get(id) });
  api.expire = async (id) => {
    const session = sessions.get(id);
    if (session.status !== 'open') throw new Error(`Session is ${session.status}`);
    Object.assign(session, { status: 'expired', url: null });
    return { ...session };
  };
});

describe('an invoice is only paid when its full total was collected', () => {
  it('does not mark a $500 invoice paid from an old $100 link', async () => {
    const invoice = await sentInvoice(10000);
    const oldLink = invoice.stripeCheckoutSessionId;

    await call('PUT', `/invoices/${invoice._id}`, {
      body: { lineItems: items(50000) },
      expect: 200,
    });

    if (payOnStripe(oldLink)) await deliver(sessions.get(oldLink));

    const current = await read(invoice._id);
    assert.equal(current.total, 50000);
    assert.notEqual(current.status, 'paid', '$100 was collected for a $500 invoice');
  });

  it('kills the old link on Stripe when the amounts change', async () => {
    const invoice = await sentInvoice(10000);
    await call('PUT', `/invoices/${invoice._id}`, {
      body: { lineItems: items(50000) },
      expect: 200,
    });
    assert.equal(sessions.get(invoice.stripeCheckoutSessionId).status, 'expired');
  });

  it('records an underpayment that gets through anyway, once, and stays unpaid', async () => {
    // Links orphaned before this fix shipped are still open on Stripe.
    const invoice = await sentInvoice(10000);
    const session = sessions.get(invoice.stripeCheckoutSessionId);
    await Invoice.updateOne(
      { _id: invoice._id },
      {
        lineItems: items(50000),
        total: 50000,
        status: 'draft',
        stripeCheckoutSessionId: null,
        checkoutUrl: null,
      },
    );

    assert.ok(payOnStripe(session.id));
    await deliver(session);
    await deliver(session);

    const current = await read(invoice._id);
    assert.equal(current.status, 'draft');
    assert.equal(current.paidAt, null);
    assert.equal(current.unmatchedPayments.length, 1);
    assert.equal(current.unmatchedPayments[0].amount, 10000);

    const { summary } = await call('GET', '/invoices/summary', { expect: 200 });
    assert.equal(summary.collected, 0, 'the dashboard must not count it as collected');
  });

  it('does not accept the right number in the wrong currency', async () => {
    const invoice = await sentInvoice(10000);
    const session = sessions.get(invoice.stripeCheckoutSessionId);
    payOnStripe(session.id);
    await deliver({ ...session, currency: 'pkr' });

    const current = await read(invoice._id);
    assert.notEqual(current.status, 'paid');
    assert.equal(current.checkoutUrl, null, 'the spent link is cleared so a new one can be made');
  });

  it('refuses an edit when the client has paid but the webhook is still on its way', async () => {
    const invoice = await sentInvoice(10000);
    const session = sessions.get(invoice.stripeCheckoutSessionId);
    payOnStripe(session.id);

    await call('PUT', `/invoices/${invoice._id}`, {
      body: { lineItems: items(50000) },
      expect: 409,
    });
    await deliver(session);

    const current = await read(invoice._id);
    assert.equal(current.status, 'paid');
    assert.equal(current.total, 10000);
  });

  it('refuses an edit when the payment lands between the read and the write', async () => {
    const invoice = await sentInvoice(10000);
    const session = sessions.get(invoice.stripeCheckoutSessionId);

    // Expiring succeeds, but the invoice is marked paid before the edit saves.
    stripe.checkout.sessions.expire = async () => {
      payOnStripe(session.id);
      await deliver(session);
    };
    await call('PUT', `/invoices/${invoice._id}`, {
      body: { lineItems: items(50000) },
      expect: 409,
    });

    const current = await read(invoice._id);
    assert.equal(current.status, 'paid');
    assert.equal(current.total, 10000);
  });

  it('keeps the old total and link when Stripe cannot be reached', async () => {
    const invoice = await sentInvoice(10000);
    const down = async () => {
      throw new Error('Stripe is unreachable');
    };
    stripe.checkout.sessions.expire = down;
    stripe.checkout.sessions.retrieve = down;

    await call('PUT', `/invoices/${invoice._id}`, {
      body: { lineItems: items(50000) },
      expect: 500,
    });
    const current = await read(invoice._id);
    assert.equal(current.total, 10000);
    assert.equal(current.checkoutUrl, invoice.checkoutUrl);
  });

  it('still marks a normal payment paid, and a redelivery changes nothing', async () => {
    const invoice = await sentInvoice(10000);
    const session = sessions.get(invoice.stripeCheckoutSessionId);
    payOnStripe(session.id);
    await deliver(session);
    const first = await read(invoice._id);
    await deliver(session);
    const second = await read(invoice._id);

    assert.equal(first.status, 'paid');
    assert.equal(second.paidAt, first.paidAt);
    assert.equal(second.unmatchedPayments.length, 0);
  });

  it('can be edited, re-sent at the new total and paid in full', async () => {
    const invoice = await sentInvoice(10000);
    await call('PUT', `/invoices/${invoice._id}`, {
      body: { lineItems: items(50000) },
      expect: 200,
    });
    const res = await call('POST', `/invoices/${invoice._id}/checkout`, { expect: 200 });
    const session = sessions.get(res.invoice.stripeCheckoutSessionId);
    assert.equal(session.amount_total, 50000);
    payOnStripe(session.id);
    await deliver(session);
    assert.equal((await read(invoice._id)).status, 'paid');
  });
});
