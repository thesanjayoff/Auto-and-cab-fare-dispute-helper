import type { RouteOption } from '../routing/routeService';

interface RoutePreviewSvgProps {
  routes: RouteOption[];
  selectedId: string;
  pickupLabel: string;
  dropoffLabel: string;
}

export function RoutePreviewSvg({
  routes,
  selectedId,
  pickupLabel,
  dropoffLabel,
}: RoutePreviewSvgProps) {
  const allCoords = routes.flatMap((r) => r.coordinates);
  if (allCoords.length < 2) return null;

  const lats = allCoords.map((c) => c.lat);
  const lngs = allCoords.map((c) => c.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const pad = 28;
  const w = 360;
  const h = 150;
  const spanLat = Math.max(0.005, maxLat - minLat);
  const spanLng = Math.max(0.005, maxLng - minLng);

  const project = (lat: number, lng: number) => ({
    x: pad + ((lng - minLng) / spanLng) * (w - pad * 2),
    y: h - pad - ((lat - minLat) / spanLat) * (h - pad * 2),
  });

  const selectedRoute = routes.find((r) => r.id === selectedId) ?? routes[0];
  const start = project(selectedRoute.coordinates[0].lat, selectedRoute.coordinates[0].lng);
  const end = project(
    selectedRoute.coordinates[selectedRoute.coordinates.length - 1].lat,
    selectedRoute.coordinates[selectedRoute.coordinates.length - 1].lng
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[#eef3f1]">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-36 w-full"
        role="img"
        aria-label={`Route corridor schematic from ${pickupLabel} to ${dropoffLabel}`}
      >
        {/* Subtle grid */}
        {[35, 75, 115].map((y) => (
          <line key={y} x1="0" y1={y} x2={w} y2={y} stroke="#d5e0dd" strokeWidth="1" />
        ))}
        {[90, 180, 270].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2={h} stroke="#d5e0dd" strokeWidth="1" />
        ))}

        {/* Unselected routes */}
        {routes
          .filter((r) => r.id !== selectedId)
          .map((r) => {
            const pts = r.coordinates.map((c) => {
              const p = project(c.lat, c.lng);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            });
            return (
              <polyline
                key={r.id}
                points={pts.join(' ')}
                fill="none"
                stroke="#8aa0a8"
                strokeWidth="3"
                strokeDasharray="6 5"
                strokeLinecap="round"
              />
            );
          })}

        {/* Selected route */}
        <polyline
          points={selectedRoute.coordinates
            .map((c) => {
              const p = project(c.lat, c.lng);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ')}
          fill="none"
          stroke="#0f4c5c"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Pickup & Dropoff markers */}
        <circle cx={start.x} cy={start.y} r="7" fill="#1b6b45" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx={end.x} cy={end.y} r="7" fill="#b36b00" stroke="#ffffff" strokeWidth="2.5" />
      </svg>
      <div className="flex items-center justify-between bg-[var(--surface)] px-3 py-1.5 text-[11px] text-[var(--ink-muted)]">
        <span className="truncate font-medium">
          ● {pickupLabel} → ● {dropoffLabel}
        </span>
        <span className="ml-2 shrink-0">{selectedRoute.attribution}</span>
      </div>
    </div>
  );
}
