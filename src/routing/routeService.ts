import { APP_CONFIG } from '../config/appConfig';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteOption {
  id: string;
  labelKey: 'estimate.routeFastest' | 'estimate.routeShortest' | 'estimate.routeAlt';
  distanceKm: number;
  durationMin: number;
  /** Fractional uncertainty margin (e.g., 0.14 = ±14%). */
  uncertaintyPct: number;
  method: 'osrm' | 'valhalla' | 'offline_corridor_estimate';
  coordinates: LatLng[];
  attribution: string;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function interpolateLine(a: LatLng, b: LatLng, curvature: number): LatLng[] {
  const midLat = (a.lat + b.lat) / 2;
  const midLng = (a.lng + b.lng) / 2;
  const dLat = b.lat - a.lat;
  const dLng = b.lng - a.lng;
  const ctrlLat = midLat - dLng * curvature;
  const ctrlLng = midLng + dLat * curvature;

  const pts: LatLng[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    pts.push({
      lat: inv * inv * a.lat + 2 * inv * t * ctrlLat + t * t * b.lat,
      lng: inv * inv * a.lng + 2 * inv * t * ctrlLng + t * t * b.lng,
    });
  }
  return pts;
}

export function computeOfflineRoutes(origin: LatLng, destination: LatLng): RouteOption[] {
  const airKm = haversineKm(origin, destination);
  // Typical Chennai road-to-air circuity factor: ~1.28 shortest, ~1.38 fastest/arterial, ~1.48 alternate
  const shortestKm = Math.max(0.5, Number((airKm * 1.28).toFixed(2)));
  const fastestKm = Math.max(0.5, Number((airKm * 1.38).toFixed(2)));
  const altKm = Math.max(0.5, Number((airKm * 1.50).toFixed(2)));

  // Typical urban speeds in km/h (conservative Chennai traffic)
  const fastestMin = Math.max(4, Math.round((fastestKm / 24) * 60));
  const shortestMin = Math.max(4, Math.round((shortestKm / 19) * 60));
  const altMin = Math.max(5, Math.round((altKm / 22) * 60));

  return [
    {
      id: 'offline-fastest',
      labelKey: 'estimate.routeFastest',
      distanceKm: fastestKm,
      durationMin: fastestMin,
      uncertaintyPct: 0.14,
      method: 'offline_corridor_estimate',
      coordinates: interpolateLine(origin, destination, 0.08),
      attribution: 'Offline corridor estimate · © OpenStreetMap contributors (ODbL)',
    },
    {
      id: 'offline-shortest',
      labelKey: 'estimate.routeShortest',
      distanceKm: shortestKm,
      durationMin: shortestMin,
      uncertaintyPct: 0.12,
      method: 'offline_corridor_estimate',
      coordinates: interpolateLine(origin, destination, -0.04),
      attribution: 'Offline corridor estimate · © OpenStreetMap contributors (ODbL)',
    },
    {
      id: 'offline-alt',
      labelKey: 'estimate.routeAlt',
      distanceKm: altKm,
      durationMin: altMin,
      uncertaintyPct: 0.15,
      method: 'offline_corridor_estimate',
      coordinates: interpolateLine(origin, destination, -0.16),
      attribution: 'Offline corridor estimate · © OpenStreetMap contributors (ODbL)',
    },
  ];
}

export async function estimateRoutes(origin: LatLng, destination: LatLng): Promise<RouteOption[]> {
  if (
    APP_CONFIG.routing.provider === 'osrm' &&
    APP_CONFIG.routing.baseUrl.trim().length > 0
  ) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), APP_CONFIG.routing.timeoutMs);
      const url = `${APP_CONFIG.routing.baseUrl.replace(/\/$/, '')}/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?alternatives=true&overview=full&geometries=geojson`;
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const data = (await resp.json()) as {
          routes?: Array<{
            distance: number;
            duration: number;
            geometry?: { coordinates?: [number, number][] };
          }>;
        };
        if (data.routes && data.routes.length > 0) {
          return data.routes.slice(0, 3).map((r, idx) => ({
            id: `osrm-${idx}`,
            labelKey:
              idx === 0
                ? 'estimate.routeFastest'
                : idx === 1
                  ? 'estimate.routeShortest'
                  : 'estimate.routeAlt',
            distanceKm: Number((r.distance / 1000).toFixed(2)),
            durationMin: Math.max(1, Math.round(r.duration / 60)),
            uncertaintyPct: 0.08,
            method: 'osrm',
            coordinates:
              r.geometry?.coordinates?.map(([lng, lat]) => ({ lat, lng })) ?? [origin, destination],
            attribution: 'Self-hosted OSRM · © OpenStreetMap contributors (ODbL)',
          }));
        }
      }
    } catch {
      // Fall through cleanly to offline corridor estimate
    }
  }

  return computeOfflineRoutes(origin, destination);
}
