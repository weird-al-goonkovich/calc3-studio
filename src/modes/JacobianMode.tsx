import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { JACOBIAN_PRESETS, JacobianPreset } from '../data/syllabusPresets';
import { MathTex } from '../components/MathTex';

interface JacobianModeProps {
  presentationMode: boolean;
}

const GRID_U = 10;
const GRID_V = 10;

export const JacobianMode: React.FC<JacobianModeProps> = ({ presentationMode }) => {
  const [preset, setPreset] = useState<JacobianPreset>(JACOBIAN_PRESETS[0]);
  const [morph, setMorph] = useState<number>(1.0); // 0..1
  const [playing, setPlaying] = useState<boolean>(false);
  const [hoveredCell, setHoveredCell] = useState<[number, number]>([5, 5]);

  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectPreset = (p: JacobianPreset) => {
    setPreset(p);
    setMorph(1.0);
    setPlaying(false);
    setHoveredCell([Math.floor(GRID_U / 2), Math.floor(GRID_V / 2)]);
  };

  // Smooth morph animation loop
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let dir = morph >= 0.99 ? -1 : 1;
    let cur = morph;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      cur += dir * dt * 0.45;
      if (cur >= 1) {
        cur = 1;
        dir = -1;
      } else if (cur <= 0) {
        cur = 0;
        dir = 1;
      }
      setMorph(cur);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Compute bounding box of mapped xy-region so both canvases frame nicely
  const xyBounds = useMemo(() => {
    const [u0, u1] = preset.uRange;
    const [v0, v1] = preset.vRange;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i <= 24; i++) {
      const u = u0 + (i / 24) * (u1 - u0);
      for (let j = 0; j <= 24; j++) {
        const v = v0 + (j / 24) * (v1 - v0);
        const [x, y] = preset.map(u, v);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const cx = 0.5 * (minX + maxX);
    const cy = 0.5 * (minY + maxY);
    const span = Math.max(maxX - minX, maxY - minY, 1) * 0.65;
    return {
      minX: cx - span,
      maxX: cx + span,
      minY: cy - span,
      maxY: cy + span,
    };
  }, [preset]);

  // Active hovered cell metrics
  const cellInfo = useMemo(() => {
    const [ci, cj] = hoveredCell;
    const [u0, u1] = preset.uRange;
    const [v0, v1] = preset.vRange;
    const uMid = u0 + ((ci + 0.5) / GRID_U) * (u1 - u0);
    const vMid = v0 + ((cj + 0.5) / GRID_V) * (v1 - v0);
    const [xMid, yMid] = preset.map(uMid, vMid);
    const jac = preset.jacobianDet(uMid, vMid);
    return { uMid, vMid, xMid, yMid, jac };
  }, [preset, hoveredCell]);

  // Helper: interpolated point at morph m ∈ [0, 1]
  const morphedPoint = (u: number, v: number, m: number): [number, number] => {
    const [u0, u1] = preset.uRange;
    const [v0, v1] = preset.vRange;
    // Normalize (u, v) into xyBounds center box so 0% morph is a clean centered rectangle
    const uNorm = (u - u0) / (u1 - u0 || 1);
    const vNorm = (v - v0) / (v1 - v0 || 1);
    const padX = (xyBounds.maxX - xyBounds.minX) * 0.22;
    const padY = (xyBounds.maxY - xyBounds.minY) * 0.22;
    const sx = xyBounds.minX + padX + uNorm * (xyBounds.maxX - xyBounds.minX - 2 * padX);
    const sy = xyBounds.minY + padY + vNorm * (xyBounds.maxY - xyBounds.minY - 2 * padY);
    const [tx, ty] = preset.map(u, v);
    return [sx + (tx - sx) * m, sy + (ty - sy) * m];
  };

  // Draw Left (uv / rθ) and Right (morphed xy) canvases
  useEffect(() => {
    const draw = () => {
      const left = leftCanvasRef.current;
      const right = rightCanvasRef.current;
      if (!left || !right) return;

      const dpr = window.devicePixelRatio || 1;
      const lRect = left.getBoundingClientRect();
      const rRect = right.getBoundingClientRect();
      left.width = Math.max(10, Math.floor(lRect.width * dpr));
      left.height = Math.max(10, Math.floor(lRect.height * dpr));
      right.width = Math.max(10, Math.floor(rRect.width * dpr));
      right.height = Math.max(10, Math.floor(rRect.height * dpr));

      const lCtx = left.getContext('2d');
      const rCtx = right.getContext('2d');
      if (!lCtx || !rCtx) return;

      lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const lw = lRect.width;
      const lh = lRect.height;
      const rw = rRect.width;
      const rh = rRect.height;

      // ---- LEFT CANVAS: uv-plane ----
      lCtx.fillStyle = '#F8FAFC';
      lCtx.fillRect(0, 0, lw, lh);

      const pad = 48;
      const boxW = Math.min(lw, lh) - pad * 2;
      const ox = (lw - boxW) / 2;
      const oy = (lh - boxW) / 2;

      // Subtle background grid
      lCtx.strokeStyle = '#E2E8F0';
      lCtx.lineWidth = 1;
      for (let k = 0; k <= 10; k++) {
        const x = ox + (k / 10) * boxW;
        const y = oy + (k / 10) * boxW;
        lCtx.beginPath();
        lCtx.moveTo(x, 0);
        lCtx.lineTo(x, lh);
        lCtx.stroke();
        lCtx.beginPath();
        lCtx.moveTo(0, y);
        lCtx.lineTo(lw, y);
        lCtx.stroke();
      }

      // Shaded domain cells
      const duPx = boxW / GRID_U;
      const dvPx = boxW / GRID_V;
      for (let i = 0; i < GRID_U; i++) {
        for (let j = 0; j < GRID_V; j++) {
          const isHov = i === hoveredCell[0] && j === hoveredCell[1];
          const x = ox + i * duPx;
          const y = oy + (GRID_V - 1 - j) * dvPx;
          lCtx.fillStyle = isHov
            ? 'rgba(245, 158, 11, 0.55)'
            : 'rgba(37, 99, 235, 0.14)';
          lCtx.fillRect(x, y, duPx, dvPx);
          lCtx.strokeStyle = isHov ? '#D97706' : 'rgba(37, 99, 235, 0.45)';
          lCtx.lineWidth = isHov ? 2.2 : 1;
          lCtx.strokeRect(x, y, duPx, dvPx);
        }
      }

      // Axes & tick labels on left
      lCtx.strokeStyle = '#DC2626';
      lCtx.lineWidth = 1.8;
      lCtx.beginPath();
      lCtx.moveTo(ox - 16, oy + boxW);
      lCtx.lineTo(ox + boxW + 22, oy + boxW);
      lCtx.stroke();

      lCtx.strokeStyle = '#059669';
      lCtx.beginPath();
      lCtx.moveTo(ox, oy + boxW + 16);
      lCtx.lineTo(ox, oy - 22);
      lCtx.stroke();

      lCtx.fillStyle = '#DC2626';
      lCtx.font = 'bold 12px Inter, sans-serif';
      lCtx.fillText(preset.uLabel, ox + boxW + 26, oy + boxW + 4);
      lCtx.fillStyle = '#059669';
      lCtx.fillText(preset.vLabel, ox - 4, oy - 28);

      lCtx.fillStyle = '#475569';
      lCtx.font = '11px JetBrains Mono, monospace';
      lCtx.fillText(preset.uRange[0].toFixed(2), ox - 6, oy + boxW + 18);
      lCtx.fillText(preset.uRange[1].toFixed(2), ox + boxW - 14, oy + boxW + 18);
      lCtx.fillText(preset.vRange[0].toFixed(2), ox - 36, oy + boxW + 4);
      lCtx.fillText(preset.vRange[1].toFixed(2), ox - 36, oy + 6);

      // ---- RIGHT CANVAS: Morphed xy-plane ----
      rCtx.fillStyle = '#F8FAFC';
      rCtx.fillRect(0, 0, rw, rh);

      const scale = Math.min(
        (rw - 72) / (xyBounds.maxX - xyBounds.minX),
        (rh - 72) / (xyBounds.maxY - xyBounds.minY)
      );
      const midX = 0.5 * (xyBounds.minX + xyBounds.maxX);
      const midY = 0.5 * (xyBounds.minY + xyBounds.maxY);

      const toScreen = (x: number, y: number): [number, number] => [
        rw / 2 + (x - midX) * scale,
        rh / 2 - (y - midY) * scale,
      ];

      // xy coordinate axes
      const [ax0, ay0] = toScreen(0, 0);
      rCtx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
      rCtx.lineWidth = 1.6;
      rCtx.beginPath();
      rCtx.moveTo(0, ay0);
      rCtx.lineTo(rw, ay0);
      rCtx.stroke();

      rCtx.strokeStyle = 'rgba(5, 150, 105, 0.55)';
      rCtx.beginPath();
      rCtx.moveTo(ax0, 0);
      rCtx.lineTo(ax0, rh);
      rCtx.stroke();

      rCtx.fillStyle = '#DC2626';
      rCtx.font = 'bold 12px Inter, sans-serif';
      rCtx.fillText('x', rw - 18, Math.max(16, Math.min(rh - 10, ay0 - 6)));
      rCtx.fillStyle = '#059669';
      rCtx.fillText('y', Math.max(10, Math.min(rw - 18, ax0 + 8)), 18);

      // Draw warped cells
      const [u0, u1] = preset.uRange;
      const [v0, v1] = preset.vRange;
      for (let i = 0; i < GRID_U; i++) {
        const ua = u0 + (i / GRID_U) * (u1 - u0);
        const ub = u0 + ((i + 1) / GRID_U) * (u1 - u0);
        for (let j = 0; j < GRID_V; j++) {
          const va = v0 + (j / GRID_V) * (v1 - v0);
          const vb = v0 + ((j + 1) / GRID_V) * (v1 - v0);
          const isHov = i === hoveredCell[0] && j === hoveredCell[1];

          const sub = 4;
          rCtx.beginPath();
          const pts: [number, number][] = [];
          for (let s = 0; s <= sub; s++) pts.push(morphedPoint(ua + (s / sub) * (ub - ua), va, morph));
          for (let s = 1; s <= sub; s++) pts.push(morphedPoint(ub, va + (s / sub) * (vb - va), morph));
          for (let s = 1; s <= sub; s++) pts.push(morphedPoint(ub - (s / sub) * (ub - ua), vb, morph));
          for (let s = 1; s < sub; s++) pts.push(morphedPoint(ua, vb - (s / sub) * (vb - va), morph));

          pts.forEach(([px, py], idx) => {
            const [sx, sy] = toScreen(px, py);
            if (idx === 0) rCtx.moveTo(sx, sy);
            else rCtx.lineTo(sx, sy);
          });
          rCtx.closePath();

          rCtx.fillStyle = isHov
            ? 'rgba(245, 158, 11, 0.62)'
            : 'rgba(37, 99, 235, 0.16)';
          rCtx.fill();
          rCtx.strokeStyle = isHov ? '#B45309' : 'rgba(37, 99, 235, 0.45)';
          rCtx.lineWidth = isHov ? 2.4 : 1;
          rCtx.stroke();
        }
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [preset, morph, hoveredCell, xyBounds]);

  const handleLeftPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pad = 48;
    const boxW = Math.min(rect.width, rect.height) - pad * 2;
    const ox = (rect.width - boxW) / 2;
    const oy = (rect.height - boxW) / 2;
    const fx = (e.clientX - rect.left - ox) / boxW;
    const fy = 1 - (e.clientY - rect.top - oy) / boxW;
    if (fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1) {
      const ci = Math.min(GRID_U - 1, Math.max(0, Math.floor(fx * GRID_U)));
      const cj = Math.min(GRID_V - 1, Math.max(0, Math.floor(fy * GRID_V)));
      setHoveredCell([ci, cj]);
    }
  };

  return (
    <div className="relative w-full h-full flex bg-[#F8FAFC]">
      {/* Split-Screen Synchronized Canvases */}
      <div
        className={`flex-1 grid grid-cols-2 gap-0 h-full ${
          presentationMode ? '' : 'pl-[340px]'
        }`}
      >
        {/* Left: uv / rθ Plane */}
        <div className="relative border-r border-slate-200/80 h-full">
          <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm">
            Source Domain ({preset.uLabel}{preset.vLabel}-plane) — Hover any cell
          </div>
          <canvas
            ref={leftCanvasRef}
            onPointerMove={handleLeftPointer}
            onPointerDown={handleLeftPointer}
            className="w-full h-full cursor-crosshair block"
          />
        </div>

        {/* Right: Mapped xy Plane */}
        <div className="relative h-full">
          <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm">
            Mapped Region (xy-plane) · Morph {Math.round(morph * 100)}%
          </div>
          <canvas ref={rightCanvasRef} className="w-full h-full block" />
        </div>
      </div>

      {/* Left Control Panel */}
      {!presentationMode && (
        <aside className="studio-panel studio-scroll absolute top-3 left-3 w-80 max-h-[calc(100%-160px)] overflow-y-auto rounded-2xl p-4 flex flex-col gap-3.5 z-20">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Week 6 Change of Variables Preset
            </label>
            <select
              value={preset.id}
              onChange={(e) => {
                const found = JACOBIAN_PRESETS.find((p) => p.id === e.target.value);
                if (found) selectPreset(found);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {JACOBIAN_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.source}] {p.title}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              {preset.description}
            </p>
          </div>

          {/* Morph Progress Slider */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Morph Progress: {Math.round(morph * 100)}%
              </span>
              <button
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 transition-colors"
              >
                {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {playing ? 'Pause' : 'Animate'}
              </button>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={0}
              max={1}
              step={0.01}
              value={morph}
              onChange={(e) => {
                setPlaying(false);
                setMorph(parseFloat(e.target.value));
              }}
            />
          </div>

          {/* Live Hovered Cell Jacobian Card */}
          <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-amber-900">
              <span>Highlighted Area Element</span>
              <span className="font-mono text-xs bg-amber-200/70 px-1.5 py-0.5 rounded">
                |det J| = {cellInfo.jac.toFixed(3)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px] font-mono text-amber-900/80">
              <span>
                {preset.uLabel} = {cellInfo.uMid.toFixed(2)}, {preset.vLabel} = {cellInfo.vMid.toFixed(2)}
              </span>
              <span>
                (x, y) = ({cellInfo.xMid.toFixed(2)}, {cellInfo.yMid.toFixed(2)})
              </span>
            </div>
            <p className="text-[10px] text-amber-800/90 leading-snug">
              Local area stretches by <strong>{cellInfo.jac.toFixed(2)}×</strong> when mapped from d{preset.uLabel} d{preset.vLabel} to dx dy.
            </p>
          </div>
        </aside>
      )}

      {/* Bottom-Left KaTeX Overlay */}
      <div className="studio-panel absolute bottom-3 left-3 rounded-xl px-4 py-2.5 max-w-2xl z-20">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
            {preset.source}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {preset.week} · Change of Variables
          </span>
        </div>
        <div className="flex flex-col gap-0.5 text-sm text-slate-900">
          <MathTex tex={preset.transformLatex} />
          <div className="text-xs text-slate-700">
            <MathTex tex={`dA = ${preset.jacobianLatex}\\,d${preset.uLabel}\\,d${preset.vLabel} \\qquad (${preset.regionLatex})`} />
          </div>
        </div>
      </div>
    </div>
  );
};
