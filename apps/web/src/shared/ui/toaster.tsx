'use client';

import type { CSSProperties } from 'react';
import { Toaster as Sonner } from 'sonner';
import { APP_THEME } from '@/shared/config/theme';

export { toast } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      theme={APP_THEME}
      position="bottom-right"
      closeButton
      style={
        {
          '--normal-bg': 'var(--color-surface-raised)',
          '--normal-text': 'var(--color-foreground)',
          '--normal-border': 'var(--color-border)',
          '--border-radius': 'var(--radius-card)',
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'font-sans text-base shadow-overlay',
          description: '!text-muted',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-danger',
        },
      }}
    />
  );
}
