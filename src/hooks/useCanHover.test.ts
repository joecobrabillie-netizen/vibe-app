import { describe, expect, it } from 'vitest';
import { detectCanHover } from './useCanHover';

describe('detectCanHover', () => {
  it('returns false when matchMedia is unavailable', () => {
    expect(detectCanHover(undefined)).toBe(false);
  });

  it('returns true when device supports true hover (desktop)', () => {
    const result = detectCanHover((query) => ({
      matches: query === '(hover: hover)',
    }));
    expect(result).toBe(true);
  });

  it('returns false on touch-only devices where (hover: hover) does not match', () => {
    const result = detectCanHover(() => ({
      matches: false,
    }));
    expect(result).toBe(false);
  });
});
