import { describe, expect, it } from 'vitest';
import { parseApplicationsState, writeApplicationsState } from './url-state';

describe('applications URL state', () => {
  it('uses defaults for missing or invalid values, one by one', () => {
    expect(parseApplicationsState(new URLSearchParams('view=grid&source=monster&sort=x'))).toEqual({
      view: 'board',
      q: '',
      source: null,
      sort: { key: 'lastActivity', dir: 'desc' },
    });
    expect(
      parseApplicationsState(new URLSearchParams('view=table&q=%20stripe%20&source=hh&sort=match')),
    ).toEqual({ view: 'table', q: 'stripe', source: 'hh', sort: { key: 'match', dir: 'asc' } });
  });

  it('round-trips and keeps unrelated parameters', () => {
    const state = {
      view: 'table' as const,
      q: 'linear',
      source: 'habr' as const,
      sort: { key: 'appliedAt' as const, dir: 'desc' as const },
    };
    const params = writeApplicationsState(new URLSearchParams('application=abc'), state);
    expect(params.get('application')).toBe('abc');
    expect(parseApplicationsState(params)).toEqual(state);
  });

  it('leaves defaults out of the URL', () => {
    const params = writeApplicationsState(new URLSearchParams('view=table&sort=match&dir=asc'), {
      view: 'board',
      q: '',
      source: null,
      sort: { key: 'lastActivity', dir: 'desc' },
    });
    expect(params.toString()).toBe('');
  });
});
