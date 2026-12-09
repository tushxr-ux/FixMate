import { encodeCode128 } from '../utils/barcodePdf';

export default function Code128Barcode({ code, height = 38, showText = true }) {
  const encoded = encodeCode128(code);
  if (!encoded.code || !encoded.totalModules) return null;

  const pad = 10;
  const vbWidth = encoded.totalModules + pad * 2;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: '#FFFFFF',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '6px 10px 4px',
        maxWidth: '100%',
      }}
    >
      <svg
        viewBox={`0 0 ${vbWidth} ${height}`}
        style={{ width: '100%', maxWidth: 220, height, display: 'block', shapeRendering: 'crispEdges' }}
        role="img"
        aria-label={`Barcode ${encoded.code}`}
      >
        <rect x="0" y="0" width={vbWidth} height={height} fill="#FFFFFF" />
        {encoded.runs.map((r, idx) => (
          <rect key={idx} x={pad + r.x} y="2" width={r.w} height={height - 4} fill="#0F172A" />
        ))}
      </svg>
      {showText && (
        <span
          style={{
            marginTop: 2,
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#0F172A',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {encoded.code}
        </span>
      )}
    </div>
  );
}
