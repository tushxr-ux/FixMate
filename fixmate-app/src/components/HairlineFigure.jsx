/* FixMate Interactive Isometric Cantilever Toolbox & Tools
   Built on 2:1 isometric projection with rounded stroke geometry, honest plate depth,
   ambient idle float, and pointer-reactive tool lift / lid articulation. */
import { useState, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const EASE_OUT = [0.22, 1, 0.36, 1];
const SPRING_TOOL = { type: 'spring', stiffness: 260, damping: 20, mass: 0.8 };

function rrectPoly(pts, r = 6) {
  if (!pts.length) return '';
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const vx1 = prev[0] - curr[0];
    const vy1 = prev[1] - curr[1];
    const vx2 = next[0] - curr[0];
    const vy2 = next[1] - curr[1];
    const l1 = Math.hypot(vx1, vy1) || 1;
    const l2 = Math.hypot(vx2, vy2) || 1;
    const c1 = Math.min(r, l1 * 0.35);
    const c2 = Math.min(r, l2 * 0.35);
    const p1x = curr[0] + (vx1 / l1) * c1;
    const p1y = curr[1] + (vy1 / l1) * c1;
    const p2x = curr[0] + (vx2 / l2) * c2;
    const p2y = curr[1] + (vy2 / l2) * c2;
    d += i === 0 ? `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} ` : `L ${p1x.toFixed(1)} ${p1y.toFixed(1)} `;
    d += `Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} `;
  }
  return `${d}Z`;
}

export default function HairlineDispatchFigure({
  expanded = false,
  label = 'Interactive isometric FixMate repair toolbox and precision tools',
}) {
  const reduced = useReducedMotion();
  const [hoveredTool, setHoveredTool] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const stageRef = useRef(null);

  function handlePointerMove(e) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointerOffset({ x: nx, y: ny });
    if (nx < -0.22) setHoveredTool('wrench');
    else if (nx > 0.24) setHoveredTool('meter');
    else setHoveredTool('driver');
  }

  function handlePointerLeave() {
    setHoveredTool(null);
    setPointerOffset({ x: 0, y: 0 });
  }

  const lidOpen = isInspecting || hoveredTool !== null;
  const lidLiftY = lidOpen ? -16 : expanded ? -11 : -7;
  const lidLiftX = lidOpen ? -5 : -2;
  const dx = hoveredTool ? pointerOffset.x * 3.5 : 0;
  const dy = hoveredTool ? pointerOffset.y * 2 : 0;

  return (
    <div
      ref={stageRef}
      className="hairline-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={() => setIsInspecting(v => !v)}
      style={{ cursor: 'pointer', touchAction: 'manipulation' }}
      title="Hover or tap to inspect FixMate toolkit"
    >
      <svg
        viewBox="0 0 320 210"
        width="320"
        height="210"
        role="img"
        aria-label={label}
        style={{ width: '100%', maxWidth: 300, height: 'auto', display: 'block', overflow: 'visible' }}
      >
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
          {/* Isometric workbench mat & search aura ring */}
          <ellipse
            cx="160"
            cy="144"
            rx="114"
            ry="44"
            fill="var(--blue-50, #EBF4FF)"
            fillOpacity="0.65"
            stroke="var(--border, #DCE6F4)"
          />
          <motion.ellipse
            cx="160"
            cy="144"
            rx="126"
            ry="50"
            stroke="var(--blue, #0070E0)"
            strokeWidth="1.2"
            strokeDasharray="4 5"
            animate={
              reduced
                ? { opacity: 0.45 }
                : { opacity: lidOpen ? 0.72 : [0.32, 0.55, 0.32], scale: lidOpen ? 1.03 : [1, 1.018, 1] }
            }
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '160px 144px' }}
          />

          {/* Main Lower Toolbox Shell (back-to-front solid construction) */}
          <motion.g
            animate={reduced ? undefined : { x: dx * 0.35, y: dy * 0.35 }}
            transition={SPRING_TOOL}
          >
            {/* Outer lower footprint shadow */}
            <ellipse cx="158" cy="145" rx="74" ry="29" fill="rgba(4, 24, 54, 0.08)" stroke="none" />

            {/* Lower Chest — Back/Top Rim */}
            <path
              d={rrectPoly([[144, 78], [224, 118], [176, 142], [96, 102]], 5)}
              fill="#FFFFFF"
              stroke="var(--blue-dark, #00428A)"
            />

            {/* Interior Recessed Dark-Cobalt Cavity (paints behind protruding tools) */}
            <path
              d={rrectPoly([[144, 84], [213, 119], [175, 138], [106, 103]], 3)}
              fill="#07224E"
              stroke="var(--blue, #0070E0)"
              strokeWidth="1.2"
            />
            {/* Interior tray divider rib */}
            <line x1="126" y1="112" x2="177" y2="87" stroke="#2563EB" strokeOpacity="0.5" strokeWidth="1.1" />

            {/* Lower Chest — Hinged Back Cantilever Lid (behind tools cleanly) */}
            <motion.g
              animate={
                reduced
                  ? { x: -3, y: -9 }
                  : {
                      x: lidLiftX,
                      y: lidOpen ? lidLiftY : [lidLiftY, lidLiftY - 3, lidLiftY],
                    }
              }
              transition={
                lidOpen
                  ? SPRING_TOOL
                  : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              {/* Lid underside plate */}
              <path
                d={rrectPoly([[144, 60], [222, 99], [176, 122], [98, 83]], 5)}
                fill="#DCEBFE"
                stroke="var(--blue, #0070E0)"
              />
              {/* Lid top deck & sloped front lip */}
              <path
                d={rrectPoly([[98, 83], [176, 122], [176, 130], [98, 91]], 3)}
                fill="#EBF4FF"
                stroke="var(--blue, #0070E0)"
              />
              <path
                d={rrectPoly([[222, 99], [176, 122], [176, 130], [222, 107]], 3)}
                fill="#CCE2FF"
                stroke="var(--blue, #0070E0)"
              />
              <path
                d={rrectPoly([[144, 53], [222, 92], [176, 115], [98, 76]], 5)}
                fill="#FFFFFF"
                stroke="var(--blue, #0070E0)"
              />
              {/* Inner lid chamfer crease (Hairline Rule 09) */}
              <path
                d={rrectPoly([[144, 58], [214, 93], [176, 112], [106, 77]], 4)}
                stroke="#93C5FD"
                strokeWidth="1"
              />
              {/* Ergonomic Cobalt Carrying Handle Arch */}
              <line x1="138" y1="78" x2="138" y2="62" stroke="#041836" strokeWidth="2.4" />
              <line x1="184" y1="101" x2="184" y2="85" stroke="#041836" strokeWidth="2.4" />
              <path
                d="M 136 62 L 186 87"
                stroke="var(--blue, #0070E0)"
                strokeWidth="5.2"
              />
              <path
                d="M 136 62 L 186 87"
                stroke="#60A5FA"
                strokeWidth="1.6"
              />
            </motion.g>

            {/* ── Precision Repair Tools Rising From Interior Cavity ── */}

            {/* Tool 1: Left Open-End Chrome & Cobalt Spanner / Wrench */}
            <motion.g
              animate={
                reduced
                  ? { y: 0 }
                  : hoveredTool === 'wrench'
                    ? { x: -4, y: -14, rotate: -4 }
                    : { x: 0, y: [0, -5, 0], rotate: [0, -1.5, 0] }
              }
              transition={
                hoveredTool === 'wrench'
                  ? SPRING_TOOL
                  : { duration: 3.1, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ transformOrigin: '124px 96px' }}
            >
              {/* Shaft rotated cleanly along isometric slot */}
              <path
                d="M 122 104 L 94 56 L 103 51 L 131 99 Z"
                fill="#FFFFFF"
                stroke={hoveredTool === 'wrench' ? '#0070E0' : '#041836'}
                strokeWidth={hoveredTool === 'wrench' ? '2' : '1.5'}
              />
              {/* Precision open-end C-jaw head */}
              <path
                d="M 88 53 C 83 45 87 35 95 32 L 99 40 L 94 43 L 98 49 L 104 46 L 108 53 C 102 58 92 58 88 53 Z"
                fill="#EBF4FF"
                stroke={hoveredTool === 'wrench' ? '#0070E0' : '#041836'}
                strokeWidth={hoveredTool === 'wrench' ? '2' : '1.5'}
              />
              <circle
                cx="124"
                cy="97"
                r="2.4"
                fill={hoveredTool === 'wrench' ? '#0070E0' : '#94A3B8'}
                stroke="none"
              />
            </motion.g>

            {/* Tool 2: Center Precision Phillips Screwdriver */}
            <motion.g
              animate={
                reduced
                  ? { y: 0 }
                  : hoveredTool === 'driver'
                    ? { y: -15, scale: 1.04 }
                    : { y: [-2, -8, -2] }
              }
              transition={
                hoveredTool === 'driver'
                  ? SPRING_TOOL
                  : { duration: 3.5, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ transformOrigin: '160px 88px' }}
            >
              {/* Metallic shaft entering cavity */}
              <line
                x1="154"
                y1="108"
                x2="167"
                y2="68"
                stroke="#475569"
                strokeWidth="2.8"
              />
              {/* Ridged Cobalt Driver Handle */}
              <path
                d="M 164 68 L 174 39 C 175 35 182 37 181 42 L 171 71 Z"
                fill="var(--blue, #0070E0)"
                stroke={hoveredTool === 'driver' ? '#041836' : '#FFFFFF'}
                strokeWidth="1.5"
              />
              {/* Amber grip collar ring */}
              <line
                x1="165.5"
                y1="65"
                x2="170.5"
                y2="67"
                stroke="#F59E0B"
                strokeWidth="2.4"
              />
            </motion.g>

            {/* Tool 3: Right Compact Diagnostic Gauge / Multimeter Card */}
            <motion.g
              animate={
                reduced
                  ? { y: 0 }
                  : hoveredTool === 'meter'
                    ? { x: 4, y: -13, rotate: 2 }
                    : { x: 0, y: [-1, -6, -1] }
              }
              transition={
                hoveredTool === 'meter'
                  ? SPRING_TOOL
                  : { duration: 3.9, delay: 0.7, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ transformOrigin: '190px 104px' }}
            >
              <path
                d={rrectPoly([[183, 74], [207, 86], [198, 121], [174, 109]], 4)}
                fill="#FFFFFF"
                stroke={hoveredTool === 'meter' ? '#0070E0' : '#041836'}
                strokeWidth={hoveredTool === 'meter' ? '2' : '1.5'}
              />
              {/* Digital screen bezel (strictly geometric, zero labels per Rule 10) */}
              <path
                d={rrectPoly([[185, 79], [202, 87], [199, 98], [182, 90]], 2)}
                fill="#EBF4FF"
                stroke="var(--blue, #0070E0)"
                strokeWidth="1.1"
              />
              {/* Calibrated Status Dot */}
              <circle cx="192" cy="105" r="3" fill="#059669" stroke="none" />
              <circle cx="184" cy="101" r="2" fill="#0070E0" stroke="none" />
            </motion.g>

            {/* Lower Chest — Front Left & Right Solid Enclosure Walls (paint OVER cavity bottom!) */}
            <path
              d={rrectPoly([[96, 102], [176, 142], [176, 174], [96, 134]], 4)}
              fill="#FFFFFF"
              stroke="var(--blue-dark, #00428A)"
            />
            {/* Front Drawer Groove Lines */}
            <line x1="106" y1="120" x2="166" y2="150" stroke="#CBD5E1" strokeWidth="1.3" />
            <path
              d="M 129 124 L 143 131"
              stroke="var(--blue, #0070E0)"
              strokeWidth="2.4"
            />
            {/* Secondary Lower Drawer Latch */}
            <path
              d="M 129 144 L 143 151"
              stroke="#64748B"
              strokeWidth="2.2"
            />

            {/* Lower Chest — Front Right Solid End Face */}
            <path
              d={rrectPoly([[176, 142], [224, 118], [224, 150], [176, 174]], 4)}
              fill="#EDF3FC"
              stroke="var(--blue-dark, #00428A)"
            />
            {/* Side Snap Clasp */}
            <path
              d={rrectPoly([[195, 135], [207, 129], [207, 143], [195, 149]], 2)}
              fill="#FFFFFF"
              stroke="var(--blue, #0070E0)"
              strokeWidth="1.3"
            />

            {/* Workbench Accents (Hex Nut & Micro Bearing Nodes on Mat) */}
            <motion.circle
              cx="74"
              cy="142"
              r="4.2"
              fill="#FFFFFF"
              stroke="#D97706"
              animate={reduced ? undefined : { scale: hoveredTool === 'wrench' ? 1.25 : 1 }}
              transition={EASE_OUT}
            />
            <motion.circle
              cx="244"
              cy="139"
              r="4"
              fill="#FFFFFF"
              stroke="#059669"
              animate={reduced ? undefined : { scale: hoveredTool === 'meter' ? 1.25 : 1 }}
              transition={EASE_OUT}
            />
            <circle cx="196" cy="174" r="3" fill="var(--blue, #0070E0)" stroke="#FFFFFF" />
          </motion.g>
        </g>
      </svg>
    </div>
  );
}
