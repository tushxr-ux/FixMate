import { ReceiptPrinter } from './ReceiptPrinter';
import { fmt } from '../store';

function formatReceiptTime(ts) {
  return (ts ? new Date(ts) : new Date()).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function FixMateReceipt({
  job,
  walletTx,
  provider,
  customerName,
  stage = 'complete',
  feedMotion = 'stepped',
  statusLabel,
}) {
  if (walletTx) {
    const txnId = walletTx.txnId || 'WTX-WALLET';
    const method = (walletTx.method || 'UPI').toUpperCase();
    const dateStr = formatReceiptTime(walletTx.at);

    return (
      <ReceiptPrinter.Root stage={stage} feedMotion={feedMotion} aria-label="Wallet top-up receipt printer">
        <ReceiptPrinter.Machine>
          <ReceiptPrinter.Header>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' }}>
              FIXMATE WALLET
            </span>
            <span style={{ fontSize: 10, opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>
              {txnId}
            </span>
          </ReceiptPrinter.Header>
          <ReceiptPrinter.Screen>
            <ReceiptPrinter.Status>{statusLabel}</ReceiptPrinter.Status>
          </ReceiptPrinter.Screen>
        </ReceiptPrinter.Machine>

        <ReceiptPrinter.Output>
          <ReceiptPrinter.Paper>
            <div className="fm-receipt-head">
              <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: '0.06em' }}>FIXMATE</div>
              <div style={{ fontSize: 10.5, color: '#52525b', marginTop: 2 }}>
                Instant Wallet Top-Up Receipt
              </div>
              <div style={{ fontSize: 10, color: '#71717a', marginTop: 4 }}>{dateStr}</div>
            </div>

            <div className="fm-receipt-row">
              <span>TXN</span>
              <strong>{txnId}</strong>
            </div>
            <div className="fm-receipt-row">
              <span>TYPE</span>
              <strong>Wallet Top-Up</strong>
            </div>
            {customerName && (
              <div className="fm-receipt-row">
                <span>ACCOUNT</span>
                <span>{customerName}</span>
              </div>
            )}
            <div className="fm-receipt-row">
              <span>METHOD</span>
              <span>{method}</span>
            </div>

            <div style={{ borderTop: '1px dashed #cbd5e1', margin: '10px 0 8px', paddingTop: 8 }}>
              <div className="fm-receipt-row">
                <span>Amount added</span>
                <span>+{fmt(walletTx.amount)}</span>
              </div>
              <div className="fm-receipt-row">
                <span>Processing fee</span>
                <span>{fmt(0)}</span>
              </div>
              <div className="fm-receipt-row">
                <span>Updated balance</span>
                <strong>{fmt(walletTx.newBalance)}</strong>
              </div>
            </div>

            <div className="fm-receipt-total">
              <span>CREDITED</span>
              <span>+{fmt(walletTx.amount)}</span>
            </div>

            <div style={{ textAlign: 'center', fontSize: 10, color: '#52525b', lineHeight: 1.5, marginTop: 8 }}>
              <div>Ready for instant FixMate repairs &amp; SOS dispatch</div>
              <div style={{ marginTop: 4, letterSpacing: '0.1em' }}>* {txnId} *</div>
            </div>
          </ReceiptPrinter.Paper>
        </ReceiptPrinter.Output>
      </ReceiptPrinter.Root>
    );
  }

  if (!job) return null;
  const txnId = job.txnId || ('TXN' + String(job.id || '').slice(-8).toUpperCase());
  const method = (job.paymentMethod || 'upi').toUpperCase();
  const dateStr = formatReceiptTime(job.paidAt);

  const parts = job.parts || [];
  const addOns = job.addOns || [];
  const revisions = job.revisions || [];

  return (
    <ReceiptPrinter.Root stage={stage} feedMotion={feedMotion}>
      <ReceiptPrinter.Machine>
        <ReceiptPrinter.Header>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' }}>
            FIXMATE PAY
          </span>
          <span style={{ fontSize: 10, opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>
            {txnId}
          </span>
        </ReceiptPrinter.Header>
        <ReceiptPrinter.Screen>
          <ReceiptPrinter.Status>{statusLabel}</ReceiptPrinter.Status>
        </ReceiptPrinter.Screen>
      </ReceiptPrinter.Machine>

      <ReceiptPrinter.Output>
        <ReceiptPrinter.Paper>
          <div className="fm-receipt-head">
            <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: '0.06em' }}>FIXMATE</div>
            <div style={{ fontSize: 10.5, color: '#52525b', marginTop: 2 }}>
              Escrow Service Receipt · 30-Day Warranty
            </div>
            <div style={{ fontSize: 10, color: '#71717a', marginTop: 4 }}>{dateStr}</div>
          </div>

          <div className="fm-receipt-row">
            <span>TXN</span>
            <strong>{txnId}</strong>
          </div>
          <div className="fm-receipt-row">
            <span>SERVICE</span>
            <strong style={{ textAlign: 'right' }}>{job.item}</strong>
          </div>
          {customerName && (
            <div className="fm-receipt-row">
              <span>CUSTOMER</span>
              <span>{customerName}</span>
            </div>
          )}
          {provider?.name && (
            <div className="fm-receipt-row">
              <span>SPECIALIST</span>
              <span style={{ textAlign: 'right' }}>{provider.name}</span>
            </div>
          )}
          <div className="fm-receipt-row">
            <span>METHOD</span>
            <span>{method}</span>
          </div>

          <div style={{ borderTop: '1px dashed #cbd5e1', margin: '10px 0 8px', paddingTop: 8 }}>
            <div className="fm-receipt-row">
              <span>Visiting / diagnosis</span>
              <span>{fmt(job.visitingFee || 50)}</span>
            </div>
            {parts.map((p, idx) => (
              <div className="fm-receipt-row" key={`p-${idx}`}>
                <span>{p.name}</span>
                <span>{fmt(p.cost)}</span>
              </div>
            ))}
            {(job.labour || 0) > 0 && (
              <div className="fm-receipt-row">
                <span>Labour</span>
                <span>{fmt(job.labour)}</span>
              </div>
            )}
            {revisions.map((r, idx) => (
              <div className="fm-receipt-row" key={`r-${idx}`}>
                <span>Rev {idx + 1}: {r.reason || r.name}</span>
                <span>+{fmt(r.amount ?? r.cost ?? 0)}</span>
              </div>
            ))}
            {addOns.map((a, idx) => (
              <div className="fm-receipt-row" key={`a-${idx}`}>
                <span>{a.name}</span>
                <span>+{fmt(a.cost)}</span>
              </div>
            ))}
          </div>

          <div className="fm-receipt-total">
            <span>TOTAL PAID</span>
            <span>{fmt(job.total)}</span>
          </div>

          <div style={{ textAlign: 'center', fontSize: 10, color: '#52525b', lineHeight: 1.5, marginTop: 8 }}>
            <div>Protected by FixMate 30-Day Service Escrow</div>
            <div style={{ marginTop: 4, letterSpacing: '0.1em' }}>* {txnId} *</div>
          </div>
        </ReceiptPrinter.Paper>
      </ReceiptPrinter.Output>
    </ReceiptPrinter.Root>
  );
}
