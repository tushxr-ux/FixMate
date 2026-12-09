import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Download, ScanBarcode, ShieldAlert, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import {
  authenticateProduct,
  fmt,
  getProducts,
  getProductScanLogs,
  logCustomerProductScan,
} from '../../store';
import Code128Barcode from '../../components/Code128Barcode';
import ProductScanner from '../../components/ProductScanner';
import { downloadProductsBarcodePdf } from '../../utils/barcodePdf';

export default function VerifyProduct() {
  const navigate = useNavigate();
  const { code: paramCode } = useParams();
  const [searchParams] = useSearchParams();
  const rawCode = (paramCode || searchParams.get('code') || '').trim().toUpperCase();

  const report = rawCode ? authenticateProduct({ code: rawCode }) : null;
  const logs = rawCode ? getProductScanLogs({ code: rawCode }) : getProductScanLogs().slice(0, 8);
  const allProducts = getProducts();

  useEffect(() => {
    if (rawCode && report) {
      logCustomerProductScan(rawCode, report);
    }
    // log once per URL barcode lookup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawCode]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #F7FAFF)', padding: '20px 14px 40px' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowLeft size={15} />}
            label="FixMate App"
            onClick={() => navigate('/login')}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<Download size={14} />}
            label="Barcode Sheet PDF"
            onClick={() => downloadProductsBarcodePdf(report?.product ? [report.product] : allProducts, 'fixmate-product-verification-barcodes.pdf')}
          />
        </div>

        <Card padding={4} elevation="low">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--blue-50)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <ScanBarcode size={20} />
            </div>
            <div>
              <Heading level={2} style={{ fontSize: 18, margin: 0 }}>FixMate Product Verification</Heading>
              <Text type="supporting" size="xs" display="block">
                Official Code-128 spare part &amp; pricing authenticity check
              </Text>
            </div>
          </div>

          {report ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Banner
                status={report.variant === 'success' ? 'success' : report.variant === 'warning' ? 'warning' : 'error'}
                title={report.title}
                description={report.detail}
              />

              {report.product && (
                <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: '#fff', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <Text size="sm" weight="bold" display="block">{report.product.name}</Text>
                      <Text type="supporting" size="xs" display="block">
                        {report.product.type === 'branded' ? `Branded · ${report.product.brand}` : 'Loose / Generic'} · Registered by {report.provider?.name || report.product.providerName}
                      </Text>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <Text size="sm" weight="bold" hasTabularNumbers display="block" style={{ color: 'var(--blue)' }}>{fmt(report.product.price)}</Text>
                      <Badge variant={report.variant === 'warning' ? 'warning' : 'success'} label={report.product.fixmateVerified ? 'Verified' : 'Flagged'} />
                    </div>
                  </div>

                  {report.aiEstimate && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--green-text, #166534)' }}>
                      <Sparkles size={14} />
                      <span>AI Fair Market Range: {fmt(report.aiEstimate.min)} – {fmt(report.aiEstimate.max)}</span>
                    </div>
                  )}

                  <Code128Barcode code={report.product.code} height={38} />
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--surface-2)', fontSize: 12 }}>
              <ShieldCheck size={16} color="var(--blue)" />
              <span>Scan a FixMate barcode PDF below or enter a serial code to verify a provider&apos;s part.</span>
            </div>
          )}
        </Card>

        <Card padding={4} elevation="low">
          <Heading level={3} style={{ fontSize: 15, margin: '0 0 10px' }}>Scan Another Product or Barcode PDF</Heading>
          <ProductScanner mode="verify" code={rawCode} />
        </Card>

        <Card padding={3.5} elevation="low">
          <Heading level={4} style={{ fontSize: 14, margin: '0 0 8px' }}>
            {rawCode ? `Verification Log for ${rawCode}` : 'Recent Verified Product Scan Logs'} ({logs.length})
          </Heading>
          {logs.length === 0 ? (
            <Text type="supporting" size="xs">No scan log records found for {rawCode || 'this query'} yet.</Text>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {logs.slice(0, 8).map(l => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '7px 9px', borderRadius: 8, background: 'var(--surface-2)', fontSize: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700 }}>{l.productName} · {l.productCode}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{l.note}</div>
                  </div>
                  <span style={{ flexShrink: 0 }}>
                    {l.verdict === 'blocked' || l.verdict === 'unregistered' ? (
                      <XCircle size={15} color="var(--red)" />
                    ) : l.verdict === 'warning' ? (
                      <ShieldAlert size={15} color="var(--amber)" />
                    ) : (
                      <ShieldCheck size={15} color="var(--green)" />
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
