import { cn } from '../../lib/cn';

const STATUS_STYLES = {
  draft: 'bg-ink-100 text-ink-600 ring-ink-200',
  sent: 'bg-coral-50 text-coral-700 ring-coral-200',
  paid: 'bg-teal-50 text-teal-700 ring-teal-200',
};

const STATUS_LABELS = {
  draft: 'Draft',
  sent: 'Awaiting payment',
  paid: 'Paid',
};

export function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
        STATUS_STYLES[status],
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          status === 'paid' ? 'bg-teal-500' : status === 'sent' ? 'bg-coral-500' : 'bg-ink-400',
        )}
        aria-hidden
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PlanBadge({ plan, className }) {
  const isPro = plan === 'pro';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ring-1 ring-inset',
        isPro
          ? 'bg-ink-900 text-white ring-ink-900'
          : 'bg-white text-ink-500 ring-ink-200',
        className,
      )}
    >
      {isPro ? 'Pro' : 'Free'}
    </span>
  );
}
