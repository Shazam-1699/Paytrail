import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';

import { api } from '../../lib/api';
import { Dialog } from '../ui/Dialog.jsx';
import { Button } from '../ui/Button.jsx';
import { useToast } from '../ui/Toast.jsx';

const PRO_PERKS = [
  'Unlimited open invoices',
  'Download any invoice as a PDF',
  'Everything on the free plan',
];

/**
 * Shown whenever the API answers 402: the free plan cap, or a Pro-only feature.
 * Sends the user straight into Stripe subscription checkout.
 */
export function UpgradeDialog({ open, onOpenChange, message }) {
  const toast = useToast();
  const [redirecting, setRedirecting] = useState(false);

  async function upgrade() {
    setRedirecting(true);
    try {
      const { url } = await api.upgrade();
      window.location.assign(url);
    } catch (err) {
      toast.error(err.message);
      setRedirecting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upgrade to Pro"
      description={message || 'Unlock unlimited invoices and PDF export.'}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
          <Button onClick={upgrade} loading={redirecting}>
            <Sparkles className="h-4 w-4" />
            Continue to checkout
          </Button>
        </>
      }
    >
      <ul className="space-y-3">
        {PRO_PERKS.map((perk) => (
          <li key={perk} className="flex items-center gap-3 text-sm text-ink-700">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-teal-50 text-teal-600">
              <Check className="h-3 w-3" />
            </span>
            {perk}
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-500">
        Stripe test mode — use card <span className="font-mono">4242 4242 4242 4242</span> with any
        future expiry and CVC.
      </p>
    </Dialog>
  );
}
