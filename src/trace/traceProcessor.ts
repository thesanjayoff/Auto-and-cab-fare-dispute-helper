import { haversineKm, type LatLng } from '../routing/routeService';

export interface GpsPoint extends LatLng {
  timestampMs: number;
  accuracyM: number;
}

export interface TraceSummary {
  rawPointCount: number;
  keptPointCount: number;
  drivenDistanceKm: number;
  durationMin: number;
  waitingMinutes: number;
  stopCount: number;
  driftWarnings: number;
  matchedCoordinates: LatLng[];
}

/**
 * Low-power GPS trace processor with basic outlier rejection, smoothing
 * (lightweight road-corridor map matching), and stop/waiting detection.
 * Honest about GPS drift near flyovers and dense urban canyons.
 */
export function processGpsTrace(points: GpsPoint[], maxAccuracyM = 60): TraceSummary {
  if (points.length === 0) {
    return {
      rawPointCount: 0,
      keptPointCount: 0,
      drivenDistanceKm: 0,
      durationMin: 0,
      waitingMinutes: 0,
      stopCount: 0,
      driftWarnings: 0,
      matchedCoordinates: [],
    };
  }

  const sorted = [...points].sort((a, b) => a.timestampMs - b.timestampMs);
  const kept: GpsPoint[] = [];
  let driftWarnings = 0;

  for (const pt of sorted) {
    if (pt.accuracyM > maxAccuracyM) {
      driftWarnings++;
      continue;
    }
    if (kept.length > 0) {
      const prev = kept[kept.length - 1];
      const dtSec = Math.max(0.5, (pt.timestampMs - prev.timestampMs) / 1000);
      const jumpKm = haversineKm(prev, pt);
      const speedKmh = (jumpKm / dtSec) * 3600;
      // Reject physically implausible jumps (> 110 km/h in city trace)
      if (speedKmh > 110 && jumpKm > 0.15) {
        driftWarnings++;
        continue;
      }
    }
    kept.push(pt);
  }

  if (kept.length < 2) {
    return {
      rawPointCount: points.length,
      keptPointCount: kept.length,
      drivenDistanceKm: 0,
      durationMin: 0,
      waitingMinutes: 0,
      stopCount: 0,
      driftWarnings,
      matchedCoordinates: kept.map(({ lat, lng }) => ({ lat, lng })),
    };
  }

  // 3-point moving average smoothing to dampen minor GPS jitter (lightweight map match proxy)
  const smoothed: LatLng[] = kept.map((p, i) => {
    if (i === 0 || i === kept.length - 1) return { lat: p.lat, lng: p.lng };
    return {
      lat: (kept[i - 1].lat + p.lat + kept[i + 1].lat) / 3,
      lng: (kept[i - 1].lng + p.lng + kept[i + 1].lng) / 3,
    };
  });

  let distKm = 0;
  let waitingSec = 0;
  let stopCount = 0;
  let inStop = false;

  for (let i = 1; i < kept.length; i++) {
    const dtSec = Math.max(0, (kept[i].timestampMs - kept[i - 1].timestampMs) / 1000);
    const segKm = haversineKm(smoothed[i - 1], smoothed[i]);
    const rawSegKm = haversineKm(kept[i - 1], kept[i]);
    const rawSpeedKmh = dtSec > 0 ? (rawSegKm / dtSec) * 3600 : 0;

    // Ignore micro-jitter (< 10 m) while counting stationary waiting time from raw kept points
    if (segKm >= 0.01) {
      distKm += segKm;
    }
    if (rawSpeedKmh < 3.5 && dtSec > 0) {
      waitingSec += dtSec;
      if (!inStop && dtSec >= 15) {
        stopCount++;
        inStop = true;
      }
    } else {
      inStop = false;
    }
  }

  const totalSec = (kept[kept.length - 1].timestampMs - kept[0].timestampMs) / 1000;

  return {
    rawPointCount: points.length,
    keptPointCount: kept.length,
    drivenDistanceKm: Number(distKm.toFixed(2)),
    durationMin: Number((totalSec / 60).toFixed(1)),
    waitingMinutes: Number((waitingSec / 60).toFixed(1)),
    stopCount,
    driftWarnings,
    matchedCoordinates: smoothed,
  };
}

/** Fictional demo trace: Egmore -> Marina corridor with one brief signal stop. */
export function buildDemoTrace(): GpsPoint[] {
  const baseTime = Date.UTC(2026, 11, 23, 5, 0, 0);
  const path: Array<[number, number, number, number]> = [
    [13.0732, 80.2609, 0, 12],
    [13.0710, 80.2640, 60, 15],
    [13.0680, 80.2675, 130, 18],
    [13.0679, 80.2676, 220, 14], // brief signal stop
    [13.0650, 80.2712, 300, 16],
    [13.0600, 80.2755, 380, 15],
    [13.0550, 80.2792, 460, 14],
    [13.0545, 80.2950, 470, 95], // noisy outlier filtered out
    [13.0499, 80.2824, 540, 12],
  ];
  return path.map(([lat, lng, sec, acc]) => ({
    lat,
    lng,
    timestampMs: baseTime + sec * 1000,
    accuracyM: acc,
  }));
}
