/* FixMate Map & Geocoding Service (free-for-dev providers)
   - Zero-key defaults: OpenStreetMap tiles, Nominatim search/reverse, BigDataCloud fallback.
   - Optional .env free-tier upgrades: Geoapify, LocationIQ, Stadia Maps, GraphHopper.
   ────────────────────────────────────────────────────────────────────────────── */

const GEOAPIFY_KEY = import.meta.env.VITE_GEOAPIFY_API_KEY?.trim() || '';
const LOCATIONIQ_KEY = import.meta.env.VITE_LOCATIONIQ_API_KEY?.trim() || '';
const STADIA_KEY = import.meta.env.VITE_STADIA_API_KEY?.trim() || '';
const GRAPHHOPPER_KEY = import.meta.env.VITE_GRAPHHOPPER_API_KEY?.trim() || '';
const CUSTOM_TILE_URL = import.meta.env.VITE_MAP_TILE_URL?.trim() || '';

export function getTileConfig() {
  if (CUSTOM_TILE_URL) {
    return {
      url: CUSTOM_TILE_URL,
      attribution: '&copy; OpenStreetMap contributors',
      provider: 'Custom Tile Provider',
    };
  }
  if (GEOAPIFY_KEY) {
    return {
      url: `https://maps.geoapify.com/v1/tile/positron/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(GEOAPIFY_KEY)}`,
      attribution: 'Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a> | &copy; OpenStreetMap',
      provider: 'Geoapify',
    };
  }
  if (STADIA_KEY) {
    return {
      url: `https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(STADIA_KEY)}`,
      attribution: '&copy; <a href="https://stadiamaps.com/" target="_blank" rel="noopener">Stadia Maps</a> &copy; OpenStreetMap',
      provider: 'Stadia Maps',
    };
  }
  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    provider: 'OpenStreetMap',
  };
}

export function getActiveMapCapabilities() {
  return {
    tiles: getTileConfig().provider,
    geocoder: GEOAPIFY_KEY ? 'Geoapify' : LOCATIONIQ_KEY ? 'LocationIQ' : 'Nominatim (OSM)',
    routing: GEOAPIFY_KEY ? 'Geoapify Routing' : GRAPHHOPPER_KEY ? 'GraphHopper' : LOCATIONIQ_KEY ? 'LocationIQ Directions' : 'Straight-line (set free API key for road routing)',
  };
}

function formatAddressParts(a = {}, fallback) {
  const parts = [
    a.road || a.street || a.neighbourhood || a.suburb,
    a.suburb || a.city_district || a.district,
    a.city || a.town || a.state_district,
  ].filter(Boolean);
  return [...new Set(parts)].join(', ') || fallback;
}

export async function reverseGeocode(lat, lng) {
  const coordFallback = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

  if (GEOAPIFY_KEY) {
    try {
      const r = await fetch(
        `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&apiKey=${encodeURIComponent(GEOAPIFY_KEY)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (r.ok) {
        const d = await r.json();
        const f = d.features?.[0]?.properties;
        if (f) {
          return {
            address: f.formatted || [f.address_line1, f.address_line2].filter(Boolean).join(', ') || coordFallback,
            lat,
            lng,
            provider: 'Geoapify',
          };
        }
      }
    } catch { /* fall through */ }
  }

  if (LOCATIONIQ_KEY) {
    try {
      const r = await fetch(
        `https://us1.locationiq.com/v1/reverse?key=${encodeURIComponent(LOCATIONIQ_KEY)}&lat=${lat}&lon=${lng}&format=json`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (r.ok) {
        const d = await r.json();
        return { address: formatAddressParts(d.address, d.display_name || coordFallback), lat, lng, provider: 'LocationIQ' };
      }
    } catch { /* fall through */ }
  }

  // Zero-key free-for-dev primary: OpenStreetMap Nominatim
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { 'Accept-Language': 'en' }, signal: AbortSignal.timeout(6000) }
    );
    if (r.ok) {
      const d = await r.json();
      return {
        address: formatAddressParts(d.address, d.display_name || coordFallback),
        lat,
        lng,
        provider: 'Nominatim',
      };
    }
  } catch { /* fall through */ }

  // Zero-key free-for-dev fallback: BigDataCloud client reverse geocode
  try {
    const r = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (r.ok) {
      const d = await r.json();
      const label = [d.locality, d.city, d.principalSubdivision].filter(Boolean).join(', ');
      if (label) return { address: label, lat, lng, provider: 'BigDataCloud' };
    }
  } catch { /* fall through */ }

  return { address: coordFallback, lat, lng, provider: 'Coordinates' };
}

export async function searchAddress(query, biasCenter = { lat: 19.2085, lng: 72.8735 }) {
  const q = query.trim();
  if (q.length < 2) return [];

  if (GEOAPIFY_KEY) {
    try {
      const r = await fetch(
        `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(q)}&limit=5&bias=proximity:${biasCenter.lng},${biasCenter.lat}&apiKey=${encodeURIComponent(GEOAPIFY_KEY)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (r.ok) {
        const d = await r.json();
        return (d.features || []).map(f => ({
          label: f.properties.address_line1 || f.properties.formatted,
          sublabel: f.properties.address_line2 || f.properties.city || '',
          lat: f.properties.lat,
          lng: f.properties.lon,
          provider: 'Geoapify',
        }));
      }
    } catch { /* fall through */ }
  }

  if (LOCATIONIQ_KEY) {
    try {
      const r = await fetch(
        `https://us1.locationiq.com/v1/search?key=${encodeURIComponent(LOCATIONIQ_KEY)}&q=${encodeURIComponent(q)}&format=json&limit=5`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (r.ok) {
        const list = await r.json();
        return (list || []).map(item => ({
          label: item.display_name.split(',')[0],
          sublabel: item.display_name.split(',').slice(1, 3).join(',').trim(),
          lat: Number(item.lat),
          lng: Number(item.lon),
          provider: 'LocationIQ',
        }));
      }
    } catch { /* fall through */ }
  }

  // Zero-key free-for-dev: OpenStreetMap Nominatim forward search
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&addressdetails=1&limit=5&countrycodes=in`,
      { headers: { 'Accept-Language': 'en' }, signal: AbortSignal.timeout(6000) }
    );
    if (r.ok) {
      const list = await r.json();
      return (list || []).map(item => {
        const parts = item.display_name.split(',');
        return {
          label: parts[0]?.trim() || q,
          sublabel: parts.slice(1, 3).map(s => s.trim()).join(', '),
          lat: Number(item.lat),
          lng: Number(item.lon),
          provider: 'Nominatim',
        };
      });
    }
  } catch { /* return empty */ }

  return [];
}

export async function fetchRoadRoute(from, to) {
  if (!from || !to) return null;

  if (GEOAPIFY_KEY) {
    try {
      const r = await fetch(
        `https://api.geoapify.com/v1/routing?waypoints=${from[0]},${from[1]}|${to[0]},${to[1]}&mode=drive&apiKey=${encodeURIComponent(GEOAPIFY_KEY)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (r.ok) {
        const d = await r.json();
        const feat = d.features?.[0];
        const raw = feat?.geometry?.coordinates?.[0];
        if (raw?.length > 1) {
          return {
            coords: raw.map(([lng, lat]) => [lat, lng]),
            distanceKm: (feat.properties.distance || 0) / 1000,
            durationMin: Math.max(1, Math.round((feat.properties.time || 0) / 60)),
            isRoadRoute: true,
            provider: 'Geoapify',
          };
        }
      }
    } catch { /* fall through */ }
  }

  if (GRAPHHOPPER_KEY) {
    try {
      const r = await fetch(
        `https://graphhopper.com/api/1/route?point=${from[0]},${from[1]}&point=${to[0]},${to[1]}&vehicle=car&points_encoded=false&key=${encodeURIComponent(GRAPHHOPPER_KEY)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (r.ok) {
        const d = await r.json();
        const p = d.paths?.[0];
        const raw = p?.points?.coordinates;
        if (raw?.length > 1) {
          return {
            coords: raw.map(([lng, lat]) => [lat, lng]),
            distanceKm: (p.distance || 0) / 1000,
            durationMin: Math.max(1, Math.round((p.time || 0) / 60000)),
            isRoadRoute: true,
            provider: 'GraphHopper',
          };
        }
      }
    } catch { /* fall through */ }
  }

  return {
    coords: [from, to],
    isRoadRoute: false,
    provider: 'Straight-line',
  };
}
