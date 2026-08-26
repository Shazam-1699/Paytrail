import { Quote } from 'lucide-react';

import { DraggableCardBody, DraggableCardContainer } from '@/components/ui/draggable-card';
import { Reveal } from './Reveal';
import { cn } from '@/lib/cn';

/**
 * Illustrative reviews for a portfolio project — these are written copy, not
 * real customers, so they use initials rather than photographs of real people.
 */
const REVIEWS = [
  {
    quote:
      'I used to spend a Sunday every month chasing invoices. Now the invoice tells me when it has been paid and I do not think about it again.',
    name: 'Nadia Osei',
    role: 'Brand designer',
    position: 'left-[2%] top-2 rotate-[-6deg]',
  },
  {
    quote:
      'Sending a Stripe link instead of a PDF and bank details cut my average payment time from three weeks to about four days.',
    name: 'Marcus Lee',
    role: 'Freelance developer',
    position: 'left-[24%] top-32 rotate-[5deg]',
  },
  {
    quote:
      'The dashboard answers the only question I actually have on a Monday morning: what is still owed to me.',
    name: 'Priya Raman',
    role: 'Product consultant',
    position: 'left-[45%] top-6 rotate-[-3deg]',
  },
  {
    quote:
      'My clients are in four countries and none of them have to sign up for anything. They click the link, they pay, we are done.',
    name: 'Tomás Ferreira',
    role: 'Motion designer',
    position: 'left-[66%] top-36 rotate-[7deg]',
  },
  {
    quote:
      'I upgraded for the PDF export at tax time and stayed for not having to mark anything as paid ever again.',
    name: 'Ava Lindqvist',
    role: 'Copywriter',
    position: 'left-[38%] top-52 rotate-[9deg]',
  },
];

const initialsOf = (name) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

function ReviewCard({ review }) {
  return (
    <>
      <Quote className="h-6 w-6 text-coral-400" aria-hidden />

      <blockquote className="mt-4 text-[15px] leading-relaxed text-ink-100">
        {review.quote}
      </blockquote>

      <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-coral-500/15 text-xs font-semibold text-coral-300 ring-1 ring-coral-400/30">
          {initialsOf(review.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-white">{review.name}</span>
          <span className="block truncate text-xs text-ink-400">{review.role}</span>
        </span>
      </figcaption>
    </>
  );
}

const cardSurface =
  'border border-white/10 bg-ink-900/90 backdrop-blur-sm shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]';

export function Reviews() {
  return (
    <section id="reviews" className="relative border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Freelancers who stopped chasing
          </h2>
          <p className="mt-3 text-ink-400">
            Illustrative reviews — PayTrail is a portfolio project, not a live product.
          </p>
        </Reveal>

        {/* Desktop: a pile of cards you can throw around. */}
        <DraggableCardContainer className="relative mt-12 hidden h-[34rem] w-full overflow-clip lg:block">
          <p className="absolute inset-x-0 top-1/2 mx-auto max-w-xs -translate-y-1/2 text-center text-sm font-medium text-ink-700 select-none">
            Drag the cards around
          </p>

          {REVIEWS.map((review) => (
            <DraggableCardBody
              key={review.name}
              className={cn('absolute', cardSurface, review.position)}
            >
              <ReviewCard review={review} />
            </DraggableCardBody>
          ))}
        </DraggableCardContainer>

        {/* Below lg the cards would overlap into an unreadable pile, and dragging
            would fight the page scroll, so the same content lists out instead. */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:hidden">
          {REVIEWS.map((review, index) => (
            <Reveal key={review.name} index={index % 2}>
              <figure className={cn('h-full rounded-card p-6', cardSurface)}>
                <ReviewCard review={review} />
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Reviews;
