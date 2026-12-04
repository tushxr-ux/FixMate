import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ClipboardList, Search, Wrench } from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { getProvider, getUserById, getJobs, saveProvider, fmt, getProviderPhone } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';
import EmptyState from '../../components/EmptyState';

export default function AdminProfileDetail() {
  const { kind, id } = useParams();
  const toast = useToast();
  const [, forceUpdate] = useState(0);

  const isProvider = kind === 'provider';
  const prov = isProvider ? getProvider(id) : null;
  const user = isProvider
    ? (prov?.userId ? getUserById(prov.userId) : null)
    : getUserById(id);
  const person = prov || user;

  if (!person) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
        <TopBar title="Profile" back backTo="/admin" />
        <div className="body screen-enter">
          <EmptyState icon={<Search size={24} strokeWidth={1.75} />} title="Profile not found" body="This person no longer exists in the stored data." />
        </div>
      </div>
    );
  }

  const jobs = isProvider
    ? getJobs({ providerId: prov.id })
    : getJobs().filter(j => j.customerId === id);
  const completed = jobs.filter(j => j.status === 'completed');
  const phone = isProvider ? (getProviderPhone(prov) || user?.phone || '') : (user?.phone || '');

  function toggleVerify() {
    if (!prov) return;
    const verified = !prov.verified;
    saveProvider({ ...prov, verified, idVerified: verified, bizVerified: verified });
    toast.success(verified ? `${prov.name} is now FixMate Verified.` : `${prov.name} verification removed.`);
    forceUpdate(n => n + 1);
  }

  function toggleSuspend() {
    if (!prov) return;
    const suspended = !prov.suspended;
    saveProvider({ ...prov, suspended, available: suspended ? false : prov.available });
    toast.success(suspended ? `${prov.name} suspended.` : `${prov.name} suspension lifted.`);
    forceUpdate(n => n + 1);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title={isProvider ? 'Provider Profile' : 'Customer Profile'} back backTo="/admin" />

      <div className="body screen-enter" style={{ paddingBottom: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card padding={4} elevation="low">
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
            <Avatar name={person.name} size="lg" />
            <div style={{ minWidth: 0 }}>
              <Heading level={3} style={{ margin: 0, fontSize: 18, overflowWrap: 'break-word' }}>{person.name}</Heading>
              <Text type="supporting" size="xs" display="block">{user?.email || 'No email on record'}</Text>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 }}>
                <Badge variant="neutral" label={isProvider ? 'Provider' : 'Customer'} />
                {isProvider && (
                  <>
                    <Badge variant={prov.verified ? 'success' : 'warning'} label={prov.verified ? 'Verified' : 'Unverified'} />
                    {prov.suspended && <Badge variant="error" label="Suspended" />}
                  </>
                )}
              </div>
            </div>
          </div>

          {[
            { label: 'Phone', value: phone || 'Not available' },
            { label: 'Address', value: person.address || prov?.area || 'Not set' },
            ...(isProvider ? [
              { label: 'Categories', value: (prov.categories || []).join(', ') || 'General Repair' },
              { label: 'Area', value: prov.area || 'Not set' },
              { label: 'Rating', value: prov.rating ? `${prov.rating} / 5 (${prov.totalJobs} completed jobs)` : 'No ratings yet' },
              { label: 'Service radius', value: `${prov.serviceRadius || 0} km` },
              { label: 'Status', value: prov.suspended ? 'Suspended' : (prov.available ? 'Online' : 'Offline') },
              { label: 'No-shows / Cancellations', value: `${prov.noShows || 0} / ${prov.cancellations || 0}` },
            ] : [
              { label: 'Wallet balance', value: fmt(user?.wallet?.balance || 0) },
            ]),
          ].map(({ label, value }, idx, arr) => (
            <div
              key={label}
              className="line-item"
              style={{
                padding: '8px 0',
                borderBottom: idx < arr.length - 1 ? '1px solid var(--border)' : 'none',
              }}
            >
              <div className="li-label" style={{ fontSize: 13, minWidth: 0 }}><strong>{label}</strong></div>
              <div
                className="li-value"
                style={{
                  textAlign: 'right',
                  maxWidth: '60%',
                  minWidth: 0,
                  fontSize: 13,
                  overflowWrap: 'break-word',
                  whiteSpace: 'normal',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </Card>

        {isProvider ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ flex: 1 }}>
              <Button
                type="button"
                variant="primary"
                size="sm"
                width="100%"
                label={prov.verified ? 'Remove Verification' : 'Verify Provider'}
                onClick={toggleVerify}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Button
                type="button"
                variant={prov.suspended ? 'secondary' : 'destructive'}
                size="sm"
                width="100%"
                label={prov.suspended ? 'Unsuspend' : 'Suspend'}
                onClick={toggleSuspend}
              />
            </div>
          </div>
        ) : (
          <Text type="supporting" size="xs" display="block">
            No verification needed for customers — verification applies to providers only.
          </Text>
        )}

        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Jobs ({jobs.length})</p>
          {jobs.length === 0 ? (
            <EmptyState
              icon={<ClipboardList size={24} strokeWidth={1.75} />}
              title="No jobs yet"
              body={isProvider ? 'This provider has no jobs on record.' : 'This customer has no jobs on record.'}
            />
          ) : (
            <Card padding={1} elevation="low">
              <List hasDividers density="compact">
                {jobs.map(j => (
                  <ListItem
                    key={j.id}
                    label={`${j.item} — ${j.category}`}
                    description={j.date || j.status}
                    startContent={
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Wrench size={16} />
                      </div>
                    }
                    endContent={<Badge variant="info" label={j.status.replace('_', ' ')} />}
                  />
                ))}
              </List>
            </Card>
          )}
          {completed.length > 0 && (
            <Text type="supporting" size="xs" hasTabularNumbers display="block" style={{ marginTop: 10 }}>
              Completed: {completed.length} · Earnings on completed jobs: {fmt(completed.reduce((s, j) => s + (j.total || 0), 0))}
            </Text>
          )}
        </div>
      </div>
    </div>
  );
}
