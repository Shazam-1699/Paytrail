import { forwardRef, useId } from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import { cn } from '../../lib/cn';

const controlStyles = (invalid) =>
  cn(
    'w-full rounded-lg border bg-white px-3 py-2 text-sm text-ink-900 shadow-xs',
    'placeholder:text-ink-400 transition-colors duration-150',
    'focus:outline-none focus-visible:border-coral-400 focus-visible:ring-3 focus-visible:ring-coral-500/15',
    'disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400',
    invalid ? 'border-coral-400' : 'border-ink-200 hover:border-ink-300',
  );

export const Label = forwardRef(function Label({ className, ...props }, ref) {
  return (
    <LabelPrimitive.Root
      ref={ref}
      className={cn('text-sm font-medium text-ink-700', className)}
      {...props}
    />
  );
});

/**
 * Label + control + error message, wired together with a generated id so the
 * error is announced by screen readers rather than only shown visually.
 */
export function Field({ label, error, hint, children, className, id: providedId }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <Label htmlFor={id}>{label}</Label>}
      {children({ id, invalid: Boolean(error), describedBy: error ? errorId : undefined })}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-coral-600">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-ink-500">{hint}</p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(controlStyles(invalid), className)}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(controlStyles(invalid), 'min-h-24 resize-y', className)}
      {...props}
    />
  );
});

/** Prefixed input used for money amounts, which are always typed in dollars. */
export const MoneyInput = forwardRef(function MoneyInput({ className, invalid, ...props }, ref) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-ink-400">
        $
      </span>
      <input
        ref={ref}
        inputMode="decimal"
        aria-invalid={invalid || undefined}
        className={cn(controlStyles(invalid), 'pl-7 text-right tabular-nums', className)}
        {...props}
      />
    </div>
  );
});
