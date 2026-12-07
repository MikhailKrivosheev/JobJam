import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Custom theme keys must be registered, or tailwind-merge keeps conflicting classes side by side.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { radius: ['mark', 'item', 'control', 'card'], shadow: ['overlay'], text: ['md'] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
