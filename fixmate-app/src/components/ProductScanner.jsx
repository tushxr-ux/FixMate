import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  ScanBarcode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  VideoOff,
  XCircle,
} from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { authenticateProduct, computeImageHash, fmt, logCustomerProductScan } from '../store';
import { useToast } from '../context/ToastContext';
import FlagProviderBox from './FlagProviderBox';
import Code128Barcode from './Code128Barcode';
import { decodeBarcodeFromDataUrl, extractProductCodeFromScan } from '../utils/barcodePdf';

const SAMPLE_CODES = [
  { label: 'Genuine Daikin', code: 'DAIKIN-CAP35-9081' },
  { label: 'Genuine LG', code: 'LG-INVPUMP-4421' },
  { label: 'Fair Generic', code: 'GEN-COPPER-06FT' },
  { label: 'Unregistered Test', code: 'FAKE-OEM-9999' },
];

export default function ProductScanner({
  mode = 'verify', // 'verify' | 'capture'
  code: controlledCode,
  imageUrl: controlledImageUrl,
  onCapture,
  compact = false,
}) {
  const navigate = useNavigate();
  const toast = useToast();

  const [localCode, setLocalCode] = useState(controlledCode || '');
  const [localImg, setLocalImg] = useState(controlledImageUrl || '');
  const [localHash, setLocalHash] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraNote, setCameraNote] = useState('');
  const [result, setResult] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  const currentCode = controlledCode !== undefined ? controlledCode : localCode;
  const currentImg = controlledImageUrl !== undefined ? controlledImageUrl : localImg;

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const emitCapture = useCallback((nextCode, nextImg, nextHash) => {
    setLocalCode(nextCode);
    setLocalImg(nextImg);
    setLocalHash(nextHash);
    onCapture?.({ code: nextCode, imageUrl: nextImg, imageHash: nextHash });
  }, [onCapture]);

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.info('Live camera unavailable on this browser — upload a photo or enter serial below.');
      fileInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window;
      setCameraNote(
        hasDetector
          ? 'Point camera at barcode/QR or tap Capture Frame.'
          : 'Camera active — tap Capture Frame to snap product photo.'
      );
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });

      if (hasDetector) {
        const detector = new window.BarcodeDetector({
          formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a'],
        });
        scanTimerRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const found = await detector.detect(videoRef.current);
            if (found?.[0]?.rawValue) {
              const detected = extractProductCodeFromScan(found[0].rawValue);
              const snap = grabVideoFrame();
              const hash = snap ? computeImageHash(snap) : localHash;
              emitCapture(detected, snap || currentImg, hash);
              toast.success(`Scanned barcode: ${detected}`);
              stopCamera();
              if (mode === 'verify') {
                const report = authenticateProduct({ code: detected, imageHash: hash });
                logCustomerProductScan(detected, report);
                setResult(report);
              }
            }
          } catch {
            // ignore transient frame decode errors
          }
        }, 550);
      }
    } catch {
      toast.warn('Camera permission denied or unavailable. Upload a product photo instead.');
      fileInputRef.current?.click();
    }
  }

  function grabVideoFrame() {
    const v = videoRef.current;
    if (!v || !v.videoWidth || !v.videoHeight) return '';
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(640, v.videoWidth);
    canvas.height = Math.round((canvas.width / v.videoWidth) * v.videoHeight);
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  function handleSnapFrame() {
    const dataUrl = grabVideoFrame();
    if (!dataUrl) return;
    const hash = computeImageHash(dataUrl);
    emitCapture(currentCode, dataUrl, hash);
    toast.success('Product photo captured from scanner.');
    stopCamera();
    if (mode === 'verify') {
      setResult(authenticateProduct({ code: currentCode, imageHash: hash }));
    }
  }

  function handlePhotoFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async ev => {
      const dataUrl = ev.target?.result || '';
      const hash = computeImageHash(dataUrl);
      const decodedRaw = await decodeBarcodeFromDataUrl(dataUrl);
      const decodedCode = extractProductCodeFromScan(decodedRaw);
      const finalCode = decodedCode || currentCode;
      emitCapture(finalCode, dataUrl, hash);
      toast.success(decodedCode ? `Barcode detected from image: ${decodedCode}` : 'Product image loaded into scanner.');
      if (mode === 'verify') {
        const report = authenticateProduct({ code: finalCode, imageHash: hash });
        logCustomerProductScan(finalCode, report);
        setResult(report);
      }
    };
    reader.readAsDataURL(file);
  }

  function runCheck(targetCode = currentCode) {
    const clean = extractProductCodeFromScan(targetCode);
    if (!clean && !localHash) {
      toast.warn('Scan a barcode/photo or enter the product serial code first.');
      return;
    }
    setLocalCode(clean);
    const report = authenticateProduct({ code: clean, imageHash: localHash });
    logCustomerProductScan(clean, report);
    setResult(report);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
      {/* Action Buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ flex: '1 1 130px', minWidth: 0 }}>
          <Button
            type="button"
            variant={cameraOpen ? 'destructive' : 'primary'}
            size="sm"
            width="100%"
            icon={cameraOpen ? <VideoOff size={15} /> : <ScanBarcode size={15} />}
            label={cameraOpen ? 'Stop Camera' : 'Live Camera Scan'}
            onClick={() => (cameraOpen ? stopCamera() : startCamera())}
          />
        </div>
        <div style={{ flex: '1 1 130px', minWidth: 0 }}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            width="100%"
            icon={<UploadCloud size={15} />}
            label={currentImg ? 'Replace Photo' : 'Upload Photo'}
            onClick={() => fileInputRef.current?.click()}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Upload product or barcode photo"
            onChange={handlePhotoFile}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      {/* Live Camera Preview */}
      {cameraOpen && (
        <div style={{ borderRadius: 10, overflow: 'hidden', border: '1.5px solid var(--blue)', background: '#0F172A' }}>
          <video
            ref={videoRef}
            muted
            playsInline
            style={{ width: '100%', maxHeight: 200, objectFit: 'cover', display: 'block' }}
          />
          <div style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', background: '#0F172A', color: '#E2E8F0' }}>
            <span style={{ fontSize: 11 }}>{cameraNote}</span>
            <Button type="button" size="sm" variant="primary" icon={<Camera size={14} />} label="Capture Frame" onClick={handleSnapFrame} />
          </div>
        </div>
      )}

      {/* Serial / Barcode Input Row */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', minWidth: 0 }}>
        <input
          type="text"
          value={currentCode}
          placeholder="Barcode / Serial (e.g. DAIKIN-CAP35-9081)"
          aria-label="Product barcode or serial code"
          onChange={e => {
            const val = e.target.value.toUpperCase();
            emitCapture(val, currentImg, localHash);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && mode === 'verify') {
              e.preventDefault();
              runCheck(currentCode);
            }
          }}
          style={{
            flex: '1 1 180px',
            minWidth: 0,
            padding: '9px 11px',
            borderRadius: 8,
            border: '1.5px solid var(--border)',
            fontSize: 16,
            fontFamily: 'inherit',
            boxSizing: 'border-box',
            background: '#fff',
          }}
        />
        {mode === 'verify' && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={<Search size={15} />}
            label="Verify"
            onClick={() => runCheck(currentCode)}
          />
        )}
      </div>

      {/* Thumbnail if captured */}
      {currentImg && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
          <img src={currentImg} alt="Scanned product preview" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text size="xs" weight="bold" display="block">Product photo attached</Text>
            <Text type="supporting" size="xs" display="block" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Hash: {localHash || computeImageHash(currentImg)}
            </Text>
          </div>
          <Badge variant="success" label="Scanned" icon={<CheckCircle2 size={12} />} />
        </div>
      )}

      {/* Sample quick-test serial pills on Customer Verify mode */}
      {mode === 'verify' && !compact && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--gray)', fontWeight: 600 }}>Quick check:</span>
          {SAMPLE_CODES.map(s => (
            <button
              key={s.code}
              type="button"
              onClick={() => {
                setLocalCode(s.code);
                runCheck(s.code);
              }}
              style={{
                border: '1px solid var(--border)',
                background: 'var(--blue-50)',
                color: 'var(--blue-dark, var(--blue))',
                borderRadius: 99,
                padding: '4px 9px',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Verification Output Report */}
      {mode === 'verify' && result && (
        <Card
          padding={3}
          elevation="none"
          style={{
            border: `1.5px solid ${
              result.variant === 'success' ? 'var(--green)' : result.variant === 'warning' ? 'var(--amber, #D97706)' : 'var(--red)'
            }`,
            background:
              result.variant === 'success' ? 'var(--green-bg)' : result.variant === 'warning' ? 'var(--amber-bg, #FFFBEB)' : '#FEF2F2',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {result.variant === 'success' ? (
                <ShieldCheck size={18} color="var(--green)" />
              ) : result.variant === 'warning' ? (
                <ShieldAlert size={18} color="#D97706" />
              ) : (
                <XCircle size={18} color="var(--red)" />
              )}
              <Text size="sm" weight="bold">{result.title}</Text>
            </div>
            <Badge
              variant={result.variant}
              label={
                result.verdict === 'genuine'
                  ? 'FixMate Verified'
                  : result.verdict === 'warning'
                    ? 'Price / Trust Alert'
                    : 'Not Verified'
              }
            />
          </div>

          <Text size="xs" display="block" style={{ lineHeight: 1.5, marginBottom: result.product ? 10 : 8 }}>
            {result.detail}
          </Text>

          {result.product && (
            <div style={{ padding: 10, borderRadius: 8, background: '#fff', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <Text size="sm" weight="bold">{result.product.name}</Text>
                <Text size="sm" weight="bold" hasTabularNumbers style={{ color: 'var(--blue)' }}>{fmt(result.product.price)}</Text>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11.5, color: 'var(--gray)' }}>
                <span>Type: <strong>{result.product.type === 'branded' ? `Branded (${result.product.brand})` : 'Loose / Generic'}</strong></span>
                <span>·</span>
                <span>Code: <strong>{result.product.code}</strong></span>
              </div>
              <Code128Barcode code={result.product.code} height={30} showText={false} />
              {result.aiEstimate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--green-text, #166534)' }}>
                  <Sparkles size={13} />
                  <span>
                    AI Fair Range: {fmt(result.aiEstimate.min)}–{fmt(result.aiEstimate.max)} ({result.product.price <= result.aiEstimate.max ? 'Within AI cap' : 'Above AI cap'})
                  </span>
                </div>
              )}
              {result.provider && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px dashed var(--border)' }}>
                  <span style={{ fontSize: 11.5 }}>
                    Registered by: <strong>{result.provider.name}</strong>
                    {result.activeFlags > 0 && (
                      <span style={{ color: 'var(--red)', fontWeight: 700, marginLeft: 6 }}>
                        ({result.activeFlags} scam flag{result.activeFlags > 1 ? 's' : ''})
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/provider-profile/${result.provider.id}`)}
                    style={{ border: 'none', background: 'none', color: 'var(--blue)', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0 }}
                  >
                    View Provider <ExternalLink size={11} />
                  </button>
                </div>
              )}
            </div>
          )}

          {!result.product && (
            <div style={{ marginBottom: 8 }}>
              <Banner
                status="warning"
                title="Watch out for fake branded spares"
                description="If a technician claims this product is FixMate Verified or overcharges for a generic part, flag them below."
              />
            </div>
          )}

          <FlagProviderBox
            providerId={result.provider?.id || ''}
            providerName={result.provider?.name || ''}
            productCode={result.product?.code || currentCode || null}
            buttonLabel={result.provider ? `Flag ${result.provider.name.split(' ')[0]} for Scam` : 'Report Suspicious Provider'}
            onFlagged={() => runCheck(currentCode)}
          />
        </Card>
      )}
    </div>
  );
}
