import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Phone, Receipt, Check } from 'lucide-react';
import { getJob, getProvider, getProviderPhone, ensureVisitOtp } from '../../store';
import { customerIcon, makeProviderIcon, makeEtaIcon, makeDistanceIcon } from '../../components/MapView';
import { getTileConfig, fetchRoadRoute } from '../../services/mapApi';
import TopBar from '../../components/TopBar';
import ProviderCard from '../../components/ProviderCard';
import VisitOtpCard from '../../components/VisitOtpCard';
import FlagProviderBox from '../../components/FlagProviderBox';

function interpolatePath(points, t) {
  if (!points || points.length < 2) return points?.[0] || [19.2085, 72.8735];
  const segCount = points.length - 1;
  const scaled = Math.min(Math.max(t, 0), 1) * segCount;
  const idx = Math.min(Math.floor(scaled), segCount - 1);
  const localT = scaled - idx;
  const [lat1, lng1] = points[idx];
  const [lat2, lng2] = points[idx + 1];
  return [lat1 + (lat2 - lat1) * localT, lng1 + (lng2 - lng1) * localT];
}

export default function Tracking() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(() => ensureVisitOtp(getJob(jobId)));
  const provider = job ? getProvider(job.providerId) : null;

  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const provMarker = useRef(null);
  const etaMarker = useRef(null);
  const distMarker = useRef(null);
  const polylineRef = useRef(null);
  const intervalRef = useRef(null);

  const [eta, setEta] = useState(6);
  const [arrived, setArrived] = useState(false);

  // Sync live updates (e.g. provider verifies OTP or uploads diagnosis in another tab)
  useEffect(() => {
    const syncJob = () => {
      const fresh = ensureVisitOtp(getJob(jobId));
      if (fresh) setJob(fresh);
    };
    const timer = setInterval(syncJob, 1500);
    window.addEventListener('storage', syncJob);
    window.addEventListener('focus', syncJob);
    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', syncJob);
      window.removeEventListener('focus', syncJob);
    };
  }, [jobId]);

  const [customerLatLng, setCustomerLatLng] = useState(() =>
    job?.location?.lat ? [job.location.lat, job.location.lng] : [19.2085, 72.8735]
  );

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => setCustomerLatLng([pos.coords.latitude, pos.coords.longitude]),
      () => { },
      { timeout: 6000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;
    let cancelled = false;

    const provStart = provider?.lat
      ? [provider.lat, provider.lng]
      : [customerLatLng[0] - 0.004, customerLatLng[1] - 0.006];

    const map = L.map(mapDivRef.current, {
      center: customerLatLng,
      zoom: 14,
      zoomControl: true,
    });

    const tile = getTileConfig();
    L.tileLayer(tile.url, {
      attribution: tile.attribution,
      maxZoom: 19,
    }).addTo(map);

    L.marker(customerLatLng, { icon: customerIcon })
      .addTo(map)
      .bindPopup('<strong>Your location</strong>');

    let routeCoords = [provStart, customerLatLng];
    const poly = L.polyline(routeCoords, {
      color: '#1A56DB',
      weight: 3.5,
      dashArray: '8 8',
      opacity: 0.72,
    }).addTo(map);
    polylineRef.current = poly;

    if (provider?.distKm) {
      const mid = [(provStart[0] + customerLatLng[0]) / 2, (provStart[1] + customerLatLng[1]) / 2];
      distMarker.current = L.marker(mid, {
        icon: makeDistanceIcon(`${provider.distKm.toFixed(1)} km`),
        interactive: false,
        keyboard: false,
      }).addTo(map);
    }

    map.fitBounds(poly.getBounds(), { padding: [40, 40] });

    const pMarker = L.marker(provStart, { icon: makeProviderIcon(true) })
      .addTo(map)
      .bindPopup(`<strong>${provider?.name || 'Provider'}</strong><br>On the way`);
    provMarker.current = pMarker;

    const eMarker = L.marker(provStart, { icon: makeEtaIcon(6), zIndexOffset: 1000 }).addTo(map);
    etaMarker.current = eMarker;
    mapRef.current = map;

    // Optional free-for-dev road routing upgrade (Geoapify / GraphHopper if key set)
    fetchRoadRoute(provStart, customerLatLng).then(res => {
      if (cancelled || !res?.isRoadRoute || !res.coords?.length) return;
      routeCoords = res.coords;
      poly.setLatLngs(routeCoords);
      poly.setStyle({ dashArray: undefined, opacity: 0.85 });
      if (res.durationMin) setEta(res.durationMin);
      if (distMarker.current && res.distanceKm) {
        const midPt = routeCoords[Math.floor(routeCoords.length / 2)];
        distMarker.current.setLatLng(midPt);
        distMarker.current.setIcon(makeDistanceIcon(`${res.distanceKm.toFixed(1)} km`));
      }
      map.fitBounds(poly.getBounds(), { padding: [40, 40] });
    });

    const STEPS = 60;
    let step = 0;

    intervalRef.current = setInterval(() => {
      step++;
      const t = Math.min(step / STEPS, 1);
      const pos = interpolatePath(routeCoords, t);

      pMarker.setLatLng(pos);
      eMarker.setLatLng(pos);

      const remainingEta = Math.max(0, Math.round(6 * (1 - t)));
      setEta(remainingEta);
      eMarker.setIcon(makeEtaIcon(remainingEta));

      if (t >= 1) {
        clearInterval(intervalRef.current);
        setArrived(true);
        eMarker.remove();
        pMarker.bindPopup(`<strong>${provider?.name || 'Provider'}</strong><br>Arrived`).openPopup();
      }
    }, 100);

    return () => {
      cancelled = true;
      clearInterval(intervalRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, [customerLatLng, provider?.lat, provider?.lng, provider?.name]);

  if (!job) {
    navigate('/home');
    return null;
  }

  const providerPhone = getProviderPhone(provider);
  const telHref = providerPhone ? `tel:${providerPhone.replace(/[^+\d]/g, '')}` : null;
  const otpVerified = !!job.otpVerified || !job.otp;
  const hasProviderDiagnosis = otpVerified && (!!job.diagnosis || ['diagnosing', 'quote_sent', 'in_progress', 'completed'].includes(job.status));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title="Provider on the way" back={false} />

      <div className="body screen-enter" style={{ padding: 0 }}>
        <div ref={mapDivRef} style={{ height: 300, width: '100%', position: 'relative' }} />

        <div style={{ padding: 16 }}>
          {job.reassigned && (
            <div style={{ marginBottom: 12 }}>
              <Banner
                status="warning"
                title="Priority Admin Reassignment · Within 24 hrs"
                description={`FixMate reassigned this ticket to ${provider?.name || 'a replacement specialist'} for immediate priority service.`}
              />
            </div>
          )}

          <ProviderCard provider={provider} compact />

          <VisitOtpCard job={job} />

          <div style={{ marginBottom: 16 }}>
            {hasProviderDiagnosis ? (
              <Banner
                status="success"
                title="OTP verified & diagnosis uploaded"
                description="Your provider has completed inspection findings. Review the transparent quote below."
              />
            ) : arrived ? (
              <Banner
                status="warning"
                title={`${provider?.name?.split(' ')[0] || 'Provider'} has arrived`}
                description="Share your Visit OTP above. Provider diagnosis stays hidden until the provider verifies your OTP and uploads findings."
              />
            ) : (
              <Banner
                status="info"
                title={`${provider?.name?.split(' ')[0] || 'Provider'} is on the way`}
                description={`Estimated arrival in ${eta} min. Diagnosis unlocks only after provider verifies your arrival OTP.`}
              />
            )}
          </div>

          <div className="job-steps" style={{ marginBottom: 18 }}>
            {[
              { label: 'Booked', done: true },
              { label: 'Matched', done: true },
              { label: 'En route', done: arrived || otpVerified, active: !arrived && !otpVerified },
              { label: 'OTP Check', done: otpVerified, active: arrived && !otpVerified },
              { label: 'Diagnose', done: hasProviderDiagnosis, active: otpVerified && !hasProviderDiagnosis },
            ].map((s, i) => (
              <div key={i} className={`job-step${s.done ? ' done' : s.active ? ' active' : ''}`}>
                <div className="step-dot">{s.done ? <Check size={13} strokeWidth={2.5} /> : i + 1}</div>
                <p>{s.label}</p>
              </div>
            ))}
          </div>

          <Button
            label={
              hasProviderDiagnosis
                ? 'View diagnosis & quote'
                : otpVerified
                  ? 'Waiting for provider to upload diagnosis…'
                  : `Waiting for provider OTP verification${arrived ? '' : ` (ETA ${eta} min)`}`
            }
            variant="primary"
            width="100%"
            isDisabled={!hasProviderDiagnosis}
            icon={hasProviderDiagnosis ? <Receipt size={16} /> : undefined}
            onClick={() => navigate(`/quote/${jobId}`)}
          />

          <div style={{ marginTop: 10 }}>
            {telHref ? (
              <Button
                label="Call provider"
                variant="secondary"
                width="100%"
                href={telHref}
                icon={<Phone size={16} />}
              />
            ) : (
              <Button
                label="Provider phone not available"
                variant="secondary"
                width="100%"
                isDisabled
                icon={<Phone size={16} />}
              />
            )}
          </div>

          {provider && (
            <div style={{ marginTop: 10 }}>
              <FlagProviderBox
                providerId={provider.id}
                providerName={provider.name}
                jobId={job.id}
                buttonLabel="Flag Provider if Scamming"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
