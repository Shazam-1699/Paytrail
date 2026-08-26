import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

const VARIANTS = {
  primary:
    'bg-coral-500 text-white shadow-soft hover:bg-coral-600 active:bg-coral-700 disabled:bg-coral-300',
  secondary:
    'bg-ink-900 text-white hover:bg-ink-800 active:bg-ink-950 disabled:bg-ink-400',
  outline:
    'border border-ink-200 bg-white text-ink-800 hover:border-ink-300 hover:bg-ink-50 active:bg-ink-100',
  ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
  danger: 'bg-white text-coral-700 border border-coral-200 hover:bg-coral-50 active:bg-coral-100',
  teal: 'bg-teal-500 text-white shadow-soft hover:bg-teal-600 active:bg-teal-700',
};

const SIZES = {
  sm: 'h-8 gap-1.5 px-3 text-sm',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
  icon: 'h-9 w-9',
};

export const Button = forwardRef(function Button(
  {
    as: Component = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <Component
      ref={ref}
      disabled={Component === 'button' ? disabled || loading : undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-lg font-medium',
        'transition-[background-color,border-color,color,transform] duration-150',
        'disabled:cursor-not-allowed disabled:opacity-70 active:scale-[0.98]',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </Component>
  );
});
