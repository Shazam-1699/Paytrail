import { cn } from '../../lib/cn';

/** Wordmark used in the sidebar, landing nav and auth screens. */
export function Logo({ className, tone = 'dark' }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <rect
          width="32"
          height="32"
          rx="8"
          className={tone === 'dark' ? 'fill-ink-950' : 'fill-white'}
        />
        <path
          d="M9 23V9h7.2a4.4 4.4 0 0 1 0 8.8H13"
          className="stroke-coral-500"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="22.5" r="2.5" className="fill-teal-400" />
      </svg>
      <span
        className={cn(
          'font-display text-lg font-bold tracking-tight',
          tone === 'dark' ? 'text-ink-950' : 'text-white',
        )}
      >
        PayTrail
      </span>
    </span>
  );
}
