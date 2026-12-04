import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Landmark,
  LogOut,
  Plus,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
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
import { addWalletFunds, getJobs, getUserById, getProvider, fmt } from '../../store';
import TopBar from '../../components/TopBar';
import BottomTabs from '../../components/BottomTabs';
import FixMateReceipt from '../../components/FixMateReceipt';

export default function Profile() {
  const { user: sessionUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [walletOpen, setWalletOpen] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('wallet') === '1'
  );
  const [topUpInput, setTopUpInput] = useState('500');
  const [topUpMethod, setTopUpMethod] = useState('UPI');
  const [walletReceipt, setWalletReceipt] = useState(null);
  const [receiptStage, setReceiptStage] = useState('processing');
  const [, setWalletTick] = useState(0);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => timersRef.current.forEach(t => clearTimeout(t));
  }, []);

  function startWalletPrintSequence() {
    timersRef.current.forEach(t => clearTimeout(t));
    setReceiptStage('processing');
    const tPrint = setTimeout(() => setReceiptStage('printing'), 380);
    const tDone = setTimeout(() => setReceiptStage('complete'), 2050);
    timersRef.current = [tPrint, tDone];
  }

  // ONE source for everything: the store record, not the AuthContext
  // snapshot taken at login/signup.
  const user = sessionUser ? (getUserById(sessionUser.id) || sessionUser) : null;
  const jobs = user ? getJobs({ customerId: user.id }) : [];
  const completed = jobs.filter(j => j.status === 'completed').length;

  function handleAddMoney(e) {
    e?.preventDefault();
    if (!user) return;
    const amt = Math.round(Number(topUpInput));
    if (!Number.isFinite(amt) || amt < 10 || amt > 50000) {
      toast.error('Enter an amount between ₹10 and ₹50,000.');
      return;
    }
    const updated = addWalletFunds(user.id, amt, topUpMethod);
    if (!updated) {
      toast.error('Could not add funds. Please try again.');
      return;
    }
    const txnId = 'WTX' + Date.now().toString(36).toUpperCase();
    setWalletReceipt({ txnId, amount: amt, method: topUpMethod, newBalance: updated.balance, at: Date.now() });
    setWalletTick(t => t + 1);
    startWalletPrintSequence();
    toast.success(`${fmt(amt)} added to your FixMate Wallet!`);
  }

  const statusConfig = {
    completed: { variant: 'success', label: 'Completed' },
    quote_rejected: { variant: 'neutral', label: 'Visiting fee only' },
    cancelled_by_customer: { variant: 'neutral', label: 'Cancelled' },
    cancelled_by_provider: { variant: 'neutral', label: 'Cancelled' },
    in_progress: { variant: 'info', label: 'In progress' },
    matched: { variant: 'info', label: 'Provider assigned' },
    accepted: { variant: 'info', label: 'Provider assigned' },
    diagnosing: { variant: 'info', label: 'In progress' },
    quote_sent: { variant: 'info', label: 'Quote sent' },
    pending: { variant: 'warning', label: 'Pending' },
  };

  const wallet = user?.wallet || { balance: 500, holds: [] };
  const holds = wallet.holds || [];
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
              { label: 'Name', value: user?.name },
              { label: 'Phone', value: user?.phone },
              { label: 'Email', value: user?.email },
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
          <div
            role="button"
            tabIndex={0}
            aria-label="Open FixMate Wallet and Add Money"
            onClick={() => setWalletOpen(true)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setWalletOpen(true); } }}
            style={{ cursor: 'pointer', borderRadius: 12 }}
          >
            <Card padding={3} elevation="low">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: holds.length ? 12 : 0 }}>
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
                      flexShrink: 0,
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  {holds.length > 0 && (
                    <Badge variant="warning" label={`${fmt(totalHold)} on hold`} />
                  )}
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 10px',
                      borderRadius: 99,
                      background: 'var(--blue-50)',
                      color: 'var(--blue)',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <Plus size={13} />
                    <span>Add Money</span>
                    <ChevronRight size={13} />
                  </span>
                </div>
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
                  Tap Wallet to add money &amp; view holds · instant UPI/Card top-up
                </Text>
              )}
            </Card>
          </div>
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

      {walletOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="FixMate Wallet"
          onClick={() => setWalletOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 24, 54, 0.56)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            zIndex: 10040,
            padding: 12,
          }}
        >
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 460 }}>
            <Card
              padding={4}
              elevation="high"
              style={{
                width: '100%',
                maxHeight: '86vh',
                overflowY: 'auto',
                borderRadius: 18,
                background: '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Wallet size={20} />
                  </div>
                  <div>
                    <Heading level={3} style={{ margin: 0, fontSize: 17 }}>FixMate Wallet</Heading>
                    <Text type="supporting" size="xs">Instant balance for repairs &amp; SOS dispatch</Text>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close wallet dialog"
                  onClick={() => setWalletOpen(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 99,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-2)',
                    color: 'var(--text)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <div
                style={{
                  background: 'linear-gradient(135deg, #0070E0 0%, #053A8F 100%)',
                  color: '#fff',
                  borderRadius: 14,
                  padding: '16px 18px',
                  marginBottom: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, opacity: 0.85, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Available Balance
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1.15, marginTop: 2 }}>
                    {fmt(wallet.balance)}
                  </div>
                </div>
                {holds.length > 0 && (
                  <div style={{ textAlign: 'right', fontSize: 12, opacity: 0.92 }}>
                    <div>On hold</div>
                    <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(totalHold)}</strong>
                  </div>
                )}
              </div>

            {walletReceipt ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <FixMateReceipt
                  walletTx={walletReceipt}
                  customerName={user?.name}
                  stage={receiptStage}
                  statusLabel={
                    receiptStage === 'complete'
                      ? `Added ${fmt(walletReceipt.amount)} · Ready`
                      : receiptStage === 'printing'
                        ? `Printing wallet receipt · ${fmt(walletReceipt.amount)}`
                        : `Authorizing ${walletReceipt.method.toUpperCase()}…`
                  }
                />
                <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={<RotateCcw size={14} />}
                    label="Reprint"
                    onClick={startWalletPrintSequence}
                    style={{ flex: 1 }}
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={<Receipt size={14} />}
                    label="Add more money"
                    onClick={() => setWalletReceipt(null)}
                    style={{ flex: 1 }}
                  />
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddMoney} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <Text weight="bold" size="sm" display="block" style={{ marginBottom: 8 }}>Add money to wallet</Text>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {[100, 250, 500, 1000, 2000].map(preset => {
                      const active = Number(topUpInput) === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTopUpInput(String(preset))}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 99,
                            border: active ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                            background: active ? 'var(--blue-50)' : '#fff',
                            color: active ? 'var(--blue)' : 'var(--text-body)',
                            fontWeight: 700,
                            fontSize: 13,
                            fontVariantNumeric: 'tabular-nums',
                            cursor: 'pointer',
                          }}
                        >
                          + {fmt(preset)}
                        </button>
                      );
                    })}
                  </div>

                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
                    Custom amount (₹10 – ₹50,000)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 18, color: 'var(--text)' }}>₹</span>
                    <input
                      type="number"
                      min="10"
                      max="50000"
                      inputMode="numeric"
                      aria-label="Wallet top-up amount"
                      value={topUpInput}
                      onChange={e => setTopUpInput(e.target.value)}
                      placeholder="Enter amount"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1.5px solid var(--border)',
                        fontSize: 16,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <Text weight="bold" size="xs" type="supporting" display="block" style={{ marginBottom: 6 }}>
                    Payment method
                  </Text>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {[
                      { id: 'UPI', Icon: Landmark },
                      { id: 'Card', Icon: CreditCard },
                      { id: 'NetBanking', Icon: ShieldCheck },
                    ].map(({ id, Icon }) => {
                      const active = topUpMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTopUpMethod(id)}
                          style={{
                            padding: '9px 6px',
                            borderRadius: 10,
                            border: active ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                            background: active ? 'var(--blue-50)' : '#fff',
                            color: active ? 'var(--blue)' : 'var(--text-body)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12,
                            fontWeight: active ? 700 : 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Icon size={16} />
                          <span>{id}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  width="100%"
                  icon={<CheckCircle2 size={17} />}
                  label={`Add ${fmt(Math.max(0, Number(topUpInput) || 0))} to Wallet`}
                />
              </form>
            )}

              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                <Text weight="bold" size="sm" display="block" style={{ marginBottom: 8 }}>
                  Recent wallet activity
                </Text>
                {(wallet.transactions || []).length === 0 ? (
                  <Text type="supporting" size="xs" display="block">
                    No wallet top-ups yet. Add funds above for one-tap payment on job completion.
                  </Text>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(wallet.transactions || []).slice(0, 6).map(tx => (
                      <div
                        key={tx.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: 'var(--surface-2)',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 99,
                              background: tx.type === 'credit' ? 'var(--green-bg)' : 'var(--amber-bg)',
                              color: tx.type === 'credit' ? 'var(--green)' : 'var(--amber)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {tx.type === 'credit' ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text)' }}>{tx.note}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {new Date(tx.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {tx.method}
                            </div>
                          </div>
                        </div>
                        <strong
                          style={{
                            fontVariantNumeric: 'tabular-nums',
                            color: tx.type === 'credit' ? 'var(--green)' : 'var(--text)',
                          }}
                        >
                          {tx.type === 'credit' ? '+' : '-'}{fmt(tx.amount)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
