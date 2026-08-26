import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';

import { Logo } from '../components/layout/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';

/**
 * Where Stripe sends the invoice recipient after checkout. They have no
 * PayTrail account, so this page is public and deliberately minimal.
 */
export default function PaymentResult() {
  const { outcome } = useParams();
  const [searchParams] = useSearchParams();
  const invoiceNumber = searchParams.get('invoice');
  const paid = outcome === 'success';

  return (
    <div className="dark-section grid min-h-screen place-items-center bg-ink-950 px-6">
      <div
        className="pointer-events-none absolute top-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-coral-500/15 blur-3xl"
        aria-hidden
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md rounded-card border border-white/10 bg-white/5 p-8 text-center backdrop-blur"
      >
        <div className="flex justify-center">
          <Logo tone="light" />
        </div>

        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 16 }}
          className="mt-8 flex justify-center"
        >
          {paid ? (
            <CheckCircle2 className="h-14 w-14 text-teal-400" />
          ) : (
            <XCircle className="h-14 w-14 text-ink-400" />
          )}
        </motion.div>

        <h1 className="mt-6 font-display text-2xl font-bold text-white">
          {paid ? 'Payment received' : 'Payment cancelled'}
        </h1>
        <p className="mt-3 text-sm text-ink-300">
          {paid
            ? `Thanks — ${invoiceNumber ? `invoice ${invoiceNumber}` : 'this invoice'} is settled. A receipt is on its way from Stripe, and the sender has already been notified.`
            : `No charge was made${invoiceNumber ? ` for invoice ${invoiceNumber}` : ''}. You can reopen the payment link whenever you are ready.`}
        </p>

        <Button as={Link} to="/" variant="outline" className="mt-8">
          Learn about PayTrail
        </Button>
      </motion.div>
    </div>
  );
}
