import type { SessionInfo } from '@jobjam/shared';

export type DeviceKind = 'desktop' | 'mobile' | 'unknown';

export interface DeviceInfo {
  browser: string | null;
  os: string | null;
  kind: DeviceKind;
}

// Order matters: Edge, Opera and Yandex also send "Chrome/", and Chrome also sends "Safari/".
const BROWSERS: readonly [RegExp, string][] = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/YaBrowser\//, 'Yandex Browser'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Version\/[\d.]+.*Safari\//, 'Safari'],
  [/^curl\//, 'curl'],
];

// iPadOS and iOS also send "Mac OS X", so they are checked first.
const SYSTEMS: readonly [RegExp, string, DeviceKind][] = [
  [/iPhone|iPad|iPod/, 'iOS', 'mobile'],
  [/Android/, 'Android', 'mobile'],
  [/Windows NT/, 'Windows', 'desktop'],
  [/CrOS/, 'ChromeOS', 'desktop'],
  [/Mac OS X|Macintosh/, 'macOS', 'desktop'],
  [/Linux/, 'Linux', 'desktop'],
];

export function parseUserAgent(userAgent: string | null): DeviceInfo {
  if (!userAgent) return { browser: null, os: null, kind: 'unknown' };
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent));
  return { browser, os: system?.[1] ?? null, kind: system?.[2] ?? 'unknown' };
}

/** "Chrome · Windows", or null when nothing is recognized. */
export function deviceLabel({ browser, os }: DeviceInfo): string | null {
  const parts = [browser, os].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function sortSessions<T extends Pick<SessionInfo, 'current' | 'lastSeenAt'>>(
  sessions: readonly T[],
): T[] {
  return [...sessions].sort(
    (a, b) =>
      Number(b.current) - Number(a.current) || Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt),
  );
}
