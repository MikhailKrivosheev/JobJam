import { describe, expect, it } from 'vitest';
import { parseDevState, resolveWidgetState } from './dev-state';

const isEmpty = (items: number[]) => items.length === 0;

describe('parseDevState', () => {
  it('accepts only known states', () => {
    expect(parseDevState('error')).toBe('error');
    expect(parseDevState('ERROR')).toBeNull();
    expect(parseDevState(null)).toBeNull();
  });
});

describe('resolveWidgetState', () => {
  it('maps query results to widget states', () => {
    expect(resolveWidgetState({ data: undefined, isError: false }, isEmpty)).toEqual({
      status: 'loading',
    });
    expect(resolveWidgetState({ data: undefined, isError: true }, isEmpty)).toEqual({
      status: 'error',
    });
    expect(resolveWidgetState({ data: [], isError: false }, isEmpty)).toEqual({
      status: 'empty',
      data: [],
    });
    expect(resolveWidgetState({ data: [1], isError: true }, isEmpty)).toEqual({
      status: 'ready',
      data: [1],
    });
  });

  it('lets the dev switch override real data', () => {
    const query = { data: [1], isError: false };
    expect(resolveWidgetState(query, isEmpty, 'loading').status).toBe('loading');
    expect(resolveWidgetState(query, isEmpty, 'error').status).toBe('error');
    expect(resolveWidgetState(query, isEmpty, 'empty')).toEqual({
      status: 'empty',
      data: undefined,
    });
  });
});
