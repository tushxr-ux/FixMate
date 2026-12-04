import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Landmark, CreditCard, Wallet, Banknote, Star, Receipt, RotateCcw, Plus } from 'lucide-react';
import { addNotif, addWalletFunds, debitWalletFunds, getJob, getProvider, getUserById, saveJob, fmt } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';
import LineItems from '../../components/LineItems';
import Stars from '../../components/Stars';
import FixMateReceipt from '../../components/FixMateReceipt';

const METHODS = [
  { id: 'upi', label: 'UPI', Icon: Landmark },
  { id: 'card', label: 'Card', Icon: CreditCard },
  { id: 'wallet', label: 'Wallet', Icon: Wallet },
  { id: 'cash', label: 'Cash on Spot', Icon: Banknote },
];

export default function Complete() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [job, setJob] = useState(() => getJob(jobId));

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(() => job?.status === 'completed' && !!job?.txnId);
  const [receiptStage, setReceiptStage] = useState(() => (job?.status === 'completed' ? 'complete' : 'processing'));
  const [showRate, setShowRate] = useState(false);
  const [method, setMethod] = useState(job?.paymentMethod || 'upi');
  const [, setWalletTick] = useState(0);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(t => clearTimeout(t));
    };
  }, []);

  if (!job) {
    navigate('/home');
    return null;
  }

  const provider = getProvider(job.providerId);
  const customer = job.customerId ? getUserById(job.customerId) : null;

  function triggerPrintSequence() {
    timersRef.current.forEach(t => clearTimeout(t));
    setReceiptStage('processing');
    const t1 = setTimeout(() => setReceiptStage('printing'), 450);
    const t2 = setTimeout(() => setReceiptStage('complete'), 2300);
    timersRef.current = [t1, t2];
  }

  async function handlePay() {
    if (method === 'wallet') {
      const bal = Number(customer?.wallet?.balance || 0);
      if (bal < (job.total || 0)) {
        toast.error(`Insufficient FixMate Wallet balance (${fmt(bal)}). Add ${fmt((job.total || 0) - bal)} or choose UPI/Card.`);
        return;
      }
    }
    setPaying(true);
    setReceiptStage('processing');
    await new Promise(r => setTimeout(r, 850));
    if (method === 'wallet' && job.customerId) {
      debitWalletFunds(job.customerId, job.total || 0, job.id);
    }
    const txnId = 'TXN' + Date.now().toString(36).toUpperCase();
    const updated = { ...job, status: 'completed', paymentMethod: method, txnId, paidAt: Date.now() };
    saveJob(updated);
    setJob(updated);
    if (provider?.userId) {
      addNotif(provider.userId, {
        title: 'Payment Done — Upload Work-Done Photo',
        text: `${customer?.name || 'Customer'} paid ${fmt(job.total)} (${method.toUpperCase()}) for ${job.item}. Upload final work-done photo on job details.`,
      });
    }
    setPaying(false);
    setPaid(true);
    setReceiptStage('printing');
    toast.success('Payment successful! Printing your FixMate receipt.');

    const tComplete = setTimeout(() => {
      setReceiptStage('complete');
    }, 1850);
    const tRate = setTimeout(() => {
      setShowRate(true);
    }, 2600);
    timersRef.current = [tComplete, tRate];
  }

  function submitRating() {
    if (rating > 0) {
      const latest = getJob(jobId);
      if (latest) {
        const saved = saveJob({ ...latest, rating, reviewComment: comment.trim() });
        setJob(saved);
      }
      toast.success('Thank you for your review!');
    }
    setShowRate(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title={paid ? 'Payment & Receipt' : 'Job complete — pay'} back={false} />

      <div className="body screen-enter">
        {paid ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
            <div style={{ width: '100%' }}>
              <Banner
                status="success"
                title="Payment confirmed"
                description={`Paid ${fmt(job.total)} via ${(job.paymentMethod || method).toUpperCase()} · Protected by 30-day FixMate Escrow.`}
              />
            </div>

            <FixMateReceipt
              job={job}
              provider={provider}
              customerName={customer?.name}
              stage={receiptStage}
              statusLabel={
                receiptStage === 'processing'
                  ? `Confirming ${(job.paymentMethod || method).toUpperCase()} payment`
                  : receiptStage === 'printing'
                    ? 'Printing your FixMate receipt'
                    : `Paid ${fmt(job.total)} · Receipt ready`
              }
            />

            <div style={{ display: 'flex', gap: 10, width: '100%', maxWidth: 384, flexWrap: 'wrap' }}>
              <Button
                label="Replay Print"
                variant="secondary"
                icon={<RotateCcw size={16} />}
                onClick={triggerPrintSequence}
                style={{ flex: 1 }}
              />
              {!job.rating && (
                <Button
                  label="Rate Service"
                  variant="secondary"
                  icon={<Star size={16} />}
                  onClick={() => setShowRate(true)}
                  style={{ flex: 1 }}
                />
              )}
              <Button
                label="View Official Invoice"
                variant="primary"
                icon={<Receipt size={16} />}
                onClick={() => navigate(`/job/${jobId}`)}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        ) : (
          <>
            <Banner
              status="success"
              title="Repair completed"
              description="Review your itemized breakdown below and choose a payment method."
            />

            <p className="section-title">Final bill</p>
            <LineItems
              visitingFee={job.visitingFee}
              parts={job.parts || []}
              labour={job.labour || 0}
              addOns={job.addOns || []}
              total={job.total}
            />

            <p className="section-title" style={{ marginTop: 16 }}>Payment method</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 20 }}>
              {METHODS.map(m => {
                const Icon = m.Icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="item-card"
                    aria-pressed={active}
                    style={{
                      borderColor: active ? 'var(--blue)' : 'var(--border)',
                      background: active ? 'var(--blue-50)' : 'var(--surface)',
                      boxShadow: active ? '0 0 0 1px var(--blue)' : 'var(--shadow-xs)',
                      padding: '14px 10px',
                    }}
                    onClick={() => setMethod(m.id)}
                  >
                    <span className="item-icon">
                      <Icon size={22} color={active ? 'var(--blue)' : 'var(--text-muted)'} />
                    </span>
                    <span className="label" style={{ minHeight: 'auto', fontWeight: active ? 700 : 600 }}>
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {method === 'wallet' && customer && (
              <div
                style={{
                  marginBottom: 16,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: (customer.wallet?.balance || 0) >= (job.total || 0) ? 'var(--blue-50)' : 'var(--amber-bg)',
                  border: `1px solid ${(customer.wallet?.balance || 0) >= (job.total || 0) ? 'var(--blue-tint)' : 'var(--amber-border)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 12,
                }}
              >
                <div>
                  <strong>FixMate Wallet: {fmt(customer.wallet?.balance || 0)}</strong>
                  {(customer.wallet?.balance || 0) < (job.total || 0) && (
                    <div style={{ color: 'var(--amber-text)', marginTop: 2 }}>
                      Short by {fmt((job.total || 0) - (customer.wallet?.balance || 0))} for this bill
                    </div>
                  )}
                </div>
                {(customer.wallet?.balance || 0) < (job.total || 0) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Plus size={14} />}
                    label={`Add ${fmt(Math.max(10, Math.ceil((job.total || 0) - (customer.wallet?.balance || 0))))}`}
                    onClick={() => {
                      const addAmt = Math.max(10, Math.ceil((job.total || 0) - (customer.wallet?.balance || 0)));
                      addWalletFunds(customer.id, addAmt, 'UPI');
                      setWalletTick(t => t + 1);
                      toast.success(`${fmt(addAmt)} added to FixMate Wallet.`);
                    }}
                  />
                )}
              </div>
            )}

            {paying && (
              <div style={{ marginBottom: 20 }}>
                <FixMateReceipt
                  job={{ ...job, paymentMethod: method }}
                  provider={provider}
                  customerName={customer?.name}
                  stage="processing"
                  statusLabel={`Authorizing ${method.toUpperCase()} · ${fmt(job.total)}`}
                />
              </div>
            )}

            <Button
              label={paying ? 'Processing Payment…' : `Pay ${fmt(job.total)}`}
              variant="primary"
              size="lg"
              width="100%"
              isLoading={paying}
              icon={<Banknote size={18} />}
              onClick={handlePay}
            />
          </>
        )}

        {/* Rating modal — slides up after receipt prints */}
        {showRate && (
          <div
            role="dialog"
            aria-label="Rate your experience"
            style={{
              position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)',
              display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1000,
            }}
          >
            <Card padding={6} elevation="high" style={{ width: '100%', maxWidth: 480, borderRadius: '20px 20px 0 0' }}>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div
                  style={{
                    width: 52, height: 52, borderRadius: '50%', background: 'var(--blue-50)',
                    border: '1px solid var(--blue-tint)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px',
                  }}
                >
                  <Star size={24} color="var(--blue)" />
                </div>
                <Heading level={3} justify="center" style={{ fontSize: 18, margin: '0 0 4px' }}>
                  How was your experience?
                </Heading>
                <Text type="supporting" size="sm">
                  Your rating helps keep local service quality verified.
                </Text>
              </div>

              <Stars initial={0} onChange={setRating} />

              <textarea
                placeholder="Leave a comment (optional) — e.g. arrived on time and explained the fix"
                value={comment}
                onChange={e => setComment(e.target.value)}
                style={{
                  width: '100%', marginTop: 12, padding: '10px 12px', borderRadius: 10,
                  border: '1px solid var(--border)', fontSize: 13.5, resize: 'none', minHeight: 76,
                  fontFamily: 'inherit', boxSizing: 'border-box', background: 'var(--surface)', color: 'var(--text)',
                }}
              />

              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <Button label="Skip" variant="ghost" onClick={submitRating} style={{ flex: 1 }} />
                <Button
                  label="Submit Review"
                  variant="primary"
                  isDisabled={rating === 0}
                  icon={<Star size={16} />}
                  onClick={submitRating}
                  style={{ flex: 2 }}
                />
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
