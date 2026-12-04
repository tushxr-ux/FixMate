import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Plus, Send, X } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { getJob, getProducts, estimateFairPrice, saveJob, fmt, addNotif } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';

export default function ProviderQuote() {
  const { jobId } = useParams();
  const [searchParams] = useSearchParams();
  const isRevision = searchParams.get('revision') === 'true';
  const navigate = useNavigate();
  const toast = useToast();
  const job = getJob(jobId);

  const [parts, setParts] = useState(job?.parts || []);
  const [labour, setLabour] = useState(job?.labour || 0);
  const [addOns, setAddOns] = useState(job?.addOns || []);
  const [partName, setPartName] = useState('');
  const [partCost, setPartCost] = useState('');
  const [partType, setPartType] = useState('generic');
  const [revisionReason, setRevisionReason] = useState('');
  const [revisionCost, setRevisionCost] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const verifiedCatalog = job?.providerId ? getProducts({ providerId: job.providerId }) : [];
  const partAiCap = estimateFairPrice({ name: partName, category: job?.category || 'electronics', type: partType });

  useEffect(() => {
    if (!job) navigate('/provider', { replace: true });
  }, [job, navigate]);

  if (!job) return null;

  const visitFee = job.visitingFee || 50;
  const partsSum = parts.reduce((s, p) => s + (Number(p.cost) || 0), 0);
  const addOnsSum = addOns.reduce((s, a) => s + (Number(a.cost) || 0), 0);
  const total = visitFee + partsSum + Number(labour || 0) + addOnsSum;

  function addPart() {
    const name = partName.trim();
    const cost = parseInt(partCost, 10);
    if (!name) { toast.warn('Enter part or material name.'); return; }
    if (!(cost > 0)) { toast.warn('Enter a valid part cost.'); return; }
    if (partType === 'generic' && cost > partAiCap.max) {
      toast.warn(`Generic spare price (${fmt(cost)}) cannot exceed AI fair estimate cap (${fmt(partAiCap.max)}).`);
      return;
    }
    setParts(ps => [...ps, { name, cost, type: partType }]);
    setPartName('');
    setPartCost('');
  }

  function addCatalogPart(prod) {
    setParts(ps => [...ps, { name: `${prod.name} (${prod.code})`, cost: prod.price, type: prod.type, code: prod.code, verified: prod.fixmateVerified }]);
    toast.success(`Added verified product: ${prod.name}`);
  }

  function removePart(idx) {
    setParts(ps => ps.filter((_, i) => i !== idx));
  }

  function addRevisionItem() {
    const reason = revisionReason.trim();
    const cost = parseInt(revisionCost, 10);
    if (!reason) { toast.warn('Enter reason for revision (e.g. Broken valve detected during repair).'); return; }
    if (!(cost > 0)) { toast.warn('Enter revision extra cost.'); return; }
    setAddOns(as => [...as, { name: reason, cost, note: `Revision ${(job.revisions?.length || 0) + 1} of 3` }]);
    setRevisionReason('');
    setRevisionCost('');
  }

  function removeAddOn(idx) {
    setAddOns(as => as.filter((_, i) => i !== idx));
  }

  async function submitQuote() {
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 400));

    const newRevisions = [...(job.revisions || [])];
    if (addOns.length > (job.addOns?.length || 0)) {
      newRevisions.push({
        reason: addOns[addOns.length - 1].name,
        amount: addOns[addOns.length - 1].cost,
        at: Date.now(),
      });
    }

    const updated = {
      ...job,
      parts,
      labour: Number(labour || 0),
      addOns,
      total,
      revisions: newRevisions,
      status: isRevision ? 'in_progress' : 'quote_sent',
    };
    saveJob(updated);
    setSubmitting(false);

    if (job.customerId) {
      addNotif(job.customerId, {
        title: isRevision ? 'Quote Revision Received' : 'Itemized Quote Ready',
        text: `Total: ${fmt(total)}. Please review breakdown and approve.`,
      });
    }

    toast.success(isRevision ? 'Revision sent to customer!' : 'Quote sent to customer!');
    navigate(`/provider/job/${job.id}`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title={isRevision ? 'Add Change Order / Revision' : 'Build Transparent Quote'} back backTo={`/provider/job/${jobId}`} />

      <div className="body screen-enter" style={{ paddingBottom: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {job.diagnosis && (
          <Banner
            status="info"
            title="Diagnosis Summary"
            description={job.diagnosis}
          />
        )}

        {/* Line Items Card */}
        <Card padding={3.5} elevation="low">
          <Heading level={4} style={{ margin: '0 0 10px', fontSize: 14 }}>Quote Breakdown</Heading>

          {/* Visiting fee */}
          <div className="line-item" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <div className="li-label">
              <strong>Visiting / Inspection Fee</strong>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--green)' }}>
                <CheckCircle2 size={12} /> Fixed &amp; Standard
              </span>
            </div>
            <div className="li-value" style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmt(visitFee)}</div>
          </div>

          {/* Parts */}
          {parts.map((p, i) => (
            <div key={i} className="line-item" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="li-label">
                <strong>{p.name}</strong>
                <span style={{ fontSize: 11, color: 'var(--gray)' }}>Replacement Part</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="li-value" style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmt(p.cost)}</span>
                <button
                  type="button"
                  onClick={() => removePart(i)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--red)', display: 'flex', padding: 2 }}
                  title="Remove part"
                  aria-label={`Remove ${p.name}`}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ))}

          {/* Add-ons / Revisions */}
          {addOns.map((a, i) => (
            <div key={i} className="line-item" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="li-label">
                <strong style={{ color: 'var(--blue)' }}>+ {a.name}</strong>
                <span style={{ fontSize: 11, color: 'var(--blue)' }}>{a.note || 'Change Order'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="li-value" style={{ fontWeight: 600, color: 'var(--blue)', fontVariantNumeric: 'tabular-nums' }}>{fmt(a.cost)}</span>
                <button
                  type="button"
                  onClick={() => removeAddOn(i)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--red)', display: 'flex', padding: 2 }}
                  title="Remove add-on"
                  aria-label={`Remove ${a.name}`}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ))}

          {/* Labour input */}
          <div className="line-item" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <div className="li-label">
              <strong>Labour / Service Charge</strong>
              <span style={{ fontSize: 11, color: 'var(--gray)' }}>Service expertise</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--gray)' }}>₹</span>
              <input
                type="number"
                min="0"
                step="50"
                aria-label="Labour charge in rupees"
                value={labour}
                onChange={e => setLabour(e.target.value)}
                style={{
                  width: 90,
                  textAlign: 'right',
                  padding: '6px 8px',
                  border: '1.5px solid var(--border)',
                  borderRadius: 6,
                  fontFamily: 'inherit',
                  fontSize: 14,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              />
            </div>
          </div>

          <Divider style={{ margin: '10px 0 12px' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text size="md" weight="bold">Total Payable</Text>
            <Text size="xl" weight="bold" hasTabularNumbers style={{ color: 'var(--blue)' }}>{fmt(total)}</Text>
          </div>
          {job.diagnosis && (
            <Text type="supporting" size="xs" display="block" style={{ marginTop: 10, lineHeight: 1.5 }}>
              This bill will be sent to the customer — work proceeds only after they accept it.
            </Text>
          )}
        </Card>

        {/* Add Part Section */}
        <Card padding={3} elevation="low">
          <Heading level={4} style={{ margin: '0 0 8px', fontSize: 14 }}>Add Part / Material</Heading>
          {verifiedCatalog.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <Text type="supporting" size="xs" display="block" style={{ marginBottom: 6 }}>
                Quick-add from your FixMate-verified catalog:
              </Text>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {verifiedCatalog.map(prod => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addCatalogPart(prod)}
                    style={{
                      border: '1px solid var(--border)',
                      background: 'var(--blue-50)',
                      color: 'var(--blue-dark, var(--blue))',
                      borderRadius: 8,
                      padding: '5px 9px',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + {prod.name} · {fmt(prod.price)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            {[
              { id: 'generic', label: `Loose / Generic (AI Cap ${fmt(partAiCap.max)})` },
              { id: 'branded', label: 'Branded Spare' },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPartType(t.id)}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: 6,
                  border: partType === t.id ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                  background: partType === t.id ? 'var(--blue-50)' : '#fff',
                  color: partType === t.id ? 'var(--blue-dark, var(--blue))' : 'var(--gray)',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="e.g. Capacitor 35uF, Copper Pipe"
              aria-label="Part name"
              value={partName}
              onChange={e => setPartName(e.target.value)}
              style={{ flex: '2 1 150px', minWidth: 0, padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 16, boxSizing: 'border-box' }}
            />
            <input
              type="number"
              placeholder={partType === 'generic' ? `Max ₹${partAiCap.max}` : 'Cost (₹)'}
              aria-label="Part cost in rupees"
              value={partCost}
              onChange={e => setPartCost(e.target.value)}
              style={{ flex: '1 1 100px', minWidth: 0, padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 16, boxSizing: 'border-box' }}
              onKeyDown={e => e.key === 'Enter' && addPart()}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            width="100%"
            icon={<Plus size={15} />}
            label="Add Line Item"
            onClick={addPart}
          />
        </Card>

        {/* Change Order Section */}
        <Card padding={3} elevation="low">
          <Heading level={4} style={{ margin: '0 0 4px', fontSize: 14 }}>Add Change Order (Discovered During Work)</Heading>
          <Text type="supporting" size="xs" display="block" style={{ marginBottom: 10 }}>
            Transparent revision flow. Customer must accept or reject this addition before work proceeds.
          </Text>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              type="text"
              placeholder="Reason (e.g. Hidden wiring burnt)"
              aria-label="Change order reason"
              value={revisionReason}
              onChange={e => setRevisionReason(e.target.value)}
              style={{ flex: 2, minWidth: 0, padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, boxSizing: 'border-box' }}
            />
            <input
              type="number"
              placeholder="Extra (₹)"
              aria-label="Change order cost in rupees"
              value={revisionCost}
              onChange={e => setRevisionCost(e.target.value)}
              style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, boxSizing: 'border-box' }}
              onKeyDown={e => e.key === 'Enter' && addRevisionItem()}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            width="100%"
            icon={<Plus size={15} />}
            label="Add Change Order"
            onClick={addRevisionItem}
          />
        </Card>

        <Button
          variant="primary"
          size="lg"
          width="100%"
          isLoading={submitting}
          icon={<Send size={17} />}
          label={submitting ? 'Submitting...' : `Submit Quote (${fmt(total)}) to Customer`}
          onClick={submitQuote}
        />
      </div>
    </div>
  );
}
