import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import RequireAuth from './components/RequireAuth';
import AppHeader from './components/AppHeader';
import SplashScreen from './components/SplashScreen';

const RouterLink = ({ href, ...props }) => <Link to={href || '#'} {...props} />;

// ── Lazy-loaded Route Components (Dynamic Code Splitting) ──────────
const Login = lazy(() => import('./screens/auth/Login'));
const Signup = lazy(() => import('./screens/auth/Signup'));
const Website = lazy(() => import('./screens/public/Website'));
const VerifyProduct = lazy(() => import('./screens/public/VerifyProduct'));

// Customer
const Home = lazy(() => import('./screens/customer/Home'));
const FindProviders = lazy(() => import('./screens/customer/FindProviders'));
const Items = lazy(() => import('./screens/customer/Items'));
const Request = lazy(() => import('./screens/customer/Request'));
const LocationPicker = lazy(() => import('./screens/customer/LocationPicker'));
const Matching = lazy(() => import('./screens/customer/Matching'));
const ProviderAssigned = lazy(() => import('./screens/customer/ProviderAssigned'));
const Tracking = lazy(() => import('./screens/customer/Tracking'));
const Quote = lazy(() => import('./screens/customer/Quote'));
const Complete = lazy(() => import('./screens/customer/Complete'));
const Done = lazy(() => import('./screens/customer/Done'));
const History = lazy(() => import('./screens/customer/History'));
const JobDetail = lazy(() => import('./screens/customer/JobDetail'));
const Profile = lazy(() => import('./screens/customer/Profile'));
const Emergency = lazy(() => import('./screens/customer/Emergency'));
const ProviderProfile = lazy(() => import('./screens/customer/ProviderProfile'));
const NoProvider = lazy(() => import('./screens/customer/NoProvider'));
const Dispute = lazy(() => import('./screens/customer/Dispute'));

// Provider
const ProviderDashboard = lazy(() => import('./screens/provider/Dashboard'));
const ProviderProducts = lazy(() => import('./screens/provider/Products'));
const ProviderProfilePage = lazy(() => import('./screens/provider/Profile'));
const ProviderJob = lazy(() => import('./screens/provider/Job'));
const Diagnose = lazy(() => import('./screens/provider/Diagnose'));
const ProviderQuote = lazy(() => import('./screens/provider/ProviderQuote'));

// Admin
const AdminDashboard = lazy(() => import('./screens/admin/Dashboard'));
const AdminProfileDetail = lazy(() => import('./screens/admin/ProfileDetail'));

function isMobileDevice() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || navigator.vendor || window.opera || '';
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  // matchMedia is the most reliable way — innerWidth can be wrong before layout
  const isSmallScreen = window.matchMedia('(max-width: 768px)').matches;
  return isMobileUA || isSmallScreen;
}

function isStandaloneAppLaunch() {
  if (typeof window === 'undefined') return false;
  const qs = new URLSearchParams(window.location.search);
  if (qs.has('app') || qs.has('install') || qs.has('source')) return true;
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function shouldRedirectRootToWebsite() {
  return !isMobileDevice() && !isStandaloneAppLaunch();
}

// PWA install prompt — shown once per device
function InstallBanner() {
  const toast = useToast();
  const [show, setShow] = React.useState(() => {
    const wantsInstall = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('install');
    return wantsInstall || (!localStorage.getItem('pwa_install_dismissed') && isMobileDevice());
  });

  React.useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      window.__deferredInstallPrompt = e;
      if (!localStorage.getItem('pwa_install_dismissed')) setShow(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Hooks must run unconditionally, before the early return below:
  // on the three tabbed screens (Home/History/Profile) the fixed
  // bottom-tabs occupy ~72px at the viewport bottom. A banner pinned
  // to bottom:0 would cover them. So on those routes the banner floats
  // above the tabs; everywhere else (Request, LocationPicker, auth…)
  // it stays pinned to the bottom, clear of the .body 84px padding.
  const { pathname } = useLocation();
  const hasBottomTabs = ['/home', '/find-providers', '/history', '/profile', '/provider', '/provider/products', '/provider/profile', '/admin', '/admin/verification', '/admin/disputes'].includes(pathname);
  const bannerBottom = hasBottomTabs ? 'calc(72px + var(--safe-b, 0px))' : 0;

  if (!show) return null;

  const dismiss = () => {
    localStorage.setItem('pwa_install_dismissed', '1');
    setShow(false);
  };

  const install = async () => {
    const evt = window.__deferredInstallPrompt;
    if (evt) {
      evt.prompt();
      await evt.userChoice;
      window.__deferredInstallPrompt = null;
      dismiss();
      return;
    }
    toast?.info('Android Chrome: tap menu -> "Install app". iPhone Safari: Share -> "Add to Home Screen".');
  };

  return (
    <div style={{
      position: 'fixed', bottom: bannerBottom, left: 0, right: 0, zIndex: 9999,
      background: 'var(--blue-deep, #041836)', color: '#fff',
      borderTop: '1px solid rgba(255,255,255,0.12)',
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 16px',
      boxShadow: '0 -8px 24px rgba(4,24,54,0.28)',
      fontFamily: 'inherit'
    }}>
      <img src="/app-icon-192.png" alt="FixMate" style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, objectFit: 'cover', background: '#fff' }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Install FixMate Mobile App</div>
        <div style={{ fontSize: 12, opacity: 0.85 }}>Standalone home-screen app for instant SOS &amp; booking</div>
      </div>
      <Button label="Install" variant="primary" size="sm" onClick={install} />
      <button onClick={dismiss} style={{
        background: 'transparent', color: '#fff', border: 'none',
        fontSize: 20, cursor: 'pointer', padding: '0 6px', lineHeight: 1, flexShrink: 0
      }} aria-label="Dismiss">×</button>
    </div>
  );
}

function RouteLoader() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      flex: 1
    }}>
      <div style={{
        width: 32,
        height: 32,
        border: '3px solid #E2E8F0',
        borderTopColor: 'var(--blue, #1A56DB)',
        borderRadius: '50%',
        animation: 'routeSpin 0.7s linear infinite'
      }} />
      <style>{`
        @keyframes routeSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showSplash, setShowSplash] = React.useState(() => {
    if (typeof window === 'undefined') return false;
    const qs = new URLSearchParams(window.location.search);
    if (qs.has('nosplash')) return false;
    const p = window.location.pathname;
    if (p === '/website' || p.startsWith('/verify')) return false;
    if (p === '/' && shouldRedirectRootToWebsite()) return false;
    if (p === '/' || p === '/splash' || qs.has('splash')) return true;
    const seen = sessionStorage.getItem('fm_splash_seen') === '1';
    return !seen && (p === '/login' || p === '/signup');
  });

  const dismissSplash = React.useCallback(() => {
    try {
      sessionStorage.setItem('fm_splash_seen', '1');
    } catch {
      // Ignore storage failures
    }
    setShowSplash(false);
  }, []);

  // 1. Explicit Marketing Website (also served standalone on port 5174)
  if (location.pathname === '/website') {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Website />
      </Suspense>
    );
  }

  // 1b. Public Product Barcode Verification Route (no login required)
  if (location.pathname === '/verify' || location.pathname.startsWith('/verify/')) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/verify" element={<VerifyProduct />} />
          <Route path="/verify/:code" element={<VerifyProduct />} />
        </Routes>
      </Suspense>
    );
  }

  const defaultDest = user
    ? (user.role === 'provider' ? '/provider' : user.role === 'admin' ? '/admin' : '/home')
    : '/login';

  // Explicit '/splash' preview route replays animation and enters the app
  if (location.pathname === '/splash') {
    return (
      <SplashScreen
        visible
        onDone={() => {
          dismissSplash();
          navigate(defaultDest, { replace: true });
        }}
      />
    );
  }

  let pageView;
  if (location.pathname === '/') {
    if (shouldRedirectRootToWebsite()) {
      return <Navigate to="/website" replace />;
    }
    pageView = <Navigate to={defaultDest} replace />;
  } else if (location.pathname === '/login') {
    pageView = (
      <Suspense fallback={<RouteLoader />}>
        <Login />
      </Suspense>
    );
  } else if (location.pathname === '/signup') {
    pageView = (
      <Suspense fallback={<RouteLoader />}>
        <Signup />
      </Suspense>
    );
  } else {
    pageView = (
      <div className="web-app-shell">
        <AppHeader />
        <main className="web-app-content">
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              {/* Customer Booking & Dashboard */}
              <Route path="/home" element={
                <RequireAuth requiredRole="customer"><Home /></RequireAuth>
              } />
              <Route path="/find-providers" element={
                <RequireAuth requiredRole="customer"><FindProviders /></RequireAuth>
              } />
              <Route path="/items/:categoryId" element={
                <RequireAuth requiredRole="customer"><Items /></RequireAuth>
              } />
              <Route path="/request/:categoryId/:itemName" element={
                <RequireAuth requiredRole="customer"><Request /></RequireAuth>
              } />
              <Route path="/location-picker" element={
                <RequireAuth requiredRole="customer"><LocationPicker /></RequireAuth>
              } />
              <Route path="/matching/:jobId" element={
                <RequireAuth requiredRole="customer"><Matching /></RequireAuth>
              } />
              <Route path="/no-provider" element={
                <RequireAuth requiredRole="customer"><NoProvider /></RequireAuth>
              } />
              <Route path="/provider-assigned/:jobId" element={
                <RequireAuth requiredRole="customer"><ProviderAssigned /></RequireAuth>
              } />
              <Route path="/tracking/:jobId" element={
                <RequireAuth requiredRole="customer"><Tracking /></RequireAuth>
              } />
              <Route path="/quote/:jobId" element={
                <RequireAuth requiredRole="customer"><Quote /></RequireAuth>
              } />
              <Route path="/complete/:jobId" element={
                <RequireAuth requiredRole="customer"><Complete /></RequireAuth>
              } />
              <Route path="/done/:jobId" element={
                <RequireAuth requiredRole="customer"><Done /></RequireAuth>
              } />
              <Route path="/history" element={
                <RequireAuth requiredRole="customer"><History /></RequireAuth>
              } />
              <Route path="/job/:jobId" element={
                <RequireAuth requiredRole="customer"><JobDetail /></RequireAuth>
              } />
              <Route path="/dispute/:jobId" element={
                <RequireAuth requiredRole="customer"><Dispute /></RequireAuth>
              } />
              <Route path="/profile" element={
                <RequireAuth requiredRole="customer"><Profile /></RequireAuth>
              } />
              <Route path="/emergency" element={
                <RequireAuth requiredRole="customer"><Emergency /></RequireAuth>
              } />
              <Route path="/provider-profile/:providerId" element={
                <RequireAuth><ProviderProfile /></RequireAuth>
              } />

              {/* Provider Portal */}
              <Route path="/provider" element={
                <RequireAuth requiredRole="provider"><ProviderDashboard /></RequireAuth>
              } />
              <Route path="/provider/products" element={
                <RequireAuth requiredRole="provider"><ProviderProducts /></RequireAuth>
              } />
              <Route path="/provider/profile" element={
                <RequireAuth requiredRole="provider"><ProviderProfilePage /></RequireAuth>
              } />
              <Route path="/provider/job/:jobId" element={
                <RequireAuth requiredRole="provider"><ProviderJob /></RequireAuth>
              } />
              <Route path="/provider/diagnose/:jobId" element={
                <RequireAuth requiredRole="provider"><Diagnose /></RequireAuth>
              } />
              <Route path="/provider/quote/:jobId" element={
                <RequireAuth requiredRole="provider"><ProviderQuote /></RequireAuth>
              } />

              {/* Admin Management */}
              <Route path="/admin" element={
                <RequireAuth requiredRole="admin"><AdminDashboard /></RequireAuth>
              } />
              <Route path="/admin/verification" element={
                <RequireAuth requiredRole="admin"><AdminDashboard /></RequireAuth>
              } />
              <Route path="/admin/disputes" element={
                <RequireAuth requiredRole="admin"><AdminDashboard /></RequireAuth>
              } />
              <Route path="/admin/profile/:kind/:id" element={
                <RequireAuth requiredRole="admin"><AdminProfileDetail /></RequireAuth>
              } />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    );
  }

  return (
    <>
      <SplashScreen visible={showSplash} onDone={dismissSplash} />
      {pageView}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LinkProvider component={RouterLink}>
        <AuthProvider>
          <ToastProvider>
            <AppLayout />
            <InstallBanner />
          </ToastProvider>
        </AuthProvider>
      </LinkProvider>
    </BrowserRouter>
  );
}
