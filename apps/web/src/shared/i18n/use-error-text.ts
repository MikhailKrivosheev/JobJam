'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import ru from '../../../messages/ru.json';
import { type ClientErrorCode, errorCodeOf } from '@/shared/api/api-error';

type ValidationKey = keyof typeof ru.validation;
const VALIDATION_KEYS = new Set<string>(Object.keys(ru.validation));

function isValidationKey(key: string): key is ValidationKey {
  return VALIDATION_KEYS.has(key);
}

export function useErrorText() {
  const tErrors = useTranslations('errors');
  const tValidation = useTranslations('validation');

  const apiError = useCallback(
    (error: unknown) => tErrors(errorCodeOf(error) satisfies ClientErrorCode),
    [tErrors],
  );
  const fieldError = useCallback(
    (key: string | undefined) => {
      if (key === undefined) return undefined;
      return tValidation(isValidationKey(key) ? key : 'invalid');
    },
    [tValidation],
  );
  return { apiError, fieldError };
}
