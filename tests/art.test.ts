import { describe, expect, it } from 'vitest';
import { generateArt, mulberry32, type ArtKind } from '../src/lib/art';

describe('generateArt', () => {
  const kinds: ArtKind[] = ['rozeta', 'dolina', 'arkady', 'promienie'];
  it('jest deterministyczny i zależy od seeda', () => {
    for (const k of kinds) {
      expect(generateArt(k, 7, 'zloto')).toBe(generateArt(k, 7, 'zloto'));
      expect(generateArt(k, 7, 'zloto')).not.toBe(generateArt(k, 8, 'zloto'));
      expect(generateArt(k, 7, 'zloto')).not.toContain('NaN');
      expect(generateArt(k, 7, 'zloto').length).toBeGreaterThan(200);
    }
  });
  it('PRNG zwraca liczby z [0,1)', () => {
    const r = mulberry32(1);
    for (let i = 0; i < 100; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
