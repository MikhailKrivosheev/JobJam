import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { AuthThrottle } from './decorators.js';
import { accountKey, isAuthThrottled } from './throttling.js';

@AuthThrottle()
class ThrottledController {
  handler(): void {}
}

class PlainController {
  @AuthThrottle()
  login(): void {}

  other(): void {}
}

function contextFor(cls: abstract new () => object, method: string) {
  const handler: unknown = Object.getOwnPropertyDescriptor(cls.prototype, method)?.value;
  return {
    getClass: () => cls,
    getHandler: () => handler,
  } as unknown as ExecutionContext;
}

describe('isAuthThrottled', () => {
  it('honours @AuthThrottle() on the controller class', () => {
    expect(isAuthThrottled(contextFor(ThrottledController, 'handler'))).toBe(true);
  });

  it('honours @AuthThrottle() on a single handler only', () => {
    expect(isAuthThrottled(contextFor(PlainController, 'login'))).toBe(true);
    expect(isAuthThrottled(contextFor(PlainController, 'other'))).toBe(false);
  });
});

describe('accountKey', () => {
  it('normalizes the email from a raw body', () => {
    expect(accountKey({ email: '  User@Example.COM ' })).toBe('user@example.com');
  });

  it('returns null when there is no usable email', () => {
    expect(accountKey(undefined)).toBeNull();
    expect(accountKey({})).toBeNull();
    expect(accountKey({ email: 42 })).toBeNull();
    expect(accountKey({ email: '   ' })).toBeNull();
  });
});
