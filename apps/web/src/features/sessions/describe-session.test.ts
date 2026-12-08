import { describe, expect, it } from 'vitest';
import { deviceLabel, parseUserAgent, sortSessions } from './describe-session';

const UA = {
  chromeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  edgeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  yandexMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 YaBrowser/24.12.0.0 Safari/537.36',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
};

describe('parseUserAgent', () => {
  it.each([
    [UA.chromeWindows, 'Chrome', 'Windows', 'desktop'],
    [UA.edgeWindows, 'Edge', 'Windows', 'desktop'],
    [UA.yandexMac, 'Yandex Browser', 'macOS', 'desktop'],
    [UA.safariIphone, 'Safari', 'iOS', 'mobile'],
    [UA.firefoxLinux, 'Firefox', 'Linux', 'desktop'],
    [UA.chromeAndroid, 'Chrome', 'Android', 'mobile'],
  ])('recognizes %s', (userAgent, browser, os, kind) => {
    expect(parseUserAgent(userAgent)).toEqual({ browser, os, kind });
  });

  it('handles missing and unknown agents', () => {
    expect(parseUserAgent(null)).toEqual({ browser: null, os: null, kind: 'unknown' });
    expect(deviceLabel(parseUserAgent('something/1.0'))).toBeNull();
    expect(deviceLabel(parseUserAgent('curl/8.5.0'))).toBe('curl');
  });
});

describe('sortSessions', () => {
  it('puts the current session first, then the most recently active', () => {
    const sorted = sortSessions([
      { id: 'a', current: false, lastSeenAt: '2026-11-20T10:00:00.000Z' },
      { id: 'b', current: false, lastSeenAt: '2026-11-24T10:00:00.000Z' },
      { id: 'c', current: true, lastSeenAt: '2026-11-01T10:00:00.000Z' },
    ]);
    expect(sorted.map((session) => session.id)).toEqual(['c', 'b', 'a']);
  });
});
