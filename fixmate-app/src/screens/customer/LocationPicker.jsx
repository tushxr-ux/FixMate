import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Banner } from '@astryxdesign/core/Banner';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { MapPin, Crosshair, CheckCircle2, Search } from 'lucide-react';
import MapView, { customerIcon, makeProviderIcon } from '../../components/MapView';
import { reverseGeocode, searchAddress, getActiveMapCapabilities } from '../../services/mapApi';
import { getProviders, saveCustomerLocation } from '../../store';
import TopBar from '../../components/TopBar';
import Spinner from '../../components/Spinner';

const MUMBAI = { lat: 19.2085, lng: 72.8735 };

const POPULAR_KANDIVALI_AREAS = [
  { name: 'Thakur Village', desc: 'Evershine / D-Mart', lat: 19.2085, lng: 72.8735 },
  { name: 'Thakur Complex', desc: 'Near Highway', lat: 19.2055, lng: 72.8710 },
  { name: 'Mahavir Nagar', desc: 'Kandivali West', lat: 19.2065, lng: 72.8354 },
  { name: 'Akurli Road', desc: "Growel's 101", lat: 19.2038, lng: 72.8655 },
  { name: 'Charkop Sector 8', desc: 'Kandivali West', lat: 19.2165, lng: 72.8295 },
];

export default function LocationPicker() {
  const navigate = useNavigate();
  const location = useLocation();
  const { nextRoute, forwardState = {} } = location.state || {};

  const [pin, setPin] = useState(MUMBAI);
  const [address, setAddress] = useState('Detecting your location…');
  const [geoState, setGeoState] = useState('detecting');
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const mapRef = useRef(null);
  const mapCaps = getActiveMapCapabilities();

  const providers = getProviders({ available: true }).filter(p => p.lat && p.lng);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoState('denied');
      setAddress('Thakur Village, Kandivali East, Mumbai');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        const latlng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPin(latlng);
        setGeoState('granted');
        mapRef.current?.flyTo([latlng.lat, latlng.lng], 16);
        doReverseGeocode(latlng.lat, latlng.lng);
      },
      () => {
        setGeoState('denied');
        setAddress('Thakur Village, Kandivali East, Mumbai');
        setLoading(false);
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    const q = searchText.trim();
    if (q.length < 3) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      const hits = await searchAddress(q, pin);
      setSearchResults(hits);
      setSearching(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  async function doReverseGeocode(lat, lng) {
    setLoading(true);
    const result = await reverseGeocode(lat, lng);
    setAddress(result.address);
    setLoading(false);
  }

  const handleMapClick = useCallback(latlng => {
    setPin({ lat: latlng.lat, lng: latlng.lng });
    doReverseGeocode(latlng.lat, latlng.lng);
  }, []);

  function pickSearchResult(item) {
    const next = { lat: item.lat, lng: item.lng };
    setPin(next);
    setAddress([item.label, item.sublabel].filter(Boolean).join(', '));
    setSearchResults([]);
    setSearchText('');
    mapRef.current?.flyTo([item.lat, item.lng], 16);
  }

  function confirmLocation() {
    const loc = { lat: pin.lat, lng: pin.lng, address };
    saveCustomerLocation(loc);
    if (nextRoute) {
      navigate(nextRoute, { state: { forwardState, location: loc } });
    } else {
      navigate(-1);
    }
  }

  const markers = [
    {
      lat: pin.lat,
      lng: pin.lng,
      icon: customerIcon,
      popup: 'Your location',
      draggable: true,
      onDragEnd: latlng => {
        setPin({ lat: latlng.lat, lng: latlng.lng });
        doReverseGeocode(latlng.lat, latlng.lng);
      },
    },
    ...providers.map(p => ({
      lat: p.lat,
      lng: p.lng,
      icon: makeProviderIcon(false),
      popup: `<strong>${p.name}</strong><br>${p.rating}★ · ${p.totalJobs} jobs`,
    })),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar
        title="Set your location"
        back
        right={<Badge variant="neutral" label={mapCaps.geocoder} />}
      />

      {geoState === 'denied' && (
        <div style={{ padding: '12px 16px 0' }}>
          <Banner
            status="warning"
            title="Location permission unavailable"
            description="Search your area below, tap the map, or drag the blue pin."
          />
        </div>
      )}

      {/* Free-for-dev Address Search (Nominatim / Geoapify / LocationIQ) */}
      <div style={{ padding: '12px 16px 0', position: 'relative' }}>
        <TextInput
          label="Search street, building, or area"
          isLabelHidden
          placeholder="Search street, landmark, or area in Mumbai…"
          value={searchText}
          onChange={val => setSearchText(val)}
          startIcon={<Search size={16} />}
          hasClear
          isLoading={searching}
          width="100%"
        />

        {searchResults.length > 0 && (
          <div
            style={{
              position: 'absolute', left: 16, right: 16, top: 'calc(100% + 4px)', zIndex: 700,
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 12, boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            }}
          >
            <List hasDividers density="compact">
              {searchResults.map((res, i) => (
                <ListItem
                  key={i}
                  label={res.label}
                  description={res.sublabel || res.provider}
                  startContent={<MapPin size={15} color="var(--blue)" />}
                  onClick={() => pickSearchResult(res)}
                />
              ))}
            </List>
          </div>
        )}
      </div>

      {/* Quick Kandivali Neighborhoods */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 16px 2px', minWidth: 0 }}>
        {POPULAR_KANDIVALI_AREAS.map((a, idx) => {
          const active = Math.abs(pin.lat - a.lat) < 0.0005 && Math.abs(pin.lng - a.lng) < 0.0005;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                const latlng = { lat: a.lat, lng: a.lng };
                setPin(latlng);
                mapRef.current?.flyTo([a.lat, a.lng], 16);
                setAddress(`${a.name}, Kandivali, Mumbai`);
              }}
              style={{
                whiteSpace: 'nowrap',
                padding: '6px 12px',
                borderRadius: 9999,
                border: active ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                background: active ? 'var(--blue-light)' : 'var(--surface)',
                color: active ? 'var(--blue)' : 'var(--text-body)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <MapPin size={13} color="var(--blue)" />
              <span>{a.name}</span>
            </button>
          );
        })}
      </div>

      {/* Map */}
      <div className="map-area" style={{ margin: '10px 16px 0', flex: 1, minHeight: 'clamp(220px, 42dvh, 380px)', position: 'relative' }}>
        <MapView
          ref={mapRef}
          center={[pin.lat, pin.lng]}
          zoom={15}
          height="clamp(220px, 42dvh, 380px)"
          style={{ borderRadius: 'var(--r-lg)' }}
          markers={markers}
          onClick={handleMapClick}
          onReady={map => setTimeout(() => map.invalidateSize(), 100)}
        />

        {geoState !== 'denied' && (
          <div
            style={{
              position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
              background: 'rgba(15, 23, 42, 0.78)', color: '#fff', fontSize: 11.5, fontWeight: 600,
              padding: '5px 12px', borderRadius: 20, zIndex: 400, whiteSpace: 'nowrap',
            }}
          >
            Tap map or drag pin to adjust
          </div>
        )}

        <button
          type="button"
          className="my-location-btn"
          onClick={() => {
            navigator.geolocation?.getCurrentPosition(pos => {
              const latlng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
              setPin(latlng);
              mapRef.current?.flyTo([latlng.lat, latlng.lng], 17);
              doReverseGeocode(latlng.lat, latlng.lng);
            });
          }}
          title="Use my location"
          aria-label="Use my location"
          style={{ zIndex: 400 }}
        >
          <Crosshair size={18} />
        </button>
      </div>

      {/* Address strip + confirm */}
      <div style={{ padding: '16px', background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
          <MapPin size={18} color="var(--blue)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text type="supporting" size="xsm" weight="semibold" display="block" style={{ marginBottom: 2 }}>
              Selected location
            </Text>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {loading ? <Spinner size={16} /> : <span style={{ fontSize: 14, fontWeight: 600 }}>{address}</span>}
            </div>
          </div>
        </div>

        <Button
          label="Confirm this location"
          variant="primary"
          width="100%"
          isDisabled={loading}
          icon={<CheckCircle2 size={16} />}
          onClick={confirmLocation}
        />
      </div>
    </div>
  );
}
