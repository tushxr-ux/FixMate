import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CarFront,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Receipt,
  Shield,
  ShieldCheck,
  User,
  Wrench,
  Zap,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getProviders, getUserById, getJobs } from '../../store';

const WEBSITE_URL =
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:5174'
    : '/website';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function performLogin(em, pw) {
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 450));
    const user = login(em, pw);
    setLoading(false);

    if (!user) {
      setError('Incorrect email or password. Please try again.');
      return;
    }

    toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    if (user.role === 'provider') navigate('/provider');
    else if (user.role === 'admin') navigate('/admin');
    else navigate('/home');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    await performLogin(email, password);
  }

  function handleDemoClick(em, pw) {
    setEmail(em);
    setPassword(pw);
    performLogin(em, pw);
  }

  return (
    <div style={{
      width: '100%',
      minHeight: '100dvh',
      display: 'flex',
      background: 'var(--bg)',
      color: 'var(--text)',
    }}>
      {/* Left Brand Panel (Desktop) */}
      <div
        className="auth-brand-panel"
        style={{
          flex: '0 0 44%',
          background: 'linear-gradient(155deg, #F7FAFF 0%, #EBF4FF 62%, #DCEBFF 100%)',
          color: '#071A33',
          padding: '52px 44px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderRight: '1px solid #DCE6F4',
          borderTop: '3px solid #0070E0',
        }}
      >
        <div>
          <a
            href={WEBSITE_URL}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 40, textDecoration: 'none' }}
          >
            <img
              src="/fixmate-logo.png?v=2"
              alt="FixMate"
              style={{ height: 42, width: 'auto', objectFit: 'contain' }}
            />
          </a>

          <h1 style={{
            fontSize: 'clamp(28px, 3.2vw, 36px)',
            fontWeight: 800,
            lineHeight: 1.18,
            letterSpacing: '-0.025em',
            margin: '0 0 16px',
            color: '#041836',
          }}>
            Fair Diagnosis.<br />
            Zero Surprise Bills.
          </h1>

          <p style={{
            fontSize: 15,
            lineHeight: 1.6,
            color: '#475E7B',
            maxWidth: 380,
            margin: '0 0 32px',
          }}>
            India&apos;s open hyperlocal network for home repair and 24/7 roadside assistance. Verified specialists dispatched to your location in minutes.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { Icon: BadgeCheck, text: '100% Police & Trade-Verified Specialists' },
              { Icon: Receipt, text: 'Fixed ₹50 Visit Fee & Itemized Digital Quotes' },
              { Icon: MapPin, text: 'Real-time GPS Tracking with Exact ETA' },
              { Icon: CarFront, text: '24/7 Roadside Breakdown SOS Squad' },
              { Icon: ShieldCheck, text: '30-Day Escrow Protected Service Warranty' },
            ].map((f, i) => {
              const Icon = f.Icon;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: '#071A33', fontWeight: 500 }}>
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #CCE2FF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Icon size={17} style={{ color: '#0070E0' }} />
                  </div>
                  <span>{f.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Customer testimonial quote */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #CCE2FF',
          borderRadius: 12,
          padding: '16px 20px',
          marginTop: 40,
        }}>
          <p style={{ fontSize: 13, color: '#071A33', fontStyle: 'italic', margin: '0 0 8px', lineHeight: 1.5 }}>
            &ldquo;The technician showed me the photo diagnosis before fixing my washing machine. Super fair and transparent!&rdquo;
          </p>
          <div style={{ fontSize: 12, color: '#0070E0', fontWeight: 600 }}>
            — Tushar S., Verified Customer in Thakur Village, Kandivali
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 'clamp(20px, 4vw, 32px) clamp(14px, 4vw, 24px)',
        overflowY: 'auto',
      }}>
        <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ textAlign: 'center' }}>
            <a href={WEBSITE_URL} style={{ display: 'inline-block', textDecoration: 'none' }}>
              <img
                src="/fixmate-logo.png?v=2"
                alt="FixMate"
                style={{
                  height: 40,
                  width: 'auto',
                  objectFit: 'contain',
                  margin: '0 auto 12px',
                  cursor: 'pointer',
                }}
              />
            </a>
            <Heading level={2} justify="center" style={{ fontSize: 24, margin: '0 0 4px' }}>
              Sign in to FixMate
            </Heading>
            <Text type="supporting" size="sm" justify="center" display="block">
              Manage your repair bookings or provider account
            </Text>
          </div>

          {/* Quick 1-Click Instant Demo Logins */}
          <Card variant="blue" padding={3} elevation="none">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--blue)' }}>
                <Zap size={14} /> 1-Click Instant Demo Login
              </span>
              <Text type="supporting" size="xs">No password needed</Text>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(88px, 1fr))', gap: 8 }}>
              {[
                { label: 'Customer', sub: 'Book & Track', email: 'tushar@demo.com', pw: 'demo', Icon: User, tint: '#EFF6FF', fg: 'var(--blue)' },
                { label: 'Provider', sub: 'Accept Jobs', email: 'rakesh@demo.com', pw: 'demo', Icon: Wrench, tint: '#ECFDF5', fg: '#059669' },
                { label: 'Admin', sub: 'Disputes & Pros', email: 'admin@fixmate.com', pw: 'admin', Icon: Shield, tint: '#EFF6FF', fg: '#1E40AF' },
              ].map(d => {
                const Icon = d.Icon;
                return (
                  <ClickableCard
                    key={d.label}
                    padding={2}
                    elevation="low"
                    isDisabled={loading}
                    onClick={() => handleDemoClick(d.email, d.pw)}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}
                  >
                    <div style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: d.tint,
                      color: d.fg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Icon size={16} />
                    </div>
                    <Text size="xs" weight="bold" justify="center">{d.label}</Text>
                    <Text type="supporting" size="xs" justify="center" style={{ fontSize: 10 }}>{d.sub}</Text>
                  </ClickableCard>
                );
              })}
            </div>
          </Card>

          {/* All demo providers */}
          <Card variant="muted" padding={3} elevation="none">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--blue)', marginBottom: 4 }}>
              <Wrench size={14} />
              <span>All demo providers</span>
            </div>
            <Text type="supporting" size="xs" display="block" style={{ marginBottom: 10, lineHeight: 1.45 }}>
              Sign in as any provider to open their dashboard and OTP gate. Demo password: &ldquo;demo&rdquo;.
            </Text>
            <List hasDividers density="compact">
              {getProviders().map(p => {
                const u = getUserById(p.userId);
                if (!u) return null;
                const liveJobs = getJobs({ providerId: p.id }).filter(j =>
                  ['matched', 'accepted', 'diagnosing', 'quote_sent', 'in_progress'].includes(j.status));
                return (
                  <ListItem
                    key={p.id}
                    label={p.name}
                    description={
                      <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                        <span>{(p.categories || []).join(', ') || 'General Repair'}</span>
                        <Badge variant={p.available ? 'success' : 'neutral'} label={p.available ? 'Online' : 'Offline'} />
                        {liveJobs.length > 0 && (
                          <Badge variant="warning" label={`${liveJobs.length} active`} />
                        )}
                      </span>
                    }
                    startContent={<Avatar name={p.name} size="sm" />}
                    endContent={
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isDisabled={loading}
                        label="Login"
                        onClick={() => handleDemoClick(u.email, 'demo')}
                      />
                    }
                  />
                );
              })}
            </List>
          </Card>

          <Divider label="or sign in with credentials" />

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <TextInput
              type="email"
              label="Email Address"
              placeholder="name@example.com"
              value={email}
              onChange={val => setEmail(val)}
              startIcon={<Mail size={16} style={{ color: 'var(--muted)' }} />}
              autoComplete="email"
              width="100%"
              status={error ? { type: 'error' } : undefined}
            />

            <div className="field" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label htmlFor="login-password" style={{ margin: 0 }}>Password</label>
                <button
                  type="button"
                  onClick={() => toast.info('For demo accounts, use password "demo" (or "admin" for admin).')}
                  style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: 'var(--blue)', cursor: 'pointer', fontWeight: 600 }}
                >
                  Forgot password?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={error ? 'err' : ''}
                  style={{ paddingLeft: 38, paddingRight: 40 }}
                />
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted)',
                    pointerEvents: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--muted)',
                    padding: 4,
                    display: 'flex',
                  }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && <Banner status="error" title="Sign in failed" description={error} />}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              width="100%"
              isLoading={loading}
              icon={<LogIn size={18} />}
              label={loading ? 'Signing in...' : 'Sign In to FixMate'}
            />
          </form>

          <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
            Don&apos;t have an account?{' '}
            <Link to="/signup" style={{ color: 'var(--blue)', fontWeight: 700 }}>
              Create an account
            </Link>
          </div>

          <div style={{ textAlign: 'center' }}>
            <a
              href={WEBSITE_URL}
              style={{
                fontSize: 13,
                color: 'var(--text-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={16} />
              <span>Visit FixMate Website</span>
            </a>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .auth-brand-panel {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
