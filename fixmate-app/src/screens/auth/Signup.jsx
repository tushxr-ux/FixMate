import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  ShieldCheck,
  User,
  UserPlus,
  Wrench,
  Zap,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES } from '../../store';

// §6.2: sub-skill menu — flat list so provider just checks what they know
const PROVIDER_SKILLS = [
  'AC & Fridge repair', 'TV & electronics', 'General wiring', 'Washing machine',
  'Microwave & oven', 'Leak & fittings', 'Blockage clearing', 'Tap fitting',
  'Roadside & towing', 'Battery & tyre', 'Bike / car service', 'Painting', 'Carpentry',
];

const WEBSITE_URL =
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:5174'
    : '/website';

export default function Signup() {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('customer');
  const [bizName, setBizName] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [selectedCats, setSelectedCats] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function toggleCat(id) {
    setSelectedCats(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  function toggleSkill(s) {
    setSelectedSkills(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Please enter your full name.'); return; }
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    if (password.length < 4) { setError('Password must be at least 4 characters.'); return; }
    if (role === 'provider' && selectedCats.length === 0) {
      setError('Please select at least one service category you work in.');
      return;
    }

    setLoading(true);
    await new Promise(r => setTimeout(r, 500));
    const result = signup({ name, email, password, phone, role, businessName: bizName, specialties: selectedSkills, categories: selectedCats });
    setLoading(false);

    if (result.error) { setError(result.error); return; }
    toast.success('Account created! Welcome to FixMate.');
    if (role === 'provider') navigate('/provider');
    else navigate('/home');
  }

  const roles = [
    { id: 'customer', Icon: User, label: 'Customer', sub: 'Hire Pros' },
    { id: 'provider', Icon: Wrench, label: 'Service Pro', sub: 'Earn Money' },
  ];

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
            Join India&apos;s Most Trusted Repair Platform
          </h1>

          <p style={{
            fontSize: 15,
            lineHeight: 1.6,
            color: '#475E7B',
            maxWidth: 380,
            margin: '0 0 32px',
          }}>
            Whether you need a reliable fix at home or want to grow your independent service business, FixMate provides upfront diagnosis and payment protection.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { Icon: Zap, text: 'Instant On-Demand Matching in 60s' },
              { Icon: Lock, text: 'Escrow Payment Hold — Pay only when satisfied' },
              { Icon: ShieldCheck, text: '30-Day Service Warranty on all repairs' },
              { Icon: Headphones, text: '24/7 Roadside & Household Helpdesk' },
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

        <div style={{
          background: '#FFFFFF',
          border: '1px solid #CCE2FF',
          borderRadius: 12,
          padding: '16px 20px',
          marginTop: 40,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#041836', fontWeight: 600 }}>
            <ShieldCheck size={17} style={{ color: '#0070E0' }} />
            <span>100% Data &amp; Payment Privacy Guaranteed</span>
          </div>
          <div style={{ fontSize: 12, color: '#475E7B', marginTop: 4 }}>
            Escrow payment accountability for every scheduled and on-demand booking.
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
              Create Account
            </Heading>
            <Text type="supporting" size="sm" justify="center" display="block">
              Join thousands of satisfied homeowners and verified technicians
            </Text>
          </div>

          {/* Role Grid */}
          <div>
            <Text size="sm" weight="semibold" display="block" style={{ marginBottom: 8 }}>
              I want to register as:
            </Text>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {roles.map(r => {
                const Icon = r.Icon;
                const isSelected = role === r.id;
                return (
                  <ClickableCard
                    key={r.id}
                    padding={2.5}
                    variant={isSelected ? 'blue' : 'default'}
                    elevation="low"
                    onClick={() => setRole(r.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: isSelected ? 'var(--blue)' : '#F1F5F9',
                        color: isSelected ? '#FFFFFF' : '#64748B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        <Icon size={18} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" weight="bold" display="block">{r.label}</Text>
                        <Text type="supporting" size="xs" display="block">{r.sub}</Text>
                      </div>
                    </div>
                  </ClickableCard>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <TextInput
              type="text"
              label="Full Name"
              placeholder="e.g. Tushar Salunkhe"
              value={name}
              onChange={val => setName(val)}
              width="100%"
            />

            {role === 'provider' && (
              <TextInput
                type="text"
                label="Business / Trade Name"
                placeholder="e.g. Sharma Appliance & Electricals"
                value={bizName}
                onChange={val => setBizName(val)}
                width="100%"
              />
            )}

            {role === 'provider' && (
              <div className="field" style={{ marginBottom: 0 }}>
                <label>
                  Service Categories{' '}
                  <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--gray)' }}>
                    (select all you work in)
                  </span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {CATEGORIES.map(c => {
                    const active = selectedCats.includes(c.id);
                    return (
                      <Button
                        key={c.id}
                        type="button"
                        size="sm"
                        variant={active ? 'primary' : 'secondary'}
                        label={c.name}
                        onClick={() => toggleCat(c.id)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {role === 'provider' && (
              <div className="field" style={{ marginBottom: 0 }}>
                <label>
                  Your Specialties{' '}
                  <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--gray)' }}>
                    (select all that apply)
                  </span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {PROVIDER_SKILLS.map(s => {
                    const active = selectedSkills.includes(s);
                    return (
                      <Button
                        key={s}
                        type="button"
                        size="sm"
                        variant={active ? 'primary' : 'secondary'}
                        label={s}
                        onClick={() => toggleSkill(s)}
                      />
                    );
                  })}
                </div>
                <Text type="supporting" size="xs" display="block" style={{ marginTop: 6 }}>
                  New providers start with a 3 km service radius. This expands to 5 km after 5 jobs &amp; ≥4.0 rating.
                </Text>
              </div>
            )}

            <TextInput
              type="email"
              label="Email Address"
              placeholder="name@example.com"
              value={email}
              onChange={val => setEmail(val)}
              autoComplete="email"
              width="100%"
            />

            <TextInput
              type="tel"
              label="Phone Number (Optional)"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={val => setPhone(val)}
              autoComplete="tel"
              width="100%"
            />

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="reg-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 4 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ paddingRight: 40 }}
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

            {error && <Banner status="error" title="Could not create account" description={error} />}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              width="100%"
              isLoading={loading}
              icon={<UserPlus size={18} />}
              label={loading ? 'Creating account...' : 'Create FixMate Account'}
            />
          </form>

          <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--blue)', fontWeight: 700 }}>
              Sign in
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
