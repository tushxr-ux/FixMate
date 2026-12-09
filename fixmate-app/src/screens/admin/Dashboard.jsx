import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileSearch,
  Gavel,
  Handshake,
  IndianRupee,
  PackageCheck,
  Radar,
  RefreshCw,
  ShieldCheck,
  Star,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '../../context/ToastContext';
import {
  getJobs, getProviders, saveProvider, getProvider, getDisputes, saveDispute,
  saveJob, generateVisitOtp, providerServesCategory, fmt, addNotif, CATEGORIES, getUsers,
  getProviderFlags, resolveProviderFlag, getProducts, getProductScanLogs,
} from '../../store';
import BottomTabs from '../../components/BottomTabs';
import EmptyState from '../../components/EmptyState';
import ServiceIcon from '../../components/ServiceIcon';
import { downloadProductsBarcodePdf } from '../../utils/barcodePdf';

export default function AdminDashboard() {
  const location   = useLocation();
  const navigate   = useNavigate();
  const toast      = useToast();

  const [subTab, setSubTab] = useState('finance');
  const [reassignTarget, setReassignTarget] = useState({});
  const [previewImg, setPreviewImg] = useState(null);
  const [selectedBarIdx, setSelectedBarIdx] = useState(null);
  const [, forceUpdate] = useState(0);

  const activeTab =
    location.pathname === '/admin/verification'
      ? 'verification'
      : location.pathname === '/admin/disputes'
        ? 'disputes'
        : subTab;

  const allJobs      = getJobs();
  const allProvs     = getProviders();
  const disputes     = getDisputes();
  const allUsers     = getUsers();
  const allCustomers = allUsers.filter(u => u.role === 'customer');

  const pendingProvs  = allProvs.filter(p => !p.verified);
  const openDisputes  = disputes.filter(d => d.status === 'under_review');
  const providerFlags = getProviderFlags();
  const openFlags     = providerFlags.filter(f => f.status === 'open');
  const allProducts   = getProducts();
  const allScanLogs   = getProductScanLogs();
  const activeJobs    = allJobs.filter(j => ['matched', 'accepted', 'diagnosing', 'in_progress', 'quote_sent'].includes(j.status));
  const completedJobs = allJobs.filter(j => j.status === 'completed');
  const settledJobs   = allJobs.filter(j => j.status === 'completed' || (j.total || 0) > 0 && String(j.status).includes('cancel'));
  const totalRevenue  = settledJobs.reduce((s, j) => s + (j.total || 0), 0);
  const platformFee   = Math.round(totalRevenue * 0.15);
  const providerNet   = Math.max(0, totalRevenue - platformFee);
  const escrowLive    = activeJobs.reduce((s, j) => s + (j.total || j.visitingFee || 50), 0)
    + allUsers.reduce((s, u) => s + (u.wallet?.holds || []).reduce((hs, h) => hs + (h.amount || 0), 0), 0);
  const totalWalletLiquidity = allUsers.reduce((s, u) => s + (u.wallet?.balance || 0), 0);
  const avgTicket     = settledJobs.length ? Math.round(totalRevenue / settledJobs.length) : 0;

  // Build Revenue Trend series dynamically from stored jobs + live escrow
  const monthBuckets = {};
  for (const j of allJobs) {
    const parts = String(j.date || '').split(' ');
    const label = parts.length >= 2 ? parts[1] : 'Live';
    if (!monthBuckets[label]) monthBuckets[label] = { label, settled: 0, escrow: 0, count: 0 };
    monthBuckets[label].count += 1;
    if (j.status === 'completed' || String(j.status || '').includes('cancel')) {
      monthBuckets[label].settled += (j.total || 0);
    } else {
      monthBuckets[label].escrow += (j.total || j.visitingFee || 50);
    }
  }
  const trendBars = Object.values(monthBuckets);
  if (!trendBars.some(b => b.label === 'Escrow')) {
    trendBars.push({ label: 'Escrow', settled: 0, escrow: escrowLive, count: activeJobs.length });
  }
  const maxBarVal = Math.max(500, ...trendBars.map(b => b.settled + b.escrow));

  // Category Revenue & Jobs breakdown
  const catStats = ['electronics', 'roadside', 'plumber', 'home-works', 'mechanic'].map(cid => {
    const cJobs = allJobs.filter(j => (j.category === cid || (cid === 'electronics' && j.category === 'tech-gadgets')));
    const rev = cJobs.reduce((s, j) => s + (j.total || 0), 0);
    const meta = CATEGORIES.find(c => c.id === cid);
    return {
      id: cid,
      name: meta ? meta.name.split(',')[0] : cid,
      count: cJobs.length,
      revenue: rev,
    };
  });
  const maxCatRev = Math.max(100, ...catStats.map(c => c.revenue));
  const completionPct = allJobs.length ? Math.round((completedJobs.length / allJobs.length) * 100) : 100;
  const donutCirc = 2 * Math.PI * 36;
  const donutDash = (completionPct / 100) * donutCirc;

  function verifyProvider(provId) {
    const prov = getProvider(provId);
    if (!prov) return;
    saveProvider({ ...prov, verified: true, idVerified: true, bizVerified: true });
    toast.success(`${prov.name} is now FixMate Verified.`);
    forceUpdate(n => n + 1);
  }

  function resolveDispute(dispId, action) {
    const disp = disputes.find(d => d.id === dispId);
    if (!disp) return;

    // §6.4: suspension only available when prior dispute count >= threshold
    if (action === 'suspend' && (disp.priorDisputeCount || 0) < 3) {
      toast.warn(`Suspension requires ≥3 prior disputes. This provider has ${disp.priorDisputeCount || 0}.`);
      return;
    }

    const resolutionMap = {
      refund:           'Full refund approved and processed for customer.',
      partial_refund:   'Partial refund (50%) issued. Both parties notified.',
      provider_warning: 'Formal warning issued to provider. Dispute logged in record.',
      rejected:         'Dispute reviewed and dismissed based on service logs.',
      suspend:          'Provider account suspended pending review (>=3 dispute pattern).',
    };

    const statusMap = {
      refund:           'resolved',
      partial_refund:   'partial_refund',
      provider_warning: 'provider_warning',
      rejected:         'rejected',
      suspend:          'resolved',
    };

    const updated = {
      ...disp,
      status: statusMap[action] || 'resolved',
      resolution: resolutionMap[action] || 'Resolved.',
      resolvedAt: Date.now(),
    };
    saveDispute(updated);

    if (disp.customerId) {
      addNotif(disp.customerId, {
        title: action === 'refund' ? 'Dispute Resolved — Refund Approved'
          : action === 'partial_refund' ? 'Dispute Resolved — Partial Refund'
          : action === 'provider_warning' ? 'Your Dispute Has Been Reviewed'
          : 'Dispute Reviewed',
        text: resolutionMap[action],
      });
    }

    if (action === 'suspend' && disp.providerId) {
      const prov = getProvider(disp.providerId);
      if (prov) saveProvider({ ...prov, available: false, suspended: true });
    }

    toast.success('Dispute ' + action.replace('_', ' ') + '.');
    forceUpdate(n => n + 1);
  }

  function reassignDisputeJob(dispId, replacementId) {
    const disp = disputes.find(d => d.id === dispId);
    const job = disp ? allJobs.find(j => j.id === disp.jobId) : null;
    if (!disp || !job) return;

    const newProv = getProvider(replacementId);
    if (!newProv) {
      toast.warn('Please select a replacement provider.');
      return;
    }

    const oldProv = job.providerId ? getProvider(job.providerId) : null;
    const providerSnapshot = {
      providerName: oldProv?.name || 'Previous Provider',
      otpVerified: !!job.otpVerified,
      diagnosis: job.diagnosis || '',
      diagnosisNotes: job.diagnosisNotes || '',
      evidence: job.evidence || [],
      conditionBefore: job.conditionBefore || null,
      conditionAfter: job.conditionAfter || null,
      total: job.total || 0,
    };

    const now = Date.now();
    saveJob({
      ...job,
      providerId: newProv.id,
      previousProviderId: job.providerId || null,
      status: 'accepted',
      otp: generateVisitOtp(),
      otpVerified: false,
      diagnosis: '',
      diagnosisNotes: '',
      evidence: [],
      conditionBefore: null,
      conditionAfter: null,
      parts: [],
      labour: 0,
      addOns: [],
      quoteAccepted: false,
      reassigned: true,
      prioritySlaHours: 24,
      reassignedAt: now,
      slaDeadlineAt: now + 24 * 60 * 60 * 1000,
    });

    const msg = `Immediate reassignment (within 24 hrs): Assigned to ${newProv.name}. Fresh Visit OTP issued; diagnosis unlocks after OTP check.`;
    saveDispute({
      ...disp,
      status: 'resolved',
      resolutionAction: 'reassigned_24h',
      reassignedProviderId: newProv.id,
      slaHours: 24,
      providerSnapshot,
      resolution: msg,
      resolvedAt: now,
    });

    if (disp.customerId) {
      addNotif(disp.customerId, {
        title: 'Priority Provider Reassigned (Within 24 hrs)',
        text: `${newProv.name} has been assigned immediately to complete your ${job.item} repair within 24 hours.`,
      });
    }
    if (newProv.userId) {
      addNotif(newProv.userId, {
        title: 'Priority Reassigned Work · 24 hr SLA',
        text: `Admin assigned ${job.item} (${job.issue}) to you for immediate completion within 24 hrs.`,
      });
    }

    toast.success(`Reassigned to ${newProv.name} (24 hr immediate SLA).`);
    forceUpdate(n => n + 1);
  }

  const isDedicatedSection = activeTab === 'verification' || activeTab === 'disputes';

  const tabs = [
    { id: 'finance',   label: 'Money & Graphs',                   Icon: BarChart3 },
    { id: 'jobs',      label: `Active Jobs (${activeJobs.length})`, Icon: ClipboardList },
    { id: 'providers', label: `Providers (${allProvs.length})`,     Icon: Wrench },
    { id: 'customers', label: `Customers (${allCustomers.length})`, Icon: Users },
    { id: 'coverage',  label: 'Coverage Gaps',                    Icon: Radar },
  ];

  function selectAdminTab(id) {
    setSubTab(id);
    if (location.pathname !== '/admin') navigate('/admin');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="body screen-enter" style={{ paddingBottom: 92, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!isDedicatedSection && (
          <>
            {/* KPI Grid */}
            <div className="admin-grid" style={{ marginBottom: 0 }}>
              <Card padding={3} elevation="low" style={{ textAlign: 'center' }}>
                <Text weight="bold" size="lg" hasTabularNumbers justify="center" display="block" style={{ color: 'var(--blue)' }}>{fmt(totalRevenue)}</Text>
                <Text type="supporting" size="xs" justify="center" display="block">Total GMV</Text>
              </Card>
              <Card padding={3} elevation="low" style={{ textAlign: 'center' }}>
                <Text weight="bold" size="lg" hasTabularNumbers justify="center" display="block" style={{ color: 'var(--green)' }}>{fmt(platformFee)}</Text>
                <Text type="supporting" size="xs" justify="center" display="block">Platform Fee (15%)</Text>
              </Card>
              <Card padding={3} elevation="low" style={{ textAlign: 'center' }}>
                <Text weight="bold" size="xl" hasTabularNumbers justify="center" display="block" style={{ color: '#D97706' }}>{pendingProvs.length}</Text>
                <Text type="supporting" size="xs" justify="center" display="block">Pending Verification</Text>
              </Card>
              <Card padding={3} elevation="low" style={{ textAlign: 'center' }}>
                <Text weight="bold" size="xl" hasTabularNumbers justify="center" display="block" style={{ color: 'var(--red)' }}>{openDisputes.length + openFlags.length}</Text>
                <Text type="supporting" size="xs" justify="center" display="block">Disputes &amp; Flags</Text>
              </Card>
            </div>

            {/* Tab Navigation — Overview views only */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, minWidth: 0, width: '100%' }}>
              {tabs.map(tab => {
                const Icon = tab.Icon;
                return (
                  <div key={tab.id} style={{ flexShrink: 0 }}>
                    <Button
                      size="sm"
                      variant={activeTab === tab.id ? 'primary' : 'secondary'}
                      icon={<Icon size={14} />}
                      label={tab.label}
                      onClick={() => selectAdminTab(tab.id)}
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'verification' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <Heading level={2} style={{ margin: 0, fontSize: 18 }}>Verification Queue</Heading>
            <Badge variant={pendingProvs.length > 0 ? 'warning' : 'success'} label={`${pendingProvs.length} Pending`} />
          </div>
        )}

        {activeTab === 'disputes' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <Heading level={2} style={{ margin: 0, fontSize: 18 }}>Disputes &amp; Scam Reports</Heading>
            <Badge variant={(openDisputes.length + openFlags.length) > 0 ? 'error' : 'success'} label={`${openDisputes.length + openFlags.length} Open`} />
          </div>
        )}

        {/* TAB 0: Money, Reports & Interactive Graphs */}
        {activeTab === 'finance' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Money Breakdown Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
              <Card padding={3} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--blue)', marginBottom: 4 }}>
                  <IndianRupee size={15} />
                  <Text size="xs" weight="bold">Provider Payouts (85%)</Text>
                </div>
                <Text size="lg" weight="bold" hasTabularNumbers display="block">{fmt(providerNet)}</Text>
                <Text type="supporting" size="xs" display="block">Settled across {settledJobs.length} ticket(s)</Text>
              </Card>
              <Card padding={3} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#D97706', marginBottom: 4 }}>
                  <Wallet size={15} />
                  <Text size="xs" weight="bold">Live Escrow &amp; Wallets</Text>
                </div>
                <Text size="lg" weight="bold" hasTabularNumbers display="block">{fmt(escrowLive)}</Text>
                <Text type="supporting" size="xs" display="block">Wallet liquidity: {fmt(totalWalletLiquidity)}</Text>
              </Card>
              <Card padding={3} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--green)', marginBottom: 4 }}>
                  <TrendingUp size={15} />
                  <Text size="xs" weight="bold">Avg Order Ticket</Text>
                </div>
                <Text size="lg" weight="bold" hasTabularNumbers display="block">{fmt(avgTicket)}</Text>
                <Text type="supporting" size="xs" display="block">{allProducts.length} FixMate-verified spares</Text>
              </Card>
            </div>

            {/* Interactive SVG Revenue & Escrow Trend Bar Chart */}
            <Card padding={3.5} elevation="low">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <div>
                  <Heading level={4} style={{ margin: 0, fontSize: 15 }}>Revenue &amp; Escrow Trend Report</Heading>
                  <Text type="supporting" size="xs" display="block">Tap any bar to inspect settled GMV vs pending escrow</Text>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 11, fontWeight: 700 }}>
                  <span style={{ color: '#0070E0' }}>■ Settled GMV</span>
                  <span style={{ color: '#F59E0B' }}>■ Live Escrow</span>
                </div>
              </div>

              <svg viewBox="0 0 360 175" style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Revenue and Escrow Trend Bar Chart">
                {/* Horizontal gridlines */}
                {[30, 75, 120].map((y, idx) => (
                  <line key={idx} x1="16" y1={y} x2="344" y2={y} stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1" />
                ))}
                <line x1="16" y1="140" x2="344" y2="140" stroke="#CBD5E1" strokeWidth="1.2" />

                {trendBars.map((b, i) => {
                  const slotW = 328 / Math.max(1, trendBars.length);
                  const barW = Math.min(44, Math.max(20, slotW * 0.48));
                  const cx = 16 + slotW * i + slotW / 2;
                  const x = cx - barW / 2;
                  const maxH = 105;
                  const settledH = Math.round((b.settled / maxBarVal) * maxH);
                  const escrowH = Math.round((b.escrow / maxBarVal) * maxH);
                  const totalH = settledH + escrowH;
                  const totalVal = b.settled + b.escrow;
                  const isSel = selectedBarIdx === i;
                  return (
                    <g
                      key={b.label}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedBarIdx(isSel ? null : i)}
                    >
                      {escrowH > 0 && (
                        <rect
                          x={x}
                          y={140 - totalH}
                          width={barW}
                          height={Math.max(3, escrowH)}
                          rx="4"
                          fill="#F59E0B"
                          opacity={selectedBarIdx === null || isSel ? 0.95 : 0.45}
                        />
                      )}
                      {settledH > 0 && (
                        <rect
                          x={x}
                          y={140 - settledH}
                          width={barW}
                          height={Math.max(4, settledH)}
                          rx="4"
                          fill="#0070E0"
                          opacity={selectedBarIdx === null || isSel ? 1 : 0.45}
                        />
                      )}
                      <text x={cx} y={Math.max(14, 134 - totalH)} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">
                        {fmt(totalVal)}
                      </text>
                      <text x={cx} y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
                        {b.label}
                      </text>
                      <text x={cx} y="169" textAnchor="middle" fontSize="9" fill="#64748B">
                        {b.count} job{b.count === 1 ? '' : 's'}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {selectedBarIdx !== null && trendBars[selectedBarIdx] && (
                <div style={{ marginTop: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--blue-50)', fontSize: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <strong>Period: {trendBars[selectedBarIdx].label}</strong>
                  <span>Settled: <strong>{fmt(trendBars[selectedBarIdx].settled)}</strong> · Escrow: <strong>{fmt(trendBars[selectedBarIdx].escrow)}</strong></span>
                </div>
              )}
            </Card>

            {/* Category Breakdown & Completion Donut */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <Card padding={3.5} elevation="low">
                <Heading level={4} style={{ margin: '0 0 10px', fontSize: 14 }}>Revenue by Service Category</Heading>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {catStats.map(c => {
                    const pct = Math.max(c.revenue > 0 ? 12 : 4, Math.round((c.revenue / maxCatRev) * 100));
                    return (
                      <div key={c.id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                          <span style={{ fontWeight: 600 }}>{c.name} ({c.count})</span>
                          <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(c.revenue)}</strong>
                        </div>
                        <div style={{ height: 8, borderRadius: 99, background: '#E2E8F0', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: c.revenue > 0 ? '#0070E0' : '#94A3B8', borderRadius: 99 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card padding={3.5} elevation="low">
                <Heading level={4} style={{ margin: '0 0 10px', fontSize: 14 }}>Fulfillment &amp; Trust Health</Heading>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <svg viewBox="0 0 96 96" style={{ width: 92, height: 92, flexShrink: 0 }} role="img" aria-label="Job completion gauge">
                    <circle cx="48" cy="48" r="36" fill="none" stroke="#E2E8F0" strokeWidth="10" />
                    <circle
                      cx="48"
                      cy="48"
                      r="36"
                      fill="none"
                      stroke="#059669"
                      strokeWidth="10"
                      strokeDasharray={`${donutDash} ${donutCirc}`}
                      strokeLinecap="round"
                      transform="rotate(-90 48 48)"
                    />
                    <text x="48" y="47" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0F172A">{completionPct}%</text>
                    <text x="48" y="60" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#64748B">Completed</text>
                  </svg>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, minWidth: 0 }}>
                    <span>Completed jobs: <strong>{completedJobs.length}</strong></span>
                    <span>Active in escrow: <strong>{activeJobs.length}</strong></span>
                    <span>Verified spares: <strong>{allProducts.length}</strong></span>
                    <span>Open alerts: <strong style={{ color: (openDisputes.length + openFlags.length) > 0 ? 'var(--red)' : 'var(--green)' }}>{openDisputes.length + openFlags.length}</strong></span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Transaction Ledger */}
            <Card padding={3.5} elevation="low">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <Heading level={4} style={{ margin: 0, fontSize: 14 }}>Recent Financial Settlements &amp; Escrow Ledger</Heading>
                <Badge variant="info" label={`${allJobs.length} Transactions`} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {allJobs.slice(0, 6).map(j => {
                  const p = getProvider(j.providerId);
                  const gross = j.total || j.visitingFee || 50;
                  const fee = Math.round(gross * 0.15);
                  return (
                    <div key={j.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block' }}>{j.item} ({j.date})</strong>
                        <span style={{ color: 'var(--gray)' }}>{p?.name || 'Pending Assignment'} · Fee {fmt(fee)}</span>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <strong style={{ display: 'block', color: 'var(--blue)', fontVariantNumeric: 'tabular-nums' }}>{fmt(gross)}</strong>
                        <Badge variant={j.status === 'completed' ? 'success' : j.status === 'disputed' ? 'error' : 'info'} label={j.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 1: Verification Queue */}
        {activeTab === 'verification' && (
          <div>
            <p className="section-title" style={{ marginBottom: 8 }}>Provider Onboarding Queue</p>
            {pendingProvs.length === 0 ? (
              <EmptyState icon={<CheckCircle2 size={24} strokeWidth={1.75} />} title="Queue clear" body="All providers have been vetted and verified." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pendingProvs.map(p => (
                  <Card
                    key={p.id}
                    padding={3}
                    elevation="low"
                    style={{ cursor: 'pointer' }}
                  >
                    <div
                      onClick={() => navigate(`/admin/profile/provider/${p.id}`)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/admin/profile/provider/${p.id}`); } }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
                          <Avatar name={p.name} size="md" />
                          <div style={{ minWidth: 0 }}>
                            <Text size="sm" weight="bold" display="block">{p.name}</Text>
                            <Text type="supporting" size="xs" display="block">
                              Categories: {p.categories.join(', ') || 'General Repair'}
                            </Text>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="primary"
                          label="Approve & Verify"
                          onClick={e => { e.stopPropagation(); verifyProvider(p.id); }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--gray)', fontVariantNumeric: 'tabular-nums' }}>
                        <span>Radius: <strong>{p.serviceRadius} km</strong></span>
                        <span>Completed: <strong>{p.totalJobs} jobs</strong></span>
                        <span>Cancellations: <strong>{p.cancellations || 0}</strong></span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, margin: '18px 0 8px', flexWrap: 'wrap' }}>
              <p className="section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <PackageCheck size={15} color="var(--blue)" />
                Product Authenticity &amp; Spare Registry ({allProducts.length})
              </p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<Download size={14} />}
                label="Download Barcode PDF"
                onClick={() => {
                  downloadProductsBarcodePdf(allProducts, 'fixmate-verified-products-barcodes.pdf', {
                    title: 'FixMate Verified Product Barcode Registry',
                  });
                  toast.success('Downloaded master Barcode PDF.');
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {allProducts.map(prod => (
                <Card key={prod.id} padding={3} elevation="low">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <Text size="sm" weight="bold" display="block">{prod.name}</Text>
                      <Text type="supporting" size="xs" display="block">
                        {prod.providerName} · {prod.type === 'branded' ? `Branded (${prod.brand})` : 'Loose / Generic'} · SKU: {prod.code}
                      </Text>
                      <Text type="supporting" size="xs" display="block" style={{ marginTop: 2 }}>{prod.crossCheck?.note}</Text>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <Text size="sm" weight="bold" hasTabularNumbers display="block" style={{ color: 'var(--blue)' }}>{fmt(prod.price)}</Text>
                      <Badge variant={prod.fixmateVerified ? 'success' : 'warning'} label={prod.fixmateVerified ? 'FixMate Verified' : 'Flagged'} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <p className="section-title" style={{ margin: '18px 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ClipboardList size={15} color="var(--blue)" />
              Provider Product Scan Audit Log ({allScanLogs.length})
            </p>
            <Card padding={2.5} elevation="low">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {allScanLogs.slice(0, 20).map(log => {
                  const isBlocked = String(log.event || '').includes('rejected') || log.verdict === 'blocked';
                  const isCust = log.actorRole === 'customer';
                  return (
                    <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, padding: '7px 9px', borderRadius: 8, background: 'var(--surface-2)', fontSize: 12 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>
                          {log.productName} <span style={{ color: 'var(--blue)' }}>({log.productCode})</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{log.note}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 2 }}>
                          Provider: {log.providerName} · {isCust ? `Verified by ${log.actorName}` : `Uploaded by ${log.actorName}`}
                        </div>
                      </div>
                      <Badge
                        variant={isBlocked ? 'error' : isCust ? 'info' : 'success'}
                        label={isBlocked ? 'Blocked' : isCust ? 'Customer Verified' : 'Provider Scan'}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 2: Disputes Queue & Scam Flags */}
        {activeTab === 'disputes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <p className="section-title" style={{ marginBottom: 8 }}>Customer Scam Flags ({providerFlags.length})</p>
              {providerFlags.length === 0 ? (
                <Text type="supporting" size="xs" display="block">No customer scam flags reported against providers.</Text>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {providerFlags.map(f => (
                    <Card key={f.id} padding={3} elevation="low" style={{ borderLeft: `4px solid ${f.status === 'dismissed' ? 'var(--gray)' : 'var(--red)'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        <Text size="sm" weight="bold">{f.providerName}</Text>
                        <Badge
                          variant={f.status === 'dismissed' ? 'neutral' : 'error'}
                          label={f.status === 'open' ? 'Open Scam Flag' : f.status === 'confirmed_scam' ? 'Confirmed Scam' : 'Dismissed'}
                        />
                      </div>
                      <Text size="xs" display="block" style={{ marginBottom: 4 }}>
                        Reported by <strong>{f.customerName}</strong> ({f.date}) · Reason: <strong>{f.reason}</strong>
                        {f.productCode ? ` · SKU: ${f.productCode}` : ''}
                      </Text>
                      <Text type="supporting" size="xs" display="block" style={{ marginBottom: 8 }}>
                        “{f.details}”
                      </Text>
                      {f.status === 'open' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Button
                            size="sm"
                            variant="destructive"
                            label="Confirm Scam & Revoke Verified"
                            onClick={() => {
                              resolveProviderFlag(f.id, 'confirmed_scam');
                              toast.warn(`Confirmed scam flag and revoked verification for ${f.providerName}.`);
                              forceUpdate(n => n + 1);
                            }}
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            label="Dismiss Flag"
                            onClick={() => {
                              resolveProviderFlag(f.id, 'dismissed');
                              toast.info('Scam flag dismissed.');
                              forceUpdate(n => n + 1);
                            }}
                          />
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="section-title" style={{ marginBottom: 8 }}>Customer Complaints &amp; Disputes</p>
            {disputes.length === 0 ? (
              <EmptyState icon={<Handshake size={24} strokeWidth={1.75} />} title="Zero disputes" body="No complaints or claims filed by customers." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {disputes.map(d => {
                  const job = allJobs.find(j => j.id === d.jobId);
                  const prov = job ? getProvider(job.providerId) : null;
                  const canSuspend = (d.priorDisputeCount || 0) >= 3;
                  const statusVariant = d.status === 'resolved' ? 'success' : d.status === 'under_review' ? 'warning' : 'error';

                  // Provider truth verification source (snapshot if already reassigned, else current job)
                  const pRec = d.providerSnapshot || (job ? {
                    providerName: prov?.name || 'Provider',
                    otpVerified: !!job.otpVerified,
                    diagnosis: job.diagnosis || '',
                    diagnosisNotes: job.diagnosisNotes || '',
                    evidence: job.evidence || [],
                    conditionBefore: job.conditionBefore || null,
                    conditionAfter: job.conditionAfter || null,
                    total: job.total || 0,
                  } : null);
                  const provPhotos = [
                    ...(pRec?.evidence || []).map(e => ({ url: e.url, tag: e.type === 'after' ? 'Provider After Photo' : 'Provider Diagnosis Photo' })),
                    ...(pRec?.conditionBefore?.photoUrl ? [{ url: pRec.conditionBefore.photoUrl, tag: 'Before Condition Photo' }] : []),
                    ...(pRec?.conditionAfter?.photoUrl ? [{ url: pRec.conditionAfter.photoUrl, tag: 'After Condition Photo' }] : []),
                  ];

                  // Replacement providers sorted by category fit, verified trust, and rating
                  const replacements = allProvs
                    .filter(p => p.id !== job?.providerId && !p.suspended)
                    .sort((a, b) => {
                      const fitA = job && providerServesCategory(a, job.category) ? 1 : 0;
                      const fitB = job && providerServesCategory(b, job.category) ? 1 : 0;
                      if (fitB !== fitA) return fitB - fitA;
                      if ((b.available ? 1 : 0) !== (a.available ? 1 : 0)) return (b.available ? 1 : 0) - (a.available ? 1 : 0);
                      return (b.rating || 0) - (a.rating || 0);
                    });
                  const selectedProvId = reassignTarget[d.id] || replacements[0]?.id || '';

                  return (
                    <Card
                      key={d.id}
                      padding={3}
                      variant={d.status === 'under_review' ? 'yellow' : 'default'}
                      elevation="low"
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                        <div style={{ minWidth: 0 }}>
                          <Text size="sm" weight="bold" display="block">{d.customerName || 'Customer'}</Text>
                          <Text type="supporting" size="xs" display="block">
                            Against {pRec?.providerName || prov?.name || 'Provider'} · Ticket #{d.id}
                          </Text>
                          {(d.priorDisputeCount || 0) > 0 && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: d.priorDisputeCount >= 3 ? 'var(--red)' : '#D97706', fontWeight: 600, marginTop: 4 }}>
                              <AlertTriangle size={13} />
                              <span>
                                {d.priorDisputeCount} prior dispute(s) against this provider
                                {d.priorDisputeCount >= 3 ? ' — Suspension eligible' : ''}
                              </span>
                            </div>
                          )}
                        </div>
                        <Badge variant={statusVariant} label={d.status.replace(/_/g, ' ')} />
                      </div>

                      {/* Side 1: Customer Dispute Claim & Uploaded Photos */}
                      <div style={{ background: 'var(--surface)', padding: 10, borderRadius: 8, border: '1px solid var(--border)', marginBottom: 10, fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <strong style={{ color: 'var(--red)' }}>Customer Claim · {d.category.replace(/_/g, ' ')}</strong>
                          {job?.total > 0 && <Text size="xs" weight="bold" hasTabularNumbers>{fmt(job.total)}</Text>}
                        </div>
                        <p style={{ margin: 0, color: 'var(--text)' }}>{d.description}</p>
                        {((d.evidence && d.evidence.length > 0) || job?.photo) && (
                          <div style={{ marginTop: 8 }}>
                            <Text type="supporting" size="xs" weight="semibold" display="block" style={{ marginBottom: 4 }}>
                              Customer Photos (tap to inspect):
                            </Text>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {job?.photo && (
                                <button type="button" onClick={() => setPreviewImg({ url: job.photo, title: 'Customer Booking Issue Photo' })} style={{ padding: 0, border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', cursor: 'pointer', background: 'none' }}>
                                  <img src={job.photo} alt="Customer booking issue" style={{ width: 54, height: 54, objectFit: 'cover', display: 'block' }} />
                                </button>
                              )}
                              {(d.evidence || []).map((p, idx) => (
                                <button key={idx} type="button" onClick={() => setPreviewImg({ url: p.url, title: `Customer Dispute Photo #${idx + 1}` })} style={{ padding: 0, border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', cursor: 'pointer', background: 'none' }}>
                                  <img src={p.url} alt="Customer dispute evidence" style={{ width: 54, height: 54, objectFit: 'cover', display: 'block' }} />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Side 2: Provider Diagnosis & Evidence (Admin Truth Check) */}
                      {pRec && (
                        <div style={{ background: 'var(--surface)', padding: 10, borderRadius: 8, border: '1px solid var(--blue-tint)', marginBottom: 10, fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--blue)' }}>
                              <FileSearch size={14} />
                              <span>Provider Diagnosis &amp; Evidence</span>
                            </span>
                            <Badge
                              variant={pRec.otpVerified ? 'success' : 'warning'}
                              label={pRec.otpVerified ? 'Visit OTP Verified' : 'OTP Not Verified'}
                            />
                          </div>

                          <div style={{ marginBottom: 6 }}>
                            <Text size="xs" weight="semibold" display="block" style={{ color: 'var(--text)' }}>
                              {pRec.diagnosis || 'No written diagnosis filed by provider.'}
                            </Text>
                            {pRec.diagnosisNotes && (
                              <Text type="supporting" size="xs" display="block" style={{ marginTop: 3 }}>
                                Provider notes: {pRec.diagnosisNotes}
                              </Text>
                            )}
                            {pRec.conditionBefore?.note && (
                              <Text type="supporting" size="xs" display="block" style={{ marginTop: 3 }}>
                                Before condition note: {pRec.conditionBefore.note}
                              </Text>
                            )}
                            {pRec.conditionAfter?.note && (
                              <Text type="supporting" size="xs" display="block" style={{ marginTop: 3 }}>
                                After condition note: {pRec.conditionAfter.note}
                              </Text>
                            )}
                          </div>

                          {provPhotos.length > 0 ? (
                            <div>
                              <Text type="supporting" size="xs" weight="semibold" display="block" style={{ marginBottom: 4 }}>
                                Provider Uploaded Photos ({provPhotos.length} — tap to verify):
                              </Text>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {provPhotos.map((ph, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setPreviewImg({ url: ph.url, title: ph.tag })}
                                    style={{
                                      padding: 0,
                                      border: '1px solid var(--border)',
                                      borderRadius: 6,
                                      overflow: 'hidden',
                                      cursor: 'pointer',
                                      background: 'var(--bg)',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      width: 72,
                                    }}
                                  >
                                    <img src={ph.url} alt={ph.tag} style={{ width: 72, height: 54, objectFit: 'cover', display: 'block' }} />
                                    <span style={{ fontSize: 9.5, color: 'var(--text-muted)', padding: '2px 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                                      {ph.tag.replace('Provider ', '')}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--text-muted)' }}>
                              <Camera size={13} />
                              <span>No photos uploaded from provider side.</span>
                            </div>
                          )}
                        </div>
                      )}

                      {d.status === 'under_review' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {job && replacements.length > 0 && (
                            <div style={{ background: 'var(--blue-50)', border: '1px solid var(--blue-tint)', borderRadius: 8, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--blue)' }}>
                                <RefreshCw size={14} />
                                <span>Immediate Reassignment (Priority SLA: Within 24 hrs)</span>
                              </div>
                              <select
                                aria-label="Select replacement provider"
                                value={selectedProvId}
                                onChange={e => setReassignTarget(prev => ({ ...prev, [d.id]: e.target.value }))}
                                style={{
                                  width: '100%',
                                  padding: '8px 10px',
                                  borderRadius: 8,
                                  border: '1px solid var(--border)',
                                  background: 'var(--surface)',
                                  color: 'var(--text)',
                                  fontSize: 13,
                                }}
                              >
                                {replacements.map(rp => (
                                  <option key={rp.id} value={rp.id}>
                                    {rp.name} ({rp.rating}★ · {rp.available ? 'Online' : 'Offline'})
                                  </option>
                                ))}
                              </select>
                              <Button
                                variant="primary"
                                size="sm"
                                width="100%"
                                icon={<Zap size={14} />}
                                label="Reassign Provider Now (Within 24 hrs)"
                                onClick={() => reassignDisputeJob(d.id, selectedProvId)}
                              />
                            </div>
                          )}

                          <Divider style={{ margin: '2px 0' }} />

                          <div style={{ display: 'flex', gap: 6 }}>
                            <div style={{ flex: 1 }}>
                              <Button variant="primary" size="sm" width="100%" label="Full Refund" onClick={() => resolveDispute(d.id, 'refund')} />
                            </div>
                            <div style={{ flex: 1 }}>
                              <Button variant="secondary" size="sm" width="100%" label="Partial Refund (50%)" onClick={() => resolveDispute(d.id, 'partial_refund')} />
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <div style={{ flex: 1 }}>
                              <Button variant="secondary" size="sm" width="100%" label="Issue Warning" onClick={() => resolveDispute(d.id, 'provider_warning')} />
                            </div>
                            <div style={{ flex: 1 }}>
                              <Button variant="ghost" size="sm" width="100%" label="Dismiss" onClick={() => resolveDispute(d.id, 'rejected')} />
                            </div>
                          </div>
                          <Button
                            variant={canSuspend ? 'destructive' : 'secondary'}
                            size="sm"
                            width="100%"
                            icon={<Ban size={14} />}
                            tooltip={canSuspend ? 'Suspend provider (pattern threshold met)' : `Needs >=3 prior disputes (${d.priorDisputeCount || 0} now)`}
                            label={canSuspend ? 'Suspend Provider' : `Suspend (needs ${3 - (d.priorDisputeCount || 0)} more dispute(s))`}
                            onClick={() => resolveDispute(d.id, 'suspend')}
                          />
                        </div>
                      ) : (
                        <Text type="supporting" size="xs" display="block">
                          <em>Resolution: {d.resolution}</em>
                        </Text>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        )}

        {/* TAB 3: Active Jobs Monitor */}
        {activeTab === 'jobs' && (
          <div>
            <p className="section-title" style={{ marginBottom: 8 }}>Active Live Operations</p>
            {activeJobs.length === 0 ? (
              <EmptyState icon={<Clock size={24} strokeWidth={1.75} />} title="No active jobs" body="There are currently no dispatch requests in transit." />
            ) : (
              <Card padding={1} elevation="low">
                <List hasDividers density="compact">
                  {activeJobs.map(j => {
                    const prov = getProvider(j.providerId);
                    return (
                      <ListItem
                        key={j.id}
                        label={`${j.item} — ${j.category}`}
                        description={`Assigned: ${prov?.name || 'Unassigned'} · ${j.location?.address || 'Mumbai'}`}
                        startContent={
                          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Zap size={16} />
                          </div>
                        }
                        endContent={<Badge variant="info" label={j.status} />}
                        onClick={prov ? () => navigate(`/admin/profile/provider/${prov.id}`) : undefined}
                      />
                    );
                  })}
                </List>
              </Card>
            )}
          </div>
        )}

        {/* TAB 4: Providers & Performance */}
        {activeTab === 'providers' && (
          <div>
            <p className="section-title" style={{ marginBottom: 8 }}>Provider Roster &amp; Trust Signals</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {allProvs.map(p => (
                <ClickableCard
                  key={p.id}
                  padding={3}
                  elevation="low"
                  onClick={() => navigate(`/admin/profile/provider/${p.id}`)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
                      <Avatar name={p.name} size="md" />
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" weight="bold" display="block">{p.name}</Text>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                          <Star size={12} fill="#D97706" color="#D97706" />
                          <span>{p.rating} ({p.totalJobs} jobs)</span>
                        </div>
                      </div>
                    </div>
                    <Badge variant={p.verified ? 'success' : 'warning'} label={p.verified ? 'Verified' : 'Unverified'} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--gray)', fontVariantNumeric: 'tabular-nums', flexWrap: 'wrap', gap: 6 }}>
                    <span>Products: <strong>{allProducts.filter(pr => pr.providerId === p.id).length}</strong></span>
                    <span>Flags: <strong style={{ color: (p.scamFlagsCount || 0) > 0 ? 'var(--red)' : 'inherit' }}>{p.scamFlagsCount || 0}</strong></span>
                    <span>Cancellations: <strong>{p.cancellations || 0}</strong></span>
                    <span>Status: <strong>{p.available ? 'Online' : 'Offline'}</strong></span>
                  </div>
                </ClickableCard>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: Customers */}
        {activeTab === 'customers' && (
          <div>
            <p className="section-title" style={{ marginBottom: 8 }}>Customers</p>
            {allCustomers.length === 0 ? (
              <EmptyState icon={<Users size={24} strokeWidth={1.75} />} title="No customers" body="No customer accounts on record yet." />
            ) : (
              <Card padding={1} elevation="low">
                <List hasDividers density="compact">
                  {allCustomers.map(c => {
                    const cJobs = allJobs.filter(j => j.customerId === c.id);
                    return (
                      <ListItem
                        key={c.id}
                        label={c.name}
                        description={`${c.email} · ${cJobs.length} job(s)`}
                        startContent={<Avatar name={c.name} size="sm" />}
                        onClick={() => navigate(`/admin/profile/customer/${c.id}`)}
                      />
                    );
                  })}
                </List>
              </Card>
            )}
          </div>
        )}

        {/* TAB 6: Coverage Gaps View */}
        {activeTab === 'coverage' && (
          <div>
            <p className="section-title" style={{ marginBottom: 8 }}>Hyperlocal Coverage Analysis (Kandivali &amp; Thakur Village)</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {CATEGORIES.map(cat => {
                const activeInCat = allProvs.filter(p => p.categories.includes(cat.id) && p.available);
                const isAdequate = activeInCat.length >= 2;
                return (
                  <Card
                    key={cat.id}
                    padding={3}
                    elevation="low"
                    style={{ borderLeft: `4px solid ${isAdequate ? 'var(--green)' : 'var(--red)'}` }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <ServiceIcon name={cat.id} size={20} color="var(--blue)" />
                        <div style={{ minWidth: 0 }}>
                          <Text size="sm" weight="bold" display="block">{cat.name}</Text>
                          <Text type="supporting" size="xs" hasTabularNumbers display="block">
                            Active providers in 5km: {activeInCat.length}
                          </Text>
                        </div>
                      </div>
                      <Badge
                        variant={isAdequate ? 'success' : 'error'}
                        label={isAdequate ? 'Good Coverage' : 'Supply Gap (Recruit)'}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Evidence Photo Lightbox for Admin Verification */}
      {previewImg && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImg(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 24, 54, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 2000,
          }}
        >
          <Card padding={3} elevation="high" style={{ maxWidth: 520, width: '100%' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text size="sm" weight="bold">{previewImg.title}</Text>
              <button
                type="button"
                onClick={() => setPreviewImg(null)}
                aria-label="Close photo preview"
                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex', color: 'var(--text)' }}
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={previewImg.url}
              alt={previewImg.title}
              style={{ width: '100%', maxHeight: '70dvh', objectFit: 'contain', borderRadius: 8, background: 'var(--bg)' }}
            />
          </Card>
        </div>
      )}

      <BottomTabs />
    </div>
  );
}
