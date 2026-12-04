import { useMemo, useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import {
  BadgeCheck, ShieldCheck, PhoneCall, Search, FileText,
  RefreshCw, AlertTriangle, Star, RotateCcw, ChevronRight,
} from 'lucide-react';
import { getJob, getProvider, getUserById, getDisputes, ensureVisitOtp, fmt } from '../../store';
import TopBar from '../../components/TopBar';
import LineItems from '../../components/LineItems';
import VisitOtpCard from '../../components/VisitOtpCard';
import FixMateReceipt from '../../components/FixMateReceipt';
import FlagProviderBox from '../../components/FlagProviderBox';

export default function JobDetail() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const job = useMemo(() => ensureVisitOtp(getJob(jobId)), [jobId]);
  const prov = job ? getProvider(job.providerId) : null;
  const customer = job?.customerId ? getUserById(job.customerId) : null;
  const disputes = getDisputes({ jobId });
  const dispute = disputes[0];
  const [receiptStage, setReceiptStage] = useState('complete');
  const printTimerRef = useRef([]);

  useEffect(() => {
    return () => printTimerRef.current.forEach(t => clearTimeout(t));
  }, []);

  if (!job) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <TopBar title="Job Detail" back backTo="/history" />
        <div className="body">
          <Text type="supporting">Job record not found.</Text>
        </div>
      </div>
    );
  }

  const diagnosisPhotos = (job.evidence || []).filter(e => e.type === 'diagnosis');
  const afterPhotos = (job.evidence || []).filter(e => e.type === 'after');
  const diagnosisUnlocked =
    !!job.otpVerified || !job.otp || ['diagnosing', 'quote_sent', 'in_progress', 'completed', 'disputed'].includes(job.status);
  const hasPaidReceipt = job.status === 'completed' || (job.status === 'quote_rejected' && (job.total || 0) > 0);
  const quotePending =
    job.status === 'quote_sent' || (job.status === 'in_progress' && (job.addOns || []).length > 0);

  function replayReceipt() {
    printTimerRef.current.forEach(t => clearTimeout(t));
    setReceiptStage('processing');
    const t1 = setTimeout(() => setReceiptStage('printing'), 350);
    const t2 = setTimeout(() => setReceiptStage('complete'), 2150);
    printTimerRef.current = [t1, t2];
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title="Service Record & Invoice" back backTo="/history" />

      <div className="body screen-enter" style={{ paddingBottom: 32 }}>
        {/* Dispute banner if active */}
        {dispute && (
          <div style={{ marginBottom: 14, cursor: 'pointer' }} onClick={() => navigate(`/dispute/${job.id}`)}>
            <Banner
              status={dispute.status === 'resolved' ? 'success' : 'warning'}
              title={`Dispute: ${dispute.status === 'resolved' ? 'Resolved' : 'Under Review'}`}
              description={`Ticket #${dispute.id}`}
              endContent={<ChevronRight size={18} />}
            />
          </div>
        )}

        {/* Provider summary card */}
        {prov && (
          <Card padding={4} style={{ marginBottom: 14 }}>
            <div className="prov-top" style={{ marginBottom: 10 }}>
              <Avatar name={prov.name} size="lg" tooltip={false} />
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5 }}>{prov.name}</h3>
                <Text type="supporting" size="sm">Service Date: {job.date}</Text>
              </div>
            </div>
            <div className="verify-strip">
              {prov.verified && (
                <Badge variant="success" label="FixMate Verified" icon={<BadgeCheck size={13} />} />
              )}
              {prov.idVerified && (
                <Badge variant="info" label="ID Verified" icon={<ShieldCheck size={13} />} />
              )}
            </div>
            {job.confirmationCall && (
              <div
                style={{
                  marginTop: 10, padding: '6px 10px', background: 'var(--green-bg)',
                  borderRadius: 6, fontSize: 12, color: 'var(--green-text)',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                <PhoneCall size={13} />
                <span>
                  Visit confirmed by call at{' '}
                  {new Date(job.confirmationCall.at).toLocaleString('en-IN', {
                    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </Card>
        )}

        {/* Visit OTP */}
        {job.otp && ['matched', 'accepted', 'diagnosing', 'quote_sent', 'in_progress'].includes(job.status) && (
          <VisitOtpCard job={job} />
        )}

        {job.reassigned && (
          <div style={{ marginBottom: 14 }}>
            <Banner
              status="info"
              title={`Priority Reassignment (Within ${job.prioritySlaHours || 24} hrs)`}
              description="An admin assigned a new replacement technician to complete your service within 24 hours."
            />
          </div>
        )}

        {/* Photo attached by customer on Request screen */}
        {job.photoName && (
          <Card padding={4} style={{ marginBottom: 14 }}>
            <p className="section-title" style={{ margin: '0 0 8px' }}>Issue photo (attached by you)</p>
            {job.photo ? (
              <img
                src={job.photo}
                alt="Customer issue photo"
                style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
              />
            ) : (
              <Text type="supporting" size="sm">{job.photoName} (preview could not be stored)</Text>
            )}
          </Card>
        )}

        {/* Diagnosis & Findings */}
        {diagnosisUnlocked && job.diagnosis && (
          <Card padding={4} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, fontWeight: 700, fontSize: 13 }}>
              <Search size={14} color="var(--blue)" />
              <span>Inspection Findings</span>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text)', lineHeight: 1.5 }}>
              {job.diagnosis}
            </p>
          </Card>
        )}

        {/* Photographic Evidence: Before & After */}
        {(diagnosisPhotos.length > 0 || afterPhotos.length > 0) && (
          <Card padding={4} style={{ marginBottom: 14 }}>
            <p className="section-title" style={{ margin: '0 0 8px' }}>Service Evidence Photos</p>
            {diagnosisPhotos.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <Text type="supporting" size="xsm" weight="semibold" display="block" style={{ marginBottom: 6 }}>
                  Before Repair / Diagnosis
                </Text>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {diagnosisPhotos.map((p, i) => (
                    <img
                      key={i}
                      src={p.url}
                      alt="Before repair"
                      style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                    />
                  ))}
                </div>
              </div>
            )}
            {afterPhotos.length > 0 && (
              <div>
                <Text type="supporting" size="xsm" weight="semibold" display="block" style={{ marginBottom: 6, color: 'var(--green)' }}>
                  After Repair (Completed Work)
                </Text>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {afterPhotos.map((p, i) => (
                    <img
                      key={i}
                      src={p.url}
                      alt="After repair"
                      style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                    />
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Before / After condition — provider-recorded, read-only */}
        {(job.conditionBefore || job.conditionAfter) && (
          <Card padding={4} style={{ marginBottom: 14 }}>
            <p className="section-title" style={{ margin: '0 0 8px' }}>Before / After condition</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {[
                { label: 'Before repair', rec: job.conditionBefore },
                { label: 'After repair', rec: job.conditionAfter },
              ].map(({ label, rec }) =>
                rec ? (
                  <div key={label} style={{ flex: '1 1 150px', minWidth: 0, background: 'var(--bg)', borderRadius: 8, padding: 10, border: '1px solid var(--border)' }}>
                    <Text type="supporting" size="xsm" weight="semibold" display="block" style={{ marginBottom: 6 }}>
                      {label}
                    </Text>
                    {rec.photoUrl && (
                      <img
                        src={rec.photoUrl}
                        alt={label}
                        style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)', marginBottom: 6 }}
                      />
                    )}
                    {rec.note && <p style={{ margin: '0 0 6px', fontSize: 13, lineHeight: 1.5, overflowWrap: 'break-word' }}>{rec.note}</p>}
                    {rec.at && (
                      <Text type="supporting" size="xsm">
                        {new Date(rec.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    )}
                  </div>
                ) : null
              )}
            </div>
            <Text type="supporting" size="xsm" display="block" style={{ marginTop: 8 }}>
              This record was added by the provider — FixMate has not verified it.
            </Text>
          </Card>
        )}

        {/* Revisions history */}
        {job.revisions?.length > 0 && (
          <Card padding={4} variant="yellow" style={{ marginBottom: 14 }}>
            <p className="section-title" style={{ margin: '0 0 8px', color: 'var(--amber-text)' }}>
              Approved Revisions
            </p>
            {job.revisions.map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4, color: 'var(--amber-text)' }}>
                <span>Revision {i + 1}: {r.reason}</span>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>+{fmt(r.amount)}</strong>
              </div>
            ))}
          </Card>
        )}

        {/* Quote awaiting decision */}
        {quotePending && (
          <div style={{ marginBottom: 14 }}>
            <Banner
              status="info"
              title={job.status === 'quote_sent' ? 'Provider sent a quote — Accept or Reject it' : 'Provider sent a new revision — Review it'}
              description={`Total ${fmt(job.total)} — full breakdown below.`}
              endContent={
                <Button
                  label="Review Quote"
                  variant="primary"
                  size="sm"
                  icon={<FileText size={14} />}
                  onClick={() => navigate(`/quote/${job.id}`)}
                />
              }
            />
          </div>
        )}

        {/* Invoice breakdown */}
        <p className="section-title">
          {job.status === 'completed' ? 'Itemized Invoice' : 'Quote Breakdown'}
        </p>
        <LineItems
          visitingFee={job.visitingFee}
          parts={job.parts || []}
          labour={job.labour || 0}
          addOns={job.addOns || []}
          total={job.total}
        />

        {/* Digital Thermal Receipt (ReceiptPrinter) for paid jobs */}
        {hasPaidReceipt && (
          <div style={{ marginTop: 18, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <p className="section-title" style={{ margin: 0 }}>Digital Payment Receipt</p>
              <Button
                label="Replay Print"
                variant="secondary"
                size="sm"
                icon={<RotateCcw size={14} />}
                onClick={replayReceipt}
              />
            </div>
            <FixMateReceipt
              job={job}
              provider={prov}
              customerName={customer?.name}
              stage={receiptStage}
              statusLabel={
                receiptStage === 'processing'
                  ? 'Fetching transaction ledger'
                  : receiptStage === 'printing'
                    ? 'Printing copy of receipt'
                    : `Paid ${fmt(job.total)} · Escrow verified`
              }
            />
          </div>
        )}

        {/* Rating if provided */}
        {job.rating > 0 && (
          <Card padding={4} style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: 13.5, display: 'block' }}>Your Rating</strong>
                <Text type="supporting" size="xsm">Submitted after completion</Text>
              </div>
              <div style={{ display: 'flex', gap: 3 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <Star
                    key={n}
                    size={18}
                    color={n <= job.rating ? '#F59E0B' : 'var(--border)'}
                    fill={n <= job.rating ? '#F59E0B' : 'none'}
                  />
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* Action Buttons */}
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {quotePending && (
            <Button
              label="Review Quote — Accept / Reject"
              variant="primary"
              width="100%"
              icon={<FileText size={16} />}
              onClick={() => navigate(`/quote/${job.id}`)}
            />
          )}
          <Button
            label={`Book Again with ${prov?.name ? prov.name.split(' ')[0] : 'Specialist'}`}
            variant="primary"
            width="100%"
            icon={<RefreshCw size={16} />}
            onClick={() => navigate(`/items/${job.category}`)}
          />
          <Button
            label={dispute ? 'View Dispute Details' : 'Report a Problem / Raise Dispute'}
            variant="secondary"
            width="100%"
            icon={<AlertTriangle size={16} />}
            onClick={() => navigate(`/dispute/${job.id}`)}
          />
          {prov && (
            <FlagProviderBox
              providerId={prov.id}
              providerName={prov.name}
              jobId={job.id}
              buttonLabel="Flag Provider for Scam"
            />
          )}
        </div>
      </div>
    </div>
  );
}
