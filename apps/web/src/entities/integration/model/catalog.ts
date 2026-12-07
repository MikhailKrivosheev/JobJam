import type { IntegrationInfo } from '@jobjam/shared';

// Product catalog, not demo data: true in production too. No adapter exists yet (Phase 3+), so
// every source is either not connected or coming soon and its capabilities are only planned.
export const INTEGRATION_CATALOG: readonly IntegrationInfo[] = [
  {
    key: 'hh',
    status: 'not_connected',
    plannedCapabilities: { search: true, apply: true, statusSync: true },
    notes: ['official_api', 'requires_account'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'habr',
    status: 'not_connected',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['docs_review', 'apply_manual'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'telegram',
    status: 'not_connected',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['public_channels', 'apply_manual'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'linkedin',
    status: 'coming_soon',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['authorized_only'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'indeed',
    status: 'coming_soon',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['authorized_only'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'greenhouse',
    status: 'coming_soon',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['public_api', 'apply_manual'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'lever',
    status: 'coming_soon',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['public_api', 'apply_manual'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'ashby',
    status: 'coming_soon',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['public_api', 'apply_manual'],
    connectedAt: null,
    lastSyncedAt: null,
  },
  {
    key: 'rss',
    status: 'coming_soon',
    plannedCapabilities: { search: true, apply: false, statusSync: false },
    notes: ['apply_manual'],
    connectedAt: null,
    lastSyncedAt: null,
  },
];
