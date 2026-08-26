import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, ExternalLink, Loader2, Sparkles } from 'lucide-react';

import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../lib/format';
import { cn } from '../lib/cn';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { PlanBadge } from '../components/ui/Badge.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    features: ['Up to 3 open invoices', 'Unlimited clients', 'Stripe payment links', 'Paid status via webhook'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$12',
    cadence: 'per month',
    features: [
      'Unlimited open invoices',
      'PDF export on every invoice',
      'Everything in Free',
      'Cancel any time from Stripe',
    ],
  },
];

/**
 * After Stripe redirects back, the plan only changes once the webhook lands.
 * Poll /me briefly rather than optimistically flipping the UI.
 */
function useUpgradeConfirmation() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isPro, refresh } = useAuth();
  const toast = useToast();
  const [waiting, setWaiting] = useState(searchParams.get('upgraded') === '1' && !isPro);
  const announced = useRef(false);

  useEffect(() => {
    if (searchParams.get('upgraded') !== '1') return undefined;

    if (isPro) {
      if (!announced.current) {
        announced.current = true;
        toast.success('Welcome to Pro', { description: 'Unlimited invoices and PDF export are on.' });
        setSearchParams({}, { replace: true });
        setWaiting(false);
      }
      return undefined;
    }

    // Give the webhook a few seconds; each tick re-reads the session.
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      await refresh();
      if (attempts >= 10) {
        clearInterval(timer);
        setWaiting(false);
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [searchParams, isPro, refresh, toast, setSearchParams]);

  return waiting;
}

export default function Billing() {
  const { user, usage, isPro, refresh } = useAuth();
  const toast = useToast();
  const waitingForWebhook = useUpgradeConfirmation();

  const [redirecting, setRedirecting] = useState(null);

  async function go(action) {
    setRedirecting(action);
    try {
      const { url } = action === 'upgrade' ? await api.upgrade() : await api.billingPortal();
      window.location.assign(url);
    } catch (err) {
      toast.error(err.message);
      setRedirecting(null);
      refresh();
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold text-ink-950">Plan &amp; billing</h1>
        <p className="mt-1 text-sm text-ink-500">
          Billing runs on Stripe in test mode — no real money moves.
        </p>
      </header>

      {waitingForWebhook && (
        <div className="flex items-center gap-3 rounded-card border border-coral-200 bg-coral-50 px-4 py-3 text-sm text-coral-800">
          <Loader2 className="h-4 w-4 animate-spin" />
          Confirming your subscription with Stripe…
        </div>
      )}

      <Card>
        <CardHeader
          title="Current plan"
          description={
            isPro
              ? `Renews ${formatDate(user?.planCurrentPeriodEnd)}`
              : `${usage?.activeInvoices ?? 0} of ${usage?.activeInvoiceLimit ?? 3} open invoices used`
          }
          action={<PlanBadge plan={user?.plan} />}
        />
        {isPro && (
          <CardBody>
            <Button variant="outline" onClick={() => go('portal')} loading={redirecting === 'portal'}>
              <ExternalLink className="h-4 w-4" />
              Manage subscription
            </Button>
          </CardBody>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {PLANS.map((plan, index) => {
          const isCurrent = user?.plan === plan.id;
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <Card
                className={cn(
                  'flex h-full flex-col p-6',
                  plan.id === 'pro' && 'border-ink-900 ring-1 ring-ink-900',
                )}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-ink-950">{plan.name}</h2>
                  {isCurrent && (
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                      Current
                    </span>
                  )}
                </div>

                <p className="mt-3">
                  <span className="font-display text-3xl font-bold text-ink-950">{plan.price}</span>
                  <span className="ml-1.5 text-sm text-ink-500">{plan.cadence}</span>
                </p>

                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-ink-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" />
                      {feature}
                    </li>
                  ))}
                </ul>

                {plan.id === 'pro' && !isPro && (
                  <Button
                    className="mt-6 w-full"
                    onClick={() => go('upgrade')}
                    loading={redirecting === 'upgrade'}
                  >
                    <Sparkles className="h-4 w-4" />
                    Upgrade to Pro
                  </Button>
                )}
              </Card>
            </motion.div>
          );
        })}
      </div>

      <p className="rounded-card bg-white px-4 py-3 text-xs text-ink-500 ring-1 ring-ink-100">
        Test card <span className="font-mono text-ink-700">4242 4242 4242 4242</span> · any future
        expiry · any CVC · any postcode.
      </p>
    </div>
  );
}
