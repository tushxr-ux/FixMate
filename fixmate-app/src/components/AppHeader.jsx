import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Avatar, AvatarStatusDot } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import {
  AlertTriangle, BarChart3, Bell, CheckCheck, Gavel, Home, Search, Wrench, Siren, History,
  LayoutDashboard, ShieldCheck, ExternalLink, MapPin, ChevronDown, LogOut, PackageCheck, User, X, Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getDisputes, getJobs, getNotifs, getProviderByUser, getProviderFlags, getProviders,
  getSavedCustomerLocation, markNotifsRead,
} from '../store';

export default function AppHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [, setNotifTick] = useState(0);

  function handleLogout() {
    setNotifOpen(false);
    logout();
    navigate('/login');
  }

  const isCustomer = user?.role === 'customer';
  const isProvider = user?.role === 'provider';
  const isAdmin = user?.role === 'admin';
  const savedLoc = getSavedCustomerLocation();

  const provRecord = isProvider && user ? getProviderByUser(user.id) : null;
  const rawNotifs = user ? getNotifs(user.id) : [];
  const provIncoming = provRecord ? getJobs({ providerId: provRecord.id }).filter(j => j.status === 'matched') : [];
  const provFlags = provRecord ? getProviderFlags(provRecord.id).filter(f => f.status !== 'dismissed') : [];
  const adminPendingProvs = isAdmin ? getProviders().filter(p => !p.verified).length : 0;
  const adminOpenDisputes = isAdmin ? getDisputes({ status: 'under_review' }).length : 0;
  const adminOpenFlags = isAdmin ? getProviderFlags().filter(f => f.status === 'open').length : 0;

  const unreadNotifCount = isAdmin
    ? adminPendingProvs + adminOpenDisputes + adminOpenFlags
    : rawNotifs.filter(n => !n.read).length + provIncoming.length + provFlags.length;

  function handleMarkAllRead() {
    if (!user) return;
    markNotifsRead(user.id);
    setNotifTick(t => t + 1);
  }

  return (
    <header className="app-header">
      <div className="app-header-inner">
        {/* Brand Logo (preserved unchanged) & Location */}
        <div className="app-header-left">
          <Link to={user ? (isProvider ? '/provider' : isAdmin ? '/admin' : '/home') : '/login'} style={{ display: 'flex', alignItems: 'center' }}>
            <img
              src="/fixmate-logo.png?v=2"
              alt="FixMate"
              style={{ height: 34, width: 'auto', objectFit: 'contain' }}
            />
          </Link>

          {isCustomer && (
            <button
              type="button"
              onClick={() => navigate('/location-picker')}
              className="location-pill"
              title="Click to change service location"
            >
              <MapPin size={15} color="var(--blue)" />
              <span className="location-pill-text" style={{ fontWeight: 600 }}>{savedLoc.area || 'Thakur Village, Kandivali'}</span>
              <ChevronDown size={14} color="var(--text-light)" />
            </button>
          )}
        </div>

        {/* Desktop Navigation Links */}
        <nav className="desktop-app-nav" aria-label="Primary navigation">
          {isCustomer && (
            <>
              <Link to="/home" className={`app-nav-link ${location.pathname === '/home' ? 'active' : ''}`}>
                <Home size={16} />
                <span>Dashboard</span>
              </Link>
              <Link to="/find-providers" className={`app-nav-link ${location.pathname === '/find-providers' ? 'active' : ''}`}>
                <Search size={16} />
                <span>Find Provider</span>
              </Link>
              <Link to="/items/electronics" className={`app-nav-link ${location.pathname.startsWith('/items') || location.pathname.startsWith('/request') ? 'active' : ''}`}>
                <Wrench size={16} />
                <span>Book Service</span>
              </Link>
              <Link to="/emergency" className={`app-nav-link emergency-link ${location.pathname === '/emergency' ? 'active' : ''}`}>
                <Siren size={16} color="var(--red)" />
                <span style={{ color: 'var(--red)', fontWeight: 700 }}>24/7 Roadside SOS</span>
              </Link>
              <Link to="/history" className={`app-nav-link ${location.pathname === '/history' ? 'active' : ''}`}>
                <History size={16} />
                <span>My Bookings</span>
              </Link>
            </>
          )}

          {isProvider && (
            <>
              <Link to="/provider" className={`app-nav-link ${location.pathname === '/provider' ? 'active' : ''}`}>
                <LayoutDashboard size={16} />
                <span>Dashboard</span>
              </Link>
              <Link to="/provider/products" className={`app-nav-link ${location.pathname === '/provider/products' ? 'active' : ''}`}>
                <PackageCheck size={16} />
                <span>Products</span>
              </Link>
              <Link to="/provider/profile" className={`app-nav-link ${location.pathname === '/provider/profile' ? 'active' : ''}`}>
                <User size={16} />
                <span>Profile</span>
              </Link>
            </>
          )}

          {isAdmin && (
            <>
              <Link to="/admin" className={`app-nav-link ${location.pathname === '/admin' ? 'active' : ''}`}>
                <BarChart3 size={16} />
                <span>Reports &amp; Money</span>
              </Link>
              <Link to="/admin/verification" className={`app-nav-link ${location.pathname === '/admin/verification' ? 'active' : ''}`}>
                <ShieldCheck size={16} />
                <span>Verification</span>
              </Link>
              <Link to="/admin/disputes" className={`app-nav-link ${location.pathname === '/admin/disputes' ? 'active' : ''}`}>
                <Gavel size={16} />
                <span>Disputes</span>
              </Link>
            </>
          )}

          <a
            href={typeof window !== 'undefined' && window.location.port === '5173' ? 'http://localhost:5174' : '/website'}
            className="app-nav-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={15} />
            <span>FixMate Website</span>
          </a>
        </nav>

        {/* User Profile & Right Actions */}
        <div className="app-header-actions">
          {isCustomer && (
            <button
              type="button"
              onClick={() => navigate('/emergency')}
              className="sos-nav-btn"
              title="24/7 Roadside Emergency Breakdown"
            >
              <Siren size={16} />
              <span>Roadside SOS</span>
            </button>
          )}

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
              {(isProvider || isAdmin) && (
                <button
                  type="button"
                  aria-label={isAdmin ? 'Admin Operations Alerts' : 'Provider Notifications & Alerts'}
                  title="Updates & Alerts"
                  onClick={() => setNotifOpen(v => !v)}
                  style={{
                    position: 'relative',
                    width: 36,
                    height: 36,
                    borderRadius: 9999,
                    border: notifOpen ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                    background: notifOpen ? 'var(--blue-50)' : 'var(--surface-2)',
                    color: unreadNotifCount > 0 ? 'var(--blue)' : 'var(--text)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Bell size={17} />
                  {unreadNotifCount > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: -3,
                        right: -3,
                        minWidth: 16,
                        height: 16,
                        borderRadius: 99,
                        padding: '0 4px',
                        background: (provFlags.length > 0 || adminOpenDisputes > 0 || adminOpenFlags > 0) ? 'var(--red, #DC2626)' : 'var(--blue)',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        lineHeight: 1,
                      }}
                    >
                      {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                aria-label={isProvider ? 'Open provider profile' : 'Open profile'}
                onClick={() => {
                  setNotifOpen(false);
                  if (isCustomer) navigate('/profile');
                  else if (isProvider) navigate('/provider/profile');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '4px 10px 4px 4px',
                  borderRadius: 9999,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  cursor: (isCustomer || isProvider) ? 'pointer' : 'default',
                  color: 'inherit',
                }}
              >
                <Avatar
                  name={user.name || 'User'}
                  size={30}
                  status={<AvatarStatusDot variant="success" />}
                  tooltip={false}
                />
                <div style={{ textAlign: 'left' }} className="user-name-wrapper">
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>
                    {user.name.split(' ')[0]}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {user.role}
                  </div>
                </div>
              </button>

              <Button
                label="Log out"
                isIconOnly
                variant="ghost"
                size="sm"
                icon={<LogOut size={16} />}
                onClick={handleLogout}
                tooltip="Log out"
              />

              {/* Provider Updates & Alerts Panel */}
              {isProvider && notifOpen && (
                <div
                  role="region"
                  aria-label="Provider updates and alerts panel"
                  style={{
                    position: 'fixed',
                    top: 60,
                    right: 12,
                    width: 'min(350px, calc(100vw - 24px))',
                    maxHeight: '70dvh',
                    overflowY: 'auto',
                    background: '#fff',
                    border: '1px solid var(--border)',
                    borderRadius: 14,
                    boxShadow: '0 16px 40px rgba(4,24,54,0.18)',
                    padding: 12,
                    zIndex: 1100,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Bell size={15} color="var(--blue)" />
                      <strong style={{ fontSize: 13.5 }}>Profile Updates &amp; Alerts</strong>
                      {unreadNotifCount > 0 && <Badge variant="info" label={`${unreadNotifCount}`} />}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {rawNotifs.some(n => !n.read) && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          style={{ border: 'none', background: 'var(--blue-50)', color: 'var(--blue)', borderRadius: 6, padding: '4px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                        >
                          <CheckCheck size={12} /> Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Close notifications"
                        onClick={() => setNotifOpen(false)}
                        style={{ border: 'none', background: 'transparent', color: 'var(--gray)', cursor: 'pointer', display: 'flex', padding: 4 }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>

                  {provFlags.map(f => (
                    <div key={f.id} style={{ padding: 9, borderRadius: 8, background: '#FEF2F2', border: '1px solid rgba(220,38,38,0.25)', fontSize: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#991B1B', fontWeight: 700, marginBottom: 2 }}>
                        <AlertTriangle size={13} />
                        <span>Customer Scam Alert · {f.date}</span>
                      </div>
                      <div style={{ color: '#7F1D1D', lineHeight: 1.4 }}>{f.details}</div>
                    </div>
                  ))}

                  {provIncoming.map(j => (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => { setNotifOpen(false); navigate(`/provider/job/${j.id}`); }}
                      style={{ textAlign: 'left', padding: 9, borderRadius: 8, background: 'var(--blue-50)', border: '1px solid rgba(0,112,224,0.22)', fontSize: 12, cursor: 'pointer', width: '100%' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--blue)', fontWeight: 700, marginBottom: 2 }}>
                        <Zap size={13} />
                        <span>{j.prioritySlaHours ? 'Priority 24h Reassigned Job' : 'New Incoming Job Request'}</span>
                      </div>
                      <div style={{ color: 'var(--text)' }}>{j.item} · {j.issue}</div>
                    </button>
                  ))}

                  {rawNotifs.map(n => (
                    <div
                      key={n.id}
                      style={{
                        padding: 9,
                        borderRadius: 8,
                        background: n.read ? 'var(--bg)' : '#F0F7FF',
                        border: '1px solid var(--border)',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginBottom: 2 }}>
                        <strong style={{ color: n.type === 'alert' ? 'var(--red)' : 'var(--text)' }}>{n.title}</strong>
                        {!n.read && <Badge variant="info" label="New" />}
                      </div>
                      <div style={{ color: 'var(--gray)', lineHeight: 1.4 }}>{n.text}</div>
                    </div>
                  ))}

                  {provFlags.length === 0 && provIncoming.length === 0 && rawNotifs.length === 0 && (
                    <div style={{ padding: '16px 8px', textAlign: 'center', fontSize: 12, color: 'var(--gray)' }}>
                      No pending alerts or updates right now. New job requests, quote approvals &amp; trust alerts appear here.
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    width="100%"
                    icon={<User size={14} />}
                    label="Open Provider Profile & Settings"
                    onClick={() => { setNotifOpen(false); navigate('/provider/profile'); }}
                  />
                </div>
              )}

              {/* Admin Ops Alerts Popover */}
              {isAdmin && notifOpen && (
                <div
                  role="region"
                  aria-label="Admin alerts panel"
                  style={{
                    position: 'fixed',
                    top: 60,
                    right: 12,
                    width: 'min(340px, calc(100vw - 24px))',
                    background: '#fff',
                    border: '1px solid var(--border)',
                    borderRadius: 14,
                    boxShadow: '0 16px 40px rgba(4,24,54,0.18)',
                    padding: 12,
                    zIndex: 1100,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
                    <strong style={{ fontSize: 13.5 }}>Admin Operations Queue</strong>
                    <button
                      type="button"
                      aria-label="Close alerts"
                      onClick={() => setNotifOpen(false)}
                      style={{ border: 'none', background: 'transparent', color: 'var(--gray)', cursor: 'pointer', display: 'flex', padding: 4 }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    width="100%"
                    icon={<ShieldCheck size={14} />}
                    label={`Pending Verifications (${adminPendingProvs})`}
                    onClick={() => { setNotifOpen(false); navigate('/admin/verification'); }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    width="100%"
                    icon={<Gavel size={14} />}
                    label={`Disputes (${adminOpenDisputes}) & Scam Flags (${adminOpenFlags})`}
                    onClick={() => { setNotifOpen(false); navigate('/admin/disputes'); }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <Button label="Sign In" variant="secondary" size="sm" onClick={() => navigate('/login')} />
              <Button label="Register" variant="primary" size="sm" onClick={() => navigate('/signup')} />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
