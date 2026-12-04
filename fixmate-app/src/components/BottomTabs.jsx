import { useNavigate, useLocation } from 'react-router-dom';
import { BarChart3, Gavel, Home, LayoutDashboard, PackageCheck, Search, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const CUSTOMER_TABS = [
  { path: '/home', Icon: Home, label: 'Home' },
  { path: '/find-providers', Icon: Search, label: 'Find Provider' },
  { path: '/profile', Icon: User, label: 'Profile' },
];

const PROVIDER_TABS = [
  { path: '/provider', Icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/provider/products', Icon: PackageCheck, label: 'Products' },
  { path: '/provider/profile', Icon: User, label: 'Profile' },
];

const ADMIN_TABS = [
  { path: '/admin', Icon: BarChart3, label: 'Reports' },
  { path: '/admin/verification', Icon: ShieldCheck, label: 'Verification' },
  { path: '/admin/disputes', Icon: Gavel, label: 'Disputes' },
];

export default function BottomTabs() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const tabs = user?.role === 'provider' ? PROVIDER_TABS : user?.role === 'admin' ? ADMIN_TABS : CUSTOMER_TABS;

  return (
    <nav className="bottom-tabs" role="tablist">
      {tabs.map(tab => {
        const active = location.pathname === tab.path;
        const Icon = tab.Icon;
        return (
          <button
            key={tab.path}
            type="button"
            className={`tab-btn${active ? ' active' : ''}`}
            onClick={() => navigate(tab.path)}
            role="tab"
            aria-selected={active}
            aria-label={tab.label}
          >
            <Icon size={20} strokeWidth={active ? 2.25 : 1.75} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
