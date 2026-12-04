import { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Avatar, AvatarStatusDot } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { Text } from '@astryxdesign/core/Text';
import { BadgeCheck, ShieldCheck, Briefcase, Clock, Star, ArrowLeft, PackageCheck, CalendarCheck, Wrench, Lock } from 'lucide-react';
import { getProvider, getJobs, getProducts, getProviderFlags, fmt, distLabel } from '../../store';
import TopBar from '../../components/TopBar';
import FlagProviderBox from '../../components/FlagProviderBox';

export default function ProviderProfile() {
  const { providerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [, forceUpdate] = useState(0);
  const prov = getProvider(providerId);
  const requestedItem = searchParams.get('item');

  if (!prov) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <TopBar title="Provider" back />
        <div className="body">
          <Text type="supporting">Provider not found.</Text>
        </div>
      </div>
    );
  }

  const completedJobs = getJobs({ providerId: prov.id }).filter(j => j.status === 'completed');
  const avgRating = completedJobs.length
    ? (completedJobs.reduce((s, j) => s + (j.rating || 0), 0) / completedJobs.length).toFixed(1)
    : prov.rating;

  const products = getProducts({ providerId: prov.id });
  const activeFlags = getProviderFlags(prov.id).filter(f => f.status !== 'dismissed');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title="Provider profile" back />

      <div className="body screen-enter">
        <Card padding={4} elevation="low" style={{ marginBottom: 16 }}>
          <div className="prov-top" style={{ marginBottom: 12 }}>
            <Avatar
              name={prov.name}
              size={64}
              status={<AvatarStatusDot variant={prov.available ? 'success' : 'neutral'} />}
              tooltip={false}
            />
            <div style={{ minWidth: 0 }}>
              <h3 style={{ fontSize: 18, margin: '0 0 2px' }}>{prov.name}</h3>
              <Text type="supporting" size="sm" display="block">
                {distLabel(prov.distKm)}
              </Text>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                <Star size={15} fill="#F59E0B" color="#F59E0B" />
                <Text weight="bold" hasTabularNumbers>{avgRating}</Text>
                <Text type="supporting" size="sm" hasTabularNumbers>({prov.totalJobs} jobs)</Text>
              </div>
            </div>
          </div>

          <div className="verify-strip">
            {prov.verified ? (
              <Badge variant="success" label="FixMate Verified" icon={<BadgeCheck size={13} />} />
            ) : (
              <Badge variant="warning" label="Verification pending" icon={<Clock size={13} />} />
            )}
            {prov.idVerified && <Badge variant="info" label="ID Verified" icon={<ShieldCheck size={13} />} />}
            {prov.bizVerified && <Badge variant="info" label="Business Verified" icon={<Briefcase size={13} />} />}
            {activeFlags.length > 0 && (
              <Badge variant="error" label={`${activeFlags.length} Scam Flag(s)`} />
            )}
          </div>
          {prov.specialty && (
            <Text size="sm" weight="bold" display="block" style={{ marginTop: 10, color: 'var(--blue)' }}>
              Specialty: {prov.specialty}
            </Text>
          )}
          {prov.servicesProvided && (
            <Text type="supporting" size="xs" display="block" style={{ marginTop: 4, lineHeight: 1.5 }}>
              Provides: {prov.servicesProvided}
            </Text>
          )}
        </Card>

        {activeFlags.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <Banner
              status="error"
              title={`Customer Trust Warning (${activeFlags.length} Scam Report${activeFlags.length > 1 ? 's' : ''})`}
              description={`Recent flag: "${activeFlags[0].details}" — Inspect products with Home Scanner before paying.`}
            />
          </div>
        )}

        <div className="stat-row" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 16 }}>
          <Card padding={3} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--blue)', fontVariantNumeric: 'tabular-nums' }}>
              {prov.totalJobs}
            </div>
            <Text type="supporting" size="xsm" weight="semibold">Jobs done</Text>
          </Card>
          <Card padding={3} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--blue)', fontVariantNumeric: 'tabular-nums' }}>
              {prov.rating}
            </div>
            <Text type="supporting" size="xsm" weight="semibold">Avg rating</Text>
          </Card>
          <Card padding={3} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--blue)', fontVariantNumeric: 'tabular-nums' }}>
              {prov.serviceRadius} km
            </div>
            <Text type="supporting" size="xsm" weight="semibold">Radius</Text>
          </Card>
        </div>

        {prov.specialties?.length > 0 && (
          <>
            <p className="section-title">Specialties</p>
            <div className="tags" style={{ marginBottom: 16 }}>
              {prov.specialties.map(s => (
                <span key={s} className="tag">{s}</span>
              ))}
            </div>
          </>
        )}

        <p className="section-title">Reliability</p>
        <Card padding={4} style={{ marginBottom: 16 }}>
          {[
            { label: 'Cancellations', value: prov.cancellations, warn: prov.cancellations > 3 },
            { label: 'No-shows', value: prov.noShows, warn: prov.noShows > 1 },
            { label: 'Customer Scam Flags', value: activeFlags.length, warn: activeFlags.length > 0 },
          ].map(({ label, value, warn }, idx) => (
            <div key={label}>
              {idx > 0 && <Divider />}
              <div className="line-item" style={{ borderBottom: 'none' }}>
                <div className="li-label"><strong>{label}</strong></div>
                <div className="li-value" style={{ color: warn ? 'var(--red)' : 'var(--green)', fontWeight: 700 }}>
                  {value}
                </div>
              </div>
            </div>
          ))}
        </Card>

        {products.length > 0 && (
          <>
            <p className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <PackageCheck size={15} color="var(--blue)" />
              Verified Products &amp; Spares ({products.length})
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {products.map(prod => (
                <Card key={prod.id} padding={3} elevation="low">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <Text size="sm" weight="bold" display="block">{prod.name}</Text>
                      <Text type="supporting" size="xs" display="block">
                        {prod.type === 'branded' ? `Branded · ${prod.brand}` : 'Loose / Generic'} · Code: {prod.code}
                      </Text>
                      <Text type="supporting" size="xs" display="block" style={{ marginTop: 2 }}>
                        {prod.crossCheck?.note}
                      </Text>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <Text size="sm" weight="bold" hasTabularNumbers display="block" style={{ color: 'var(--blue)' }}>{fmt(prod.price)}</Text>
                      <Badge variant="success" label="FixMate Verified" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}

        <div style={{ marginBottom: 16 }}>
          <FlagProviderBox
            providerId={prov.id}
            providerName={prov.name}
            buttonLabel="Report / Flag Provider for Scam"
            onFlagged={() => forceUpdate(n => n + 1)}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <Banner
            status="info"
            title="Contact Details Protected"
            description="Phone and personal contact details are never shared prior to booking. Review past work & ratings below, then book safely through FixMate Escrow."
          />
        </div>

        <p className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Wrench size={15} color="var(--blue)" />
          Past Work &amp; Customer Reviews
        </p>
        {completedJobs.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {completedJobs.slice(0, 5).map(j => (
              <Card key={j.id} padding={3} elevation="low">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                  <div style={{ minWidth: 0 }}>
                    <Text size="sm" weight="bold" display="block">{j.item}</Text>
                    <Text type="supporting" size="xs" display="block">{j.date}</Text>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {j.rating > 0 && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        {[1, 2, 3, 4, 5].map(n => (
                          <Star
                            key={n}
                            size={13}
                            color={n <= j.rating ? '#F59E0B' : 'var(--border)'}
                            fill={n <= j.rating ? '#F59E0B' : 'none'}
                          />
                        ))}
                      </div>
                    )}
                    {j.total > 0 && <Badge variant="neutral" label={fmt(j.total)} />}
                  </div>
                </div>
                {j.issue && (
                  <Text type="supporting" size="xs" display="block" style={{ marginBottom: 4 }}>
                    Work: {j.issue}
                  </Text>
                )}
                {j.diagnosis && (
                  <Text size="xs" display="block" style={{ color: 'var(--text)', lineHeight: 1.45 }}>
                    Resolution: {j.diagnosis}
                  </Text>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <Card padding={3} elevation="low" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Lock size={15} color="var(--blue)" style={{ flexShrink: 0 }} />
              <Text size="xs" type="supporting" display="block" style={{ lineHeight: 1.5 }}>
                Verified FixMate specialist with <strong>{prov.totalJobs}</strong> completed service job(s) and <strong>{avgRating}★</strong> customer rating across {prov.area || 'Mumbai'}.
              </Text>
            </div>
          </Card>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
          <Button
            label={`Book Directly with ${prov.name.split(' ')[0]}`}
            variant="primary"
            width="100%"
            icon={<CalendarCheck size={16} />}
            onClick={() => {
              const cat = prov.categories?.[0] || 'electronics';
              const item = requestedItem || prov.specialties?.[0] || 'Service Repair';
              navigate(`/request/${cat}/${encodeURIComponent(item)}?providerId=${prov.id}`);
            }}
          />
          <Button
            label="Back"
            variant="secondary"
            width="100%"
            icon={<ArrowLeft size={16} />}
            onClick={() => navigate(-1)}
          />
        </div>
      </div>
    </div>
  );
}
