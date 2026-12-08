'use client';

import { Avatar as AvatarPrimitive } from 'radix-ui';
import { cn } from '@/shared/lib/cn';
import { getInitials, hashToIndex } from '@/shared/lib/initials';
import { isSafeImageSrc } from '@/shared/lib/safe-url';

const SIZES = { sm: 'size-7 text-xs', md: 'size-9 text-base', lg: 'size-11 text-lg' } as const;
// Tinted backgrounds with colored letters keep text contrast above 4.5:1 in every tone.
const FALLBACK_TONES = [
  'bg-secondary-soft text-success',
  'bg-primary-soft text-primary-text',
  'bg-info/15 text-info',
  'bg-warning/15 text-warning',
] as const;

export function CompanyLogo({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none',
        SIZES[size],
        className,
      )}
    >
      {src && isSafeImageSrc(src) && (
        <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" />
      )}
      <AvatarPrimitive.Fallback
        role="img"
        aria-label={name}
        className={cn(
          'inline-flex size-full items-center justify-center font-semibold',
          FALLBACK_TONES[hashToIndex(name, FALLBACK_TONES.length)],
        )}
      >
        {getInitials(name).slice(0, 1)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
