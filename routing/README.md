# Self-Hostable Tamil Nadu Routing Backend

The app works **completely offline on first run** using a curated local place index and Chennai road-factor corridor estimator. When you want road-network shortest/fastest/alternative routing across Tamil Nadu, run this self-hosted Docker stack.

## Attribution & Licence
- Map data: **© OpenStreetMap contributors**, licensed under the **Open Database License (ODbL)**.
- Extract source: Geofabrik Southern India / India extracts (clip to Tamil Nadu bounding box or use the Tamil Nadu extract).
- Routing engine: OSRM (BSD-2-Clause) or Valhalla (MIT).

## Setup Steps (OSRM)
```bash
mkdir -p routing/data
# Download India/Southern-zone extract (ODbL) and clip with osmium to Tamil Nadu if desired
curl -L -o routing/data/tamil-nadu-latest.osm.pbf https://download.geofabrik.de/asia/india/southern-zone-latest.osm.pbf

docker run -t -v "$(pwd)/routing/data:/data" ghcr.io/project-osrm/osrm-backend:v5.27.1 osrm-extract -p /opt/car.lua /data/tamil-nadu-latest.osm.pbf
docker run -t -v "$(pwd)/routing/data:/data" ghcr.io/project-osrm/osrm-backend:v5.27.1 osrm-partition /data/tamil-nadu-latest.osrm
docker run -t -v "$(pwd)/routing/data:/data" ghcr.io/project-osrm/osrm-backend:v5.27.1 osrm-customize /data/tamil-nadu-latest.osrm

cd routing && docker compose up -d
```

Then set in `.env`:
```env
VITE_ROUTING_PROVIDER=osrm
VITE_ROUTING_BASE_URL=http://localhost:8080
```

## Privacy & Rate Limiting
- No user IP or coordinates are forwarded to any third-party ad/analytics server.
- Only `/route/*` and `/nearest/*` are exposed. Put an IP rate limiter (e.g., 20 req/min/IP) in front for public hosting.
