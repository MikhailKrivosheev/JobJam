import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const REQUEST_ID_PATTERN = /^[\w-]{1,64}$/;

// Also called as the very first middleware, so even body-parser errors carry a request id.
export function assignRequestId(req: IncomingMessage, res: ServerResponse): string {
  const existing: unknown = req.id;
  if (typeof existing === 'string') return existing;
  const incoming = req.headers['x-request-id'];
  const id =
    typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  req.id = id;
  res.setHeader('x-request-id', id);
  return id;
}
