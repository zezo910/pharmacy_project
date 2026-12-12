import { distanceKm } from './geo.js';

describe('distanceKm', () => {
  const zayed = { latitude: 30.0444, longitude: 30.9763 };
  const dokki = { latitude: 30.0385, longitude: 31.2123 };

  it('is 0 for the same point', () => {
    expect(distanceKm(zayed, zayed)).toBe(0);
  });

  it('matches the known distance Sheikh Zayed → Dokki (~22.7 km)', () => {
    expect(distanceKm(zayed, dokki)).toBeCloseTo(22.7, 0);
  });

  it('is the same in both directions', () => {
    expect(distanceKm(zayed, dokki)).toBe(distanceKm(dokki, zayed));
  });

  it('works across the equator and the 0° meridian', () => {
    // 1 degree of latitude ≈ 111.19 km everywhere
    expect(distanceKm({ latitude: -0.5, longitude: 0 }, { latitude: 0.5, longitude: 0 })).toBeCloseTo(111.19, 1);
  });
});
