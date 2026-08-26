import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Clock3, FileText, Globe2, RotateCcw, Sparkles } from 'lucide-react';

import { DraggableCardBody, DraggableCardContainer } from '@/components/ui/draggable-card';
import { Reveal } from './Reveal';
import { cn } from '@/lib/cn';

/**
 * "What PayTrail is for" — five things the product actually removes from a
 * freelancer's week. Written as capabilities rather than testimonials, because
 * a portfolio project has no customers to quote.
 */
const USE_CASES = [
  {
    icon: Clock3,
    title: 'Chasing payments',
    body: 'Send a Stripe link instead of bank details, and let the invoice tell you the moment it has been paid.',
    position: 'left-[2%] top-2 rotate-[-6deg]',
  },
  {
    icon: Globe2,
    title: 'Clients in other countries',
    body: 'They pay by card on Stripe’s own page. No account to create, no transfer form, no bank codes to explain.',
    position: 'left-[24%] top-32 rotate-[5deg]',
  },
  {
    icon: BarChart3,
    title: 'Knowing where you stand',
    body: 'Collected and outstanding on one screen, so you never open a spreadsheet to answer it.',
    position: 'left-[45%] top-6 rotate-[-3deg]',
  },
  {
    icon: FileText,
    title: 'The paper trail',
    body: 'Export any invoice as a clean PDF when your accountant asks for one.',
    position: 'left-[66%] top-36 rotate-[7deg]',
  },
  {
    icon: Sparkles,
    title: 'Starting small',
    body: 'Three open invoices on the free plan. Upgrade when invoicing becomes a weekly habit, not before.',
    position: 'left-[38%] top-52 rotate-[9deg]',
  },
];

function UseCaseCard({ item }) {
  const Icon = item.icon;

  return (
    <>
      <span className="grid h-10 w-10 place-items-center rounded-lg bg-coral-500/15 text-coral-400">
        <Icon className="h-5 w-5" />
      </span>

      <h3 className="mt-4 font-display text-lg font-semibold text-white">{item.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-300">{item.body}</p>
    </>
  );
}

const cardSurface =
  'border border-white/10 bg-ink-900/90 backdrop-blur-sm shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]';

export function UseCases() {
  const cardRefs = useRef([]);
  const [hasMoved, setHasMoved] = useState(false);

  const resetCards = () => {
    cardRefs.current.forEach((card) => card?.reset());
    setHasMoved(false);
  };

  return (
    <section id="why" className="relative border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            What PayTrail is for
          </h2>
          <p className="mt-3 text-ink-400">
            Five things that stop being your problem.
            <span className="hidden lg:inline"> Shove the cards aside to see the point.</span>
          </p>
        </Reveal>

        {/* Desktop: a pile you can throw around, hiding the punchline underneath. */}
        <DraggableCardContainer className="relative mt-12 hidden h-[34rem] w-full overflow-clip lg:block">
          <p className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto max-w-lg -translate-y-1/2 text-center font-display text-4xl leading-tight font-black text-ink-800 select-none">
            Nothing left to chase.
          </p>

          <AnimatePresence>
            {hasMoved && (
              <motion.button
                type="button"
                onClick={resetCards}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="absolute top-0 right-0 z-20 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-3 py-1.5 text-sm font-medium text-ink-300 transition-colors duration-150 hover:border-white/30 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Put them back
              </motion.button>
            )}
          </AnimatePresence>

          {USE_CASES.map((item, index) => (
            <DraggableCardBody
              key={item.title}
              ref={(node) => {
                cardRefs.current[index] = node;
              }}
              onDragEnd={() => setHasMoved(true)}
              className={cn('absolute', cardSurface, item.position)}
            >
              <UseCaseCard item={item} />
            </DraggableCardBody>
          ))}
        </DraggableCardContainer>

        {/* Below lg the cards would overlap into an unreadable pile, and dragging
            would fight the page scroll, so the same content lists out instead. */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:hidden">
          {USE_CASES.map((item, index) => (
            <Reveal key={item.title} index={index % 2}>
              <div className={cn('h-full rounded-card p-6', cardSurface)}>
                <UseCaseCard item={item} />
              </div>
            </Reveal>
          ))}
          <p className="font-display text-2xl font-bold text-ink-700 sm:col-span-2 sm:text-center">
            Nothing left to chase.
          </p>
        </div>
      </div>
    </section>
  );
}

export default UseCases;
