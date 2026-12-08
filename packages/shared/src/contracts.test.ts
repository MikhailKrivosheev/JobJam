import { describe, expect, it } from 'vitest';
import { registerRequestSchema } from './auth.js';
import { updateProfileRequestSchema } from './profile.js';
import { ALL_QUEUE_NAMES, queuePayloadSchemas } from './queues.js';

describe('auth contracts', () => {
  it('normalizes email and reports translation-key messages', () => {
    expect(
      registerRequestSchema.parse({ email: ' Foo@Example.COM ', password: '12345678' }).email,
    ).toBe('foo@example.com');

    const result = registerRequestSchema.safeParse({ email: 'nope', password: 'short' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.message).sort()).toEqual([
      'invalid_email',
      'password_too_short',
    ]);
  });
});

describe('profile contracts', () => {
  it('validates IANA time zones', () => {
    expect(updateProfileRequestSchema.safeParse({ timezone: 'Europe/Moscow' }).success).toBe(true);
    expect(updateProfileRequestSchema.safeParse({ timezone: 'UTC' }).success).toBe(true);
    expect(updateProfileRequestSchema.safeParse({ timezone: 'Mars/Base' }).success).toBe(false);
  });

  it('rejects empty and unknown-key updates', () => {
    expect(updateProfileRequestSchema.safeParse({}).success).toBe(false);
    expect(updateProfileRequestSchema.safeParse({ userId: 'x', headline: 'a' }).success).toBe(
      false,
    );
  });
});

describe('queues', () => {
  it('defines a payload schema for every queue', () => {
    expect(Object.keys(queuePayloadSchemas).sort()).toEqual([...ALL_QUEUE_NAMES].sort());
  });
});
