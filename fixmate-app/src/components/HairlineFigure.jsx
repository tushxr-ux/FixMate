/* FixMate Isometric Hairline Radar / Dispatch Figure (dependency-free SVG)
   Follows Hairline isometric line rules: 2:1 projection, single rounded stroke,
   surface plate fills, and pointer-reactive hover tilt / ring pulse. */
import { useState, useRef } from 'react';

export default function HairlineDispatchFigure({ expanded = false, label = 'Technician search radar' }) {
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false });
  const svgRef = useRef(null);

  function handleMove(e) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny, active: true });
  }

  const dx = pointer.active ? pointer.x * 5 : 0;
  const dy = pointer.active ? pointer.y * 3 : 0;
  const ringScale = expanded ? 1.14 : pointer.active ? 1.06 : 1;

  return (
    <div
      className="hairline-stage"
      onPointerMove={handleMove}
      onPointerLeave={() => setPointer({ x: 0, y: 0, active: false })}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 240 180"
        width="240"
        height="180"
        role="img"
        aria-label={label}
        style={{ width: '100%', maxWidth: 240, height: 'auto', display: 'block' }}
      >
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.35"
        >
          {/* Isometric ground grid slab */}
          <polygon
            points="120,38 208,82 120,126 32,82"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <polygon
            points="32,82 120,126 120,138 32,94"
            fill="var(--surface-2)"
            stroke="var(--border)"
          />
          <polygon
            points="208,82 120,126 120,138 208,94"
            fill="var(--surface-3)"
            stroke="var(--border)"
          />

          {/* Isometric search ellipses */}
          <g
            style={{
              transformOrigin: '120px 82px',
              transform: `scale(${ringScale})`,
              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ellipse
              cx="120"
              cy="82"
              rx={expanded ? 74 : 58}
              ry={expanded ? 37 : 29}
              stroke="var(--blue)"
              strokeDasharray="4 4"
              opacity={expanded ? 0.75 : 0.45}
            />
            <ellipse
              cx="120"
              cy="82"
              rx="36"
              ry="18"
              stroke="var(--blue)"
              opacity="0.7"
            />
          </g>

          {/* Elevated dispatch beacon prism */}
          <g
            style={{
              transform: `translate(${dx}px, ${dy - (expanded ? 6 : 0)}px)`,
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <polygon
              points="120,44 142,55 120,66 98,55"
              fill="var(--blue-50)"
              stroke="var(--blue)"
            />
            <polygon
              points="98,55 120,66 120,86 98,75"
              fill="var(--surface)"
              stroke="var(--blue)"
            />
            <polygon
              points="142,55 120,66 120,86 142,75"
              fill="var(--blue-tint)"
              stroke="var(--blue)"
            />
            {/* Signal pin */}
            <line x1="120" y1="55" x2="120" y2="28" stroke="var(--blue)" />
            <circle cx="120" cy="24" r="4.5" fill="var(--blue)" stroke="var(--surface)" />
          </g>

          {/* Nearby zone nodes */}
          <circle cx="72" cy="78" r="3" fill="var(--surface)" stroke="var(--amber)" />
          <circle cx="168" cy="86" r="3" fill="var(--surface)" stroke={expanded ? 'var(--green)' : 'var(--text-light)'} />
          <circle cx="132" cy="108" r="3" fill="var(--surface)" stroke="var(--blue)" />
        </g>
      </svg>
    </div>
  );
}
