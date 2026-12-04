import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Phone,
  UploadCloud,
  Wrench,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { getJob, saveJob, getProvider, getUserById, ensureVisitOtp, fmt, addNotif, saveConfirmationCall } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';
import MapView from '../../components/MapView';

export default function ProviderJob() {
  const { jobId } = useParams();
  const navigate  = useNavigate();
  const toast     = useToast();
  const [job, setJob] = useState(() => ensureVisitOtp(getJob(jobId)));
  const [showMap, setShowMap] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Customer unavailable / no-show');
  const [afterPhoto, setAfterPhoto] = useState('');
  // After condition: provider-recorded state AFTER repair (note + one
  // photo), attached when the job is marked complete. Kept separate
  // from the existing after-repair evidence photo, which stays as-is.
  const [afterNote, setAfterNote] = useState(job?.conditionAfter?.note || '');
  const [afterCondPhoto, setAfterCondPhoto] = useState(job?.conditionAfter?.photoUrl || '');
  const [workDonePhoto, setWorkDonePhoto] = useState('');
  const [workDoneNote, setWorkDoneNote] = useState('');
  const [completing, setCompleting] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  // Guard FIRST: on a missing job, job.status below used to throw
  // ("Cannot read properties of null") and white-screen the app.
  // This return sits after all useState hooks, so hook order is safe.
  if (!job) {
    navigate('/provider');
    return null;
  }

  // ── Visit OTP verification (arrival gate) ─────────────────────
  // The customer shares a 4-digit code on arrival (see store.js
  // saveJob: generated once at assignment, stored on the job). A wrong
  // code blocks starting work; it never marks the job verified. Jobs
  // created before OTP existed carry no code — for those, verification
  // is skipped with an honest note rather than bricking the job.
  function handleVerifyOtp() {
    if (!job.otp) return;
    if (otpInput.trim() === job.otp) {
      const saved = saveJob({ ...job, otpVerified: true });
      setJob(saved);
      setOtpError('');
      toast.success('OTP verified — you may start the work.');
    } else {
      setOtpError('Wrong OTP — please ask the customer to read the code again. Do not start work yet.');
    }
  }
  const otpRequired = job.status === 'accepted' && !!job.otp;
  const otpPassed = !otpRequired || !!job.otpVerified;

  const customer = job.customerId ? getUserById(job.customerId) : null;
  const prov = job.providerId ? getProvider(job.providerId) : null;
  // Ride-hailing privacy rule: the customer phone number is visible to
  // the provider only AFTER accept (accepted and later statuses). On a
  // merely matched (incoming) job the provider must not see or dial it
  // yet — the popup already hides it, and so does this card.
  const phoneVisible = ['accepted', 'diagnosing', 'quote_sent', 'in_progress', 'completed'].includes(job.status);

  function handleAccept() {
    const updated = { ...job, status: 'accepted' };
    saveJob(updated);
    setJob(updated);
    if (job.customerId) {
      addNotif(job.customerId, {
        title: 'Provider on the way',
        text: `${prov?.name || 'Your specialist'} has accepted your booking and is en route.`,
      });
    }
    toast.success('Job accepted! Customer has been notified.');
  }

  function handleDecline() {
    const updated = { ...job, providerId: null, status: 'pending' };
    saveJob(updated);
    toast.info('Job declined. Returning to dashboard.');
    navigate('/provider');
  }

  function handleCancelJob() {
    const updated = {
      ...job,
      status: 'cancelled_by_provider',
      cancelReason,
      cancelledAt: Date.now()
    };
    saveJob(updated);
    setJob(updated);
    setShowCancelModal(false);
    if (job.customerId) {
      addNotif(job.customerId, {
        title: 'Booking cancelled by provider',
        text: `Reason: ${cancelReason}. You may rebook another provider anytime.`,
      });
    }
    toast.warn(`Job cancelled: ${cancelReason}`);
    navigate('/provider');
  }

  function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setAfterPhoto(ev.target?.result || '');
      toast.success('After-repair photo attached.');
    };
    reader.readAsDataURL(file);
  }

  function handleAfterCondPhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { if (ev.target?.result) setAfterCondPhoto(ev.target.result); };
    reader.readAsDataURL(file);
    toast.success('After-condition photo attached.');
  }

  function handleWorkDoneFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) setWorkDonePhoto(ev.target.result);
    };
    reader.readAsDataURL(file);
  }

  function handleSaveWorkDonePhoto() {
    if (!workDonePhoto) {
      toast.warn('Select or snap a work-done photo first.');
      return;
    }
    const nextEvidence = [
      ...(job.evidence || []),
      {
        type: 'after',
        label: 'Work-Done Photo (Post-Payment)',
        note: workDoneNote.trim(),
        url: workDonePhoto,
        at: Date.now(),
      },
    ];
    const updated = {
      ...job,
      evidence: nextEvidence,
      workDonePhotoAt: Date.now(),
    };
    saveJob(updated);
    setJob(updated);
    setWorkDonePhoto('');
    setWorkDoneNote('');
    if (job.customerId) {
      addNotif(job.customerId, {
        title: 'Work-Done Photo Uploaded',
        text: `${prov?.name || 'Your technician'} uploaded the final work-done photo for ${job.item}.`,
      });
    }
    toast.success('Work-done photo saved to service record!');
  }

  function handleCompleteJob() {
    setCompleting(true);
    setTimeout(() => {
      const updatedEvidence = [...(job.evidence || [])];
      if (afterPhoto) {
        updatedEvidence.push({ type: 'after', url: afterPhoto, at: Date.now() });
      }
      const updated = {
        ...job,
        status: 'completed',
        evidence: updatedEvidence,
        completedAt: Date.now(),
        ...(afterNote.trim() || afterCondPhoto
          ? { conditionAfter: { note: afterNote.trim(), photoUrl: afterCondPhoto, at: Date.now() } }
          : {}),
      };
      saveJob(updated);
      setJob(updated);
      setCompleting(false);
      if (job.customerId) {
        addNotif(job.customerId, {
          title: 'Job Completed',
          text: `${prov?.name || 'Your provider'} has finished the repair. Please verify and pay.`,
        });
      }
      toast.success('Job marked as completed! Customer can now review & pay.');
      navigate('/provider');
    }, 600);
  }

  const statusLabel = {
    matched: 'Incoming Request',
    accepted: 'Accepted / En Route',
    diagnosing: 'Diagnosing',
    quote_sent: 'Quote Sent',
    in_progress: 'Repair In Progress',
    completed: 'Completed',
    cancelled_by_customer: 'Cancelled by Customer',
    cancelled_by_provider: 'Cancelled by Provider',
    quote_rejected: 'Quote Declined (Visiting Fee Only)'
  }[job.status] || job.status;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title="Job Details" back backTo="/provider" />

      <div className="body screen-enter" style={{ paddingBottom: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Banner
          status={job.status === 'completed' ? 'success' : job.status === 'matched' ? 'info' : 'warning'}
          icon={job.status === 'completed' ? <CheckCircle2 size={18} /> : <ClipboardCheck size={18} />}
          title={`Status: ${statusLabel}`}
          endContent={job.total > 0 ? <Badge variant="neutral" label={fmt(job.total)} /> : null}
        />

        {job.reassigned && (
          <Banner
            status="warning"
            title={`Priority Admin Reassignment · SLA Within ${job.prioritySlaHours || 24} hrs`}
            description="Complete this repair immediately within 24 hours. Enter the customer's fresh 4-digit Visit OTP on arrival to unlock diagnosis."
          />
        )}

        {/* Customer & Location Card */}
        <Card padding={3} elevation="low">
          <Heading level={4} style={{ margin: '0 0 10px', fontSize: 14 }}>Customer Information</Heading>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <Avatar name={customer?.name || 'Customer'} size="md" />
              <div style={{ minWidth: 0 }}>
                <Text size="sm" weight="bold" display="block">{customer?.name || 'Customer'}</Text>
                <Text type="supporting" size="xs" display="block">
                  {phoneVisible
                    ? (customer?.phone || 'Phone number not available')
                    : 'Phone number will be visible after acceptance'}
                </Text>
              </div>
            </div>
            {customer?.phone && phoneVisible && (
              <a
                href={`tel:${customer.phone}`}
                className="btn btn-outline btn-sm"
                onClick={() => {
                  saveConfirmationCall(job.id, 'provider');
                  const fresh = getJob(job.id);
                  if (fresh) setJob(fresh);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none', flexShrink: 0 }}
              >
                <Phone size={14} /> Call
              </a>
            )}
          </div>

          {job.confirmationCall && (
            <div style={{ marginBottom: 10, padding: '8px 10px', background: 'var(--green-bg)', borderRadius: 6, fontSize: 12, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} />
              <span>
                Customer confirmation call logged ({new Date(job.confirmationCall.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })})
              </span>
            </div>
          )}

          <Divider style={{ margin: '8px 0 10px' }} />

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13 }}>
            <MapPin size={17} style={{ color: 'var(--blue)', marginTop: 2, flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <Text size="sm" weight="bold" display="block">Service Location</Text>
              <Text type="supporting" size="xs" display="block">{job.location?.address || 'Thakur Village, Kandivali East, Mumbai'}</Text>
            </div>
          </div>
        </Card>

        {/* Job Details Card */}
        <Card padding={3} elevation="low">
          <Heading level={4} style={{ margin: '0 0 8px', fontSize: 14 }}>Issue Details</Heading>
          {[
            { label: 'Category', value: job.category },
            { label: 'Item', value: job.item },
            { label: 'Issue', value: job.issue },
            { label: 'Booking Type', value: job.mode === 'scheduled' ? `Scheduled: ${job.scheduledTime || 'Selected Slot'}` : 'Immediate Dispatch' },
            { label: 'Visiting Fee', value: `${fmt(job.visitingFee || 50)} (Guaranteed)` },
          ].map(({ label, value }, idx) => (
            <div key={label} className="line-item" style={{ padding: '8px 0', borderBottom: idx < 4 ? '1px solid var(--border)' : 'none' }}>
              <div className="li-label" style={{ fontSize: 13 }}><strong>{label}</strong></div>
              <div className="li-value" style={{ textAlign: 'right', maxWidth: '60%', fontSize: 13, whiteSpace: 'normal' }}>{value}</div>
            </div>
          ))}

          {job.diagnosis && (
            <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface-muted)', borderRadius: 8, fontSize: 13 }}>
              <strong style={{ display: 'block', marginBottom: 4, color: 'var(--blue)' }}>Diagnosis Filed:</strong>
              <div>{job.diagnosis}</div>
              {job.diagnosisNotes && (
                <div style={{ marginTop: 4, color: 'var(--gray)', fontSize: 12 }}>
                  <em>Internal notes: {job.diagnosisNotes}</em>
                </div>
              )}
            </div>
          )}

          {job.parts && job.parts.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Divider style={{ margin: '0 0 10px' }} />
              <Text size="xs" weight="bold" display="block" style={{ marginBottom: 6 }}>Quoted Parts &amp; Labour</Text>
              {job.parts.map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span>{p.name}</span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmt(p.cost)}</span>
                </div>
              ))}
              {job.labour > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span>Labour Charges</span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmt(job.labour)}</span>
                </div>
              )}
              {job.addOns && job.addOns.map((a, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--blue)', marginBottom: 4 }}>
                  <span>+ Revision: {a.name}</span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmt(a.cost)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Map Directions Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Button
            variant="secondary"
            width="100%"
            icon={<MapIcon size={17} />}
            label={showMap ? 'Hide Route Map' : 'Show Route on Map'}
            onClick={() => setShowMap(!showMap)}
          />

          {showMap && (
            <div style={{ height: 220, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <MapView
                center={job.location ? [job.location.lat, job.location.lng] : [19.2085, 72.8735]}
                zoom={14}
                customerPos={job.location ? [job.location.lat, job.location.lng] : [19.2085, 72.8735]}
                providerPos={prov ? [prov.lat, prov.lng] : [19.2062, 72.8710]}
                route={[
                  prov ? [prov.lat, prov.lng] : [19.2062, 72.8710],
                  job.location ? [job.location.lat, job.location.lng] : [19.2085, 72.8735]
                ]}
              />
            </div>
          )}

          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(job.location?.address || 'Thakur Village, Kandivali East, Mumbai')}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost"
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13 }}
          >
            <ExternalLink size={15} />
            Open Turn-by-Turn in Google Maps
          </a>
        </div>

        {/* Action Buttons based on status */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {job.status === 'matched' && (
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <Button variant="destructive" width="100%" label="Decline" onClick={handleDecline} />
              </div>
              <div style={{ flex: 2 }}>
                <Button variant="primary" width="100%" label="Accept Job" onClick={handleAccept} />
              </div>
            </div>
          )}

          {job.status === 'accepted' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Card padding={3} elevation="low">
                <Heading level={4} style={{ margin: '0 0 8px', fontSize: 14 }}>
                  Provider arrived — enter customer&apos;s OTP to start work
                </Heading>
                {job.otpVerified ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--green)' }}>
                    <CheckCircle2 size={16} />
                    <span>OTP verified — work may start.</span>
                  </div>
                ) : job.otp ? (
                  <>
                    <Text type="supporting" size="xs" display="block" style={{ lineHeight: 1.5, marginBottom: 10 }}>
                      Ask the customer for the 4-digit visit OTP shown in their app. Work must not start until it matches.
                    </Text>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="4-digit OTP"
                        maxLength={4}
                        value={otpInput}
                        onChange={e => { setOtpInput(e.target.value.replace(/\D/g, '')); setOtpError(''); }}
                        aria-label="Customer visit OTP"
                        style={{ flex: 1, padding: '12px 14px', borderRadius: 12, border: '1.5px solid var(--border)', fontSize: 16, letterSpacing: 4, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}
                      />
                      <Button
                        type="button"
                        variant="primary"
                        label="Verify"
                        isDisabled={otpInput.length !== 4}
                        onClick={handleVerifyOtp}
                      />
                    </div>
                    {otpError && <Text size="xs" style={{ color: 'var(--red)', marginTop: 8 }} display="block">{otpError}</Text>}
                  </>
                ) : (
                  <Text type="supporting" size="xs" display="block" style={{ lineHeight: 1.5 }}>
                    No visit OTP was set for this job — verification is skipped for this job.
                  </Text>
                )}
              </Card>

              {otpPassed && (
                <Button
                  variant="primary"
                  size="lg"
                  width="100%"
                  icon={<ClipboardCheck size={17} />}
                  label="Upload Diagnosis & Evidence"
                  onClick={() => navigate(`/provider/diagnose/${job.id}`)}
                />
              )}
            </div>
          )}

          {job.status === 'quote_sent' && (
            <Card variant="blue" padding={3.5} elevation="none" style={{ textAlign: 'center' }}>
              <Text size="sm" weight="bold" hasTabularNumbers display="block" style={{ color: 'var(--blue)', marginBottom: 4 }}>
                Quote Submitted ({fmt(job.total)})
              </Text>
              <Text type="supporting" size="xs" display="block" style={{ marginBottom: 10 }}>
                Waiting for customer to approve from their app.
              </Text>
              <Button
                variant="secondary"
                size="sm"
                label="Modify / Review Quote"
                onClick={() => navigate(`/provider/quote/${job.id}`)}
              />
            </Card>
          )}

          {job.status === 'in_progress' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {job.reassembled === 'pending' && (
                <Card padding={3} variant="red" elevation="none">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--red)', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                    <Wrench size={16} />
                    <span>Reassembly Obligation Active (§5.4)</span>
                  </div>
                  <Text size="xs" display="block" style={{ color: '#991B1B', lineHeight: 1.45, marginBottom: 10 }}>
                    Customer declined revision. You must safely reassemble the {job.item} back to its initial state before ending the visit.
                  </Text>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    label="Confirm Appliance Reassembled"
                    onClick={() => {
                      const updated = { ...job, reassembled: 'completed' };
                      saveJob(updated);
                      setJob(updated);
                      toast.success('Appliance reassembly confirmed.');
                    }}
                  />
                </Card>
              )}
              {job.reassembled === 'completed' && (
                <Banner
                  status="success"
                  title="Appliance reassembly verified"
                  description="Documented under Section 5.4."
                />
              )}

              <Card padding={3} variant="muted" elevation="none" style={{ borderStyle: 'dashed' }}>
                <Text size="xs" weight="semibold" display="block" style={{ marginBottom: 6 }}>
                  Upload After-Repair Photo (Proof of work)
                </Text>
                <input
                  type="file"
                  accept="image/*"
                  id="afterPhotoInput"
                  onChange={handlePhotoUpload}
                  style={{ fontSize: 12, width: '100%' }}
                />
                {afterPhoto && (
                  <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img src={afterPhoto} alt="After repair" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }} />
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--green)' }}>
                      <CheckCircle2 size={13} /> Photo attached
                    </span>
                  </div>
                )}
              </Card>

              <Card padding={3} variant="muted" elevation="none" style={{ borderStyle: 'dashed' }}>
                <Text size="xs" weight="semibold" display="block" style={{ marginBottom: 6 }}>
                  After condition (provider-recorded)
                </Text>
                <textarea
                  placeholder="e.g. Body cleaned, vent cover refitted, all screws in place, tested working."
                  value={afterNote}
                  onChange={e => setAfterNote(e.target.value)}
                  style={{ width: '100%', minHeight: 56, padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, boxSizing: 'border-box' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    {afterCondPhoto ? 'Change after photo' : 'Attach after photo'}
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAfterCondPhotoUpload} />
                  </label>
                  {afterCondPhoto && (
                    <>
                      <img src={afterCondPhoto} alt="After condition" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }} />
                      <button type="button" onClick={() => setAfterCondPhoto('')} style={{ border: 'none', background: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 12 }}>Remove</button>
                    </>
                  )}
                </div>
              </Card>

              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    width="100%"
                    label="+ Add-on / Revision"
                    onClick={() => navigate(`/provider/quote/${job.id}?revision=true`)}
                  />
                </div>
                <div style={{ flex: 1.5 }}>
                  <Button
                    variant="primary"
                    size="sm"
                    width="100%"
                    isLoading={completing}
                    icon={<CheckCircle2 size={16} />}
                    label={completing ? 'Completing...' : 'Mark Complete'}
                    onClick={handleCompleteJob}
                  />
                </div>
              </div>
            </div>
          )}

          {job.status === 'completed' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Banner
                status="success"
                title="Job Completed Successfully"
                description={`Earnings: ${fmt(job.total)} · ${job.txnId ? `Paid (${job.txnId})` : 'Payment settled'} · Rating: ${job.rating ? `${job.rating} / 5` : 'Awaiting review'}`}
              />

              <Card padding={3.5} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Camera size={17} color="var(--blue)" />
                    <Heading level={4} style={{ margin: 0, fontSize: 14.5 }}>Work-Done Photo (After Payment)</Heading>
                  </div>
                  <Badge
                    variant={(job.evidence || []).some(e => e.type === 'after') ? 'success' : 'warning'}
                    label={(job.evidence || []).some(e => e.type === 'after') ? 'Uploaded' : 'Upload Pending'}
                  />
                </div>
                <Text type="supporting" size="xs" display="block" style={{ marginBottom: 10, lineHeight: 1.45 }}>
                  Upload final completed work photo as permanent service proof for the customer &amp; FixMate Escrow.
                </Text>

                {(job.evidence || []).filter(e => e.type === 'after').length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    {(job.evidence || []).filter(e => e.type === 'after').map((ev, idx) => (
                      <div key={idx} style={{ padding: 6, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <img src={ev.url} alt="Work done proof" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6 }} />
                        <div style={{ fontSize: 11 }}>
                          <strong style={{ display: 'block', color: 'var(--green)' }}>Work-Done Proof #{idx + 1}</strong>
                          {ev.note && <span style={{ color: 'var(--gray)' }}>{ev.note}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    aria-label="Upload work-done photo"
                    onChange={handleWorkDoneFile}
                    style={{ fontSize: 13, width: '100%' }}
                  />
                  {workDonePhoto && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={workDonePhoto} alt="Work done preview" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />
                      <Text size="xs" weight="semibold" style={{ color: 'var(--green)' }}>Ready to save</Text>
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="Optional work note (e.g. Tested cooling for 20 mins)"
                    aria-label="Work-done photo note"
                    value={workDoneNote}
                    onChange={e => setWorkDoneNote(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    width="100%"
                    icon={<UploadCloud size={15} />}
                    label="Upload Work-Done Photo"
                    onClick={handleSaveWorkDonePhoto}
                  />
                </div>
              </Card>
            </div>
          )}

          {['matched', 'accepted', 'in_progress'].includes(job.status) && (
            <Button
              variant="ghost"
              size="sm"
              width="100%"
              label="Cancel / Report Issue"
              onClick={() => setShowCancelModal(true)}
            />
          )}
        </div>
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 20, zIndex: 1000
        }}>
          <Card padding={5} elevation="high" style={{ maxWidth: 360, width: '100%' }}>
            <Heading level={4} style={{ margin: '0 0 8px', fontSize: 16 }}>Cancel this Job?</Heading>
            <Text type="supporting" size="xs" display="block" style={{ marginBottom: 14, lineHeight: 1.5 }}>
              Select a reason for cancellation. Cancellations are logged in provider performance history.
            </Text>

            <div className="field" style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12 }}>Reason</label>
              <select
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13 }}
              >
                <option value="Customer unavailable / no-show">Customer unavailable / no-show</option>
                <option value="Severe safety hazard">Severe safety hazard</option>
                <option value="Parts completely unavailable">Parts completely unavailable</option>
                <option value="Customer requested cancellation">Customer requested cancellation</option>
                <option value="Equipment failure">Equipment failure</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <Button variant="secondary" width="100%" label="Back" onClick={() => setShowCancelModal(false)} />
              </div>
              <div style={{ flex: 1 }}>
                <Button variant="destructive" width="100%" label="Confirm Cancel" onClick={handleCancelJob} />
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
