import { describe, expect, it } from 'vitest';
import { isSafeImageSrc, safeExternalUrl } from './safe-url';

describe('safeExternalUrl', () => {
  it('keeps http and https links', () => {
    expect(safeExternalUrl('https://hh.ru/vacancy/1')?.hostname).toBe('hh.ru');
    expect(safeExternalUrl('http://example.com/a')?.href).toBe('http://example.com/a');
  });

  it('rejects other schemes and malformed values', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('JAVASCRIPT:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,hi')).toBeNull();
    expect(safeExternalUrl('not a url')).toBeNull();
    expect(safeExternalUrl('')).toBeNull();
  });
});

describe('isSafeImageSrc', () => {
  it('allows same-origin paths and http(s) images only', () => {
    expect(isSafeImageSrc('/logos/acme.png')).toBe(true);
    expect(isSafeImageSrc('https://cdn.example.com/a.png')).toBe(true);
    expect(isSafeImageSrc('//evil.example.com/a.png')).toBe(false);
    expect(isSafeImageSrc('/\\evil.example.com/a.png')).toBe(false);
    expect(isSafeImageSrc('javascript:alert(1)')).toBe(false);
  });
});
