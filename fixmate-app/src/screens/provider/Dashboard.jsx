import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  MapPin,
  PackageCheck,
  Radar,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  addNotif,
  fmt,
  generateVisitOtp,
  getJobs,
  getProducts,
  getProviderByUser,
  getProviderFlags,
  getProviders,
  getUserById,
  providerServesCategory,
  saveJob,
  saveProvider,
} from '../../store';
import BottomTabs from '../../components/BottomTabs';
import EmptyState from '../../components/EmptyState';
import IncomingRequestPopup from '../../components/IncomingRequestPopup';

export default function ProviderDashboard() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const prov = user ? getProviderByUser(user.id) : null;
  const [avail, setAvail] = useState(prov?.available ?? false);
  // Popup queue state: ids the provider closed with X (neither accepted nor declined).
  const [dismissed, setDismissed] = useState([]);
  const [, forceUpdate] = useState(0);

  const myProducts = prov ? getProducts({ providerId: prov.id }) : [];
  const activeFlags = prov ? getProviderFlags(prov.id).filter(f => f.status !== 'dismissed') : [];

  const myJobs = prov ? getJobs({ providerId: prov.id }) : [];
  const incoming = myJobs.filter(j => j.status === 'matched');
  const active = myJobs.filter(j => ['accepted', 'diagnosing', 'quote_sent', 'in_progress'].includes(j.status));
  const done = myJobs.filter(j => j.status === 'completed');
  const earnings = done.reduce((s, j) => s + (j.total || 0), 0);

  const openRequests = prov && avail
    ? getJobs({ status: 'pending' }).filter(j => !j.providerId && providerServesCategory(prov, j.category))
    : [];

  const popupQueue = avail
    ? [
      ...incoming.map(j => ({ job: j, open: false })),
      ...openRequests.map(j => ({ job: j, open: true })),
    ].filter(e => !dismissed.includes(e.job.id))
    : [];
  const popupEntry = popupQueue[0] || null;

  function toggleAvail(checked) {
    if (!prov) return;
    saveProvider({ ...prov, available: checked });
    setAvail(checked);
    toast(checked ? 'You are now available for jobs.' : 'You are now offline.', checked ? 'ok' : '');
  }

  function handleAcceptJob(job) {
    saveJob({ ...job, status: 'accepted' });
    if (job.customerId) {
      addNotif(job.customerId, {
        title: 'Specialist En Route',
        text: `${prov?.name || 'Your provider'} accepted your job and is on their way!`,
      });
    }
    toast.success('Job accepted! Customer notified.');
    navigate(`/provider/job/${job.id}`);
  }

  function handleDeclineJob(job) {
    saveJob({ ...job, providerId: null, status: 'pending' });
    toast.info('Job declined.');
    forceUpdate(n => n + 1);
  }

  function handlePopupAccept() {
    if (!popupEntry) return;
    if (popupEntry.open) handleAcceptOpenJob(popupEntry.job);
    else handleAcceptJob(popupEntry.job);
  }

  function handlePopupDecline() {
    if (!popupEntry) return;
    if (!popupEntry.open) handleDeclineJob(popupEntry.job);
    else toast.info('Request skipped — it stays open for other providers.');
    setDismissed(d => [...d, popupEntry.job.id]);
    forceUpdate(n => n + 1);
  }

  function handleAcceptOpenJob(job) {
    saveJob({
      ...job, providerId: prov.id, status: 'accepted',
      otp: generateVisitOtp(), otpVerified: false,
    });
    if (job.customerId) {
      addNotif(job.customerId, {
        title: 'Specialist En Route',
        text: `${prov?.name || 'Your provider'} accepted your job and is on their way!`,
      });
    }
    toast.success('Job accepted! Customer notified.');
    navigate(`/provider/job/${job.id}`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="body screen-enter" style={{ paddingBottom: 92, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Provider identity */}
        <Card padding={4} elevation="low">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name={prov?.name || user?.name || 'Provider'} size="lg" />
            <div style={{ minWidth: 0 }}>
              <Heading level={3} style={{ margin: 0, fontSize: 17 }}>{prov?.name || user?.name}</Heading>
              <Text type="supporting" size="xs" display="block">{prov?.specialty || user?.email}</Text>
              {prov?.rating ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 13, color: '#D97706', fontWeight: 600 }}>
                  <Star size={14} fill="#D97706" color="#D97706" />
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{prov.rating}</span>
                  <span style={{ color: 'var(--gray)', fontWeight: 400 }}>({prov.totalJobs} completed jobs)</span>
                </div>
              ) : null}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {[
              { label: 'ID Verified', ok: prov?.idVerified, Icon: ShieldCheck },
              { label: 'Biz Verified', ok: prov?.bizVerified, Icon: FileText },
              { label: 'FixMate Verified', ok: prov?.verified, Icon: BadgeCheck },
            ].map(v => {
              const Icon = v.ok ? v.Icon : Clock;
              return (
                <Badge
                  key={v.label}
                  variant={v.ok ? 'success' : 'neutral'}
                  icon={<Icon size={12} />}
                  label={v.ok ? v.label : `${v.label} (Pending)`}
                />
              );
            })}
          </div>

          {prov?.newProvider && (
            <div style={{ marginTop: 12 }}>
              <Banner
                status="warning"
                title="New Provider Mode"
                description={`Visible within ${prov.visibilityCap || 3} km radius. Complete ${Math.max(0, 5 - (prov.totalJobs || 0))} more job(s) & maintain >=4.0 rating to unlock full 5 km radius.`}
              />
            </div>
          )}
        </Card>

        {/* Availability toggle */}
        <Card padding={3} elevation="low">
          <Switch
            label="Available for jobs"
            description={avail ? 'Visible to nearby customers' : 'You are currently offline'}
            value={avail}
            onChange={checked => toggleAvail(checked)}
            labelSpacing="spread"
            width="100%"
          />
        </Card>

        {/* Stats */}
        <div className="stat-row" style={{ marginBottom: 0 }}>
          <Card padding={2.5} elevation="low" style={{ textAlign: 'center' }}>
            <Text weight="bold" size="xl" hasTabularNumbers justify="center" display="block">{incoming.length}</Text>
            <Text type="supporting" size="xs" justify="center" display="block">Incoming</Text>
          </Card>
          <Card padding={2.5} elevation="low" style={{ textAlign: 'center' }}>
            <Text weight="bold" size="xl" hasTabularNumbers justify="center" display="block">{active.length}</Text>
            <Text type="supporting" size="xs" justify="center" display="block">Active</Text>
          </Card>
          <Card padding={2.5} elevation="low" style={{ textAlign: 'center' }}>
            <Text weight="bold" size="md" hasTabularNumbers justify="center" display="block">{fmt(earnings)}</Text>
            <Text type="supporting" size="xs" justify="center" display="block">Earned</Text>
          </Card>
        </div>

        {/* Active Customer Scam Flags Alert */}
        {activeFlags.length > 0 && (
          <Banner
            status="error"
            title={`${activeFlags.length} Customer Scam Flag(s) Logged`}
            description={`Latest report (${activeFlags[0].date}): ${activeFlags[0].details}`}
          />
        )}

        {/* Quick Navigation Shortcuts (Products Scanner & Provider Profile) */}
        {prov && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ flex: '1 1 150px', minWidth: 0 }}>
              <Button
                variant="secondary"
                size="sm"
                width="100%"
                icon={<PackageCheck size={15} />}
                label={`Scan Products (${myProducts.length})`}
                onClick={() => navigate('/provider/products')}
              />
            </div>
            <div style={{ flex: '1 1 150px', minWidth: 0 }}>
              <Button
                variant="secondary"
                size="sm"
                width="100%"
                icon={<UserCheck size={15} />}
                label="Profile & Skills"
                onClick={() => navigate('/provider/profile')}
              />
            </div>
          </div>
        )}

        {/* Provider switcher (demo) */}
        <div>
          <p className="section-title" style={{ margin: '0 0 4px' }}>Switch provider (Demo)</p>
          <Text type="supporting" size="xs" display="block" style={{ marginBottom: 8 }}>
            Tap any provider to open their dashboard, jobs, and OTP gate.
          </Text>
          {incoming.length === 0 && active.length === 0 && (
            <div style={{ marginBottom: 8 }}>
              <Banner
                status="warning"
                title="No incoming or active jobs for your current profile"
                description="Pick the provider who got the job from the list below."
              />
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {getProviders().map(p => {
              const liveJobs = getJobs({ providerId: p.id }).filter(j =>
                ['matched', 'accepted', 'diagnosing', 'quote_sent', 'in_progress'].includes(j.status));
              const isCurrent = prov?.id === p.id;
              const linkedUser = getUserById(p.userId);
              return (
                <Card key={p.id} padding={2.5} elevation="low">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <Avatar name={p.name} size="sm" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Text size="sm" weight="bold" display="block" style={{ overflowWrap: 'break-word' }}>
                        {p.name} {isCurrent && <span style={{ fontSize: 11, color: 'var(--blue)' }}>(This is you)</span>}
                      </Text>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Text type="supporting" size="xs">{(p.categories || []).join(', ') || 'General Repair'}</Text>
                        <Badge variant={p.available ? 'success' : 'neutral'} label={p.available ? 'Online' : 'Offline'} />
                        {liveJobs.length > 0 && <Badge variant="warning" label={`${liveJobs.length} active`} />}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isCurrent ? 'secondary' : 'primary'}
                      isDisabled={isCurrent || !linkedUser}
                      tooltip={!linkedUser ? 'This provider has no login account' : undefined}
                      label={isCurrent ? 'Current' : 'Open'}
                      onClick={() => {
                        const u = login(linkedUser.email, 'demo');
                        if (u) {
                          const next = getProviderByUser(u.id);
                          setAvail(next?.available ?? false);
                          toast.success(`You are now logged in as ${p.name}.`);
                          navigate('/provider');
                        } else {
                          toast.warn('Could not log in as this provider.');
                        }
                      }}
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Incoming Job Requests */}
        {incoming.length > 0 && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Zap size={17} style={{ color: '#D97706' }} />
              <p className="section-title" style={{ margin: 0, color: '#D97706' }}>
                Incoming Job Requests ({incoming.length})
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {incoming.map(j => (
                <Card key={j.id} padding={3} variant="blue" elevation="low">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" weight="bold" display="block">{j.item} — {j.category}</Text>
                      <Text type="supporting" size="xs" display="block" style={{ marginTop: 2 }}>{j.issue}</Text>
                    </div>
                    <Badge variant="info" label={fmt(j.visitingFee || 50)} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text)', marginBottom: 12 }}>
                    <MapPin size={15} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                    <span>{j.location?.address || 'Thakur Village, Kandivali East, Mumbai'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <Button variant="destructive" size="sm" width="100%" label="Decline" onClick={() => handleDeclineJob(j)} />
                    </div>
                    <div style={{ flex: 2 }}>
                      <Button variant="primary" size="sm" width="100%" label="Accept Job" onClick={() => handleAcceptJob(j)} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Open requests nobody owns yet */}
        {openRequests.length > 0 && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Radar size={17} style={{ color: 'var(--blue)' }} />
              <p className="section-title" style={{ margin: 0, color: 'var(--blue)' }}>
                Open Requests Near You ({openRequests.length})
              </p>
            </div>
            <Text type="supporting" size="xs" display="block" style={{ marginBottom: 8 }}>
              Jobs waiting for a provider — including jobs another provider declined.
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {openRequests.map(j => (
                <Card key={j.id} padding={3} elevation="low" style={{ borderStyle: 'dashed', borderColor: 'var(--blue)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" weight="bold" display="block">{j.item} — {j.category}</Text>
                      <Text type="supporting" size="xs" display="block" style={{ marginTop: 2 }}>{j.issue}</Text>
                    </div>
                    <Badge variant="info" label={fmt(j.visitingFee || 50)} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text)', marginBottom: 12 }}>
                    <MapPin size={15} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                    <span>{j.location?.address || 'Thakur Village, Kandivali East, Mumbai'}</span>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    width="100%"
                    label="Accept This Job"
                    onClick={() => handleAcceptOpenJob(j)}
                  />
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Active jobs in progress */}
        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Active In-Progress Jobs</p>
          {active.length === 0 ? (
            <EmptyState
              icon={<ClipboardList size={24} strokeWidth={1.75} />}
              title="No active jobs"
              body="When you accept incoming jobs or customers request you, they appear here."
            />
          ) : (
            <Card padding={1} elevation="low">
              <List hasDividers density="compact">
                {active.map(j => (
                  <ListItem
                    key={j.id}
                    label={`${j.item} — ${j.category}`}
                    description={`${j.issue.slice(0, 50)}${j.issue.length > 50 ? '...' : ''}`}
                    startContent={
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Wrench size={16} />
                      </div>
                    }
                    endContent={
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {j.reassigned && <Badge variant="warning" label="24h Priority" />}
                        <Badge variant="info" label={j.status.replace('_', ' ')} />
                      </div>
                    }
                    onClick={() => navigate(`/provider/job/${j.id}`)}
                  />
                ))}
              </List>
            </Card>
          )}
        </div>

        {/* Completed Jobs */}
        {done.length > 0 && (
          <div>
            <p className="section-title" style={{ marginBottom: 8 }}>Recent Completed Jobs ({done.length})</p>
            <Card padding={1} elevation="low">
              <List hasDividers density="compact">
                {done.slice(0, 4).map(j => (
                  <ListItem
                    key={j.id}
                    label={j.item}
                    description={
                      <Text type="supporting" size="xs" hasTabularNumbers>
                        {j.date} · {fmt(j.total)}{j.rating > 0 ? ` · ${j.rating}/5` : ''}
                      </Text>
                    }
                    startContent={
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--green-bg)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CheckCircle2 size={16} />
                      </div>
                    }
                    endContent={
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {!(j.evidence || []).some(e => e.type === 'after') && (
                          <Badge variant="warning" label="Upload Photo" />
                        )}
                        <Badge variant="success" label="Done" />
                      </div>
                    }
                    onClick={() => navigate(`/provider/job/${j.id}`)}
                  />
                ))}
              </List>
            </Card>
          </div>
        )}
      </div>

      {popupEntry && (
        <IncomingRequestPopup
          job={popupEntry.job}
          index={popupQueue.findIndex(e => e.job.id === popupEntry.job.id)}
          total={popupQueue.length}
          isOpenRequest={popupEntry.open}
          onAccept={handlePopupAccept}
          onDecline={handlePopupDecline}
          onView={() => navigate(`/provider/job/${popupEntry.job.id}`)}
          onClose={() => setDismissed(d => [...d, popupEntry.job.id])}
        />
      )}

      <BottomTabs />
    </div>
  );
}
