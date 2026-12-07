import { integrationInfoSchema } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { INTEGRATION_CATALOG } from './catalog';

describe('integration catalog', () => {
  it('parses and never claims that an integration works', () => {
    integrationInfoSchema.array().parse(INTEGRATION_CATALOG);
    for (const integration of INTEGRATION_CATALOG) {
      expect(['not_connected', 'coming_soon']).toContain(integration.status);
      expect(integration.connectedAt).toBeNull();
    }
    const initial = INTEGRATION_CATALOG.filter((i) => i.status === 'not_connected');
    expect(initial.map((i) => i.key)).toEqual(['hh', 'habr', 'telegram']);
  });
});
