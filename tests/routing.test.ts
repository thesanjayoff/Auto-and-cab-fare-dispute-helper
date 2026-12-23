import { describe, expect, it } from 'vitest';
import { LOCAL_PLACES } from '../src/routing/places';
import { searchPlaces, transliterateTamil } from '../src/routing/transliteration';
import { computeOfflineRoutes, haversineKm } from '../src/routing/routeService';

describe('Place search & Tamil transliteration', () => {
  it('transliterates Tamil place names cleanly', () => {
    expect(transliterateTamil('தி.நகர்')).toContain('th');
    expect(transliterateTamil('சென்ட்ரல்').length).toBeGreaterThan(3);
  });

  it('finds Chennai landmarks in English, Tamil script, and transliteration', () => {
    expect(searchPlaces(LOCAL_PLACES, 'central')[0].id).toBe('mas');
    expect(searchPlaces(LOCAL_PLACES, 'சென்ட்ரல்')[0].id).toBe('mas');
    expect(searchPlaces(LOCAL_PLACES, 'ezhumbur')[0].id).toBe('ms');
    expect(searchPlaces(LOCAL_PLACES, 'கிண்டி')[0].id).toBe('guindy');
    expect(searchPlaces(LOCAL_PLACES, 'omr').length).toBeGreaterThanOrEqual(2);
  });
});

describe('Offline corridor routing', () => {
  it('computes sensible Chennai Central -> Airport distance and 3 route options', () => {
    const central = LOCAL_PLACES.find((p) => p.id === 'mas')!;
    const airport = LOCAL_PLACES.find((p) => p.id === 'maa')!;
    const airKm = haversineKm(central, airport);
    expect(airKm).toBeGreaterThan(12);
    expect(airKm).toBeLessThan(18);

    const routes = computeOfflineRoutes(central, airport);
    expect(routes).toHaveLength(3);
    expect(routes[1].distanceKm).toBeLessThan(routes[0].distanceKm);
    expect(routes[0].distanceKm).toBeLessThan(routes[2].distanceKm);
    expect(routes[0].attribution).toContain('OpenStreetMap');
  });
});
