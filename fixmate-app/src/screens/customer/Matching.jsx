import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { Radio, Zap, Phone, ArrowRight, Star } from 'lucide-react';
import { getJob, getProvider, getProviders, getUserById, getProviderPhone, saveJob } from '../../store';
import MapView, { customerIcon, makeProviderIcon, makeDistanceIcon } from '../../components/MapView';
import TopBar from '../../components/TopBar';
import VisitOtpCard from '../../components/VisitOtpCard';
import { useToast } from '../../context/ToastContext';

export default function Matching() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const mapRef = useRef(null);
  const advanceTimerRef = useRef(null);

  const [phase, setPhase] = useState('broadcasting');
  const [notified, setNotified] = useState(0);
  const [accepted, setAccepted] = useState([]);
  const [job, setJob] = useState(null);
  const [allProvs, setAllProvs] = useState([]);

  useEffect(() => {
    const j = getJob(jobId);
    if (!j) {
      navigate('/home');
      return;
    }
    setJob(j);

    const allAvailable = getProviders({ category: j.category, available: true });
    const prefProv = j.preferredProviderId ? getProvider(j.preferredProviderId) : null;
    const provs = allAvailable.filter(p => getUserById(p.userId));
    if (prefProv && getUserById(prefProv.userId) && !provs.some(p => p.id === prefProv.id)) {
      provs.unshift(prefProv);
    }
    setAllProvs(provs);
    if (provs.length === 0) {
      navigate(`/no-provider?jobId=${jobId}`);
      return;
    }

    let notifiedSoFar = 0;
    const notifyInterval = setInterval(() => {
      notifiedSoFar++;
      setNotified(notifiedSoFar);
      if (notifiedSoFar >= provs.length) clearInterval(notifyInterval);
    }, 600);

    const acceptTimer = setTimeout(() => {
      const matched = (prefProv && provs.find(p => p.id === prefProv.id)) || provs[0];
      if (!matched) {
        navigate(`/no-provider?jobId=${jobId}`);
        return;
      }
      const saved = saveJob({ ...j, providerId: matched.id, status: 'matched' });
      setJob(saved);
      setAccepted([matched]);
      setPhase('found');

      toast.success(`${matched.name} accepted your request! They're on their way.`, 5000);

      const fireSystemNotif = () => {
        new Notification('Provider Accepted', {
          body: `${matched.name} (${matched.rating}★) is heading to you.`,
          icon: '/fixmate-icon.png',
        });
      };
      if (Notification.permission === 'granted') {
        fireSystemNotif();
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(p => {
          if (p === 'granted') fireSystemNotif();
        });
      }

      const advanceTimer = setTimeout(() => {
        navigate(`/provider-assigned/${jobId}`);
      }, 1800);
      advanceTimerRef.current = advanceTimer;
    }, 2800);

    return () => {
      clearInterval(notifyInterval);
      clearTimeout(acceptTimer);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, [jobId, navigate, toast]);

  if (!job) return null;

  const customerLat = job.location?.lat || 19.2085;
  const customerLng = job.location?.lng || 72.8735;

  const acceptedProv = accepted[0] || null;
  const acceptedPhone = acceptedProv ? getProviderPhone(acceptedProv) : null;
  const acceptedTelHref = acceptedPhone ? `tel:${acceptedPhone.replace(/[^+\d]/g, '')}` : null;
  const routeLine = acceptedProv ? [[acceptedProv.lat, acceptedProv.lng], [customerLat, customerLng]] : null;
  const routeMid = acceptedProv ? [(acceptedProv.lat + customerLat) / 2, (acceptedProv.lng + customerLng) / 2] : null;

  const markers = [
    { lat: customerLat, lng: customerLng, icon: customerIcon, popup: 'Your location' },
    ...allProvs.slice(0, notified).map(p => ({
      lat: p.lat,
      lng: p.lng,
      icon: makeProviderIcon(accepted.some(a => a.id === p.id)),
      popup: `<strong>${p.name}</strong><br>${p.rating}★ · ${p.distKm.toFixed(1)} km away`,
    })),
    ...(acceptedProv && routeMid
      ? [
          {
            lat: routeMid[0],
            lng: routeMid[1],
            icon: makeDistanceIcon(`${acceptedProv.distKm.toFixed(1)} km`),
            popup: `<strong>${acceptedProv.name}</strong><br>${acceptedProv.distKm.toFixed(1)} km away (straight-line distance)`,
          },
        ]
      : []),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title="Finding a provider" back={false} />

      <div style={{ position: 'relative', height: 260, flexShrink: 0 }}>
        <MapView
          ref={mapRef}
          center={[customerLat, customerLng]}
          zoom={14}
          height="260px"
          markers={markers}
          polyline={routeLine}
          onReady={map => setTimeout(() => map.invalidateSize(), 100)}
        />
        <div
          style={{
            position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(255,255,255,0.94)', border: '1px solid var(--border)',
            borderRadius: 999, padding: '5px 14px',
            fontSize: 12, fontWeight: 700, color: 'var(--blue)',
            boxShadow: 'var(--shadow-sm)', zIndex: 500, whiteSpace: 'nowrap',
            display: 'inline-flex', alignItems: 'center', gap: 6,
          }}
        >
          <Radio size={14} />
          <span>Broadcasting request to nearby providers</span>
        </div>
      </div>

      <div className="body" style={{ flex: 1, paddingTop: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <Card padding={3} variant="blue" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--blue)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {notified}
            </div>
            <Text type="supporting" size="xsm" weight="semibold" display="block" style={{ marginTop: 6 }}>
              Providers notified
            </Text>
          </Card>
          <Card padding={3} variant={accepted.length > 0 ? 'green' : 'muted'} style={{ textAlign: 'center' }}>
            <div
              style={{
                fontSize: 28, fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums',
                color: accepted.length > 0 ? 'var(--green)' : 'var(--text-muted)',
              }}
            >
              {accepted.length}
            </div>
            <Text type="supporting" size="xsm" weight="semibold" display="block" style={{ marginTop: 6 }}>
              {accepted.length > 0 ? 'Accepted' : 'Waiting…'}
            </Text>
          </Card>
        </div>

        {phase === 'broadcasting' ? (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div className="pulse-ring" style={{ margin: '0 auto 14px' }}>
              <Zap size={32} color="var(--blue)" />
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>Sending request to providers…</h3>
            <Text type="supporting" size="sm">Matching by skill, distance, and rating</Text>
          </div>
        ) : (
          <Banner
            status="success"
            title="Provider accepted"
            description={`${accepted[0]?.name} (${accepted[0]?.rating}★ · ${accepted[0]?.distKm?.toFixed(1)} km away) is heading to you.`}
          />
        )}

        {accepted.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {accepted.map(p => (
              <Card key={p.id} padding={3} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar name={p.name} size="md" tooltip={false} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: 13.5, display: 'block' }}>{p.name}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)' }}>
                      <Star size={12} fill="#F59E0B" color="#F59E0B" />
                      <Text type="supporting" size="xsm" hasTabularNumbers>
                        {p.rating} · {p.distKm.toFixed(1)} km · Heading to you
                      </Text>
                    </div>
                  </div>
                  <Badge variant="success" label="En route" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {acceptedProv && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <VisitOtpCard job={job} />
            {acceptedTelHref ? (
              <Button
                label="Call provider"
                variant="secondary"
                width="100%"
                href={acceptedTelHref}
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
            <Button
              label="Continue"
              variant="primary"
              width="100%"
              icon={<ArrowRight size={16} />}
              onClick={() => navigate(`/provider-assigned/${jobId}`)}
            />
          </div>
        )}

        <Text type="supporting" size="xsm" display="block" justify="center" style={{ marginTop: 14 }}>
          Provider markers appear on the map as they receive your request.
        </Text>
      </div>
    </div>
  );
}
