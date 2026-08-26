/**
 * Seeds a demo account so a reviewer can log in and immediately see a populated
 * app. Safe to re-run: it wipes and recreates only the demo user's data.
 *
 *   npm run seed
 */
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Client } from '../models/Client.js';
import { Invoice } from '../models/Invoice.js';

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@paytrail.app';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demopassword123';

const clients = [
  { name: 'Nadia Osei', email: 'nadia@brightfold.co', company: 'Brightfold Studio' },
  { name: 'Marcus Lee', email: 'marcus@northarrow.io', company: 'North Arrow' },
  { name: 'Priya Raman', email: 'priya@lumenlabs.dev', company: 'Lumen Labs' },
];

const invoices = [
  {
    clientIndex: 0,
    status: 'paid',
    notes: 'Thanks for the quick turnaround on assets.',
    lineItems: [
      { description: 'Landing page design', quantity: 1, unitPrice: 180000 },
      { description: 'Responsive breakpoints', quantity: 3, unitPrice: 25000 },
    ],
  },
  {
    clientIndex: 1,
    status: 'sent',
    lineItems: [
      { description: 'API integration (hourly)', quantity: 14, unitPrice: 9500 },
    ],
  },
  {
    clientIndex: 2,
    status: 'draft',
    notes: 'Payment due within 14 days.',
    lineItems: [
      { description: 'Design system audit', quantity: 1, unitPrice: 120000 },
      { description: 'Component refactor', quantity: 6, unitPrice: 15000 },
    ],
  },
];

async function seed() {
  await connectDatabase();

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      email: DEMO_EMAIL,
      name: 'Demo Freelancer',
      passwordHash: await User.hashPassword(DEMO_PASSWORD),
    });
  } else {
    // A reseed is a full reset: the demo account goes back to the free plan and
    // drops its Stripe linkage, so a leftover test subscription cannot quietly
    // flip it back to Pro on the next renewal webhook.
    user.passwordHash = await User.hashPassword(DEMO_PASSWORD);
    user.plan = 'free';
    user.invoiceCounter = 0;
    user.stripeCustomerId = null;
    user.stripeSubscriptionId = null;
    user.planCurrentPeriodEnd = null;
    await user.save();
  }

  await Promise.all([
    Client.deleteMany({ userId: user._id }),
    Invoice.deleteMany({ userId: user._id }),
  ]);

  const createdClients = await Client.insertMany(
    clients.map((client) => ({ ...client, userId: user._id })),
  );

  let counter = 0;
  for (const spec of invoices) {
    counter += 1;
    await Invoice.create({
      userId: user._id,
      clientId: createdClients[spec.clientIndex]._id,
      number: `INV-${String(counter).padStart(4, '0')}`,
      lineItems: spec.lineItems,
      status: spec.status,
      notes: spec.notes || '',
      paidAt: spec.status === 'paid' ? new Date() : null,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });
  }

  user.invoiceCounter = counter;
  await user.save();

  console.log(`Seeded ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`  ${createdClients.length} clients, ${counter} invoices`);

  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
