import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { DomainBounds, Segment3D } from '../utils/surfaceSolvers';

export type ProjectionPlane = 'xy' | 'xz' | 'yz';

interface ProjectionGraph2DProps {
  plane: ProjectionPlane;
  onChangePlane: (plane: ProjectionPlane) => void;
  segments: Segment3D[];
  curveColor: string;
  bounds: DomainBounds;
  restriction: (x: number, y: number, z: number) => boolean;
  hasRestrictions: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
}

const PLANE_META: Record<
  ProjectionPlane,
  {
    label: string;
    uLabel: string;
    vLabel: string;
    uColor: string;
    vColor: string;
    dropLabel: string;
  }
> = {
  xy: { label: 'XY', uLabel: 'x', vLabel: 'y', uColor: '#DC2626', vColor: '#059669', dropLabel: 'drops z' },
  xz: { label: 'XZ', uLabel: 'x', vLabel: 'z', uColor: '#DC2626', vColor: '#2563EB', dropLabel: 'drops y' },
  yz: { label: 'YZ', uLabel: 'y', vLabel: 'z', uColor: '#059669', vColor: '#2563EB', dropLabel: 'drops x' },
};

function projectPoint(pt: [number, number, number], plane: ProjectionPlane): [number, number] {
  if (plane === 'xy') return [pt[0], pt[1]];
  if (plane === 'xz') return [pt[0], pt[2]];
  return [pt[1], pt[2]];
}

export const ProjectionGraph2D: React.FC<ProjectionGraph2DProps> = ({
  plane,
  onChangePlane,
  segments,
  curveColor,
  bounds,
  restriction,
  hasRestrictions,
  expanded,
  onToggleExpand,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [autoFitCurve, setAutoFitCurve] = useState(false);
  const [hoverCoord, setHoverCoord] = useState<[number, number] | null>(null);
  const [hoverPx, setHoverPx] = useState<[number, number] | null>(null);

  const meta = PLANE_META[plane];

  // Determine 2D view window [uMin, uMax, vMin, vMax]
  const viewBox = useMemo(() => {
    let uMin = plane === 'yz' ? bounds.yMin : bounds.xMin;
    let uMax = plane === 'yz' ? bounds.yMax : bounds.xMax;
    let vMin = plane === 'xy' ? bounds.yMin : bounds.zMin;
    let vMax = plane === 'xy' ? bounds.yMax : bounds.zMax;

    if (autoFitCurve && segments.length > 0) {
      let cUMin = Infinity;
      let cUMax = -Infinity;
      let cVMin = Infinity;
      let cVMax = -Infinity;
      for (const [a, b] of segments) {
        for (const p of [a, b]) {
          const [u, v] = projectPoint(p, plane);
          if (u < cUMin) cUMin = u;
          if (u > cUMax) cUMax = u;
          if (v < cVMin) cVMin = v;
          if (v > cVMax) cVMax = v;
        }
      }
      if (Number.isFinite(cUMin) && Number.isFinite(cVMin)) {
        const padU = Math.max(0.4, (cUMax - cUMin) * 0.2);
        const padV = Math.max(0.4, (cVMax - cVMin) * 0.2);
        uMin = cUMin - padU;
        uMax = cUMax + padU;
        vMin = cVMin - padV;
        vMax = cVMax + padV;
      }
    }

    // Make aspect ratio square-ish around center
    const cu = 0.5 * (uMin + uMax);
    const cv = 0.5 * (vMin + vMax);
    const half = Math.max(uMax - uMin, vMax - vMin, 0.5) * 0.55;
    return {
      uMin: cu - half,
      uMax: cu + half,
      vMin: cv - half,
      vMax: cv + half,
    };
  }, [plane, bounds, segments, autoFitCurve]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(10, rect.width);
    const h = Math.max(10, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 34;
    const plotW = w - pad * 2;
    const plotH = h - pad * 2;
    const { uMin, uMax, vMin, vMax } = viewBox;

    const toPx = (u: number, v: number): [number, number] => [
      pad + ((u - uMin) / (uMax - uMin)) * plotW,
      pad + ((vMax - v) / (vMax - vMin)) * plotH,
    ];

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // 1. Softly shaded domain restriction footprint (projected shadow)
    const res = 68;
    const cellW = plotW / res;
    const cellH = plotH / res;
    const dropMin = plane === 'xy' ? bounds.zMin : plane === 'xz' ? bounds.yMin : bounds.xMin;
    const dropMax = plane === 'xy' ? bounds.zMax : plane === 'xz' ? bounds.yMax : bounds.xMax;
    const dropSamples = hasRestrictions ? 6 : 1;

    ctx.fillStyle = hasRestrictions ? 'rgba(16, 185, 129, 0.14)' : 'rgba(148, 163, 184, 0.08)';
    for (let j = 0; j < res; j++) {
      const v = vMax - ((j + 0.5) / res) * (vMax - vMin);
      for (let i = 0; i < res; i++) {
        const u = uMin + ((i + 0.5) / res) * (uMax - uMin);

        // Check bounding box first
        const inBox =
          (plane === 'xy' &&
            u >= bounds.xMin && u <= bounds.xMax &&
            v >= bounds.yMin && v <= bounds.yMax) ||
          (plane === 'xz' &&
            u >= bounds.xMin && u <= bounds.xMax &&
            v >= bounds.zMin && v <= bounds.zMax) ||
          (plane === 'yz' &&
            u >= bounds.yMin && u <= bounds.yMax &&
            v >= bounds.zMin && v <= bounds.zMax);

        if (!inBox) continue;

        let ok = !hasRestrictions;
        if (hasRestrictions) {
          for (let s = 0; s < dropSamples; s++) {
            const dVal =
              dropSamples === 1
                ? 0.5 * (dropMin + dropMax)
                : dropMin + (s / (dropSamples - 1)) * (dropMax - dropMin);
            const x = plane === 'yz' ? dVal : u;
            const y = plane === 'xy' ? v : plane === 'xz' ? dVal : u;
            const z = plane === 'xy' ? dVal : v;
            if (restriction(x, y, z)) {
              ok = true;
              break;
            }
          }
        }
        if (ok) {
          ctx.fillRect(pad + i * cellW, pad + j * cellH, cellW + 0.6, cellH + 0.6);
        }
      }
    }

    // 2. Gridlines & numeric ticks
    const span = uMax - uMin;
    const rawStep = span / 6;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep || 1)));
    const norm = rawStep / mag;
    const tickStep = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748B';
    ctx.font = '10px JetBrains Mono, monospace';

    const uStart = Math.ceil(uMin / tickStep) * tickStep;
    for (let u = uStart; u <= uMax + 1e-6; u += tickStep) {
      const [px] = toPx(u, 0);
      ctx.beginPath();
      ctx.moveTo(px, pad);
      ctx.lineTo(px, pad + plotH);
      ctx.stroke();
      const label = Math.abs(u) < 1e-6 ? '0' : Number(u.toFixed(2)).toString();
      ctx.fillText(label, px - 6, pad + plotH + 14);
    }

    const vStart = Math.ceil(vMin / tickStep) * tickStep;
    for (let v = vStart; v <= vMax + 1e-6; v += tickStep) {
      const [, py] = toPx(0, v);
      ctx.beginPath();
      ctx.moveTo(pad, py);
      ctx.lineTo(pad + plotW, py);
      ctx.stroke();
      const label = Math.abs(v) < 1e-6 ? '0' : Number(v.toFixed(2)).toString();
      ctx.fillText(label, 4, py + 3);
    }

    // 3. Axes (u = 0, v = 0)
    if (vMin <= 0 && vMax >= 0) {
      const [, ay] = toPx(0, 0);
      ctx.strokeStyle = meta.uColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pad, ay);
      ctx.lineTo(pad + plotW, ay);
      ctx.stroke();
    }
    if (uMin <= 0 && uMax >= 0) {
      const [ax] = toPx(0, 0);
      ctx.strokeStyle = meta.vColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax, pad);
      ctx.lineTo(ax, pad + plotH);
      ctx.stroke();
    }

    // Axis labels
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillStyle = meta.uColor;
    ctx.fillText(meta.uLabel, pad + plotW + 10, pad + plotH / 2 + 4);
    ctx.fillStyle = meta.vColor;
    ctx.fillText(meta.vLabel, pad + plotW / 2 - 4, pad - 10);

    // Plot border
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, plotW, plotH);

    // 4. Projected intersection curve segments
    if (segments.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad, pad, plotW, plotH);
      ctx.clip();

      ctx.strokeStyle = curveColor;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [a, b] of segments) {
        const [au, av] = projectPoint(a, plane);
        const [bu, bv] = projectPoint(b, plane);
        const [ax, ay] = toPx(au, av);
        const [bx, by] = toPx(bu, bv);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. Hover crosshair
    if (hoverPx) {
      const [hx, hy] = hoverPx;
      if (hx >= pad && hx <= pad + plotW && hy >= pad && hy <= pad + plotH) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, pad);
        ctx.lineTo(hx, pad + plotH);
        ctx.moveTo(pad, hy);
        ctx.lineTo(pad + plotW, hy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }, [plane, segments, curveColor, bounds, restriction, hasRestrictions, viewBox, hoverPx, meta, expanded]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pad = 34;
    const plotW = rect.width - pad * 2;
    const plotH = rect.height - pad * 2;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (px < pad || px > pad + plotW || py < pad || py > pad + plotH) {
      setHoverCoord(null);
      setHoverPx(null);
      return;
    }
    const u = viewBox.uMin + ((px - pad) / plotW) * (viewBox.uMax - viewBox.uMin);
    const v = viewBox.vMax - ((py - pad) / plotH) * (viewBox.vMax - viewBox.vMin);
    setHoverCoord([u, v]);
    setHoverPx([px, py]);
  };

  return (
    <div
      className={`studio-panel rounded-2xl p-3 flex flex-col gap-2 transition-all ${
        expanded ? 'w-[460px] h-[480px]' : 'w-[300px] h-[330px]'
      }`}
    >
      {/* Header + 3-way Plane Selector */}
      <div className="flex items-center justify-between gap-2">
        <div className="leading-tight">
          <div className="text-xs font-bold text-slate-800">2D Projection Graph</div>
          <div className="text-[10px] text-slate-500">
            {meta.label}-plane ({meta.dropLabel})
          </div>
        </div>

        <div className="flex items-center gap-1">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
            {(['xy', 'xz', 'yz'] as ProjectionPlane[]).map((p) => (
              <button
                key={p}
                onClick={() => onChangePlane(p)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                  plane === p
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={onToggleExpand}
            title={expanded ? 'Compact size' : 'Expand 2D graph'}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 2D Canvas */}
      <div className="relative flex-1 min-h-0">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => {
            setHoverCoord(null);
            setHoverPx(null);
          }}
          className="w-full h-full rounded-xl border border-slate-200/80 cursor-crosshair block"
        />
        {segments.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="px-2.5 py-1 rounded-lg bg-white/85 border border-slate-200 text-[10px] font-medium text-slate-500">
              No intersection segments in bounds
            </span>
          </div>
        )}
      </div>

      {/* Footer: Hover Coordinates + Auto-fit Toggle */}
      <div className="flex items-center justify-between text-[10px] text-slate-600">
        <span className="font-mono">
          {hoverCoord
            ? `${meta.uLabel} = ${hoverCoord[0].toFixed(2)}, ${meta.vLabel} = ${hoverCoord[1].toFixed(2)}`
            : `Hover graph for (${meta.uLabel}, ${meta.vLabel}) bounds`}
        </span>
        <label className="flex items-center gap-1 cursor-pointer select-none font-medium text-slate-600">
          <input
            type="checkbox"
            checked={autoFitCurve}
            onChange={(e) => setAutoFitCurve(e.target.checked)}
            className="accent-slate-900"
          />
          Auto-fit
        </label>
      </div>
    </div>
  );
};
