import { lazy, Suspense, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Check,
  FileText,
  Link2,
  Receipt,
  ShieldCheck,
  Sparkles,
  Webhook,
  Zap,
} from 'lucide-react';

import { Logo } from '../components/layout/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { MagneticButton } from '../components/landing/MagneticButton.jsx';
import { Reveal } from '../components/landing/Reveal.jsx';
import { UseCases } from '../components/landing/UseCases.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Three.js is a third of the bundle and only the landing hero needs it, so it
// loads on its own chunk behind a placeholder.
const GlobeHero = lazy(() =>
  import('../components/landing/GlobeHero.jsx').then((module) => ({ default: module.GlobeHero })),
);

const HeroPlaceholder = () => (
  <div className="grid h-full w-full place-items-center">
    <div className="h-56 w-56 rounded-full bg-linear-to-br from-teal-500/25 to-coral-500/20 blur-xl" />
  </div>
);

const FEATURES = [
  {
    icon: Link2,
    title: 'Real Stripe payment links',
    body: 'Every invoice turns into a hosted Stripe Checkout session. Send the link, your client pays with a card, no account needed on their side.',
  },
  {
    icon: Webhook,
    title: 'Paid status that updates itself',
    body: 'A Stripe webhook matches the payment back to the invoice and flips it to paid. You never mark anything off by hand.',
  },
  {
    icon: Receipt,
    title: 'Invoices that add up',
    body: 'Line items with quantity and rate, totalled for you, stored in cents so the numbers never drift.',
  },
  {
    icon: FileText,
    title: 'PDF export on Pro',
    body: 'Download any invoice as a clean, typeset PDF when you need a paper trail for accounting.',
  },
  {
    icon: ShieldCheck,
    title: 'Your data stays yours',
    body: 'JWT auth on every route, and each query is scoped to the account that owns the record.',
  },
  {
    icon: Zap,
    title: 'Fast where it counts',
    body: 'The dashboard is plain and quick. The flourish lives here on the marketing page, not in your daily workflow.',
  },
];

const STEPS = [
  { number: '01', title: 'Add a client', body: 'Name and email — that is the whole form.' },
  { number: '02', title: 'Build the invoice', body: 'Line items total themselves as you type.' },
  { number: '03', title: 'Send the link', body: 'One click generates a Stripe Checkout session.' },
  { number: '04', title: 'Get paid', body: 'The webhook marks it paid the moment money lands.' },
];

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    description: 'Enough to run your first few projects.',
    features: ['3 open invoices at a time', 'Unlimited clients', 'Stripe payment links', 'Automatic paid status'],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$12',
    cadence: 'per month',
    description: 'For when invoicing is a weekly habit.',
    features: ['Unlimited open invoices', 'PDF export', 'Everything in Free', 'Cancel any time'],
    cta: 'Go Pro',
    featured: true,
  },
];

function Nav({ isAuthenticated }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-ink-950/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Logo tone="light" />

        <nav className="hidden items-center gap-8 text-sm text-ink-300 md:flex">
          <a href="#how" className="transition-colors hover:text-white">
            How it works
          </a>
          <a href="#features" className="transition-colors hover:text-white">
            Features
          </a>
          <a href="#pricing" className="transition-colors hover:text-white">
            Pricing
          </a>
          <a href="#why" className="transition-colors hover:text-white">
            Why PayTrail
          </a>
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <Button as={Link} to="/app" size="sm">
              Open app
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <>
              <Button
                as={Link}
                to="/login"
                variant="ghost"
                size="sm"
                className="text-ink-300 hover:bg-white/10 hover:text-white"
              >
                Sign in
              </Button>
              <Button as={Link} to="/register" size="sm">
                Get started
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const sectionRef = useRef(null);
  // Continuous scroll-linked parallax: the copy drifts up and fades as the
  // hero leaves, which whileInView cannot express.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const sceneScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);

  return (
    <section ref={sectionRef} className="relative overflow-hidden pt-32 pb-24 sm:pt-40 sm:pb-32">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-coral-500/20 blur-[120px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-teal-500/15 blur-[100px]"
        aria-hidden
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-2">
        <motion.div style={{ y: copyY, opacity: copyOpacity }}>
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-ink-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-coral-400" />
            Stripe Checkout + webhooks, built in
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 font-display text-4xl leading-[1.05] font-extrabold text-white sm:text-5xl lg:text-6xl"
          >
            Invoicing that
            <span className="block bg-linear-to-r from-coral-400 to-teal-300 bg-clip-text text-transparent">
              closes its own loop.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 max-w-lg text-lg text-ink-300"
          >
            Build an invoice, send a real Stripe payment link, and watch it mark itself paid the
            moment your client checks out — whether they are across town or eight time zones away.
            No spreadsheets, no chasing, no manual reconciling.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <MagneticButton>
              <Button as={Link} to="/register" size="lg" className="shadow-glow">
                Start invoicing free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </MagneticButton>

            <Button
              as={Link}
              to="/login"
              variant="ghost"
              size="lg"
              className="text-ink-200 hover:bg-white/10 hover:text-white"
            >
              Try the demo account
            </Button>
          </motion.div>

          <p className="mt-5 text-xs text-ink-400">
            Runs on Stripe test mode — explore the whole payment flow without spending anything.
          </p>
        </motion.div>

        <motion.div
          style={{ scale: sceneScale }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="relative h-80 sm:h-96 lg:-mr-12 lg:h-[34rem]"
        >
          <Suspense fallback={<HeroPlaceholder />}>
            <GlobeHero className="h-full w-full" />
          </Suspense>
        </motion.div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="relative border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Four steps, start to paid
          </h2>
          <p className="mt-3 max-w-xl text-ink-400">
            The whole point is that the last step happens without you.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <Reveal key={step.number} index={index}>
              <div className="group h-full rounded-card border border-white/8 bg-white/[0.03] p-6 transition-[transform,border-color,background-color] duration-150 hover:-translate-y-1 hover:border-coral-400/40 hover:bg-white/[0.06]">
                <span className="font-mono text-xs text-coral-400">{step.number}</span>
                <h3 className="mt-3 font-display text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm text-ink-400">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="relative border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Everything a freelance invoice needs.
            <span className="block text-ink-400">Nothing it does not.</span>
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }, index) => (
            <Reveal key={title} index={index % 3}>
              <div className="h-full rounded-card border border-white/8 bg-white/[0.03] p-6 transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-1 hover:border-white/15 hover:shadow-lift">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-coral-500/15 text-coral-400">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-400">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="relative border-t border-white/5 py-24">
      <div className="mx-auto max-w-4xl px-6">
        <Reveal className="text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Simple while you are small
          </h2>
          <p className="mt-3 text-ink-400">
            Start free. Upgrade when three open invoices stops being enough.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {PLANS.map((plan, index) => (
            <Reveal key={plan.name} index={index}>
              <div
                className={`flex h-full flex-col rounded-card border p-8 transition-[transform,border-color] duration-150 hover:-translate-y-1 ${
                  plan.featured
                    ? 'border-coral-400/50 bg-linear-to-b from-coral-500/12 to-transparent'
                    : 'border-white/8 bg-white/[0.03] hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
                  {plan.featured && (
                    <span className="rounded-full bg-coral-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                      Most useful
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-ink-400">{plan.description}</p>

                <p className="mt-6">
                  <span className="font-display text-4xl font-extrabold text-white">
                    {plan.price}
                  </span>
                  <span className="ml-2 text-sm text-ink-400">{plan.cadence}</span>
                </p>

                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-ink-200">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  {plan.featured ? (
                    <MagneticButton className="w-full">
                      <Button as={Link} to="/register" size="lg" className="w-full">
                        {plan.cta}
                      </Button>
                    </MagneticButton>
                  ) : (
                    <Button
                      as={Link}
                      to="/register"
                      variant="outline"
                      size="lg"
                      className="w-full border-white/15 bg-transparent text-white hover:border-white/30 hover:bg-white/10"
                    >
                      {plan.cta}
                    </Button>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative border-t border-white/5 py-28">
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-72 w-[40rem] -translate-y-1/2 rounded-full bg-coral-500/15 blur-[120px]"
        aria-hidden
      />
      <Reveal className="relative mx-auto max-w-2xl px-6 text-center">
        <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Send your first invoice tonight
        </h2>
        <p className="mt-4 text-ink-300">
          Free to start, no card required, and the full Stripe flow works in test mode.
        </p>
        <div className="mt-9 flex justify-center">
          <MagneticButton>
            <Button as={Link} to="/register" size="lg" className="shadow-glow">
              Create your account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </MagneticButton>
        </div>
      </Reveal>
    </section>
  );
}

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="dark-section min-h-screen bg-ink-950 selection:bg-coral-500/30">
      <Nav isAuthenticated={isAuthenticated} />

      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Pricing />
        <UseCases />
        <FinalCta />
      </main>

      <footer className="border-t border-white/5 py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <Logo tone="light" />
          <p className="text-sm text-ink-500">
            A portfolio project — Stripe runs in test mode, no real charges.
          </p>
        </div>
      </footer>
    </div>
  );
}
