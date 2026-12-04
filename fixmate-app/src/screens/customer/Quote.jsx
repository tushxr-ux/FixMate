import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, FileSearch, ShieldCheck, Wrench, X } from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { getJob, getProvider, saveJob, fmt, addNotif, Config, getVisitingFees } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';
import LineItems from '../../components/LineItems';
import VisitOtpCard from '../../components/VisitOtpCard';

const DEFAULT_QUOTE = {
  diagnosis: 'Refrigerant gas pressure low, coils clogged with debris. Requires gas recharge and coil treatment.',
  parts: [{ name: 'Gas recharge & sealant', cost: 750 }],
  labour: 150,
};

// Demo revisions for the 3-revision cap flow
const DEMO_REVISIONS = [
  { name: 'Capacitor replacement', cost: 300, reason: 'Found blown during electrical test' },
  { name: 'Thermal fuse replacement', cost: 150, reason: 'Failed continuity test after capacitor fix' },
  { name: 'Control board re-soldering', cost: 200, reason: 'Intermittent fault traced to loose solder joint' },
];

export default function Quote() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [job, setJob] = useState(() => getJob(jobId));
  const provider = job ? getProvider(job.providerId) : null;

  // 'initial' | 'revision' — revision means a pending change-order addOn is showing
  const [phase, setPhase] = useState(job?.addOns?.length ? 'revision' : 'initial');
  const [loading, setLoading] = useState(false);

  if (!job) { navigate('/home'); return null; }

  const fees = getVisitingFees(job);
  const otpGatePending = !!job.otp && !job.otpVerified && !['quote_sent', 'in_progress', 'completed'].includes(job.status);
  const hasProviderDiagnosis = !!job.diagnosis && !otpGatePending;

  if (otpGatePending || !hasProviderDiagnosis) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
        <TopBar title="Diagnosis & Transparent Quote" back backTo={`/tracking/${jobId}`} />
        <div className="body screen-enter" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Banner
            status="info"
            title={otpGatePending ? 'Waiting for provider OTP verification' : 'Waiting for provider diagnosis'}
            description={
              otpGatePending
                ? 'Provider diagnosis cannot be shown until the technician enters and verifies your 4-digit Visit OTP.'
                : 'Your Visit OTP is verified. The provider is now uploading inspection findings and your itemized quote.'
            }
          />
          {job.otp && <VisitOtpCard job={job} />}
          <Button
            variant="primary"
            width="100%"
            label="Back to Live Tracking"
            onClick={() => navigate(`/tracking/${jobId}`)}
          />
        </div>
      </div>
    );
  }

  const diagnosisText = job.diagnosis;
  const baseParts = job.parts?.length ? job.parts : DEFAULT_QUOTE.parts;
  const baseLabour = job.labour > 0 ? job.labour : DEFAULT_QUOTE.labour;
  const evidencePhotos = (job.evidence || []).filter(e => e.type === 'diagnosis');

  // Existing approved revisions on the job
  const approvedRevisions = job.revisions || [];
  const revisionCount = approvedRevisions.length;
  const maxRevisions = Config.maxRevisions; // 3

  // Current pending addOn (only shown in revision phase)
  const pendingAddOn = phase === 'revision'
    ? (job.addOns?.[0] || DEMO_REVISIONS[revisionCount] || DEMO_REVISIONS[0])
    : null;

  // Tiered visiting fee (§5.3): Towing is ₹99 / ₹199; standard repairs are ₹50 / ₹100
  const visitFee = job.visitingFee || fees.accept;
  const partsSum = baseParts.reduce((s, p) => s + (Number(p.cost) || 0), 0);
  const addOnSum = pendingAddOn ? Number(pendingAddOn.cost) : 0;
  const total = visitFee + partsSum + Number(baseLabour) + (phase === 'revision' ? addOnSum : 0);

  // ── Dev demo: trigger next revision ────────────────
  function handleSimulateRevision() {
    if (revisionCount >= maxRevisions) {
      toast.warn('Maximum 3 revisions already reached.');
      return;
    }
    const next = DEMO_REVISIONS[revisionCount];
    const updated = { ...job, addOns: [next] };
    saveJob(updated);
    setJob(updated);
    setPhase('revision');
    toast.warn(`[Dev] Revision ${revisionCount + 1} of ${maxRevisions}: ${next.name} (+${fmt(next.cost)})`);
  }

  async function handleAccept() {
    setLoading(true);
    await new Promise(r => setTimeout(r, 400));

    if (phase === 'initial' && !job.parts?.length) {
      // Demo: jump to first revision
      setPhase('revision');
      setLoading(false);
      toast.warn('Provider discovered an additional issue. Please review revision.');
      return;
    }

    if (phase === 'revision' && pendingAddOn) {
      // §5.4: append revision to log, cap at 3
      const newRevisions = [
        ...approvedRevisions,
        { name: pendingAddOn.name, cost: pendingAddOn.cost, reason: pendingAddOn.reason || '', at: Date.now() },
      ];
      const newTotal = visitFee + partsSum + Number(baseLabour) +
        newRevisions.reduce((s, r) => s + r.cost, 0);
      const updated = {
        ...job,
        parts: baseParts, labour: baseLabour,
        addOns: [],        // pending cleared
        revisions: newRevisions,
        total: newTotal,
        visitingFee: fees.accept, // §5.3 (₹99 for towing, ₹50 for standard)
        quoteAccepted: true,
        status: newRevisions.length >= maxRevisions ? 'in_progress' : 'in_progress',
        reassembled: null, // not pending reassembly
      };
      saveJob(updated);
      setJob(updated);
      setPhase('initial'); // back to normal view
      setLoading(false);
      if (job.providerId) addNotif(job.providerId, {
        title: `Revision ${newRevisions.length} of ${maxRevisions} Approved`,
        text: `Customer approved: ${pendingAddOn.name} (+${fmt(pendingAddOn.cost)}).`,
      });
      toast.success(`Revision ${newRevisions.length} approved.`);
      if (newRevisions.length >= maxRevisions) navigate(`/complete/${jobId}`);
      return;
    }

    // Final acceptance of initial quote
    const updated = {
      ...job,
      parts: baseParts, labour: baseLabour, addOns: [],
      total, diagnosis: diagnosisText,
      visitingFee: fees.accept, // §5.3 (₹99 for towing, ₹50 for standard)
      quoteAccepted: true, status: 'in_progress',
      revisions: approvedRevisions,
      reassembled: null,
    };
    saveJob(updated);
    setJob(updated);
    setLoading(false);
    if (job.providerId) addNotif(job.providerId, {
      title: 'Quote Approved by Customer',
      text: `Customer approved quote (${fmt(total)}). Proceed with repair.`,
    });
    toast.success('Quote approved! Repair work is in progress.');
    navigate(`/complete/${jobId}`);
  }

  function handleReject() {
    if (phase === 'revision' && pendingAddOn) {
      // §5.4: revision rejected → reassembly obligation
      const originalTotal = visitFee + partsSum + Number(baseLabour) +
        approvedRevisions.reduce((s, r) => s + r.cost, 0);
      const updated = {
        ...job,
        parts: baseParts, labour: baseLabour,
        addOns: [], total: originalTotal,
        diagnosis: diagnosisText,
        visitingFee: fees.accept,
        quoteAccepted: true, status: 'in_progress',
        reassembled: 'pending', // §5.4: provider must reassemble
      };
      saveJob(updated);
      setJob(updated);
      setPhase('initial');
      if (job.providerId) addNotif(job.providerId, {
        title: 'Revision Declined — Reassembly Required',
        text: `Customer declined ${pendingAddOn.name}. You must reassemble the item before ending the visit.`,
      });
      toast.info('Change order declined. Provider must reassemble your item before leaving.');
      navigate(`/complete/${jobId}`);
    } else {
      // §5.3: quote rejected → ₹199 for towing, ₹100 for standard
      const updated = {
        ...job,
        status: 'quote_rejected',
        visitingFee: fees.decline,
        total: fees.decline,
        quoteAccepted: false,
      };
      saveJob(updated);
      setJob(updated);
      if (job.providerId) addNotif(job.providerId, {
        title: 'Quote Declined',
        text: `Customer declined service. Visiting fee ₹${fees.decline} applies.`,
      });
      toast.warn(`Quote declined. ₹${fees.decline} visiting fee applies.`);
      navigate(`/done/${jobId}`);
    }
  }

  const declineFee = phase === 'initial' ? fees.decline : fees.accept;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title="Diagnosis & Transparent Quote" back={false} />

      <div className="body screen-enter" style={{ paddingBottom: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Provider Tag */}
        {provider && (
          <Card padding={2.5} elevation="low">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Avatar name={provider.name} size="sm" />
              <div style={{ minWidth: 0 }}>
                <Text weight="bold" size="sm" display="block">{provider.name}</Text>
                <Text type="supporting" size="xs" display="block">FixMate Verified Specialist</Text>
              </div>
            </div>
          </Card>
        )}

        {/* Diagnosis Card */}
        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Inspection Findings</p>
          <Card padding={3} variant="muted" elevation="none">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, color: 'var(--blue)' }}>
              <FileSearch size={18} />
              <Heading level={4} style={{ margin: 0, fontSize: 14 }}>Specialist Diagnosis</Heading>
            </div>
            <Text size="sm" display="block" style={{ lineHeight: 1.55 }}>{diagnosisText}</Text>
            {evidencePhotos.length > 0 && (
              <>
                <Divider style={{ margin: '12px 0 10px' }} />
                <Text type="supporting" size="xs" weight="semibold" display="block" style={{ marginBottom: 6 }}>
                  Inspection Photos ({evidencePhotos.length})
                </Text>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {evidencePhotos.map((p, i) => (
                    <img
                      key={i}
                      src={p.url}
                      alt="Diagnosis evidence"
                      style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                    />
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>

        {/* Approved revisions log */}
        {approvedRevisions.length > 0 && (
          <Card padding={3} variant="yellow" elevation="none">
            <Heading level={4} style={{ margin: '0 0 8px', fontSize: 13, color: '#92400E' }}>
              Approved Revisions ({approvedRevisions.length}/{maxRevisions})
            </Heading>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {approvedRevisions.map((r, i) => (
                <div key={i} style={{ fontSize: 12, color: '#92400E', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>Rev {i + 1}: {r.name} — {r.reason}</span>
                  <strong style={{ fontVariantNumeric: 'tabular-nums' }}>+{fmt(r.cost)}</strong>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* §5.4 Reassembly banner — shown when last revision was rejected */}
        {job.reassembled === 'pending' && (
          <Banner
            status="error"
            icon={<Wrench size={18} />}
            title="Reassembly Required"
            description={`The provider must leave your ${job.item} reassembled in its original condition before ending the visit (Section 5.4).`}
          />
        )}

        {/* Pending revision alert */}
        {phase === 'revision' && pendingAddOn && (
          <Banner
            status="warning"
            icon={<AlertTriangle size={18} />}
            title={`Change Order / Revision ${revisionCount + 1} of ${maxRevisions}${revisionCount + 1 >= maxRevisions ? ' (Final revision)' : ''}`}
            description={`${pendingAddOn.name} (+${fmt(pendingAddOn.cost)}) — ${pendingAddOn.reason || 'Additional issue found during work'}. You can approve or decline without penalty.`}
          />
        )}

        {/* Revision cap reached notice */}
        {revisionCount >= maxRevisions && (
          <Banner
            status="info"
            icon={<CheckCircle2 size={18} />}
            title="Maximum revisions reached (3/3)"
            description="No further change orders can be issued for this job."
          />
        )}

        {/* Price Breakdown */}
        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Transparent Price Breakdown</p>
          <LineItems
            visitingFee={visitFee}
            parts={baseParts}
            labour={baseLabour}
            addOns={pendingAddOn && phase === 'revision' ? [pendingAddOn] : []}
            total={total}
          />
        </div>

        <Banner
          status="success"
          icon={<ShieldCheck size={18} />}
          title="No hidden fees"
          description="You only pay for items you explicitly approve."
        />

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Button
            variant="primary"
            size="lg"
            width="100%"
            isLoading={loading}
            icon={<CheckCircle2 size={18} />}
            label={
              phase === 'revision'
                ? `Approve Revision ${revisionCount + 1} (${fmt(total)})`
                : `Approve Quote & Authorize Repair (${fmt(total)})`
            }
            onClick={handleAccept}
          />

          {phase === 'revision' ? (
            <Button
              variant="secondary"
              width="100%"
              icon={<X size={16} />}
              label="Decline Change Order — Keep Original Quote"
              onClick={handleReject}
            />
          ) : (
            <Button
              variant="ghost"
              width="100%"
              label={`Decline Repair — Pay ₹${declineFee} Visiting Fee Only`}
              onClick={handleReject}
            />
          )}

          {/* Dev demo trigger — simulate next revision */}
          {phase === 'initial' && revisionCount < maxRevisions && (
            <Button
              variant="ghost"
              size="sm"
              width="100%"
              label={`[Dev] Simulate issue found -> Trigger Revision ${revisionCount + 1} of ${maxRevisions}`}
              onClick={handleSimulateRevision}
            />
          )}
        </div>
      </div>
    </div>
  );
}
