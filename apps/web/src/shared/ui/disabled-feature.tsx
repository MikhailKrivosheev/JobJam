'use client';

import { useTranslations } from 'next-intl';
import { type MouseEvent, type ReactNode, useId } from 'react';
import { Tooltip } from './tooltip';

export interface DisabledFeatureProps {
  'aria-disabled': true;
  'aria-describedby': string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

// `aria-disabled` instead of `disabled` keeps the control focusable and announced with its reason.
export function DisabledFeature({
  children,
  reason,
}: {
  children: (props: DisabledFeatureProps) => ReactNode;
  reason?: string;
}) {
  const t = useTranslations('common');
  const reasonId = useId();
  const text = reason ?? t('availableLater');
  return (
    <>
      <Tooltip content={text}>
        <span className="inline-flex w-fit cursor-not-allowed">
          {children({
            'aria-disabled': true,
            'aria-describedby': reasonId,
            onClick: (event) => {
              event.preventDefault();
            },
          })}
        </span>
      </Tooltip>
      <span id={reasonId} hidden>
        {text}
      </span>
    </>
  );
}
