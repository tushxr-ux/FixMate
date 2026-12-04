/* FixMate — Leaflet Map Component
   Uses free-for-dev tile & geocoding providers via src/services/mapApi.js.
   Uses crisp inline SVG DivIcons for all markers (zero emoji or asset issues). */
import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { getTileConfig, reverseGeocode } from '../services/mapApi';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export { reverseGeocode };

/* ── Custom DivIcons (SVG, zero emojis) ─────────────────── */
export const customerIcon = L.divIcon({
  className: '',
  html: `<div style="
    width:20px;height:20px;border-radius:50%;
    background:#1A56DB;
    border:3px solid #fff;
    box-shadow:0 0 0 3px rgba(26,86,219,0.28),0 2px 8px rgba(26,86,219,0.4);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  popupAnchor: [0, -12],
});

export function makeProviderIcon(isHighlighted = false) {
  const bg = isHighlighted ? '#D97706' : '#059669';
  return L.divIcon({
    className: '',
    html: `<div style="
      width:34px;height:34px;border-radius:50%;
      background:${bg};
      border:3px solid #fff;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 8px rgba(15,23,42,0.28);
    "><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -19],
  });
}

export function makeDistanceIcon(label) {
  return L.divIcon({
    className: '',
    html: `<div style="
      background:#fff;border:1.5px solid #1A56DB;border-radius:999px;
      padding:3px 10px;font-size:11.5px;font-weight:700;color:#1A56DB;
      font-variant-numeric:tabular-nums;display:inline-flex;align-items:center;gap:4px;
      white-space:nowrap;box-shadow:0 2px 8px rgba(15,23,42,0.16);
    "><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1A56DB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>${label}</div>`,
    iconSize: [86, 26],
    iconAnchor: [43, 13],
  });
}

export function makeEtaIcon(etaMin) {
  return L.divIcon({
    className: '',
    html: `<div style="
      background:#0F172A;border:1.5px solid #fff;border-radius:999px;
      padding:3px 10px;font-size:11.5px;font-weight:700;color:#fff;
      font-variant-numeric:tabular-nums;
      white-space:nowrap;box-shadow:0 2px 8px rgba(15,23,42,0.22);
    ">${etaMin} min</div>`,
    iconSize: [70, 26],
    iconAnchor: [35, 34],
  });
}

const MapView = forwardRef(function MapView(
  {
    center = [19.2085, 72.8735],
    zoom = 15,
    height = '260px',
    style = {},
    markers = [],
    onClick,
    onReady,
    circles = [],
    polyline,
    className = '',
  },
  ref
) {
  const divRef = useRef(null);
  const mapRef = useRef(null);

  useImperativeHandle(ref, () => ({
    getMap: () => mapRef.current,
    setView: (latlng, z) => mapRef.current?.setView(latlng, z),
    flyTo: (latlng, z) => mapRef.current?.flyTo(latlng, z ?? zoom),
  }));

  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!divRef.current) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, { rootMargin: '120px' });
    observer.observe(divRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !divRef.current || mapRef.current) return;

    const map = L.map(divRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    const tile = getTileConfig();
    L.tileLayer(tile.url, {
      attribution: tile.attribution,
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    onReady?.(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [inView]);

  const markerRefs = useRef({});
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markerRefs.current).forEach(m => m.remove());
    markerRefs.current = {};

    markers.forEach((m, i) => {
      const key = `m${i}`;
      const lm = L.marker([m.lat, m.lng], {
        icon: m.icon || new L.Icon.Default(),
        draggable: m.draggable || false,
      }).addTo(map);

      if (m.popup) lm.bindPopup(m.popup);
      if (m.draggable && m.onDragEnd) {
        lm.on('dragend', e => m.onDragEnd(e.target.getLatLng()));
      }
      markerRefs.current[key] = lm;
    });
  }, [markers]);

  const circleRefs = useRef([]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    circleRefs.current.forEach(c => c.remove());
    circleRefs.current = circles.map(c =>
      L.circle([c.lat, c.lng], {
        radius: c.radius,
        color: c.color || '#1A56DB',
        fill: true,
        fillOpacity: 0.06,
        weight: 1.5,
      }).addTo(map)
    );
  }, [circles]);

  const polyRef = useRef(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    polyRef.current?.remove();
    if (polyline?.length > 1) {
      polyRef.current = L.polyline(polyline, {
        color: '#1A56DB',
        weight: 3.5,
        dashArray: polyline.length > 2 ? undefined : '6 6',
        opacity: 0.78,
      }).addTo(map);
    }
  }, [polyline]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onClick) return;
    const handler = e => onClick(e.latlng);
    map.on('click', handler);
    return () => map.off('click', handler);
  }, [onClick]);

  return (
    <div
      ref={divRef}
      className={className}
      style={{ height, width: '100%', borderRadius: 'var(--r-lg, 16px)', overflow: 'hidden', ...style }}
    />
  );
});

export default MapView;
