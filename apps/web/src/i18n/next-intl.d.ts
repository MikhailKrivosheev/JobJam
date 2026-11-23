import type { Locale } from '@jobjam/shared';
import type messages from '../../messages/ru.json';

// Type-checked message keys: a missing translation (e.g. a new ErrorCode) fails typecheck.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
