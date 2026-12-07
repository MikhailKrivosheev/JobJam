import 'server-only';
import { type CurrentUser, authResponseSchema } from '@jobjam/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

const API_URL = process.env.API_URL ?? 'http://127.0.0.1:4000';

// null only for 401; an unreachable or failing API throws to the error boundary.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  const response = await fetch(`${API_URL}/api/v1/auth/me`, {
    headers: { cookie: store.toString() },
    cache: 'no-store',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`GET /auth/me failed with ${String(response.status)}`);
  return authResponseSchema.parse(await response.json()).user;
});

/** For protected pages: layouts are not re-rendered on client navigation, so pages check too. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}
