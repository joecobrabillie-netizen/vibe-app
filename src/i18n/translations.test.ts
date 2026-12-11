import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from './translations';

function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getValueAtPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

describe('TRANSLATIONS dictionary parity', () => {
  it('has identical keys and non-empty string values in fr and en', () => {
    const frKeys = collectLeafKeys(TRANSLATIONS.fr as unknown as Record<string, unknown>);
    const enKeys = collectLeafKeys(TRANSLATIONS.en as unknown as Record<string, unknown>);

    expect(frKeys).toEqual(enKeys);

    for (const key of frKeys) {
      const frVal = getValueAtPath(TRANSLATIONS.fr as unknown as Record<string, unknown>, key);
      const enVal = getValueAtPath(TRANSLATIONS.en as unknown as Record<string, unknown>, key);
      expect(typeof frVal).toBe('string');
      expect(typeof enVal).toBe('string');
      expect((frVal as string).trim().length).toBeGreaterThan(0);
      expect((enVal as string).trim().length).toBeGreaterThan(0);
    }
  });
});
