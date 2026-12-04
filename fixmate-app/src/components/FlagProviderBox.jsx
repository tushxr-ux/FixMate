import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Flag } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { flagProvider, getProviders } from '../store';
import { useToast } from '../context/ToastContext';

const SCAM_REASONS = [
  { id: 'fake_branded_product', label: 'Fake / Duplicate Branded Product' },
  { id: 'overpriced_generic', label: 'Generic Item Overpriced Above AI Fair Cap' },
  { id: 'phantom_part', label: 'Charged for Part Never Replaced' },
  { id: 'bait_and_switch', label: 'Bait-and-Switch / Price Inflation' },
  { id: 'other', label: 'Other Scam / Misconduct' },
];

export default function FlagProviderBox({
  providerId: initialProviderId = '',
  providerName = '',
  jobId = null,
  productCode = null,
  buttonLabel = 'Flag Provider for Scam',
  onFlagged,
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [selectedProvId, setSelectedProvId] = useState(initialProviderId);
  const [reason, setReason] = useState(SCAM_REASONS[0].id);
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const providers = initialProviderId ? [] : getProviders();
  const targetId = initialProviderId || selectedProvId;

  function handleSubmit(e) {
    e.preventDefault();
    if (!targetId) {
      toast.warn('Select the provider you want to flag.');
      return;
    }
    const res = flagProvider({
      providerId: targetId,
      jobId,
      productCode,
      reason,
      details,
    });
    if (res.error) {
      toast.warn(res.error);
      return;
    }
    toast.success('Provider flagged. FixMate Trust & Safety has recorded your scam report.');
    setSubmitted(true);
    setOpen(false);
    setDetails('');
    onFlagged?.(res);
  }

  if (submitted) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--red-bg, #FEF2F2)', border: '1px solid rgba(220,38,38,0.2)' }}>
        <CheckCircle2 size={15} color="var(--red)" />
        <Text size="xs" weight="semibold" style={{ color: 'var(--red)' }}>
          Scam report submitted — Admin &amp; Trust Team notified.
        </Text>
      </div>
    );
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        width="100%"
        icon={<Flag size={14} />}
        label={buttonLabel}
        onClick={() => setOpen(true)}
      />
    );
  }

  return (
    <Card padding={3} elevation="none" style={{ border: '1.5px solid rgba(220,38,38,0.3)', background: '#FEF2F2' }}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={15} color="#DC2626" />
            <Text size="sm" weight="bold" style={{ color: '#991B1B' }}>
              Report Scam{providerName ? `: ${providerName}` : ''}
            </Text>
          </div>
          {productCode && <Badge variant="error" label={`SKU: ${productCode}`} />}
        </div>

        {!initialProviderId && (
          <select
            aria-label="Select provider to flag"
            value={selectedProvId}
            onChange={e => setSelectedProvId(e.target.value)}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, background: '#fff', boxSizing: 'border-box' }}
          >
            <option value="">Select technician / provider…</option>
            {providers.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}

        <select
          aria-label="Scam reason"
          value={reason}
          onChange={e => setReason(e.target.value)}
          style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, background: '#fff', boxSizing: 'border-box' }}
        >
          {SCAM_REASONS.map(r => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>

        <textarea
          rows={2}
          placeholder="Describe what happened (e.g. reused sealed barcode, demanded above AI estimate, swapped genuine part)…"
          aria-label="Scam report details"
          value={details}
          onChange={e => setDetails(e.target.value)}
          style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box', background: '#fff' }}
        />

        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <Button type="submit" variant="destructive" size="sm" width="100%" icon={<Flag size={14} />} label="Submit Scam Flag" />
          </div>
          <div style={{ flex: 1 }}>
            <Button type="button" variant="ghost" size="sm" width="100%" label="Cancel" onClick={() => setOpen(false)} />
          </div>
        </div>
      </form>
    </Card>
  );
}
