import { useEffect, useState } from 'react';
import { ClipboardList, Download, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  CATEGORIES,
  estimateFairPrice,
  estimateFairPriceWithAI,
  fmt,
  getProducts,
  getProductScanLogs,
  getProviderByUser,
  verifyAndSaveProduct,
} from '../../store';
import BottomTabs from '../../components/BottomTabs';
import Code128Barcode from '../../components/Code128Barcode';
import EmptyState from '../../components/EmptyState';
import ProductScanner from '../../components/ProductScanner';
import { downloadProductsBarcodePdf } from '../../utils/barcodePdf';

export default function ProviderProducts() {
  const { user } = useAuth();
  const toast = useToast();
  const prov = user ? getProviderByUser(user.id) : null;

  const [prodType, setProdType] = useState('branded');
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState(prov?.categories?.[0] || 'electronics');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCode, setProdCode] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodImg, setProdImg] = useState('');
  const [prodHash, setProdHash] = useState('');
  const [geminiEst, setGeminiEst] = useState(null);
  const [prodFeedback, setProdFeedback] = useState(null);
  const [, forceUpdate] = useState(0);

  const baselineEst = estimateFairPrice({ name: prodName, category: prodCategory, type: prodType });
  const aiEst =
    geminiEst && geminiEst.key === `${prodName}|${prodCategory}|${prodType}`
      ? geminiEst.data
      : baselineEst;

  useEffect(() => {
    const key = `${prodName}|${prodCategory}|${prodType}`;
    if (prodName.trim().length < 3 || !import.meta.env?.VITE_GEMINI_KEY) return;
    let active = true;
    estimateFairPriceWithAI({ name: prodName, category: prodCategory, type: prodType })
      .then(est => { if (active) setGeminiEst({ key, data: est }); })
      .catch(() => {});
    return () => { active = false; };
  }, [prodName, prodCategory, prodType]);

  const myProducts = prov ? getProducts({ providerId: prov.id }) : [];
  const myScanLogs = prov ? getProductScanLogs({ providerId: prov.id }) : [];

  function handleUploadProduct(e) {
    e.preventDefault();
    if (!prov) return;
    const res = verifyAndSaveProduct({
      providerId: prov.id,
      name: prodName,
      category: prodCategory,
      type: prodType,
      brand: prodBrand,
      code: prodCode,
      price: prodPrice,
      imageUrl: prodImg,
      imageHash: prodHash,
      aiEstimateOverride: aiEst,
    });
    if (!res.ok) {
      setProdFeedback({ variant: 'error', title: 'Upload Rejected', text: res.error });
      toast.warn(res.error);
      return;
    }
    setProdFeedback({
      variant: 'success',
      title: 'Product Verified & Added to FixMate Catalog',
      text: res.crossCheck?.note || 'Uploaded with FixMate verification badge.',
    });
    toast.success(`${res.product.name} registered and FixMate verified!`);
    setProdName('');
    setProdBrand('');
    setProdCode('');
    setProdPrice('');
    setProdImg('');
    setProdHash('');
    forceUpdate(n => n + 1);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="body screen-enter" style={{ paddingBottom: 92, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card padding={3.5} elevation="low">
          <form onSubmit={handleUploadProduct} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PackageCheck size={18} color="var(--blue)" />
                <Heading level={3} style={{ margin: 0, fontSize: 16 }}>Scan &amp; List Products / Spares</Heading>
              </div>
              <Badge variant="success" label={`${myProducts.length} Listed`} />
            </div>
            <Text type="supporting" size="xs" display="block" style={{ lineHeight: 1.45 }}>
              Scan product barcode + upload live photo before billing customers. Branded serials cannot be uploaded twice &amp; cross-check against peer providers; loose/generic spares are capped at AI fair prices.
            </Text>

            {/* Branded vs Loose Generic toggle */}
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { id: 'branded', label: 'Branded (Unique Serial Lock)' },
                { id: 'generic', label: 'Loose / Generic (AI Price Cap)' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => { setProdType(opt.id); setProdFeedback(null); }}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: prodType === opt.id ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                    background: prodType === opt.id ? 'var(--blue-50)' : '#fff',
                    color: prodType === opt.id ? 'var(--blue-dark, var(--blue))' : 'var(--gray)',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <ProductScanner
              mode="capture"
              code={prodCode}
              imageUrl={prodImg}
              onCapture={({ code, imageUrl, imageHash }) => {
                setProdCode(code);
                setProdImg(imageUrl);
                if (imageHash) setProdHash(imageHash);
              }}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input
                type="text"
                placeholder="Product / Part name (e.g. Daikin 35uF Capacitor)"
                aria-label="Product name"
                value={prodName}
                onChange={e => setProdName(e.target.value)}
                style={{ flex: '2 1 180px', minWidth: 0, padding: '9px 11px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
              <select
                aria-label="Product service category"
                value={prodCategory}
                onChange={e => setProdCategory(e.target.value)}
                style={{ flex: '1 1 130px', minWidth: 0, padding: '9px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box', background: '#fff' }}
              >
                {CATEGORIES.map(c => (
                  <option key={c.id} value={c.id}>{c.name.split(',')[0]}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {prodType === 'branded' && (
                <input
                  type="text"
                  placeholder="Brand name (e.g. Daikin, LG, Jaquar)"
                  aria-label="Product brand"
                  value={prodBrand}
                  onChange={e => setProdBrand(e.target.value)}
                  style={{ flex: '1 1 150px', minWidth: 0, padding: '9px 11px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
                />
              )}
              <input
                type="number"
                min="1"
                placeholder={prodType === 'generic' ? `Price (₹ — max ₹${aiEst.max})` : 'Retail / Installed Price (₹)'}
                aria-label="Product price in rupees"
                value={prodPrice}
                onChange={e => setProdPrice(e.target.value)}
                style={{ flex: '1 1 140px', minWidth: 0, padding: '9px 11px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--blue-50)', border: '1px solid rgba(0,112,224,0.18)' }}>
              <Sparkles size={15} color="var(--blue)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 12, lineHeight: 1.45 }}>
                <strong>{aiEst.source === 'gemini_ai' ? 'Gemini AI' : 'FixMate AI'} Fair Estimate:</strong>{' '}
                {fmt(aiEst.min)} – <strong>{fmt(aiEst.max)}</strong> (fair {fmt(aiEst.fair)})
                {prodType === 'generic' && (
                  <span style={{ display: 'block', color: 'var(--blue-dark, var(--blue))', fontWeight: 600 }}>
                    Strict rule: Loose/generic products cannot be priced above {fmt(aiEst.max)}.
                  </span>
                )}
              </div>
            </div>

            {prodFeedback && (
              <Banner
                status={prodFeedback.variant}
                title={prodFeedback.title}
                description={prodFeedback.text}
              />
            )}

            <Button type="submit" variant="primary" size="sm" width="100%" icon={<ShieldCheck size={15} />} label="Verify &amp; Upload Product" />
          </form>
        </Card>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <p className="section-title" style={{ margin: 0 }}>Your Listed Products ({myProducts.length})</p>
            {myProducts.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<Download size={14} />}
                label="Download All Barcodes (PDF)"
                onClick={() => {
                  downloadProductsBarcodePdf(myProducts, `fixmate-${prov?.id || 'provider'}-barcodes.pdf`, {
                    title: `${prov?.name || 'FixMate Provider'} — Barcode Catalog`,
                  });
                  toast.success('Downloaded printable Barcode PDF.');
                }}
              />
            )}
          </div>
          {myProducts.length === 0 ? (
            <EmptyState
              icon={<PackageCheck size={24} strokeWidth={1.75} />}
              title="No products listed yet"
              body="Scan and upload your genuine branded spares or fair-priced generic parts above so customers can authenticate them."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {myProducts.map(p => (
                <Card key={p.id} padding={3} elevation="low">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 10, minWidth: 0, flex: 1 }}>
                      {p.imageUrl && (
                        <img src={p.imageUrl} alt={p.name} style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <Text size="sm" weight="bold" display="block">{p.name}</Text>
                        <Text type="supporting" size="xs" display="block">
                          {p.type === 'branded' ? `Branded · ${p.brand}` : 'Loose / Generic'} · Code: {p.code}
                        </Text>
                        <Text type="supporting" size="xs" display="block" style={{ marginTop: 2, marginBottom: 8 }}>{p.crossCheck?.note}</Text>
                        <Code128Barcode code={p.code} height={32} />
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <Text size="sm" weight="bold" hasTabularNumbers display="block" style={{ color: 'var(--blue)' }}>{fmt(p.price)}</Text>
                      <Badge variant="success" label="FixMate Verified" />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={<Download size={13} />}
                        label="Barcode PDF"
                        onClick={() => {
                          downloadProductsBarcodePdf([p], `fixmate-${p.code.toLowerCase()}.pdf`, {
                            title: `FixMate Barcode Pass — ${p.code}`,
                          });
                          toast.info(`Downloaded barcode PDF for ${p.code}`);
                        }}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <p className="section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ClipboardList size={15} color="var(--blue)" />
              Product Scan Activity Log ({myScanLogs.length})
            </p>
            <a
              href="/fixmate-verified-products-barcodes.pdf"
              download="fixmate-verified-products-barcodes.pdf"
              style={{ fontSize: 12, fontWeight: 700, color: 'var(--blue)', textDecoration: 'none' }}
            >
              Master Barcode PDF ↗
            </a>
          </div>
          {myScanLogs.length === 0 ? (
            <Card padding={3} elevation="low">
              <Text type="supporting" size="xs">No barcode scans logged yet. Upload a product or let a customer scan your spare above.</Text>
            </Card>
          ) : (
            <Card padding={2.5} elevation="low">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {myScanLogs.slice(0, 12).map(log => {
                  const isBlocked = String(log.event || '').includes('rejected') || log.verdict === 'blocked';
                  const isCust = log.actorRole === 'customer';
                  return (
                    <div
                      key={log.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: 'var(--surface-2)',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>
                          {log.productName} <span style={{ color: 'var(--blue)' }}>({log.productCode})</span>
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: 11.5, marginTop: 2 }}>{log.note}</div>
                        <div style={{ color: 'var(--text-light)', fontSize: 11, marginTop: 2 }}>
                          {isCust ? `Verified by ${log.actorName}` : `Scanned by ${log.actorName}`} · {new Date(log.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <Badge
                        variant={isBlocked ? 'error' : isCust ? 'info' : 'success'}
                        label={isBlocked ? 'Blocked' : isCust ? 'Customer Scan' : 'Provider Scan'}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>

      <BottomTabs />
    </div>
  );
}
