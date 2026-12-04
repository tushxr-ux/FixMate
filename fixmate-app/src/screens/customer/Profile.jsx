import { useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut, Wallet } from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getJobs, getUserById, getProvider, fmt } from '../../store';
import TopBar from '../../components/TopBar';
import BottomTabs from '../../components/BottomTabs';

export default function Profile() {
  const { user: sessionUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast    = useToast();

  // ONE source for everything: the store record, not the AuthContext
  // snapshot taken at login/signup.
  const user = sessionUser ? (getUserById(sessionUser.id) || sessionUser) : null;
  const jobs = user ? getJobs({ customerId: user.id }) : [];
  const completed = jobs.filter(j => j.status === 'completed').length;

  const statusConfig = {
    completed:             { variant: 'success', label: 'Completed' },
    quote_rejected:        { variant: 'neutral', label: 'Visiting fee only' },
    cancelled_by_customer: { variant: 'neutral', label: 'Cancelled' },
    cancelled_by_provider: { variant: 'neutral', label: 'Cancelled' },
    in_progress:           { variant: 'info',    label: 'In progress' },
    matched:               { variant: 'info',    label: 'Provider assigned' },
    accepted:              { variant: 'info',    label: 'Provider assigned' },
    diagnosing:            { variant: 'info',    label: 'In progress' },
    quote_sent:            { variant: 'info',    label: 'Quote sent' },
    pending:               { variant: 'warning', label: 'Pending' },
  };

  const wallet = user?.wallet || { balance: 500, holds: [] };
  const holds  = wallet.holds || [];
  const totalHold = holds.reduce((s, h) => s + h.amount, 0);

  function handleLogout() {
    logout();
    toast('Logged out.', '');
    navigate('/login');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <TopBar title="Profile" back={false} />

      <div className="body screen-enter" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card padding={4} elevation="low">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Avatar name={user?.name || 'User'} size="xl" />
            <div style={{ minWidth: 0 }}>
              <Heading level={3} style={{ margin: '0 0 2px', fontSize: 18 }}>{user?.name}</Heading>
              <Text type="supporting" size="sm" display="block">{user?.phone || 'No phone set'}</Text>
              <Text type="supporting" size="xs" display="block" style={{ marginTop: 2, overflowWrap: 'break-word' }}>
                {user?.address || 'Address not set'}
              </Text>
            </div>
          </div>
        </Card>

        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>My details</p>
          <Card padding={3} elevation="low">
            {[
              { label: 'Name',    value: user?.name },
              { label: 'Phone',   value: user?.phone },
              { label: 'Email',   value: user?.email },
              { label: 'Address', value: user?.address },
            ].map(({ label, value }, idx) => (
              <div
                key={label}
                className="line-item"
                style={{
                  padding: '9px 0',
                  borderBottom: idx < 3 ? '1px solid var(--border)' : 'none',
                }}
              >
                <div className="li-label" style={{ fontSize: 13 }}><strong>{label}</strong></div>
                {/* whiteSpace normal + minWidth 0 prevent phone-width overflow */}
                <div
                  className="li-value"
                  style={{
                    fontSize: 13,
                    textAlign: 'right',
                    maxWidth: '65%',
                    minWidth: 0,
                    whiteSpace: 'normal',
                    overflowWrap: 'break-word',
                  }}
                >
                  {value || 'Not set'}
                </div>
              </div>
            ))}
          </Card>
        </div>

        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Activity</p>
          <div className="stat-row" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 0 }}>
            <Card padding={3} elevation="low" style={{ textAlign: 'center' }}>
              <Text weight="bold" size="xl" hasTabularNumbers justify="center" display="block" style={{ fontSize: 24 }}>
                {jobs.length}
              </Text>
              <Text type="supporting" size="xs" justify="center" display="block">Total jobs</Text>
            </Card>
            <Card padding={3} elevation="low" style={{ textAlign: 'center' }}>
              <Text weight="bold" size="xl" hasTabularNumbers justify="center" display="block" style={{ fontSize: 24, color: 'var(--green)' }}>
                {completed}
              </Text>
              <Text type="supporting" size="xs" justify="center" display="block">Completed</Text>
            </Card>
          </div>
        </div>

        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Wallet</p>
          <Card padding={3} elevation="low">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: holds.length ? 12 : 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'var(--blue-50)',
                    color: 'var(--blue)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Wallet size={19} />
                </div>
                <div>
                  <Text weight="bold" hasTabularNumbers display="block" style={{ fontSize: 16 }}>
                    {fmt(wallet.balance)}
                  </Text>
                  <Text type="supporting" size="xs" display="block">Available balance</Text>
                </div>
              </div>
              {holds.length > 0 && (
                <Badge variant="warning" label={`${fmt(totalHold)} on hold`} />
              )}
            </div>
            {holds.map((h, i) => (
              <div
                key={i}
                style={{
                  padding: '8px 0',
                  borderTop: '1px solid var(--border)',
                  fontSize: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#92400E',
                }}
              >
                <span>Hold for job #{h.jobId.slice(-6)} — scheduled booking</span>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(h.amount)}</strong>
              </div>
            ))}
            {holds.length === 0 && (
              <Text type="supporting" size="xs" display="block" style={{ marginTop: 8 }}>
                No active holds · holds appear for scheduled bookings
              </Text>
            )}
          </Card>
        </div>

        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>My service history</p>
          {jobs.length === 0 ? (
            <Card padding={3} variant="muted" elevation="none">
              <Text type="supporting" size="sm">
                No service history yet — book your first repair and it will appear here.
              </Text>
            </Card>
          ) : (
            <Card padding={1} elevation="low">
              <List hasDividers density="compact">
                {jobs.map(j => {
                  const prov = j.providerId ? getProvider(j.providerId) : null;
                  const cfg = statusConfig[j.status] || { variant: 'neutral', label: j.status };
                  const issueShort = j.issue && j.issue.length > 40 ? `${j.issue.slice(0, 40)}...` : (j.issue || '');
                  return (
                    <ListItem
                      key={j.id}
                      label={j.item}
                      description={
                        <Text type="supporting" size="xs" hasTabularNumbers>
                          {issueShort ? `${issueShort} · ` : ''}
                          {prov?.name || 'Provider not assigned yet'} · {j.date} · ₹{(j.total || 0).toLocaleString('en-IN')}
                        </Text>
                      }
                      startContent={<Avatar name={prov?.name || j.item} size="sm" />}
                      endContent={
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Badge variant={cfg.variant} label={cfg.label} />
                          <ChevronRight size={15} style={{ color: 'var(--muted)' }} />
                        </div>
                      }
                      onClick={() => navigate(`/job/${j.id}`)}
                    />
                  );
                })}
              </List>
            </Card>
          )}
        </div>

        <Divider />

        <Button
          variant="secondary"
          width="100%"
          icon={<LogOut size={16} />}
          label="Log out"
          onClick={handleLogout}
        />

        <Text type="supporting" size="xs" justify="center" display="block" style={{ marginTop: 4 }}>
          FixMate v1.0.0
        </Text>
      </div>

      <BottomTabs />
    </div>
  );
}
