import React, { useMemo, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { LAGRANGE_PRESETS, LagrangePreset } from '../data/syllabusPresets';
import { numericalGradient } from '../utils/mathParser';
import { CameraPreset, SceneShell } from '../components/SceneShell';
import { SurfaceMesh } from '../components/SurfaceMesh';
import { Arrow3D } from '../components/Arrow3D';
import { MathTex } from '../components/MathTex';

interface OptimizationModeProps {
  cameraPreset: CameraPreset;
  presetTick: number;
  presentationMode: boolean;
}

export const OptimizationMode: React.FC<OptimizationModeProps> = ({
  cameraPreset,
  presetTick,
  presentationMode,
}) => {
  const [preset, setPreset] = useState<LagrangePreset>(LAGRANGE_PRESETS[0]);
  const [tVal, setTVal] = useState<number>(LAGRANGE_PRESETS[0].defaultT);
  const [surfaceOpacity, setSurfaceOpacity] = useState<number>(0.68);

  const selectPreset = (p: LagrangePreset) => {
    setPreset(p);
    setTVal(p.defaultT);
  };

  // Sample constraint curve on xy-plane and lifted onto surface
  const { xyCurve, liftedCurve, curtainGeom } = useMemo(() => {
    const steps = 120;
    const [t0, t1] = preset.tRange;
    const xy: [number, number, number][] = [];
    const lifted: [number, number, number][] = [];
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= steps; i++) {
      const t = t0 + (i / steps) * (t1 - t0);
      const [x, y] = preset.curve(t);
      const z = preset.fn(x, y) * preset.zScale;
      xy.push([x, y, 0.015]);
      lifted.push([x, y, z + 0.025]);

      positions.push(x, y, 0);
      positions.push(x, y, z);
      if (i < steps) {
        const base = i * 2;
        indices.push(base, base + 2, base + 3);
        indices.push(base, base + 3, base + 1);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return { xyCurve: xy, liftedCurve: lifted, curtainGeom: geom };
  }, [preset]);

  // Active point & gradients ∇f, ∇g
  const active = useMemo(() => {
    const [x, y] = preset.curve(tVal);
    const zRaw = preset.fn(x, y);
    const zVis = zRaw * preset.zScale;
    const gf = numericalGradient(preset.fn, x, y);
    const gg = numericalGradient(preset.gFn, x, y);

    const fNorm = Math.hypot(gf.fx, gf.fy);
    const gNorm = Math.hypot(gg.fx, gg.fy);
    const dot = gf.fx * gg.fx + gf.fy * gg.fy;
    const cosAngle = fNorm > 1e-5 && gNorm > 1e-5 ? dot / (fNorm * gNorm) : 0;
    const alignment = Math.abs(cosAngle);
    const lambda = gNorm > 1e-5 ? dot / (gNorm * gNorm) : 0;

    // Normalize arrow display length nicely
    const fScale = fNorm > 1e-4 ? Math.min(1.4, Math.max(0.55, fNorm * 0.35)) / fNorm : 0;
    const gScale = gNorm > 1e-4 ? Math.min(1.4, Math.max(0.55, gNorm * 0.35)) / gNorm : 0;

    return {
      x,
      y,
      zRaw,
      zVis,
      gf,
      gg,
      alignment,
      lambda,
      fEnd: [x + gf.fx * fScale, y + gf.fy * fScale, 0.03] as [number, number, number],
      gEnd: [x + gg.fx * gScale, y + gg.fy * gScale, 0.03] as [number, number, number],
    };
  }, [preset, tVal]);

  const isAligned = active.alignment > 0.985;

  return (
    <div className="relative w-full h-full">
      <SceneShell cameraPreset={cameraPreset} presetTick={presetTick} extent={3.2}>
        <SurfaceMesh
          fn={preset.fn}
          xRange={preset.xRange}
          yRange={preset.yRange}
          zScale={preset.zScale}
          zClamp={[-12, 12]}
          opacity={surfaceOpacity}
        />

        {/* Constraint curtain */}
        <mesh geometry={curtainGeom}>
          <meshStandardMaterial
            color="#F59E0B"
            transparent
            opacity={0.18}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* 2D Constraint Curve g(x, y) = k on xy-plane */}
        <Line points={xyCurve} color="#0F172A" lineWidth={2.5} />

        {/* Lifted 3D Ribbon on surface */}
        <Line points={liftedCurve} color="#D97706" lineWidth={4.0} />

        {/* Active Point on xy-plane and lifted on surface */}
        <Line
          points={[
            [active.x, active.y, 0],
            [active.x, active.y, active.zVis],
          ]}
          color="#0F172A"
          lineWidth={1.6}
          dashed
          dashSize={0.08}
          gapSize={0.05}
        />
        <mesh position={[active.x, active.y, active.zVis]}>
          <sphereGeometry args={[0.09, 20, 20]} />
          <meshStandardMaterial color={isAligned ? '#059669' : '#D97706'} />
        </mesh>
        <mesh position={[active.x, active.y, 0.02]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>

        {/* ∇f (Royal Blue) and ∇g (Crimson) arrows in xy-plane */}
        <Arrow3D
          start={[active.x, active.y, 0.03]}
          end={active.fEnd}
          color="#2563EB"
          radius={0.032}
        />
        <Html position={[active.fEnd[0], active.fEnd[1], 0.2]} center>
          <span className="px-1 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold shadow-sm pointer-events-none select-none">
            ∇f
          </span>
        </Html>

        <Arrow3D
          start={[active.x, active.y, 0.03]}
          end={active.gEnd}
          color="#DC2626"
          radius={0.032}
        />
        <Html position={[active.gEnd[0], active.gEnd[1], 0.2]} center>
          <span className="px-1 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold shadow-sm pointer-events-none select-none">
            ∇g
          </span>
        </Html>

        {/* Extrema markers */}
        {preset.extremaT.map((ex, i) => {
          const [exX, exY] = preset.curve(ex.t);
          const exZ = preset.fn(exX, exY) * preset.zScale;
          return (
            <mesh key={i} position={[exX, exY, exZ]}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshStandardMaterial
                color={ex.type === 'max' ? '#2563EB' : '#E11D48'}
              />
            </mesh>
          );
        })}
      </SceneShell>

      {/* Left Control Panel */}
      {!presentationMode && (
        <aside className="studio-panel studio-scroll absolute top-3 left-3 w-80 max-h-[calc(100%-150px)] overflow-y-auto rounded-2xl p-4 flex flex-col gap-3.5 z-10">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Week 4 Optimization Preset
            </label>
            <select
              value={preset.id}
              onChange={(e) => {
                const found = LAGRANGE_PRESETS.find((p) => p.id === e.target.value);
                if (found) selectPreset(found);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {LAGRANGE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.source}] {p.title}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              {preset.description}
            </p>
          </div>

          {/* Constraint Slider */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Slide Along g(x, y) = k</span>
              <span className="font-mono text-[11px] text-slate-600">t = {tVal.toFixed(2)}</span>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={preset.tRange[0]}
              max={preset.tRange[1]}
              step={0.01}
              value={tVal}
              onChange={(e) => setTVal(parseFloat(e.target.value))}
            />
            {/* Quick-jump to extrema */}
            <div className="flex flex-wrap gap-1.5 mt-1">
              {preset.extremaT.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setTVal(ex.t)}
                  className="px-2 py-1 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  Jump: {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gradient Alignment Readout */}
          <div
            className={`rounded-xl p-3 border transition-colors ${
              isAligned
                ? 'bg-emerald-50/90 border-emerald-300'
                : 'bg-slate-50/90 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className={isAligned ? 'text-emerald-800' : 'text-slate-700'}>
                Lagrange Alignment |cos θ|
              </span>
              <span
                className={`font-mono ${
                  isAligned ? 'text-emerald-700 font-bold' : 'text-slate-600'
                }`}
              >
                {(active.alignment * 100).toFixed(1)}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  isAligned ? 'bg-emerald-500' : 'bg-blue-500'
                }`}
                style={{ width: `${Math.min(100, active.alignment * 100)}%` }}
              />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1 text-[10px] font-mono text-slate-600">
              <span>Point: ({active.x.toFixed(2)}, {active.y.toFixed(2)})</span>
              <span>f(x,y) = {active.zRaw.toFixed(2)}</span>
              <span className="text-blue-700">
                ∇f = ⟨{active.gf.fx.toFixed(2)}, {active.gf.fy.toFixed(2)}⟩
              </span>
              <span className="text-red-700">
                ∇g = ⟨{active.gg.fx.toFixed(2)}, {active.gg.fy.toFixed(2)}⟩
              </span>
            </div>
            {isAligned && (
              <div className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                ✓ Parallel! ∇f = λ∇g with λ ≈ {active.lambda.toFixed(2)}
              </div>
            )}
          </div>

          {/* Surface Opacity */}
          <div className="border-t border-slate-200/70 pt-2.5 flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-slate-600">
              <span>Surface Opacity</span>
              <span className="font-mono">{Math.round(surfaceOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={0.15}
              max={0.95}
              step={0.05}
              value={surfaceOpacity}
              onChange={(e) => setSurfaceOpacity(parseFloat(e.target.value))}
            />
          </div>
        </aside>
      )}

      {/* Bottom-Left KaTeX Overlay */}
      <div className="studio-panel absolute bottom-3 left-3 rounded-xl px-4 py-2.5 max-w-xl z-10">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
            {preset.source}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {preset.week} · Lagrange Multipliers
          </span>
        </div>
        <div className="flex flex-col gap-0.5 text-sm text-slate-900">
          <MathTex tex={`\\text{Optimize } ${preset.fLatex} \\quad\\text{subject to } ${preset.gLatex}`} />
          <div className="text-xs text-slate-700">
            <MathTex tex={`\\nabla f = \\lambda \\nabla g \\quad\\text{(at } t=${tVal.toFixed(2)},\\; f=${active.zRaw.toFixed(2)}\\text{)}`} />
          </div>
        </div>
      </div>
    </div>
  );
};
