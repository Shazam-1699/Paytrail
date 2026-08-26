import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

import { Logo } from './Logo.jsx';

const HIGHLIGHTS = [
  'Send a real Stripe payment link in two clicks',
  'Invoices mark themselves paid the moment money lands',
  'Track what you have collected and what is still owed',
];

/** Two-panel auth screen: form on the left, product framing on the right. */
export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link to="/" className="inline-flex w-fit">
          <Logo />
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10"
        >
          <h1 className="font-display text-2xl font-bold text-ink-950">{title}</h1>
          <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-ink-500">{footer}</div>}
        </motion.div>
      </div>

      <div className="dark-section relative hidden overflow-hidden bg-ink-950 lg:block">
        <div
          className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-coral-500/25 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute bottom-0 -left-20 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl"
          aria-hidden
        />

        <div className="relative flex h-full flex-col justify-center px-14">
          <p className="font-display text-3xl leading-snug font-bold text-white">
            Invoicing that closes the loop.
          </p>
          <p className="mt-4 max-w-md text-ink-300">
            PayTrail turns an invoice into a Stripe checkout link, then updates itself the second
            your client pays. No chasing, no manual reconciling.
          </p>

          <ul className="mt-10 space-y-4">
            {HIGHLIGHTS.map((item, index) => (
              <motion.li
                key={item}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + index * 0.1, duration: 0.4 }}
                className="flex items-start gap-3 text-sm text-ink-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                {item}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
