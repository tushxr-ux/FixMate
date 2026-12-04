import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarCheck,
  ChevronRight,
  Lock,
  MapPin,
  PackageCheck,
  Search,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { Avatar, AvatarStatusDot } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import {
  CATEGORIES,
  distLabel,
  getJobs,
  getProducts,
  getSavedCustomerLocation,
  saveCustomerLocation,
  searchProviders,
} from '../../store';
import BottomTabs from '../../components/BottomTabs';
import EmptyState from '../../components/EmptyState';

const QUICK_AREAS = [
  { area: 'Thakur Village', address: 'Thakur Village, Kandivali East, Mumbai', lat: 19.2085, lng: 72.8735 },
  { area: 'Thakur Complex', address: 'Thakur Complex, Kandivali East, Mumbai', lat: 19.2055, lng: 72.8710 },
  { area: 'Mahavir Nagar', address: 'Mahavir Nagar, Kandivali West, Mumbai', lat: 19.2065, lng: 72.8354 },
  { area: 'Charkop Sector 8', address: 'Charkop Sector 8, Kandivali West, Mumbai', lat: 19.2165, lng: 72.8295 },
  { area: 'Akurli Road', address: 'Akurli Road, Kandivali East, Mumbai', lat: 19.2038, lng: 72.8655 },
];

const QUICK_SEARCHES = ['TV repairer', 'AC repair', 'Plumber', 'Fridge repair', 'Bike mechanic', 'Towing'];

export default function FindProviders() {
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sortBy, setSortBy] = useState('nearest');
  const [loc, setLoc] = useState(() => getSavedCustomerLocation());

  const results = useMemo(
    () => searchProviders({ query, category, lat: loc.lat, lng: loc.lng, sortBy }),
    [query, category, loc.lat, loc.lng, sortBy]
  );

  const allCompletedJobs = useMemo(
    () => getJobs({ status: 'completed' }),
    []
  );
  const allProducts = useMemo(() => getProducts(), []);

  function pickArea(preset) {
    const saved = saveCustomerLocation(preset);
    setLoc(saved);
  }

  function bookProviderDirectly(prov) {
    const item = query.trim() || prov.suggestedItem || prov.specialties?.[0] || 'Service Repair';
    const cat = prov.suggestedCategory || prov.categories?.[0] || 'electronics';
    navigate(`/request/${cat}/${encodeURIComponent(item)}?providerId=${prov.id}`, {
      state: {
        preferredProviderId: prov.id,
        location: { lat: loc.lat, lng: loc.lng, address: loc.address },
      },
    });
  }

  return (
    <div className="body screen-enter" style={{ paddingBottom: 92 }}>
      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Header & Location Bar */}
        <Card padding={3.5} elevation="low">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <div>
              <Heading level={2} style={{ margin: '0 0 2px', fontSize: 18 }}>Find Provider Near You</Heading>
              <Text type="supporting" size="xs" display="block">
                Search by repair need, compare location distance, ratings &amp; past works — book safely without exposing phone details.
              </Text>
            </div>
            <Badge variant="info" label={`${results.length} found`} />
          </div>

          {/* Search Input */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', marginBottom: 10 }}>
            <Search size={17} style={{ position: 'absolute', left: 12, color: 'var(--blue)', pointerEvents: 'none' }} />
            <input
              type="text"
              aria-label="Search providers or repair services"
              placeholder="Search e.g. TV repairer, AC technician, plumber, fridge…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 36px 10px 38px',
                borderRadius: 10,
                border: '1.5px solid var(--border)',
                fontSize: 16,
                fontFamily: 'inherit',
                boxSizing: 'border-box',
                background: '#fff',
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--gray)',
                  cursor: 'pointer',
                  display: 'flex',
                  padding: 4,
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Quick Search Chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {QUICK_SEARCHES.map(term => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                style={{
                  border: query.toLowerCase() === term.toLowerCase() ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                  background: query.toLowerCase() === term.toLowerCase() ? 'var(--blue-50)' : '#fff',
                  color: query.toLowerCase() === term.toLowerCase() ? 'var(--blue)' : 'var(--text)',
                  borderRadius: 99,
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {term}
              </button>
            ))}
          </div>

          {/* Location Switcher Row */}
          <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <MapPin size={15} color="var(--blue)" style={{ flexShrink: 0 }} />
                <Text size="xs" weight="bold" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  Location: {loc.area || loc.address}
                </Text>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                label="Set Map Pin"
                endContent={<ChevronRight size={14} />}
                onClick={() => navigate('/location-picker', { state: { nextRoute: '/find-providers' } })}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {QUICK_AREAS.map(a => {
                const selected = (loc.area || '').toLowerCase() === a.area.toLowerCase();
                return (
                  <button
                    key={a.area}
                    type="button"
                    onClick={() => pickArea(a)}
                    style={{
                      border: selected ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                      background: selected ? 'var(--blue-50)' : '#fff',
                      color: selected ? 'var(--blue)' : 'var(--gray)',
                      borderRadius: 99,
                      padding: '4px 9px',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {a.area}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Category Filter + Sort Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {[{ id: 'all', label: 'All' }, ...CATEGORIES.map(c => ({ id: c.id, label: c.name.split(',')[0].split(' ')[0] }))].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                style={{
                  border: category === cat.id ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                  background: category === cat.id ? 'var(--blue)' : '#fff',
                  color: category === cat.id ? '#fff' : 'var(--text)',
                  borderRadius: 99,
                  padding: '5px 11px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'nearest', label: 'Nearest' },
              { id: 'rating', label: 'Top Rated' },
            ].map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortBy(s.id)}
                style={{
                  border: sortBy === s.id ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                  background: sortBy === s.id ? 'var(--blue-50)' : '#fff',
                  color: sortBy === s.id ? 'var(--blue)' : 'var(--gray)',
                  borderRadius: 8,
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Privacy Notice */}
        <Banner
          status="info"
          title="Contact privacy protected"
          description="Customer-facing directory never exposes technician phone numbers or email addresses. Inspect works, ratings & verified spares, then book safely under FixMate Escrow."
        />

        {/* Provider Directory List */}
        {results.length === 0 ? (
          <EmptyState
            icon={<Search size={24} />}
            title="No matching providers found"
            body="Try a broader keyword (like AC, TV, plumber, or bike) or reset category filter."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {results.map(p => {
              const pastWorks = allCompletedJobs.filter(j => j.providerId === p.id);
              const verifiedItems = allProducts.filter(pr => pr.providerId === p.id);
              return (
                <Card key={p.id} padding={3.5} elevation="low">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <Avatar
                        name={p.name}
                        size={46}
                        status={<AvatarStatusDot variant={p.available ? 'success' : 'neutral'} />}
                        tooltip={false}
                      />
                      <div style={{ minWidth: 0 }}>
                        <Heading level={4} style={{ margin: '0 0 2px', fontSize: 15 }}>{p.name}</Heading>
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, color: '#D97706' }}>
                            <Star size={13} fill="#F59E0B" color="#F59E0B" />
                            {p.rating || 'New'}
                          </span>
                          <span style={{ color: 'var(--gray)' }}>({p.totalJobs} works)</span>
                          <span style={{ color: 'var(--blue)', fontWeight: 700 }}>{distLabel(p.distanceKm)}</span>
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant={p.verified ? 'success' : 'warning'}
                      label={p.verified ? 'Verified' : 'Pending'}
                      icon={p.verified ? <BadgeCheck size={12} /> : undefined}
                    />
                  </div>

                  {/* Area & Privacy Lock Note */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 12, color: 'var(--gray)', marginBottom: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={12} color="var(--blue)" />
                      {p.area || 'Kandivali, Mumbai'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                      <Lock size={11} /> Contact hidden until booked
                    </span>
                  </div>

                  {p.specialty && (
                    <Text size="xs" weight="bold" display="block" style={{ color: 'var(--blue)', marginBottom: 4 }}>
                      Specialty: {p.specialty}
                    </Text>
                  )}

                  {p.servicesProvided && (
                    <Text type="supporting" size="xs" display="block" style={{ marginBottom: 6, lineHeight: 1.45 }}>
                      {p.servicesProvided}
                    </Text>
                  )}

                  {/* Skill Chips */}
                  {p.specialties?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                      {p.specialties.slice(0, 4).map(sk => (
                        <span key={sk} className="tag" style={{ fontSize: 11 }}>{sk}</span>
                      ))}
                    </div>
                  )}

                  {/* Past Works & Verified Products Summary */}
                  {(pastWorks.length > 0 || verifiedItems.length > 0 || p.scamFlagsCount > 0) && (
                    <div style={{ padding: '7px 10px', borderRadius: 8, background: 'var(--bg)', fontSize: 11.5, marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      {pastWorks[0] && (
                        <span>Recent work: <strong>{pastWorks[0].item}</strong> ({pastWorks[0].rating}★)</span>
                      )}
                      {verifiedItems.length > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--green)', fontWeight: 700 }}>
                          <PackageCheck size={12} /> {verifiedItems.length} Verified Spare{verifiedItems.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {p.scamFlagsCount > 0 && (
                        <Badge variant="error" label={`${p.scamFlagsCount} Scam Flag`} />
                      )}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 130px', minWidth: 0 }}>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        width="100%"
                        icon={<UserCheck size={14} />}
                        label="Profile & Reviews"
                        onClick={() => navigate(`/provider-profile/${p.id}${query.trim() ? `?item=${encodeURIComponent(query.trim())}` : ''}`)}
                      />
                    </div>
                    <div style={{ flex: '1 1 130px', minWidth: 0 }}>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        width="100%"
                        icon={<CalendarCheck size={14} />}
                        label="Book Directly"
                        onClick={() => bookProviderDirectly(p)}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <BottomTabs />
    </div>
  );
}
