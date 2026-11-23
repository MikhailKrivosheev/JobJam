import type { Locale } from '@jobjam/shared';

export interface AuthContext {
  user: {
    id: string;
    email: string;
    name: string | null;
    locale: Locale;
    timezone: string;
    createdAt: Date;
  };
  session: { id: string; lastSeenAt: Date; absoluteExpiresAt: Date };
}

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}
