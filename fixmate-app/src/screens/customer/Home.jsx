import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  ExternalLink,
  MapPin,
  Receipt,
  ScanBarcode,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useAuth } from '../../context/AuthContext';
import { getJobs, getProvider, CATEGORIES } from '../../store';
import BottomTabs from '../../components/BottomTabs';
import ProductScanner from '../../components/ProductScanner';
import ServiceIcon from '../../components/ServiceIcon';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [showGuaranteeInfo, setShowGuaranteeInfo] = useState(false);

  const allItems = CATEGORIES.flatMap(cat =>
    cat.items.map(item => ({ label: item.n, categoryId: cat.id, categoryName: cat.name, keywords: item.k || [] }))
  );

  const suggestions = query.trim().length > 0
    ? allItems.filter(s => {
      const q = query.toLowerCase();
      return s.label.toLowerCase().includes(q) || s.keywords.some(kw => kw.toLowerCase().includes(q));
    }).slice(0, 8)
    : [];

  function handleSuggestionPick(s) {
    setQuery('');
    setFocused(false);
    if (s.label === 'EMERGENCY') { navigate('/emergency'); return; }
    navigate(`/request/${s.categoryId}/${encodeURIComponent(s.label)}`);
  }

  const allJobs = user ? getJobs({ customerId: user.id }) : [];
  const activeJob = allJobs.find(j =>
    !['completed', 'quote_rejected', 'disputed'].includes(j.status) &&
    !String(j.status || '').includes('cancel')
  );
  const recentJobs = allJobs.slice(0, 4);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed': return { variant: 'success', label: 'Completed' };
      case 'matching': return { variant: 'info', label: 'Matching...' };
      case 'assigned': return { variant: 'info', label: 'Tech Assigned' };
      case 'accepted': return { variant: 'info', label: 'Tech Assigned' };
      case 'arrived': return { variant: 'warning', label: 'Tech Arrived' };
      case 'diagnosing': return { variant: 'warning', label: 'Diagnosing' };
      case 'quote_sent': return { variant: 'warning', label: 'Quote Ready' };
      case 'working': return { variant: 'info', label: 'In Progress' };
      default: return { variant: 'neutral', label: String(status || '').replace(/_/g, ' ') };
    }
  };

  function openActiveJob() {
    if (!activeJob) return;
    if (['matching', 'no_provider'].includes(activeJob.status)) navigate(`/matching/${activeJob.id}`);
    else if (activeJob.status === 'matched') navigate(`/provider-assigned/${activeJob.id}`);
    else if (['assigned', 'accepted'].includes(activeJob.status)) navigate(`/tracking/${activeJob.id}`);
    else if (['diagnosing', 'quote_sent'].includes(activeJob.status)) navigate(activeJob.otpVerified || !activeJob.otp ? `/quote/${activeJob.id}` : `/tracking/${activeJob.id}`);
    else navigate(`/job/${activeJob.id}`);
  }

  const firstName = user?.name?.split(' ')[0] || 'Friend';

  return (
    <div className="home-desktop-wrapper screen-enter">
      <div className="home-desktop-grid">
        {/* Left Column: Greeting, Search, Categories & Services */}
        <div className="home-main-col">
          <div className="home-hero-banner">
            <div style={{ minWidth: 0 }}>
              <Heading level={1} className="greeting" style={{ margin: '0 0 6px' }}>
                Hello, {firstName}
              </Heading>
              <Text type="supporting" display="block" style={{ maxWidth: 520 }}>
                Book verified hyperlocal repair technicians or request 24/7 emergency roadside assistance.
              </Text>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<MapPin size={15} style={{ color: 'var(--blue)' }} />}
              label="Thakur Village, Kandivali"
              onClick={() => navigate('/location-picker')}
            />
          </div>

          {/* Interactive Search Bar with Live Suggestions */}
          <div
            style={{ position: 'relative' }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
          >
            <TextInput
              type="search"
              label="Search services"
              isLabelHidden
              placeholder="Search: AC, mobile screen, plumber, bike service..."
              value={query}
              onChange={val => setQuery(val)}
              startIcon={<Search size={18} style={{ color: 'var(--blue)' }} />}
              hasClear
              width="100%"
              autoComplete="off"
            />

            {focused && suggestions.length > 0 && (
              <Card
                padding={1}
                elevation="high"
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  zIndex: 100,
                  marginTop: 6,
                }}
              >
                <List hasDividers density="compact">
                  {suggestions.map((s, i) => (
                    <ListItem
                      key={`${s.categoryId}-${s.label}-${i}`}
                      label={s.label}
                      description={s.categoryName}
                      startContent={<Search size={16} style={{ color: 'var(--blue)' }} />}
                      onClick={() => handleSuggestionPick(s)}
                    />
                  ))}
                </List>
              </Card>
            )}
          </div>

          {/* Category Explorer Title */}
          <div className="section-title">
            <Heading level={2} style={{ fontSize: 16, margin: 0 }}>Explore Services &amp; Repairs</Heading>
            <Button
              variant="ghost"
              size="sm"
              label="View full directory"
              endContent={<ArrowRight size={14} />}
              onClick={() => navigate('/items/electronics')}
            />
          </div>

          {/* Category Cards Grid */}
          <div className="cat-grid">
            {CATEGORIES.map(cat => (
              <ClickableCard
                key={cat.id}
                padding={3}
                elevation="low"
                onClick={() => navigate(`/items/${cat.id}`)}
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div className="card-icon">
                  <ServiceIcon name={cat.id} size={24} />
                </div>
                <div style={{ flex: 1 }}>
                  <Heading level={3} style={{ fontSize: 15, margin: '0 0 4px' }}>{cat.name}</Heading>
                  <Text type="supporting" size="xs" display="block" style={{ lineHeight: 1.45 }}>
                    {cat.desc}
                  </Text>
                </div>
                <div
                  style={{
                    marginTop: 4,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text type="supporting" size="xs" weight="semibold" hasTabularNumbers>
                    Visit: ₹50
                  </Text>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--blue)' }}>
                    Book <ArrowRight size={13} />
                  </span>
                </div>
              </ClickableCard>
            ))}
          </div>

          {/* Product Authenticity Scanner on Home */}
          <Card padding={3.5} elevation="low" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    background: 'var(--blue-50)',
                    color: 'var(--blue)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ScanBarcode size={18} />
                </div>
                <div>
                  <Heading level={3} style={{ fontSize: 15, margin: 0 }}>Scan &amp; Verify Product Authenticity</Heading>
                  <Text type="supporting" size="xs" display="block">
                    Check if a spare part is genuine, FixMate Verified &amp; fairly priced — or flag a scam.
                  </Text>
                </div>
              </div>
              <Badge variant="info" label="Live Authenticator" />
            </div>
            <ProductScanner mode="verify" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--border)' }}>
              <a
                href="/fixmate-verified-products-barcodes.pdf"
                download="fixmate-verified-products-barcodes.pdf"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: 'var(--blue)', textDecoration: 'none' }}
              >
                <Download size={13} />
                <span>Download Verified Barcode PDF</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/verify')}
                style={{ border: 'none', background: 'none', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0 }}
              >
                <span>Open Public Verifier</span>
                <ExternalLink size={12} />
              </button>
            </div>
          </Card>

          {/* The FixMate Escrow Guarantee Banner */}
          <Card padding={4} elevation="low">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 12,
                  background: 'var(--blue-50)',
                  color: 'var(--blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldCheck size={24} strokeWidth={1.75} />
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <Heading level={4} style={{ margin: '0 0 4px', fontSize: 15 }}>
                  FixMate Trust &amp; Escrow Guarantee
                </Heading>
                <Text type="supporting" size="sm" display="block" style={{ lineHeight: 1.5 }}>
                  Fixed ₹50 doorstep inspection fee, verified technicians, and a 30-day warranty on approved repairs.
                </Text>
              </div>
              <Button
                variant="secondary"
                size="sm"
                label={showGuaranteeInfo ? 'Hide details' : 'Learn more'}
                onClick={() => setShowGuaranteeInfo(v => !v)}
              />
            </div>
            {showGuaranteeInfo && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                  {[
                    { t: 'Escrow Payment Hold', d: 'Repair payment releases only after you review the diagnosis & approve the quote.' },
                    { t: 'Authentic Spares Check', d: 'Branded parts carry unique serial locks; generic parts are AI fair-price capped.' },
                    { t: '30-Day Warranty & 24h Fix', d: 'Raise any dispute with evidence for fast refund or immediate 24-hour reassignment.' },
                  ].map(item => (
                    <div key={item.t} style={{ padding: 10, borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                      <Text size="xs" weight="bold" display="block" style={{ color: 'var(--blue)' }}>{item.t}</Text>
                      <Text type="supporting" size="xs" display="block" style={{ marginTop: 3, lineHeight: 1.4 }}>{item.d}</Text>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    label="Open Full Escrow Guarantee Page"
                    endContent={<ArrowRight size={14} />}
                    onClick={() => navigate('/website#guarantee')}
                  />
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Active Job, Roadside SOS, and Recent Bookings */}
        <div className="home-side-col">
          {activeJob && (
            <Card variant="blue" padding={4} elevation="low" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <Badge variant="info" label="Active service" />
                <Badge variant={getStatusBadge(activeJob.status).variant} label={getStatusBadge(activeJob.status).label} />
              </div>
              <Heading level={3} style={{ fontSize: 18, margin: '0 0 4px' }}>{activeJob.item}</Heading>
              <Text type="supporting" size="sm" display="block" style={{ marginBottom: 14 }}>
                {activeJob.issue || 'Live service ticket in progress'}
              </Text>
              <Button
                variant="primary"
                width="100%"
                label="View live tracking & quote"
                endContent={<ArrowRight size={16} />}
                onClick={openActiveJob}
              />
            </Card>
          )}

          {/* 24/7 Roadside Assistance Card */}
          <Card variant="red" padding={4} elevation="low" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  background: 'var(--red)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldAlert size={22} />
              </div>
              <div style={{ minWidth: 0 }}>
                <Heading level={4} style={{ fontSize: 15, margin: '0 0 2px', color: '#991B1B' }}>
                  24/7 Roadside Emergency SOS
                </Heading>
                <Text size="xs" style={{ color: '#B91C1C' }}>
                  Flat tyre, dead battery, puncture, or towing
                </Text>
              </div>
            </div>
            <Text size="sm" display="block" style={{ color: '#7F1D1D', lineHeight: 1.5, marginBottom: 14 }}>
              Stranded on the road? Mobile rescue dispatch shares your live GPS with the nearest technician.
            </Text>
            <Button
              variant="destructive"
              width="100%"
              icon={<ShieldAlert size={16} />}
              label="Trigger Roadside SOS"
              onClick={() => navigate('/emergency')}
            />
          </Card>

          {/* Recent Service Bookings List */}
          <Card padding={3} elevation="low">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Heading level={4} style={{ fontSize: 15, margin: 0 }}>Recent bookings</Heading>
              {recentJobs.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  label="View all"
                  endContent={<ArrowRight size={14} />}
                  onClick={() => navigate('/history')}
                />
              )}
            </div>

            {recentJobs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 10px' }}>
                <Receipt size={30} style={{ color: 'var(--muted)', marginBottom: 8 }} />
                <Text size="sm" weight="semibold" display="block">No previous bookings yet</Text>
                <Text type="supporting" size="xs" display="block" style={{ marginTop: 4 }}>
                  Pick a service category to request your first fix.
                </Text>
              </div>
            ) : (
              <List hasDividers density="compact">
                {recentJobs.map(j => {
                  const prov = getProvider(j.providerId);
                  const badge = getStatusBadge(j.status);
                  return (
                    <ListItem
                      key={j.id}
                      label={prov?.name || 'Verified Tech'}
                      description={`${j.item} · ${j.date}`}
                      startContent={
                        <Avatar name={prov?.name || 'Tech'} size="sm" />
                      }
                      endContent={<Badge variant={badge.variant} label={badge.label} />}
                      onClick={() => navigate(`/job/${j.id}`)}
                    />
                  );
                })}
              </List>
            )}
          </Card>
        </div>
      </div>

      {/* Persistent Bottom Tabs ONLY on mobile */}
      <BottomTabs />
    </div>
  );
}
