import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Only API_URL is taken from the shared root .env; Next must not inherit e.g. NODE_ENV from it.
const rootEnvPath = resolve(process.cwd(), '../../.env');
if (!process.env.API_URL && existsSync(rootEnvPath)) {
  const { API_URL } = parseEnv(readFileSync(rootEnvPath, 'utf8'));
  if (API_URL) process.env.API_URL = API_URL;
}
const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000';

// Baseline headers for pages; /api/* responses carry the API's own Helmet headers. Full CSP: Phase 8.
const SECURITY_HEADERS = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: () => Promise.resolve([{ source: '/((?!api/).*)', headers: SECURITY_HEADERS }]),
  // Do not let `next dev` write an AGENTS.md into the repository.
  agentRules: false,
  // Dev path to the API; production puts a trusted reverse proxy in front (ARCHITECTURE §8).
  rewrites: () => Promise.resolve([{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }]),
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
