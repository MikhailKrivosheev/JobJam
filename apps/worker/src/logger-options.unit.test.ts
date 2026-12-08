import { Writable } from 'node:stream';
import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import { workerLogOptions } from './logger-options.js';

describe('worker log redaction', () => {
  it('masks secrets at the top level and inside job data', () => {
    const lines: string[] = [];
    const sink = new Writable({
      write(chunk: Buffer, _encoding, callback) {
        lines.push(chunk.toString());
        callback();
      },
    });
    const logger = pino(workerLogOptions({ LOG_LEVEL: 'info' }), sink);

    logger.info(
      {
        token: 'top-secret',
        data: { accessToken: 'secret-1', nested: { refreshToken: 'secret-2' } },
        jobId: '42',
      },
      'job',
    );

    const output = lines.join('');
    expect(output).not.toMatch(/top-secret|secret-1|secret-2/);
    expect(output).toContain('[REDACTED]');
    expect(output).toContain('"jobId":"42"');
  });
});
