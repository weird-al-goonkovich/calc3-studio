import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { SURFACE_PRESETS, SurfacePreset } from '../data/syllabusPresets';
import {
  heightToColor,
  numericalGradient,
  parseMathExpression,
  SurfaceFn,
} from '../utils/mathParser';
import { CameraPreset, SceneShell } from '../components/SceneShell';
import { SurfaceMesh } from '../components/SurfaceMesh';
import { Arrow3D } from '../components/Arrow3D';
import { MathTex } from '../components/MathTex';

interface SurfacesModeProps {
  cameraPreset: CameraPreset;
  presetTick: number;
  presentationMode: boolean;
}

/** Marching-squares segments for f(x,y) = level on a grid */
function extractLevelSegments(
  fn: SurfaceFn,
  xRange: [number, number],
  yRange: [number, number],
  level: number,
  n = 56
): [[number, number], [number, number]][] {
  const [xMin, xMax] = xRange;
  const [yMin, yMax] = yRange;
  const dx = (xMax - xMin) / n;
  const dy = (yMax - yMin) / n;
  const vals = new Float32Array((n + 1) * (n + 1));

  for (let j = 0; j <= n; j++) {
    const y = yMin + j * dy;
    for (let i = 0; i <= n; i++) {
      const x = xMin + i * dx;
      vals[j * (n + 1) + i] = fn(x, y) - level;
    }
  }

  const segs: [[number, number], [number, number]][] = [];
  const interp = (v1: number, v2: number, a: number, b: number) => {
    const d = v1 - v2;
    if (Math.abs(d) < 1e-9) return 0.5 * (a + b);
    return a + (v1 / d) * (b - a);
  };

  for (let j = 0; j < n; j++) {
    const y0 = yMin + j * dy;
    const y1 = y0 + dy;
    for (let i = 0; i < n; i++) {
      const x0 = xMin + i * dx;
      const x1 = x0 + dx;
      const v00 = vals[j * (n + 1) + i];
      const v10 = vals[j * (n + 1) + i + 1];
      const v11 = vals[(j + 1) * (n + 1) + i + 1];
      const v01 = vals[(j + 1) * (n + 1) + i];
      if (!Number.isFinite(v00) || !Number.isFinite(v10) || !Number.isFinite(v11) || !Number.isFinite(v01)) {
        continue;
      }
      const pts: [number, number][] = [];
      if ((v00 > 0) !== (v10 > 0)) pts.push([interp(v00, v10, x0, x1), y0]);
      if ((v10 > 0) !== (v11 > 0)) pts.push([x1, interp(v10, v11, y0, y1)]);
      if ((v11 > 0) !== (v01 > 0)) pts.push([interp(v01, v11, x0, x1), y1]);
      if ((v01 > 0) !== (v00 > 0)) pts.push([x0, interp(v00, v01, y0, y1)]);
      if (pts.length >= 2) {
        segs.push([pts[0], pts[1]]);
        if (pts.length === 4) segs.push([pts[2], pts[3]]);
      }
    }
  }
  return segs;
}

const ContourInset: React.FC<{
  fn: SurfaceFn;
  xRange: [number, number];
  yRange: [number, number];
  zClamp: [number, number];
  zSlice: number;
  showZSlice: boolean;
  point: [number, number];
  grad: { fx: number; fy: number };
  onSelectPoint: (x: number, y: number) => void;
}> = ({ fn, xRange, yRange, zClamp, zSlice, showZSlice, point, grad, onSelectPoint }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = 196;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const [xMin, xMax] = xRange;
    const [yMin, yMax] = yRange;
    const [zMin, zMax] = zClamp;

    // 1. Soft background heatmap
    const res = 64;
    const cellW = size / res;
    const cellH = size / res;
    for (let j = 0; j < res; j++) {
      const y = yMax - ((j + 0.5) / res) * (yMax - yMin);
      for (let i = 0; i < res; i++) {
        const x = xMin + ((i + 0.5) / res) * (xMax - xMin);
        const z = fn(x, y);
        if (!Number.isFinite(z)) {
          ctx.fillStyle = '#F1F5F9';
        } else {
          const t = (Math.max(zMin, Math.min(zMax, z)) - zMin) / (zMax - zMin || 1);
          const [r, g, b] = heightToColor(t);
          ctx.fillStyle = `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, 0.24)`;
        }
        ctx.fillRect(i * cellW, j * cellH, cellW + 0.5, cellH + 0.5);
      }
    }

    const toPx = (x: number, y: number): [number, number] => [
      ((x - xMin) / (xMax - xMin)) * size,
      ((yMax - y) / (yMax - yMin)) * size,
    ];

    // 2. Axes
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1;
    if (yMin <= 0 && yMax >= 0) {
      const [, py] = toPx(0, 0);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(size, py);
      ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
      const [px] = toPx(0, 0);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, size);
      ctx.stroke();
    }

    // 3. Regular level curves
    const levels = 9;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 0.9;
    for (let k = 1; k < levels; k++) {
      const lvl = zMin + (k / levels) * (zMax - zMin);
      const segs = extractLevelSegments(fn, xRange, yRange, lvl, 32);
      ctx.beginPath();
      for (const [p0, p1] of segs) {
        const [ax, ay] = toPx(p0[0], p0[1]);
        const [bx, by] = toPx(p1[0], p1[1]);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }

    // 4. Active Z-slice contour in bold royal blue
    if (showZSlice) {
      const activeSegs = extractLevelSegments(fn, xRange, yRange, zSlice, 40);
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (const [p0, p1] of activeSegs) {
        const [ax, ay] = toPx(p0[0], p0[1]);
        const [bx, by] = toPx(p1[0], p1[1]);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }

    // 5. Point (a, b) and 2D gradient vector ∇f(a, b)
    const [px, py] = toPx(point[0], point[1]);
    const gMag = Math.hypot(grad.fx, grad.fy);
    if (gMag > 1e-4) {
      const scale = Math.min(38, 12 + gMag * 10);
      const gx = (grad.fx / gMag) * scale;
      const gy = -(grad.fy / gMag) * scale; // screen y inverted
      const ex = px + gx;
      const ey = py + gy;

      ctx.strokeStyle = '#D97706';
      ctx.fillStyle = '#D97706';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const ang = Math.atan2(gy, gx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 7 * Math.cos(ang - 0.45), ey - 7 * Math.sin(ang - 0.45));
      ctx.lineTo(ex - 7 * Math.cos(ang + 0.45), ey - 7 * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [fn, xRange, yRange, zClamp, zSlice, showZSlice, point, grad]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons !== 1 && e.type === 'pointermove') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const x = xRange[0] + u * (xRange[1] - xRange[0]);
    const y = yRange[1] - v * (yRange[1] - yRange[0]);
    onSelectPoint(Number(x.toFixed(2)), Number(y.toFixed(2)));
  };

  return (
    <div className="studio-panel rounded-xl p-2.5 flex flex-col gap-1.5 select-none">
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
        <span>2D Contour Map</span>
        <span className="text-[10px] font-mono text-amber-600">∇f arrow</span>
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        style={{ width: size, height: size }}
        className="rounded-lg border border-slate-200/80 cursor-crosshair bg-white"
      />
      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
        <span>Click/drag (a, b)</span>
        <span>({point[0].toFixed(2)}, {point[1].toFixed(2)})</span>
      </div>
    </div>
  );
};

export const SurfacesMode: React.FC<SurfacesModeProps> = ({
  cameraPreset,
  presetTick,
  presentationMode,
}) => {
  const [preset, setPreset] = useState<SurfacePreset>(SURFACE_PRESETS[0]);
  const [customExpr, setCustomExpr] = useState<string>(SURFACE_PRESETS[0].expression);
  const [isCustom, setIsCustom] = useState(false);

  const [showXSlice, setShowXSlice] = useState(false);
  const [xSlice, setXSlice] = useState(0.5);
  const [showYSlice, setShowYSlice] = useState(false);
  const [ySlice, setYSlice] = useState(0.5);
  const [showZSlice, setShowZSlice] = useState(true);
  const [zSlice, setZSlice] = useState(0.4);

  const [showTangent, setShowTangent] = useState(true);
  const [point, setPoint] = useState<[number, number]>(SURFACE_PRESETS[0].defaultPoint);

  const selectPreset = (p: SurfacePreset) => {
    setPreset(p);
    setCustomExpr(p.expression);
    setIsCustom(false);
    setPoint(p.defaultPoint);
    const midZ = 0.5 * (p.zClamp[0] + p.zClamp[1]);
    setZSlice(Number(midZ.toFixed(2)));
    setXSlice(Number((0.5 * (p.xRange[0] + p.xRange[1])).toFixed(2)));
    setYSlice(Number((0.5 * (p.yRange[0] + p.yRange[1])).toFixed(2)));
  };

  const parsedCustom = useMemo(() => parseMathExpression(customExpr), [customExpr]);
  const activeFn: SurfaceFn = isCustom && parsedCustom.fn ? parsedCustom.fn : preset.fn;
  const xRange = preset.xRange;
  const yRange = preset.yRange;
  const zClamp = preset.zClamp;

  const grad = useMemo(() => numericalGradient(activeFn, point[0], point[1]), [activeFn, point]);

  // X = a trace points
  const xTracePoints = useMemo(() => {
    if (!showXSlice) return [];
    const pts: [number, number, number][] = [];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const y = yRange[0] + (i / steps) * (yRange[1] - yRange[0]);
      const z = activeFn(xSlice, y);
      if (Number.isFinite(z) && z >= zClamp[0] && z <= zClamp[1]) {
        pts.push([xSlice, y, z + 0.015]);
      }
    }
    return pts;
  }, [showXSlice, xSlice, yRange, zClamp, activeFn]);

  // Y = b trace points
  const yTracePoints = useMemo(() => {
    if (!showYSlice) return [];
    const pts: [number, number, number][] = [];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const x = xRange[0] + (i / steps) * (xRange[1] - xRange[0]);
      const z = activeFn(x, ySlice);
      if (Number.isFinite(z) && z >= zClamp[0] && z <= zClamp[1]) {
        pts.push([x, ySlice, z + 0.015]);
      }
    }
    return pts;
  }, [showYSlice, ySlice, xRange, zClamp, activeFn]);

  // Z = c 3D contour segments
  const zTraceSegments = useMemo(() => {
    if (!showZSlice) return [];
    return extractLevelSegments(activeFn, xRange, yRange, zSlice, 48);
  }, [showZSlice, zSlice, xRange, yRange, activeFn]);

  // Tangent plane mesh around (a, b, z0)
  const tangentGeom = useMemo(() => {
    const [a, b] = point;
    const z0 = grad.z;
    const r = 0.72;
    const corners: [number, number][] = [
      [-r, -r],
      [r, -r],
      [r, r],
      [-r, r],
    ];
    const verts: number[] = [];
    for (const [dx, dy] of corners) {
      const z = z0 + grad.fx * dx + grad.fy * dy;
      verts.push(a + dx, b + dy, z);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geom.setIndex([0, 1, 2, 0, 2, 3]);
    geom.computeVertexNormals();
    return geom;
  }, [point, grad]);

  const normalEnd = useMemo<[number, number, number]>(() => {
    const nx = -grad.fx;
    const ny = -grad.fy;
    const nz = 1;
    const len = Math.hypot(nx, ny, nz) || 1;
    const s = 1.05 / len;
    return [point[0] + nx * s, point[1] + ny * s, grad.z + nz * s];
  }, [point, grad]);

  const tangentLatex = useMemo(() => {
    const fmt = (n: number) => (n >= 0 ? `+ ${n.toFixed(2)}` : `- ${Math.abs(n).toFixed(2)}`);
    const a = point[0].toFixed(2);
    const b = point[1].toFixed(2);
    return `L(x,y) = ${grad.z.toFixed(2)} ${fmt(grad.fx)}(x - ${a}) ${fmt(grad.fy)}(y - ${b})`;
  }, [point, grad]);

  const gradLatex = `\\nabla f(${point[0].toFixed(2)}, ${point[1].toFixed(2)}) = \\langle ${grad.fx.toFixed(2)},\\, ${grad.fy.toFixed(2)} \\rangle`;

  return (
    <div className="relative w-full h-full">
      <SceneShell cameraPreset={cameraPreset} presetTick={presetTick} extent={3.2}>
        <SurfaceMesh
          fn={activeFn}
          xRange={xRange}
          yRange={yRange}
          zClamp={zClamp}
          opacity={0.86}
          onClickXY={(x, y) => {
            const cx = Math.max(xRange[0], Math.min(xRange[1], x));
            const cy = Math.max(yRange[0], Math.min(yRange[1], y));
            setPoint([Number(cx.toFixed(2)), Number(cy.toFixed(2))]);
          }}
        />

        {/* X = a Slicing Plane */}
        {showXSlice && (
          <group>
            <mesh position={[xSlice, 0.5 * (yRange[0] + yRange[1]), 0.5 * (zClamp[0] + zClamp[1])]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[zClamp[1] - zClamp[0], yRange[1] - yRange[0]]} />
              <meshStandardMaterial color="#DC2626" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {xTracePoints.length > 1 && (
              <Line points={xTracePoints} color="#DC2626" lineWidth={3.2} />
            )}
          </group>
        )}

        {/* Y = b Slicing Plane */}
        {showYSlice && (
          <group>
            <mesh position={[0.5 * (xRange[0] + xRange[1]), ySlice, 0.5 * (zClamp[0] + zClamp[1])]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[xRange[1] - xRange[0], zClamp[1] - zClamp[0]]} />
              <meshStandardMaterial color="#059669" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {yTracePoints.length > 1 && (
              <Line points={yTracePoints} color="#059669" lineWidth={3.2} />
            )}
          </group>
        )}

        {/* Z = c Slicing Plane & 3D Level Curve */}
        {showZSlice && (
          <group>
            <mesh position={[0.5 * (xRange[0] + xRange[1]), 0.5 * (yRange[0] + yRange[1]), zSlice]}>
              <planeGeometry args={[xRange[1] - xRange[0], yRange[1] - yRange[0]]} />
              <meshStandardMaterial color="#2563EB" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {zTraceSegments.map(([p0, p1], idx) => (
              <Line
                key={idx}
                points={[
                  [p0[0], p0[1], zSlice + 0.015],
                  [p1[0], p1[1], zSlice + 0.015],
                ]}
                color="#1D4ED8"
                lineWidth={3}
              />
            ))}
          </group>
        )}

        {/* Tangent Plane, Point & Normal Vector */}
        {showTangent && Number.isFinite(grad.z) && (
          <group>
            <mesh geometry={tangentGeom}>
              <meshStandardMaterial
                color="#F59E0B"
                transparent
                opacity={0.44}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[point[0], point[1], grad.z]}>
              <sphereGeometry args={[0.07, 18, 18]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
            {/* Projection drop line to xy-plane */}
            <Line
              points={[
                [point[0], point[1], 0],
                [point[0], point[1], grad.z],
              ]}
              color="#64748B"
              lineWidth={1.3}
              dashed
              dashSize={0.08}
              gapSize={0.06}
            />
            <mesh position={[point[0], point[1], 0]}>
              <sphereGeometry args={[0.055, 14, 14]} />
              <meshStandardMaterial color="#D97706" />
            </mesh>
            {/* Normal vector */}
            <Arrow3D
              start={[point[0], point[1], grad.z]}
              end={normalEnd}
              color="#D97706"
              radius={0.028}
              headLength={0.18}
              headRadius={0.07}
            />
          </group>
        )}
      </SceneShell>

      {/* Left Control Panel */}
      {!presentationMode && (
        <aside className="studio-panel studio-scroll absolute top-3 left-3 w-80 max-h-[calc(100%-150px)] overflow-y-auto rounded-2xl p-4 flex flex-col gap-3.5 z-10">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Weeks 1–3 Syllabus Preset
            </label>
            <select
              value={isCustom ? '__custom__' : preset.id}
              onChange={(e) => {
                const found = SURFACE_PRESETS.find((p) => p.id === e.target.value);
                if (found) selectPreset(found);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {SURFACE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.source}] {p.title}
                </option>
              ))}
              {isCustom && <option value="__custom__">Custom f(x, y)</option>}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              {preset.description}
            </p>
          </div>

          {/* Custom Expression Parser */}
          <div className="border-t border-slate-200/70 pt-3">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Custom Surface z = f(x, y)
            </label>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-xs font-mono text-slate-500">z =</span>
              <input
                type="text"
                value={customExpr}
                onChange={(e) => {
                  setCustomExpr(e.target.value);
                  setIsCustom(true);
                }}
                placeholder="e.g. sin(x*y) + 0.3*x^2"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>
            {isCustom && parsedCustom.error && (
              <p className="mt-1 text-[11px] text-red-600">{parsedCustom.error}</p>
            )}
          </div>

          {/* Live Slicing Planes */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Live Slicing Planes
            </span>

            {/* X = a */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-1.5 font-medium text-red-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showXSlice}
                    onChange={(e) => setShowXSlice(e.target.checked)}
                    className="accent-red-600"
                  />
                  Plane X = a
                </label>
                <span className="font-mono text-[11px] text-slate-600">{xSlice.toFixed(2)}</span>
              </div>
              {showXSlice && (
                <input
                  type="range"
                  className="studio-slider w-full"
                  min={xRange[0]}
                  max={xRange[1]}
                  step={0.05}
                  value={xSlice}
                  onChange={(e) => setXSlice(parseFloat(e.target.value))}
                />
              )}
            </div>

            {/* Y = b */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-1.5 font-medium text-emerald-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showYSlice}
                    onChange={(e) => setShowYSlice(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  Plane Y = b
                </label>
                <span className="font-mono text-[11px] text-slate-600">{ySlice.toFixed(2)}</span>
              </div>
              {showYSlice && (
                <input
                  type="range"
                  className="studio-slider w-full"
                  min={yRange[0]}
                  max={yRange[1]}
                  step={0.05}
                  value={ySlice}
                  onChange={(e) => setYSlice(parseFloat(e.target.value))}
                />
              )}
            </div>

            {/* Z = c */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-1.5 font-medium text-blue-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showZSlice}
                    onChange={(e) => setShowZSlice(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Level Plane Z = c
                </label>
                <span className="font-mono text-[11px] text-slate-600">{zSlice.toFixed(2)}</span>
              </div>
              {showZSlice && (
                <input
                  type="range"
                  className="studio-slider w-full"
                  min={zClamp[0]}
                  max={zClamp[1]}
                  step={0.05}
                  value={zSlice}
                  onChange={(e) => setZSlice(parseFloat(e.target.value))}
                />
              )}
            </div>
          </div>

          {/* Tangent Plane Inspector */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTangent}
                  onChange={(e) => setShowTangent(e.target.checked)}
                  className="accent-amber-600"
                />
                Tangent Plane & Normal
              </label>
            </div>
            {showTangent && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>a (x₀)</span>
                    <span>{point[0].toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider w-full"
                    min={xRange[0]}
                    max={xRange[1]}
                    step={0.05}
                    value={point[0]}
                    onChange={(e) => setPoint([parseFloat(e.target.value), point[1]])}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>b (y₀)</span>
                    <span>{point[1].toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider w-full"
                    min={yRange[0]}
                    max={yRange[1]}
                    step={0.05}
                    value={point[1]}
                    onChange={(e) => setPoint([point[0], parseFloat(e.target.value)])}
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Synced 2D Contour Map Inset (Bottom-Right) */}
      {!presentationMode && (
        <div className="absolute bottom-3 right-3 z-10">
          <ContourInset
            fn={activeFn}
            xRange={xRange}
            yRange={yRange}
            zClamp={zClamp}
            zSlice={zSlice}
            showZSlice={showZSlice}
            point={point}
            grad={grad}
            onSelectPoint={(x, y) => setPoint([x, y])}
          />
        </div>
      )}

      {/* Bottom-Left KaTeX Equation & Source Overlay */}
      <div className="studio-panel absolute bottom-3 left-3 rounded-xl px-4 py-2.5 max-w-xl z-10">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold tracking-wide">
            {isCustom ? 'Custom Surface' : preset.source}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {isCustom ? 'User Equation' : `${preset.week} · ${preset.category}`}
          </span>
        </div>
        <div className="text-sm text-slate-900">
          <MathTex tex={isCustom ? `f(x,y) = ${customExpr}` : preset.latex} />
        </div>
        {showTangent && Number.isFinite(grad.z) && (
          <div className="mt-1 pt-1 border-t border-slate-200/70 flex flex-col gap-0.5 text-xs text-slate-700">
            <MathTex tex={tangentLatex} />
            <MathTex tex={gradLatex} />
          </div>
        )}
      </div>
    </div>
  );
};
