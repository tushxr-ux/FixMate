import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { MapPin, Radio, Zap, X } from 'lucide-react';
import { getUserById, fmt } from '../store';

/**
 * Incoming-request popup (bottom sheet) shown on ProviderDashboard.
 * Privacy rule: the customer's phone number is hidden until accepted.
 */
export default function IncomingRequestPopup({
  job, index, total, isOpenRequest, onAccept, onDecline, onView, onClose,
}) {
  if (!job) return null;
  const customer = job.customerId ? getUserById(job.customerId) : null;

  return (
    <div
      role="dialog"
      aria-label="New job request"
      style={{
        position: 'fixed', inset: 0, zIndex: 10050,
        background: 'rgba(15, 23, 42, 0.5)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--surface)', width: '100%', maxWidth: 480,
          borderRadius: '20px 20px 0 0', padding: '12px 18px calc(22px + var(--safe-b, 0px))',
          borderTop: '1px solid var(--border)',
          boxShadow: '0 -12px 32px rgba(15, 23, 42, 0.2)', maxHeight: '85vh',
          overflowY: 'auto', boxSizing: 'border-box',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <span style={{ width: 40, height: 4, borderRadius: 4, background: 'var(--border)' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, color: 'var(--blue)' }}>
            {isOpenRequest ? <Radio size={16} /> : <Zap size={16} />}
            {isOpenRequest ? 'Open Request Near You' : 'New Job Request'}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {total > 1 && (
              <Text type="supporting" size="xsm" hasTabularNumbers>
                {index + 1} of {total} requests
              </Text>
            )}
            <Button
              label="Close popup"
              isIconOnly
              variant="ghost"
              size="sm"
              icon={<X size={16} />}
              onClick={onClose}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Avatar name={customer?.name || 'Customer'} size="md" tooltip={false} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong style={{ fontSize: 15, display: 'block' }}>{customer?.name || 'Customer'}</strong>
            <Text type="supporting" size="sm">
              {job.item} · {job.category}
            </Text>
          </div>
          <Badge variant="info" label={fmt(job.visitingFee || 50)} />
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--text)', lineHeight: 1.5 }}>
          {job.issue}
        </p>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12.5, color: 'var(--text)', marginBottom: 6 }}>
          <MapPin size={15} color="var(--blue)" style={{ flexShrink: 0, marginTop: 2 }} />
          <span style={{ overflowWrap: 'break-word', minWidth: 0 }}>
            {job.location?.address || 'Thakur Village, Kandivali East, Mumbai'}
          </span>
        </div>

        {job.distKm ? (
          <Text type="supporting" size="xsm" hasTabularNumbers display="block" style={{ marginBottom: 4 }}>
            Distance: {job.distKm} km away
          </Text>
        ) : null}

        <Text type="supporting" size="xsm" display="block" style={{ margin: '8px 0 14px' }}>
          Customer&apos;s phone number is visible after you accept.
        </Text>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button label="Decline" variant="destructive" size="sm" onClick={onDecline} style={{ flex: '1 1 80px', minWidth: 0 }} />
          <Button label="View details" variant="secondary" size="sm" onClick={onView} style={{ flex: '1 1 95px', minWidth: 0 }} />
          <Button label="Accept" variant="primary" size="sm" onClick={onAccept} style={{ flex: '1.4 1 110px', minWidth: 0 }} />
        </div>
      </div>
    </div>
  );
}
