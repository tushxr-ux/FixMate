/* Pure-JS ISO/IEC 15417 Code 128B encoder, image scanline decoder & PDF 1.4 generator.
   Zero external dependencies — produces real vector barcodes and downloadable PDFs. */

const CODE128_WIDTHS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112',
];

const START_B = 104;
const STOP_SYM = 106;

export function sanitizeBarcodeText(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^\x20-\x7E]/g, '')
    .slice(0, 36);
}

export function encodeCode128(raw) {
  const code = sanitizeBarcodeText(raw);
  if (!code) return { code: '', runs: [], totalModules: 0 };

  const syms = [START_B];
  let checksum = START_B;
  for (let i = 0; i < code.length; i++) {
    const val = code.charCodeAt(i) - 32;
    syms.push(val);
    checksum += val * (i + 1);
  }
  syms.push(checksum % 103);
  syms.push(STOP_SYM);

  const runs = [];
  let cursor = 0;
  for (const sym of syms) {
    const pat = CODE128_WIDTHS[sym] || '';
    for (let j = 0; j < pat.length; j++) {
      const w = Number(pat[j]);
      if (j % 2 === 0) runs.push({ x: cursor, w });
      cursor += w;
    }
  }
  return { code, runs, totalModules: cursor };
}

/* Pure-JS horizontal scanline decoder for Code 128B when native BarcodeDetector
   is unavailable on desktop or embedded screenshots. */
function decodeRowCode128(rowLum, width) {
  let minL = 255;
  let maxL = 0;
  for (let i = 0; i < width; i++) {
    if (rowLum[i] < minL) minL = rowLum[i];
    if (rowLum[i] > maxL) maxL = rowLum[i];
  }
  if (maxL - minL < 38) return '';
  const thresh = (minL + maxL) * 0.52;

  const runs = [];
  let isBar = rowLum[0] < thresh;
  let len = 1;
  for (let i = 1; i < width; i++) {
    const b = rowLum[i] < thresh;
    if (b === isBar) len++;
    else {
      runs.push({ bar: isBar, len });
      isBar = b;
      len = 1;
    }
  }
  runs.push({ bar: isBar, len });

  for (let s = 0; s + 6 < runs.length; s++) {
    if (!runs[s].bar) continue;
    const mod = (runs[s].len + runs[s + 1].len + runs[s + 2].len + runs[s + 3].len + runs[s + 4].len + runs[s + 5].len) / 11;
    if (mod < 0.8) continue;
    const startPat = runs.slice(s, s + 6).map(r => Math.max(1, Math.min(4, Math.round(r.len / mod)))).join('');
    if (startPat !== CODE128_WIDTHS[START_B]) continue;

    const vals = [];
    let idx = s + 6;
    while (idx + 6 <= runs.length) {
      if (idx + 7 <= runs.length) {
        const p7 = runs.slice(idx, idx + 7).map(r => Math.max(1, Math.min(4, Math.round(r.len / mod)))).join('');
        if (p7 === CODE128_WIDTHS[STOP_SYM]) {
          if (vals.length >= 2) {
            const check = vals[vals.length - 1];
            const dataVals = vals.slice(0, -1);
            let sum = START_B;
            for (let k = 0; k < dataVals.length; k++) sum += dataVals[k] * (k + 1);
            if (sum % 103 === check) {
              return dataVals.map(v => String.fromCharCode(v + 32)).join('');
            }
          }
          break;
        }
      }
      const p6 = runs.slice(idx, idx + 6).map(r => Math.max(1, Math.min(4, Math.round(r.len / mod)))).join('');
      const symIdx = CODE128_WIDTHS.indexOf(p6);
      if (symIdx < 0 || symIdx >= 103) break;
      vals.push(symIdx);
      idx += 6;
    }
  }
  return '';
}

export async function decodeBarcodeFromDataUrl(dataUrl) {
  if (!dataUrl || typeof document === 'undefined') return '';
  const img = new Image();
  img.src = dataUrl;
  await new Promise((resolve) => {
    img.onload = resolve;
    img.onerror = resolve;
  });
  if (!img.naturalWidth || !img.naturalHeight) return '';

  // 1. Try native BarcodeDetector first when supported
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const detector = new window.BarcodeDetector({
        formats: ['code_128', 'qr_code', 'code_39', 'ean_13', 'ean_8', 'upc_a'],
      });
      const hits = await detector.detect(img);
      if (hits?.[0]?.rawValue) return String(hits[0].rawValue).trim();
    } catch {
      // fall through to pure-JS Code 128B scanline decoder
    }
  }

  // 2. Fallback pure-JS Code 128B scanline reader across horizontal bands
  const w = Math.min(1200, img.naturalWidth);
  const h = Math.round((w / img.naturalWidth) * img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const rowLum = new Float32Array(w);
  for (let rowIdx = 0; rowIdx < 32; rowIdx++) {
    const y = Math.min(h - 1, Math.floor(((rowIdx + 0.5) / 32) * h));
    const off = y * w * 4;
    for (let x = 0; x < w; x++) {
      const p = off + x * 4;
      rowLum[x] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }
    const decoded = decodeRowCode128(rowLum, w);
    if (decoded) return decoded;
  }
  return '';
}

export function extractProductCodeFromScan(rawValue) {
  const s = String(rawValue || '').trim();
  if (!s) return '';
  try {
    if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/')) {
      const url = new URL(s, 'https://fixmate.local');
      const qp = url.searchParams.get('code');
      if (qp) return qp.trim().toUpperCase();
      const parts = url.pathname.split('/').filter(Boolean);
      const vIdx = parts.indexOf('verify');
      if (vIdx >= 0 && parts[vIdx + 1]) return decodeURIComponent(parts[vIdx + 1]).trim().toUpperCase();
    }
  } catch {
    // plain code fallback
  }
  return s.toUpperCase();
}

function pdfEsc(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, (ch) => (ch === '\u20B9' ? 'Rs. ' : '-'))
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function pdfMoney(val) {
  return `Rs. ${Number(val || 0).toLocaleString('en-IN')}`;
}

export function buildBarcodePdfBytes(products = [], options = {}) {
  const list = (products || []).filter(p => p && sanitizeBarcodeText(p.code));
  const title = options.title || 'FixMate Verified Product Barcode Pass';
  const subtitle = options.subtitle || 'Scan any Code-128 barcode in FixMate App (Scanner) or visit the Verify URL.';
  const origin = options.origin || 'https://fixmate.vercel.app';
  const generatedLabel = options.generatedAt || new Date().toISOString().slice(0, 10);

  const perPage = 3;
  const pageChunks = [];
  for (let i = 0; i < list.length; i += perPage) {
    pageChunks.push(list.slice(i, i + perPage));
  }
  if (!pageChunks.length) pageChunks.push([]);

  // Object allocation: 1 Catalog, 2 Pages, 3 FontRegular, 4 FontBold, then per page (pageObj, contentObj)
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';

  const pageRefs = [];
  pageChunks.forEach((items, pageIdx) => {
    const pageObjNum = 5 + pageIdx * 2;
    const contentObjNum = pageObjNum + 1;
    pageRefs.push(`${pageObjNum} 0 R`);

    const cmds = [];
    // Top FixMate Header Bar (y: 774..818 on 842pt height)
    cmds.push('0.000 0.439 0.878 rg 36 772 523 44 re f');
    cmds.push('1 1 1 rg BT /F2 15 Tf 50 798 Td (' + pdfEsc(title) + ') Tj ET');
    cmds.push('0.86 0.92 1 rg BT /F1 8.5 Tf 50 782 Td (' + pdfEsc(`${subtitle}  |  Page ${pageIdx + 1}/${pageChunks.length}  |  ${generatedLabel}`) + ') Tj ET');

    items.forEach((item, idx) => {
      const cardTop = 752 - idx * 234;
      const cardH = 216;
      const cardY = cardTop - cardH;

      // Outer rounded-look card container
      cmds.push(`0.980 0.992 1.000 rg 36 ${cardY} 523 ${cardH} re f`);
      cmds.push(`0.83 0.89 0.96 RG 0.9 w 36 ${cardY} 523 ${cardH} re S`);
      cmds.push(`0.000 0.439 0.878 rg 36 ${cardTop - 6} 523 6 re f`);

      // Verified pill
      const isGeneric = item.type === 'generic';
      cmds.push(`${isGeneric ? '0.851 0.467 0.024' : '0.020 0.588 0.412'} rg 436 ${cardTop - 34} 110 18 re f`);
      cmds.push('1 1 1 rg BT /F2 8 Tf 446 ' + (cardTop - 28) + ' Td (' + pdfEsc(isGeneric ? 'AI FAIR GENERIC' : 'FIXMATE VERIFIED') + ') Tj ET');

      // Metadata lines
      cmds.push('0.027 0.102 0.200 rg BT /F2 13 Tf 50 ' + (cardTop - 28) + ' Td (' + pdfEsc(item.name) + ') Tj ET');
      const brandInfo = isGeneric ? 'Loose / Generic Spare' : `Brand: ${item.brand || 'OEM'}`;
      cmds.push('0.32 0.40 0.52 rg BT /F1 9.5 Tf 50 ' + (cardTop - 44) + ' Td (' + pdfEsc(`${brandInfo}  |  Category: ${item.category || 'repair'}  |  Price: ${pdfMoney(item.price)}`) + ') Tj ET');
      cmds.push('0.18 0.25 0.35 rg BT /F1 9.5 Tf 50 ' + (cardTop - 59) + ' Td (' + pdfEsc(`Registered Provider: ${item.providerName || item.providerId}  |  SKU: ${item.code}`) + ') Tj ET');

      if (item.aiEstimate) {
        cmds.push('0.020 0.45 0.30 rg BT /F1 8.5 Tf 50 ' + (cardTop - 74) + ' Td (' + pdfEsc(`AI Fair Range: ${pdfMoney(item.aiEstimate.min)} - ${pdfMoney(item.aiEstimate.max)}`) + ') Tj ET');
      }

      // Crisp pure white barcode box with wide quiet zones
      const boxX = 50;
      const boxY = cardY + 34;
      const boxW = 495;
      const boxH = 88;
      cmds.push(`1 1 1 rg ${boxX} ${boxY} ${boxW} ${boxH} re f`);
      cmds.push(`0.85 0.90 0.96 RG 0.6 w ${boxX} ${boxY} ${boxW} ${boxH} re S`);

      const { code, runs, totalModules } = encodeCode128(item.code);
      if (runs.length && totalModules > 0) {
        const quietModules = 14;
        const maxBarW = boxW - 36;
        const modW = Math.min(2.15, maxBarW / (totalModules + quietModules * 2));
        const barcodeDrawW = totalModules * modW;
        const startX = boxX + (boxW - barcodeDrawW) / 2;
        const barY = boxY + 22;
        const barH = 54;

        cmds.push('0 0 0 rg');
        for (const r of runs) {
          const rx = (startX + r.x * modW).toFixed(2);
          const rw = (r.w * modW).toFixed(2);
          cmds.push(`${rx} ${barY} ${rw} ${barH} re f`);
        }

        // Human-readable serial centered below bars
        const labelX = Math.max(boxX + 12, boxX + boxW / 2 - code.length * 3.1).toFixed(1);
        cmds.push(`0.05 0.12 0.22 rg BT /F2 9.5 Tf ${labelX} ${boxY + 8} Td (` + pdfEsc(code) + ') Tj ET');
      }

      const verifyUrl = `${origin}/verify?code=${encodeURIComponent(item.code)}`;
      cmds.push('0.000 0.439 0.878 rg BT /F1 8 Tf 50 ' + (cardY + 14) + ' Td (' + pdfEsc(`Customer Scan Link: ${verifyUrl}`) + ') Tj ET');
    });

    // Footer instruction
    cmds.push('0.45 0.52 0.62 rg BT /F1 8 Tf 36 24 Td (' + pdfEsc('Customer Instructions: Open FixMate -> Home Scanner -> Scan Barcode (or Upload Photo of this PDF), or open the Customer Scan Link above.') + ') Tj ET');

    const streamStr = cmds.join('\n');
    objs[pageObjNum] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`;
    objs[contentObjNum] = `<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`;
  });

  objs[2] = `<< /Type /Pages /Kids [ ${pageRefs.join(' ')} ] /Count ${pageRefs.length} >>`;

  // Assemble exact byte-indexed PDF 1.4
  const chunks = ['%PDF-1.4\n'];
  const offsets = [0];
  let bytePos = chunks[0].length;
  for (let i = 1; i < objs.length; i++) {
    offsets[i] = bytePos;
    const entry = `${i} 0 obj\n${objs[i]}\nendobj\n`;
    chunks.push(entry);
    bytePos += entry.length;
  }

  const xrefPos = bytePos;
  chunks.push(`xref\n0 ${objs.length}\n0000000000 65535 f \n`);
  for (let i = 1; i < objs.length; i++) {
    chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  chunks.push(`trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const rawText = chunks.join('');
  const out = new Uint8Array(rawText.length);
  for (let i = 0; i < rawText.length; i++) {
    out[i] = rawText.charCodeAt(i) & 0xff;
  }
  return out;
}

export function downloadProductsBarcodePdf(products, filename = 'fixmate-product-barcodes.pdf', options = {}) {
  const bytes = buildBarcodePdfBytes(products, {
    origin: typeof window !== 'undefined' ? window.location.origin : 'https://fixmate.vercel.app',
    ...options,
  });
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
