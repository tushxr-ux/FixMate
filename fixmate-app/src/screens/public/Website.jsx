import { useEffect, useState } from 'react';
import {
  ArrowDown,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Smartphone,
  Star,
  Umbrella,
  X,
  XCircle,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES } from '../../store';
import LazySection from '../../components/LazySection';
import HairlineDispatchFigure from '../../components/HairlineFigure';
import ServiceIcon from '../../components/ServiceIcon';

function getMobileAppUrl() {
  if (import.meta.env.VITE_APP_URL) return import.meta.env.VITE_APP_URL;
  if (typeof window === 'undefined') return 'http://localhost:5173/';
  // Locally website runs on :5174 while the standalone PWA app runs on :5173
  if (window.location.port === '5174') {
    return `${window.location.protocol}//${window.location.hostname}:5173/?install=1`;
  }
  return `${window.location.origin}/login?install=1`;
}

export default function Website() {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const mobileAppUrl = getMobileAppUrl();

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    if (window.location.hash) {
      const targetId = window.location.hash.slice(1);
      setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' }), 150);
    }
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  function scrollToDownload(reason) {
    if (reason) toast?.info(reason);
    document.getElementById('download')?.scrollIntoView({ behavior: 'smooth' });
  }

  function openMobileApp() {
    window.open(mobileAppUrl, '_blank', 'noopener,noreferrer');
  }

  async function handleInstallClick() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      toast?.success('FixMate app installation started!');
      return;
    }
    setShowInstallGuide(prev => !prev);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(mobileAppUrl);
      setCopiedUrl(true);
      toast?.success('Mobile app link copied! Open it on your phone to install.');
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      toast?.info(`Open ${mobileAppUrl} in your mobile browser to install FixMate.`);
    }
  }

  function handleContactSubmit(e) {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      toast?.warn('Please fill in your name, email, and message.');
      return;
    }
    toast?.success('Thank you! Our support desk has received your ticket and will respond within 30 minutes.');
    setContactForm({ name: '', email: '', phone: '', message: '' });
  }

  const faqs = [
    {
      q: 'How does the visiting fee work?',
      a: 'FixMate charges a standardized ₹50 inspection fee when you approve the repair quote (or ₹99 for emergency roadside towing). If you choose to decline after on-site physical diagnosis, a visiting fee of ₹100 applies for standard home repairs, or ₹199 for towing/roadside dispatch to cover heavy recovery travel.',
    },
    {
      q: 'What happens if I decline the quote after diagnosis?',
      a: 'You are completely free to decline. If you choose not to proceed after receiving the physical diagnosis, a ₹100 visiting fee applies for standard home services (or ₹199 for vehicle towing assistance) with no hidden charges.',
    },
    {
      q: 'How do I use FixMate on my mobile phone?',
      a: 'Scroll to the Download Mobile App section at the bottom of this page to install FixMate directly to your Android or iPhone home screen, or open the standalone mobile app link cleanly in its own window.',
    },
    {
      q: 'Are all FixMate technicians background verified?',
      a: 'Yes. Every service provider in our network completes government ID verification, background screening, and trade skill checks before dispatch eligibility.',
    },
    {
      q: 'Is there a warranty on repairs and replacement parts?',
      a: 'Completed jobs through FixMate carry our 30-Day Escrow Service Warranty. If the same issue recurs within 30 days, you can raise a re-inspection request directly inside the mobile app.',
    },
  ];

  const filteredCategories = CATEGORIES.filter(cat => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      cat.name.toLowerCase().includes(q) ||
      cat.desc.toLowerCase().includes(q) ||
      cat.items.some(it => it.n.toLowerCase().includes(q) || (it.k || []).some(kw => kw.toLowerCase().includes(q)))
    );
  });

  return (
    <div style={{ width: '100%', minHeight: '100dvh', background: 'var(--bg)', color: 'var(--text)' }}>
      {/* Sticky Website Navbar — pure informational site, CTA scrolls to Download section */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          background: 'rgba(247, 250, 255, 0.94)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border)',
          padding: '10px clamp(12px, 3vw, 24px)',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
            aria-label="FixMate Website Top"
          >
            <img
              src="/fixmate-logo.png?v=2"
              alt="FixMate"
              style={{ height: 34, width: 'auto', objectFit: 'contain' }}
            />
          </button>

          <nav style={{ display: 'none', alignItems: 'center', gap: 22 }} className="web-desktop-nav" aria-label="Website navigation">
            <a href="#services" style={{ color: 'var(--text-body)', fontSize: 14, fontWeight: 600 }}>Services</a>
            <a href="#how-it-works" style={{ color: 'var(--text-body)', fontSize: 14, fontWeight: 600 }}>How it works</a>
            <a href="#guarantee" style={{ color: 'var(--text-body)', fontSize: 14, fontWeight: 600 }}>Escrow</a>
            <a href="#roadside" style={{ color: 'var(--red)', fontSize: 14, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldAlert size={16} />
              <span>Roadside SOS</span>
            </a>
            <a href="#providers" style={{ color: 'var(--text-body)', fontSize: 14, fontWeight: 600 }}>For pros</a>
            <a href="#faq" style={{ color: 'var(--text-body)', fontSize: 14, fontWeight: 600 }}>FAQ</a>
            <a href="#download" style={{ color: 'var(--blue)', fontSize: 14, fontWeight: 700 }}>Get Mobile App</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {typeof window !== 'undefined' && window.location.pathname === '/website' && (
              <Button
                variant="secondary"
                size="sm"
                label="Open Web App"
                onClick={() => {
                  window.location.assign('/login');
                }}
              />
            )}
            <Button
              variant="primary"
              size="sm"
              icon={<Download size={15} />}
              label="Download App"
              onClick={() => scrollToDownload()}
            />

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="web-mobile-toggle"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '7px 9px',
                cursor: 'pointer',
                display: 'flex',
                color: 'var(--text)',
              }}
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            style={{
              padding: '14px 8px 8px',
              borderTop: '1px solid var(--border)',
              marginTop: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              background: 'var(--surface)',
              borderRadius: 12,
            }}
          >
            {[
              { href: '#services', label: 'Services' },
              { href: '#how-it-works', label: 'How it works' },
              { href: '#guarantee', label: 'FixMate Escrow Shield' },
              { href: '#roadside', label: '24/7 Roadside SOS', urgent: true },
              { href: '#providers', label: 'For Service Partners' },
              { href: '#faq', label: 'FAQ' },
              { href: '#contact', label: 'Contact Support' },
              { href: '#download', label: 'Download Mobile App', highlight: true },
            ].map(link => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '9px 12px',
                  color: link.urgent ? 'var(--red)' : link.highlight ? 'var(--blue)' : 'var(--text-body)',
                  fontSize: 14,
                  fontWeight: link.highlight ? 700 : 600,
                  borderRadius: 8,
                }}
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        style={{
          padding: '56px 20px 64px',
          background: 'linear-gradient(150deg, #FFFFFF 0%, #F7FAFF 62%, #EBF4FF 100%)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
              gap: 40,
              alignItems: 'center',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ marginBottom: 16 }}>
                <Badge
                  variant="info"
                  icon={<ShieldCheck size={14} />}
                  label="Hyperlocal repair & 24/7 roadside network"
                />
              </div>

              <h1
                style={{
                  fontSize: 'clamp(34px, 4.6vw, 52px)',
                  fontWeight: 800,
                  color: 'var(--text)',
                  letterSpacing: '-0.03em',
                  lineHeight: 1.1,
                  margin: '0 0 18px',
                  overflowWrap: 'break-word',
                  minWidth: 0,
                }}
              >
                Fair diagnosis. Fixed ₹50 visit fee.{' '}
                <span style={{ color: 'var(--blue)' }}>Zero surprise bills.</span>
              </h1>

              <p
                style={{
                  fontSize: 'clamp(15px, 1.8vw, 17px)',
                  color: 'var(--text-body)',
                  maxWidth: 560,
                  margin: '0 0 28px',
                  lineHeight: 1.6,
                }}
              >
                Verified repair technicians dispatched to your doorstep or roadside pin. Inspect live arrival and approve itemized photo quotes directly inside the FixMate mobile app.
              </p>

              {/* Service Finder Bar */}
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                  maxWidth: 560,
                  marginBottom: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 230 }}>
                  <TextInput
                    type="search"
                    label="Browse available repair categories"
                    isLabelHidden
                    placeholder="Explore AC, plumbing, puncture, washing machine..."
                    value={searchQuery}
                    onChange={val => setSearchQuery(val)}
                    startIcon={<Search size={17} style={{ color: 'var(--blue)' }} />}
                    hasClear
                    width="100%"
                  />
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  label="Browse Services"
                  endContent={<ArrowDown size={16} />}
                  onClick={() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' })}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 28 }}>
                <Text type="supporting" size="xs" weight="semibold">Categories:</Text>
                {CATEGORIES.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveTab(c.id);
                      document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 9999,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-body)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Button
                  variant="primary"
                  size="lg"
                  icon={<Smartphone size={17} />}
                  label="Get FixMate Mobile App"
                  onClick={() => scrollToDownload()}
                />
                <Button
                  variant="secondary"
                  size="lg"
                  icon={<ShieldAlert size={17} style={{ color: 'var(--red)' }} />}
                  label="24/7 Roadside Info"
                  onClick={() => document.getElementById('roadside')?.scrollIntoView({ behavior: 'smooth' })}
                />
              </div>
            </div>

            {/* Right Architectural Stage */}
            <Card
              padding={4}
              elevation="med"
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--border)',
                borderRadius: 20,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 4,
                  background: 'linear-gradient(90deg, #0070E0 0%, #0090FF 100%)',
                }}
              />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14, paddingTop: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src="/app-icon-192.png"
                    alt="FixMate App Icon"
                    style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)' }}
                  />
                  <div>
                    <Text size="sm" weight="bold" display="block">FixMate Mobile App</Text>
                    <Text type="supporting" size="xs" display="block">Standalone mobile dispatch &amp; quotes</Text>
                  </div>
                </div>
                <Badge variant="info" label="PWA Ready" />
              </div>

              <HairlineDispatchFigure
                expanded
                label="Isometric illustration of FixMate hyperlocal radar matching a nearby specialist"
              />

              <Divider style={{ margin: '14px 0' }} />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                <div style={{ background: 'var(--bg)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <Text type="supporting" size="xs" display="block">Inspection</Text>
                  <Text size="sm" weight="bold" hasTabularNumbers style={{ color: 'var(--blue)' }}>₹50 flat</Text>
                </div>
                <div style={{ background: 'var(--bg)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <Text type="supporting" size="xs" display="block">Revisions</Text>
                  <Text size="sm" weight="bold" hasTabularNumbers>Max 3 cap</Text>
                </div>
                <div style={{ background: 'var(--bg)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <Text type="supporting" size="xs" display="block">Warranty</Text>
                  <Text size="sm" weight="bold" hasTabularNumbers style={{ color: 'var(--green)' }}>30 days</Text>
                </div>
              </div>
            </Card>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 14,
              marginTop: 40,
            }}
          >
            {[
              { val: '₹50', label: 'Standardized Doorstep Visit', tone: 'var(--blue)' },
              { val: '15 min', label: 'Target Roadside Dispatch ETA', tone: 'var(--green)' },
              { val: 'Up to 3', label: 'Customer-Approved Quote Revisions', tone: 'var(--text)' },
              { val: '30 Days', label: 'Escrow Service Protection', tone: 'var(--blue)' },
            ].map(item => (
              <Card key={item.label} padding={3} elevation="low" style={{ textAlign: 'center' }}>
                <Text size="xl" weight="bold" hasTabularNumbers justify="center" display="block" style={{ fontSize: 24, color: item.tone }}>
                  {item.val}
                </Text>
                <Text type="supporting" size="xs" justify="center" display="block" style={{ marginTop: 4 }}>
                  {item.label}
                </Text>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" style={{ padding: '72px 20px', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Badge variant="info" label="Full-spectrum service catalog" />
          <Heading level={2} justify="center" style={{ fontSize: 'clamp(26px, 3.8vw, 36px)', margin: '12px 0 10px' }}>
            What FixMate technicians fix
          </Heading>
          <Text type="supporting" justify="center" display="block" style={{ maxWidth: 560, margin: '0 auto' }}>
            Explore supported repair categories below, then download the mobile app to book and track your specialist.
          </Text>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24, flexWrap: 'wrap' }}>
            <Button
              size="sm"
              variant={activeTab === 'all' ? 'primary' : 'secondary'}
              label="All Categories"
              onClick={() => setActiveTab('all')}
            />
            {CATEGORIES.map(c => (
              <Button
                key={c.id}
                size="sm"
                variant={activeTab === c.id ? 'primary' : 'secondary'}
                icon={<ServiceIcon name={c.id} size={14} />}
                label={c.name}
                onClick={() => setActiveTab(c.id)}
              />
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 20,
          }}
        >
          {filteredCategories
            .filter(c => activeTab === 'all' || c.id === activeTab)
            .map(c => (
              <Card
                key={c.id}
                padding={4}
                elevation="low"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}
              >
                <div>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: 'var(--blue-50)',
                      color: 'var(--blue)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <ServiceIcon name={c.id} size={24} />
                  </div>

                    <Heading level={3} style={{ fontSize: 19, margin: '0 0 6px' }}>{c.name}</Heading>
                    <Text type="supporting" size="sm" display="block" style={{ marginBottom: 14, lineHeight: 1.5 }}>
                      {c.desc}
                    </Text>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {c.items.map((item, idx) => (
                        <Badge key={idx} variant="neutral" label={item.n} />
                      ))}
                    </div>
                  </div>

                  <div style={{ paddingTop: 14, borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <Text type="supporting" size="xs" display="block">Doorstep visit</Text>
                      <Text weight="bold" size="md" hasTabularNumbers style={{ color: 'var(--blue)' }}>₹50 Flat</Text>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      label="Book in App"
                      endContent={<Smartphone size={14} />}
                      onClick={() => scrollToDownload(`Download or open the FixMate mobile app to book ${c.name}.`)}
                    />
                  </div>
                </Card>
            ))}
        </div>
      </section>

      {/* Comparison Table */}
      <section
        style={{
          padding: '68px 20px',
          background: 'var(--surface)',
          borderTop: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <Badge variant="info" label="The FixMate Advantage" />
            <Heading level={2} justify="center" style={{ fontSize: 'clamp(24px, 3.5vw, 34px)', margin: '12px 0 10px' }}>
              Why homeowners choose FixMate
            </Heading>
            <Text type="supporting" justify="center" display="block" style={{ maxWidth: 540, margin: '0 auto' }}>
              Built around upfront photographic inspection and digital customer sign-off instead of guesswork pricing.
            </Text>
          </div>

          <Card padding={0} elevation="low" className="fm-compare-card" style={{ overflow: 'hidden' }}>
            <div className="fm-compare-head">
              <div>Standard Feature</div>
              <div style={{ color: '#93C5FD' }}>FixMate Network</div>
              <div style={{ color: '#94A3B8' }}>Traditional Contractors</div>
            </div>

            {[
              { f: 'Doorstep Inspection Fee', fix: 'Fixed ₹50 Transparent', trad: '₹250 - ₹500 Arbitrary' },
              { f: 'Physical Photo Diagnosis', fix: 'Mandatory on-app evidence', trad: 'Verbal claim only' },
              { f: 'Quote Approval Workflow', fix: 'Itemized digital approval', trad: 'Surprise final bill' },
              { f: 'Unforeseen Change Orders', fix: 'Requires 1-tap customer approval', trad: 'Added without consent' },
              { f: 'Dispatched Technician', fix: 'ID & Trade Verified', trad: 'Unverified subcontractors' },
              { f: 'Arrival Tracking', fix: 'Real-time GPS with ETA', trad: 'Estimated guesswork' },
              { f: 'Warranty Guarantee', fix: '30-Day Escrow Protection', trad: 'Zero after-service recourse' },
            ].map((row, idx) => (
              <div
                key={idx}
                className="fm-compare-row"
                style={{
                  borderBottom: idx < 6 ? '1px solid var(--border)' : 'none',
                  background: idx % 2 === 0 ? '#FFFFFF' : 'var(--bg)',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--text)' }}>{row.f}</div>
                <div style={{ color: 'var(--green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                  <span>{row.fix}</span>
                </div>
                <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <XCircle size={16} style={{ color: 'var(--red)', flexShrink: 0 }} />
                  <span>{row.trad}</span>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <LazySection>
        <section id="how-it-works" style={{ padding: '72px 20px', maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }}>
            <Badge variant="info" label="4-step diagnostic flow" />
            <Heading level={2} justify="center" style={{ fontSize: 'clamp(26px, 3.8vw, 36px)', margin: '12px 0 10px' }}>
              How FixMate works
            </Heading>
            <Text type="supporting" justify="center" display="block" style={{ maxWidth: 540, margin: '0 auto' }}>
              Every repair follows an auditable path from dispatch to digital escrow receipt.
            </Text>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 18,
            }}
          >
            {[
              {
                step: '01',
                title: 'Request & Match',
                desc: 'Select your item and location in the mobile app. FixMate matches the nearest verified specialist.',
                Icon: Search,
              },
              {
                step: '02',
                title: 'Live GPS Arrival',
                desc: 'Track your technician on an interactive route map and share your 4-digit OTP on arrival.',
                Icon: MapPin,
              },
              {
                step: '03',
                title: 'Photo Diagnosis',
                desc: 'The specialist documents before-condition photos and builds a transparent parts & labour quote.',
                Icon: Camera,
              },
              {
                step: '04',
                title: 'Escrow Payment',
                desc: 'Approve only the work you want done and receive an itemized digital receipt upon completion.',
                Icon: ShieldCheck,
              },
            ].map((s, idx) => {
              const Icon = s.Icon;
              return (
                <Card key={idx} padding={4} elevation="low">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: 'var(--blue-50)',
                        color: 'var(--blue)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={22} />
                    </div>
                    <Text size="xl" weight="bold" hasTabularNumbers style={{ fontSize: 24, color: 'var(--blue-tint)' }}>
                      {s.step}
                    </Text>
                  </div>
                  <Heading level={4} style={{ fontSize: 17, margin: '0 0 6px' }}>{s.title}</Heading>
                  <Text type="supporting" size="sm" display="block" style={{ lineHeight: 1.55 }}>{s.desc}</Text>
                </Card>
              );
            })}
          </div>
        </section>
      </LazySection>

      {/* 24/7 Roadside SOS Band */}
      <LazySection>
        <section
          id="roadside"
          style={{
            padding: '72px 20px',
            background: '#041836',
            color: '#FFFFFF',
          }}
        >
          <div
            style={{
              maxWidth: 1120,
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
              gap: 36,
              alignItems: 'center',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  borderRadius: 9999,
                  background: 'rgba(220, 38, 38, 0.2)',
                  border: '1px solid #EF4444',
                  color: '#FCA5A5',
                  fontSize: 12,
                  fontWeight: 700,
                  marginBottom: 16,
                }}
              >
                <Siren size={15} />
                <span>24/7 Rapid Roadside Squad</span>
              </div>

              <h2 style={{ fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 800, lineHeight: 1.15, margin: '0 0 14px', color: '#FFFFFF' }}>
                Stranded on the road?{' '}
                <span style={{ color: '#60A5FA' }}>Help dispatched from your phone.</span>
              </h2>

              <p style={{ fontSize: 15.5, color: '#CBD5E1', lineHeight: 1.6, margin: '0 0 24px' }}>
                Flat tyre, dead battery, overheating engine, or empty tank? Use the FixMate Mobile App on the go for jumpstarts, punctures, or licensed pump towing (or call 112 immediately for accidents).
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginBottom: 26 }}>
                {[
                  { title: 'Battery Jumpstart', meta: '12 min target · from ₹349' },
                  { title: 'Puncture & Flat Tyre', meta: '14 min target · from ₹199' },
                  { title: 'Tow to Petrol Pump', meta: '₹99 tow fee · no fuel delivery' },
                  { title: 'Flatbed Towing', meta: 'Workshop recovery · from ₹899' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                    }}
                  >
                    <strong style={{ fontSize: 13.5, display: 'block', color: '#FFFFFF' }}>{item.title}</strong>
                    <span style={{ fontSize: 12, color: '#93C5FD', display: 'block', marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
                      {item.meta}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Button
                  variant="destructive"
                  size="lg"
                  icon={<Download size={18} />}
                  label="Get Mobile SOS App"
                  onClick={() => scrollToDownload('Install or open the FixMate mobile app to trigger live GPS Roadside SOS.')}
                />
                <a
                  href="tel:112"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 18px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.12)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 14,
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <Phone size={15} /> Emergency 112
                </a>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                borderRadius: 18,
                padding: 28,
              }}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 18px', color: '#FFFFFF' }}>
                Roadside Safety &amp; Transparency
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  { title: 'Instant Live GPS Tracking', desc: 'Watch your mechanic navigate towards your pinned location along the route.' },
                  { title: '112 Collision & Hospital Escalation', desc: 'Built-in medical emergency safety gate with nearby hospital locator.' },
                  { title: 'Towing Fee Protection', desc: 'Fixed ₹99 towing fee on acceptance, with transparent declined inspection cap.' },
                  { title: 'Visit OTP Arrival Verification', desc: 'No roadside job begins without confirming your on-screen 4-digit OTP.' },
                ].map((pt, i) => (
                  <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <CheckCircle2 size={18} style={{ color: '#60A5FA', flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong style={{ fontSize: 14.5, color: '#FFFFFF', display: 'block' }}>{pt.title}</strong>
                      <span style={{ fontSize: 13, color: '#CBD5E1', lineHeight: 1.5 }}>{pt.desc}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </LazySection>

      {/* FixMate Escrow Guarantee */}
      <section id="guarantee" style={{ padding: '72px 20px', maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <Badge variant="success" label="Consumer protection" />
            <Heading level={2} justify="center" style={{ fontSize: 'clamp(26px, 3.8vw, 36px)', margin: '12px 0 10px' }}>
              The FixMate Escrow Shield
            </Heading>
            <Text type="supporting" justify="center" display="block" style={{ maxWidth: 560, margin: '0 auto' }}>
              Funds stay safeguarded until inspection, before/after documentation, and customer verification are complete.
            </Text>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
            {[
              {
                Icon: Lock,
                title: 'Digital Escrow Vault',
                desc: 'Payment settlement awaits your completion sign-off rather than opaque upfront cash demands.',
              },
              {
                Icon: ShieldCheck,
                title: '30-Day Service Warranty',
                desc: 'If any repaired component fails within 30 days, request warranty follow-up from your job receipt.',
              },
              {
                Icon: Headphones,
                title: 'Evidence-Backed Mediation',
                desc: 'Raise disputes with uploaded photo evidence for fast admin review and fair refund resolution.',
              },
              {
                Icon: Umbrella,
                title: 'Before & After Records',
                desc: 'Technicians record item condition before and after service so both sides remain protected.',
              },
            ].map((item, i) => {
              const Icon = item.Icon;
              return (
                <Card key={i} padding={4} elevation="low">
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'var(--green-bg)',
                      color: 'var(--green)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <Heading level={4} style={{ fontSize: 16, margin: '0 0 6px' }}>{item.title}</Heading>
                  <Text type="supporting" size="sm" display="block" style={{ lineHeight: 1.5 }}>{item.desc}</Text>
                </Card>
              );
            })}
          </div>
        </section>

      {/* For Service Providers */}
      <section
        id="providers"
        style={{
          padding: '68px 20px',
          background: 'var(--blue-50)',
          borderTop: '1px solid var(--blue-tint)',
          borderBottom: '1px solid var(--blue-tint)',
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: 36,
            alignItems: 'center',
          }}
        >
          <div>
            <Badge variant="info" label="Partner with FixMate" />
            <Heading level={2} style={{ fontSize: 'clamp(26px, 3.8vw, 36px)', margin: '12px 0 14px' }}>
              Grow your independent repair business
            </Heading>
            <Text type="supporting" display="block" style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 22 }}>
              Built for electricians, plumbers, AC technicians, and roadside mechanics. Onboard directly via the FixMate mobile app with zero bidding credits.
            </Text>

            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                'Zero bidding credits — automatic GPS proximity dispatch',
                'Guaranteed doorstep visiting fee protection',
                'Digital diagnosis & AI-assisted quote builder',
                'Transparent customer sign-off before parts installation',
              ].map((pt, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: 'var(--text)' }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <Button
              variant="primary"
              size="lg"
              label="Download Partner App"
              icon={<Download size={17} />}
              onClick={() => scrollToDownload('Get the FixMate mobile app to register as a verified service partner.')}
            />
          </div>

          <Card padding={4} elevation="low">
            <Heading level={4} style={{ fontSize: 17, margin: '0 0 14px' }}>Verified Network Specialists</Heading>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { name: 'Rakesh Kumar', trade: 'Electrical & AC Care · 215 jobs', avg: '4.8 / 5' },
                { name: 'Rohan Mehta', trade: 'Appliances & Plumbing · 142 jobs', avg: '4.7 / 5' },
                { name: 'Vikram Singh', trade: 'Roadside Rescue · Verified Pro', avg: '4.9 / 5' },
              ].map((p, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: 12,
                    background: 'var(--bg)',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <Avatar name={p.name} size="sm" />
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" weight="bold" display="block">{p.name}</Text>
                      <Text type="supporting" size="xs" display="block">{p.trade}</Text>
                    </div>
                  </div>
                  <Badge variant="success" label={p.avg} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Customer Reviews */}
      <section style={{ padding: '72px 20px', maxWidth: 1120, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Badge variant="info" label="Customer feedback" />
          <Heading level={2} justify="center" style={{ fontSize: 'clamp(26px, 3.8vw, 36px)', margin: '12px 0 8px' }}>
            Trusted across local neighborhoods
          </Heading>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {[
            {
              quote: 'My washing machine broke down on a Sunday morning. The technician arrived at Thakur Village, showed me the broken belt first, and billed ₹50 inspection plus the approved part.',
              name: 'Tushar Deshmukh',
              area: 'Thakur Village, Kandivali East',
            },
            {
              quote: 'Had a breakdown near Western Express Highway at night. Triggered Roadside SOS on the mobile app and tracked live arrival directly on the map.',
              name: 'Vikram Mehta',
              area: 'Kandivali, Mumbai',
            },
            {
              quote: 'No arbitrary rate surprises. I reviewed an itemized AC quote with before-photos right on my phone before repair started.',
              name: 'Pooja Iyer',
              area: 'Mahavir Nagar, Kandivali West',
            },
          ].map((t, i) => (
            <Card key={i} padding={4} elevation="low" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} size={15} fill="#F59E0B" color="#F59E0B" />
                  ))}
                </div>
                <Text size="sm" display="block" style={{ lineHeight: 1.6, fontStyle: 'italic' }}>
                  &ldquo;{t.quote}&rdquo;
                </Text>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <Avatar name={t.name} size="sm" />
                <div>
                  <Text size="sm" weight="bold" display="block">{t.name}</Text>
                  <Text type="supporting" size="xs" display="block">{t.area}</Text>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <LazySection>
        <section id="faq" style={{ padding: '68px 20px', background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
          <div style={{ maxWidth: 820, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 36 }}>
              <Badge variant="info" label="Questions answered" />
              <Heading level={2} justify="center" style={{ fontSize: 'clamp(26px, 3.8vw, 34px)', margin: '12px 0 8px' }}>
                Frequently asked questions
              </Heading>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {faqs.map((faq, i) => (
                <Card key={i} padding={0} elevation="low">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                    style={{
                      width: '100%',
                      padding: '16px 20px',
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      fontSize: 15.5,
                      fontWeight: 700,
                      color: 'var(--text)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        color: 'var(--blue)',
                        flexShrink: 0,
                        transform: openFaq === i ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </button>
                  {openFaq === i && (
                    <div style={{ padding: '0 20px 18px', color: 'var(--text-body)', fontSize: 14, lineHeight: 1.6 }}>
                      {faq.a}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        </section>
      </LazySection>

      {/* Contact */}
      <LazySection>
        <section id="contact" style={{ padding: '72px 20px', maxWidth: 960, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <Badge variant="info" label="Support desk" />
            <Heading level={2} justify="center" style={{ fontSize: 'clamp(26px, 3.8vw, 34px)', margin: '12px 0 8px' }}>
              We are here to help
            </Heading>
            <Text type="supporting" justify="center" display="block" style={{ maxWidth: 500, margin: '0 auto' }}>
              Questions about an active visit, warranty claim, or partner onboarding? Reach our support desk below.
            </Text>
          </div>

          <Card padding={5} elevation="low">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 32 }}>
              <div>
                <Heading level={3} style={{ fontSize: 18, margin: '0 0 12px' }}>Get in touch</Heading>
                <Text type="supporting" size="sm" display="block" style={{ lineHeight: 1.6, marginBottom: 22 }}>
                  Active 24/7 for emergency roadside dispatches and disputed ticket assistance.
                </Text>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Phone size={18} />
                    </div>
                    <div>
                      <Text size="sm" weight="bold" display="block">Emergency Helpline</Text>
                      <Text type="supporting" size="xs" hasTabularNumbers>1800-FIX-MATE</Text>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Mail size={18} />
                    </div>
                    <div>
                      <Text size="sm" weight="bold" display="block">Email Support</Text>
                      <Text type="supporting" size="xs">support@fixmate.app</Text>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--green-bg)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Clock size={18} />
                    </div>
                    <div>
                      <Text size="sm" weight="bold" display="block">Response SLA</Text>
                      <Text size="xs" weight="semibold" style={{ color: 'var(--green)' }}>Under 30 Minutes</Text>
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <TextInput
                  type="text"
                  label="Full Name"
                  placeholder="Your name"
                  value={contactForm.name}
                  onChange={val => setContactForm({ ...contactForm, name: val })}
                  width="100%"
                />

                <TextInput
                  type="email"
                  label="Email Address"
                  placeholder="you@domain.com"
                  value={contactForm.email}
                  onChange={val => setContactForm({ ...contactForm, email: val })}
                  width="100%"
                />

                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="contact-msg">Message</label>
                  <textarea
                    id="contact-msg"
                    placeholder="How can we assist you?"
                    rows={3}
                    value={contactForm.message}
                    onChange={e => setContactForm({ ...contactForm, message: e.target.value })}
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  width="100%"
                  icon={<Send size={16} />}
                  label="Submit Message"
                />
              </form>
            </div>
          </Card>
        </section>
      </LazySection>

      {/* Final Section: Download & Use FixMate Mobile App Separately */}
      <section
        id="download"
        style={{
          padding: '72px 20px',
          background: 'linear-gradient(155deg, #EBF4FF 0%, #FFFFFF 55%, #EBF4FF 100%)',
          borderTop: '1px solid var(--blue-tint)',
        }}
      >
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          <Card padding={5} elevation="med" style={{ borderRadius: 24, border: '1.5px solid var(--blue-tint)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                  <img
                    src="/app-icon-512.png"
                    alt="FixMate App Icon"
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 18,
                      objectFit: 'cover',
                      boxShadow: '0 8px 24px rgba(0, 112, 224, 0.2)',
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <Badge variant="info" label="Standalone Mobile App" />
                    <Heading level={2} style={{ fontSize: 'clamp(22px, 3vw, 28px)', margin: '6px 0 0' }}>
                      Download FixMate for Mobile
                    </Heading>
                  </div>
                </div>

                <Text type="supporting" size="md" display="block" style={{ lineHeight: 1.6, marginBottom: 18 }}>
                  Use the FixMate app separately on your phone. Install it as a standalone PWA home-screen app for instant bookings, OTP verification, live GPS tracking, and printable digital payment receipts.
                </Text>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <Button
                    variant="primary"
                    size="lg"
                    icon={<Download size={17} />}
                    label={installPrompt ? 'Install FixMate App' : 'How to Download / Install'}
                    onClick={handleInstallClick}
                  />
                  <Button
                    variant="secondary"
                    size="lg"
                    icon={<ExternalLink size={16} />}
                    label="Open Mobile App"
                    onClick={openMobileApp}
                  />
                  <Button
                    variant="ghost"
                    size="lg"
                    icon={copiedUrl ? <Check size={16} /> : <Copy size={16} />}
                    label={copiedUrl ? 'Link Copied' : 'Copy App URL'}
                    onClick={handleCopyLink}
                  />
                </div>

                <Text type="supporting" size="xs" display="block" style={{ fontFamily: 'ui-monospace, monospace' }}>
                  Mobile App URL: {mobileAppUrl.replace('?install=1', '')}
                </Text>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Card padding={3.5} variant="muted" elevation="none">
                  <Heading level={4} style={{ margin: '0 0 8px', fontSize: 15 }}>Android (Chrome / Edge)</Heading>
                  <Text type="supporting" size="sm" display="block" style={{ lineHeight: 1.55 }}>
                    Open the Mobile App URL on Chrome for Android and tap <strong>Install app</strong> (or menu <strong>⋮ → Add to Home screen</strong>) to launch FixMate like a native app.
                  </Text>
                </Card>
                <Card padding={3.5} variant="muted" elevation="none">
                  <Heading level={4} style={{ margin: '0 0 8px', fontSize: 15 }}>iPhone &amp; iPad (Safari)</Heading>
                  <Text type="supporting" size="sm" display="block" style={{ lineHeight: 1.55 }}>
                    Open the Mobile App URL in Safari, tap the <strong>Share</strong> icon, and choose <strong>Add to Home Screen</strong> to use FixMate in standalone full-screen mode.
                  </Text>
                </Card>

                {showInstallGuide && (
                  <Banner
                    status="info"
                    title="Ready to install on mobile"
                    description="Tap Open Mobile App above on your phone browser, or copy the link to your mobile device and select Add to Home Screen."
                  />
                )}
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          background: '#041836',
          color: '#FFFFFF',
          padding: '52px 20px 28px',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 36,
            marginBottom: 40,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                background: '#FFFFFF',
                padding: '8px 14px',
                borderRadius: 12,
                marginBottom: 14,
              }}
            >
              <img src="/app-icon-192.png" alt="FixMate icon" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }} />
              <img src="/fixmate-logo.png?v=2" alt="FixMate" style={{ height: 24, width: 'auto', objectFit: 'contain' }} />
            </div>
            <p style={{ fontSize: 13, color: '#CBD5E1', lineHeight: 1.6, maxWidth: 280, margin: 0 }}>
              Hyperlocal repair and 24/7 roadside assistance with upfront photo diagnosis, fixed ₹50 inspection, and escrow accountability.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF', margin: '0 0 14px' }}>Explore Website</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13, color: '#CBD5E1' }}>
              <a href="#services" style={{ color: 'inherit' }}>Service Categories</a>
              <a href="#how-it-works" style={{ color: 'inherit' }}>How it works</a>
              <a href="#roadside" style={{ color: '#FCA5A5', fontWeight: 600 }}>24/7 Roadside SOS</a>
              <a href="#guarantee" style={{ color: 'inherit' }}>Escrow Shield</a>
              <a href="#providers" style={{ color: 'inherit' }}>Partner with FixMate</a>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF', margin: '0 0 14px' }}>Support &amp; Trust</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13, color: '#CBD5E1' }}>
              <a href="#faq" style={{ color: 'inherit' }}>FAQ</a>
              <a href="#contact" style={{ color: 'inherit' }}>Contact Support</a>
              <span>Escrow Guidelines</span>
              <span>Safety &amp; Verification</span>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF', margin: '0 0 12px' }}>Use on Mobile</h4>
            <p style={{ fontSize: 13, color: '#CBD5E1', lineHeight: 1.5, margin: '0 0 14px' }}>
              Install and run the standalone FixMate mobile app independently on Android or iPhone.
            </p>
            <Button
              variant="primary"
              width="100%"
              icon={<Download size={16} />}
              label="Download Mobile App"
              onClick={() => scrollToDownload()}
            />
          </div>
        </div>

        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            paddingTop: 22,
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#94A3B8',
            gap: 12,
          }}
        >
          <div>&copy; {new Date().getFullYear()} FixMate. All rights reserved.</div>
          <div style={{ display: 'flex', gap: 16 }}>
            <span>Escrow Guidelines</span>
            <span>Safety &amp; Verification</span>
            <span>Support</span>
          </div>
        </div>
      </footer>

      <style>{`
        .fm-compare-head {
          display: grid;
          grid-template-columns: 1.4fr 1fr 1fr;
          gap: 10px;
          background: var(--blue-deep);
          color: #FFFFFF;
          padding: 14px 20px;
          font-weight: 700;
          font-size: 13px;
        }
        .fm-compare-row {
          display: grid;
          grid-template-columns: 1.4fr 1fr 1fr;
          gap: 10px;
          padding: 13px 20px;
          font-size: 13px;
          align-items: center;
        }
        @media (max-width: 640px) {
          .fm-compare-head { display: none; }
          .fm-compare-row {
            grid-template-columns: 1fr;
            gap: 6px;
            padding: 14px 16px;
          }
        }
        @media (min-width: 860px) {
          .web-desktop-nav {
            display: flex !important;
          }
          .web-mobile-toggle {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
