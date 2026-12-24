# PayTrail

**Invoicing for freelancers, with a Stripe payment loop that closes itself.**

Create a client, build an invoice, send a real Stripe Checkout link — and the invoice marks
itself **paid** the moment your client checks out, driven by a Stripe webhook rather than a
button someone has to remember to press.

🔗 **Live demo:** **https://paytrail-ten.vercel.app** · **Demo login:** `demo@paytrail.app` / `demopassword123`

> The API is on Render's free tier and sleeps after ~15 minutes idle, so the first sign-in of the
> day can take 30–50 seconds to wake it. After that it is quick.

> Stripe runs in **test mode** throughout. Pay with card `4242 4242 4242 4242`, any future
> expiry, any CVC.

---

## Screens

_Add screenshots / a GIF of the invoice → payment link → paid flow here._

| | |
|---|---|
| `docs/landing.png` | Landing page with the R3F hero |
| `docs/invoice-flow.gif` | Create invoice → Stripe Checkout → status flips to paid |
| `docs/dashboard.png` | Dashboard stat cards |

---

## What it demonstrates

- **Real authentication** — email/password with bcrypt hashes and JWTs, protected API routes, and
  client-side route guards that survive a hard refresh.
- **Two different Stripe integrations** — one-time **Checkout Sessions** for invoice payments and a
  recurring **Subscription** for the Pro plan, both funnelled through one signed webhook endpoint.
- **Webhook-driven state** — the app never trusts a redirect back from Stripe. Payment and plan
  changes are only written to the database when Stripe tells the server they happened.
- **Plan gating that actually gates** — the free tier's invoice cap and the Pro-only PDF export are
  both enforced server-side, with the UI reacting to a `402` rather than guessing.

---

## Architecture

```
┌───────────────────┐        ┌─────────────────────┐        ┌──────────────┐
│  React (Vite)     │  JWT   │  Express API        │        │ MongoDB      │
│  Vercel           │──────▶ │  Render             │──────▶ │ Atlas        │
│                   │        │                     │        │              │
│  · landing (R3F)  │        │  · auth + CRUD      │        └──────────────┘
│  · dashboard      │        │  · checkout session │
│  · invoice editor │        │  · webhook handler  │
└───────────────────┘        └─────────▲───────────┘
         │                             │
         │ redirect to Checkout        │ checkout.session.completed
         ▼                             │ customer.subscription.*
   ┌───────────────────────────────────┴──┐
   │              Stripe                  │
   └──────────────────────────────────────┘
```

### The payment flow, step by step

1. `POST /api/invoices/:id/checkout` builds a Checkout Session from the invoice's line items and
   stamps `metadata.invoiceId` onto it. The invoice moves `draft → sent` and stores the URL.
2. The freelancer sends that URL to their client, who pays on Stripe's hosted page — no PayTrail
   account required on their side.
3. Stripe posts `checkout.session.completed` to `/api/webhooks/stripe`. The handler verifies the
   signature against the **raw** request body, reads `metadata.invoiceId`, and flips the invoice to
   `paid` if the amount and currency collected match the invoice total.
4. The invoice detail page is polling while a payment is outstanding, so the status badge changes
   on its own within a few seconds.

The Pro subscription follows the same shape: `mode: 'subscription'` at checkout, and
`checkout.session.completed` / `customer.subscription.updated` / `customer.subscription.deleted`
keep `user.plan` in sync.

---

## Tech decisions worth explaining

**Money is stored in integer cents, everywhere on the server.** Stripe's API expects minor units,
and integer arithmetic means a 3 × $19.99 line item can never drift by a fraction of a cent. The
only conversion happens at the UI boundary in `client/src/lib/format.js`.

**The webhook is the single source of truth for state changes.** Stripe's `success_url` redirect is
easy to forge and easy to miss — a client can pay and close the tab. Nothing about payment status
is written from a redirect; the webhook writes it, and the UI polls to notice.

**Webhook handling is idempotent.** Stripe retries deliveries. `markInvoicePaid` updates
conditionally (`status: { $ne: 'paid' }`), so a redelivered event is a no-op instead of overwriting
`paidAt`.

**An invoice is only paid when its full total was collected.** Editing the amounts expires the old
Checkout Session on Stripe before saving, because clearing its id locally leaves the link payable at
the old price. The webhook then compares `amount_total` and `currency` with the invoice inside the
same atomic update. A payment that does not match is stored in `unmatchedPayments` and shown on the
invoice, never counted as paid.

**The raw body parser is mounted before `express.json()`.** Signature verification hashes the exact
bytes Stripe sent; letting the JSON parser touch that route first breaks verification in a way
that is genuinely annoying to debug.

**Invoice numbers come from an atomic counter** (`$inc` on the user document) rather than
`count() + 1`, which would hand two concurrent requests the same number.

**Three.js is code-split.** The 3D hero is `React.lazy`'d, so the ~880 kB Three chunk only loads for
visitors on the landing page — the authenticated app never downloads it.

**Only the marketing CTAs are magnetic.** The spring-follow effect is a nice flourish on a landing
page and pure friction on a button someone clicks forty times a day, so it stays out of the app.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19 (Vite), Tailwind CSS v4, Radix UI primitives, Framer Motion |
| 3D | React Three Fiber + `@react-three/drei` |
| Backend | Node.js, Express 5, Mongoose 8, Zod |
| Auth | JWT (`jsonwebtoken`) + bcrypt |
| Payments | Stripe Checkout Sessions, Subscriptions, Webhooks |
| PDF | PDFKit (streamed straight to the response) |
| Hosting | Vercel (web) · Render (API) · MongoDB Atlas (data) |

---

## Running it locally

### 1. Prerequisites

- Node 20+
- A MongoDB connection string (Atlas free tier is fine)
- A Stripe account in test mode, plus the [Stripe CLI](https://stripe.com/docs/stripe-cli)

### 2. Stripe setup (one-time)

1. Grab your **test** secret key from the Stripe dashboard → `STRIPE_SECRET_KEY`.
2. Create a **recurring** product/price for the Pro plan (e.g. $12/month) → `STRIPE_PRO_PRICE_ID`.
3. Start the webhook forwarder — it prints the signing secret you need:

   ```bash
   stripe listen --forward-to localhost:5000/api/webhooks/stripe
   # → Ready! Your webhook signing secret is whsec_...
   ```

### 3. API

```bash
cd server
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET and the three Stripe values
npm install
npm run seed              # optional: creates the demo account with sample data
npm run dev               # http://localhost:5000
```

### 4. Web app

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

Vite proxies `/api` to `localhost:5000`, so no CORS or base-URL juggling in development.

### 5. Tests

```bash
cd server
npm test
```

Runs the API end to end against an in-memory MongoDB, with Stripe's two touchpoints stubbed. The
first run downloads a MongoDB binary and takes a minute; after that it is quick.

---

## Environment variables

### `server/.env`

| Variable | Notes |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string |
| `JWT_EXPIRES_IN` | Defaults to `7d` |
| `CLIENT_URL` | Frontend origin. A comma-separated list is allowed: the **first** entry is canonical and builds every Stripe redirect URL, while all entries are accepted as CORS origins |
| `STRIPE_SECRET_KEY` | `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from the CLI locally, from the dashboard in production |
| `STRIPE_PRO_PRICE_ID` | `price_…` for the recurring Pro plan |
| `FREE_PLAN_INVOICE_LIMIT` | Defaults to `3` |
| `PORT` | Defaults to `5000` |

### `client/.env`

| Variable | Notes |
|---|---|
| `VITE_API_URL` | Leave empty locally. In production: `https://<your-api>.onrender.com/api` |

---

## Deploying

**API → Render.** `server/render.yaml` is a ready blueprint: root directory `server`, build
`npm ci --omit=dev`, start `npm start`, health check `/api/health`. Add the secrets in the
dashboard. The `--omit=dev` is not cosmetic — the test dependency downloads a ~700 MB MongoDB
binary in its postinstall, which a production build has no reason to fetch.

**Web → Vercel.** Root directory `client`, framework Vite. `client/vercel.json` adds the SPA
rewrite so deep links like `/app/invoices/123` do not 404. Set `VITE_API_URL` to the Render URL.

`CLIENT_URL` on Render accepts a comma-separated list, so local and deployed frontends can both be
allowed. Put the deployed URL **first** — the first entry is the one Stripe redirects payers back
to. Vercel preview deployments get their own generated hostnames, which are *not* on that list and
will be blocked by CORS; add one explicitly if you need a preview to talk to the API.

**Database → MongoDB Atlas.** Allow access from anywhere (`0.0.0.0/0`) or Render's egress IPs.

**Then re-point Stripe.** This is the step that catches people out — the local CLI secret is *not*
the production one:

1. Stripe dashboard → Developers → Webhooks → **Add endpoint**
   → `https://<your-api>.onrender.com/api/webhooks/stripe`
2. Subscribe to `checkout.session.completed`, `customer.subscription.updated`,
   `customer.subscription.deleted`.
3. Copy that endpoint's signing secret into Render's `STRIPE_WEBHOOK_SECRET` and redeploy.
4. Send a test event from the dashboard and confirm a `200` in Render's logs.

On Render's free tier the API sleeps when idle. A webhook arriving cold may take a few seconds to
be accepted — Stripe retries, so it still lands, but the first request after a nap is slow.

---

## API reference

All routes are prefixed with `/api`. Everything except register, login and the webhook requires
`Authorization: Bearer <token>`, and every query is scoped to the authenticated user.

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/auth/register` | Create an account, returns a JWT |
| `POST` | `/auth/login` | Sign in, returns a JWT |
| `GET` | `/auth/me` | Current user, plan, and invoice usage |
| `GET`/`POST` | `/clients` | List / create clients |
| `PUT`/`DELETE` | `/clients/:id` | Update / delete a client |
| `GET`/`POST` | `/invoices` | List (filter by `status`, `clientId`) / create |
| `GET` | `/invoices/summary` | Dashboard totals |
| `GET`/`PUT`/`DELETE` | `/invoices/:id` | Read / update / delete an invoice |
| `POST` | `/invoices/:id/checkout` | Create a Stripe Checkout Session, returns the payment URL |
| `GET` | `/invoices/:id/pdf` | PDF export (Pro only — `402` otherwise) |
| `POST` | `/billing/upgrade` | Start Pro subscription checkout |
| `POST` | `/billing/portal` | Stripe billing portal link for managing/cancelling |
| `POST` | `/webhooks/stripe` | Signed Stripe events (raw body) |

`402 Payment Required` is used consistently for "this needs Pro" — both the free-tier invoice cap
and PDF export — which is what triggers the upgrade dialog in the UI.

---

## Project layout

```
server/
  src/
    config/        env validation (fails fast at boot) + db connection
    models/        User, Client, Invoice
    middleware/    auth guard, zod validation, error handler
    controllers/   auth, client, invoice, billing, webhook
    services/      stripe client, plan usage, PDF builder
    routes/        one router, mounted at /api
    scripts/seed   demo account + sample data
  tests/           end-to-end API tests

client/
  src/
    components/
      ui/          Button, Field, Card, Dialog, Select, Toast, states
      layout/      AppShell, AuthLayout, Logo
      landing/     Hero3D, MagneticButton, Reveal
      invoices/    UpgradeDialog
    context/       AuthContext
    hooks/         useResource, polling, reduced-motion
    lib/           API client, money formatting, class merge
    pages/         Landing, auth, dashboard, invoices, clients, billing
```

---

## Scope

Deliberately left out to keep this focused: OAuth and password reset, teams and multi-user
accounts, recurring invoices, custom invoice templates, and any in-app client portal — the
recipient only ever sees Stripe's checkout page.
