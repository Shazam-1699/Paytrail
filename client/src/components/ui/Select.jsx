import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Thin wrapper over Radix Select that takes a plain `options` array, so calling
 * code stays a one-liner while keeping full keyboard and screen reader support.
 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Select…',
  id,
  invalid,
  className,
  disabled,
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        className={cn(
          'inline-flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-sm',
          'text-ink-900 shadow-xs transition-colors duration-150 data-placeholder:text-ink-400',
          'focus:outline-none focus-visible:border-coral-400 focus-visible:ring-3 focus-visible:ring-coral-500/15',
          'disabled:cursor-not-allowed disabled:bg-ink-50',
          invalid ? 'border-coral-400' : 'border-ink-200 hover:border-ink-300',
          className,
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className="h-4 w-4 text-ink-400" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-72 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-ink-100 bg-white shadow-lift"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className={cn(
                  'relative flex cursor-pointer items-center rounded-md py-2 pr-8 pl-3 text-sm text-ink-700 select-none',
                  'data-highlighted:bg-ink-50 data-highlighted:text-ink-900 data-highlighted:outline-none',
                )}
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2">
                  <Check className="h-4 w-4 text-coral-500" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
