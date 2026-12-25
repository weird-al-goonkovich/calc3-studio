import React, { useEffect, useMemo, useState } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { Pause, Play } from 'lucide-react';
import {
  DOUBLE_INTEGRAL_PRESETS,
  DoubleIntegralPreset,
} from '../data/syllabusPresets';
import { CameraPreset, SceneShell } from '../components/SceneShell';
import { MathTex } from '../components/MathTex';

interface DoubleIntegralsModeProps {
  cameraPreset: CameraPreset;
  presetTick: number;
  presentationMode: boolean;
}

export const DoubleIntegralsMode: React.FC<DoubleIntegralsModeProps> = ({
  cameraPreset,
  presetTick,
  presentationMode,
}) => {
  const [preset, setPreset] = useState<DoubleIntegralPreset>(
    DOUBLE_INTEGRAL_PRESETS[0]
  );
  const [order, setOrder] = useState<'dydx' | 'dxdy'>(
    DOUBLE_INTEGRAL_PRESETS[0].defaultOrder
  );
  const [sliceFrac, setSliceFrac] = useState<number>(0.55);
  const [playing, setPlaying] = useState<boolean>(false);

  const selectPreset = (p: DoubleIntegralPreset) => {
    setPreset(p);
    setOrder(p.defaultOrder);
    setSliceFrac(0.55);
    setPlaying(false);
  };

  // Smooth Play/Pause animation loop
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setSliceFrac((prev) => {
        const next = prev + dt * 0.28;
        return next > 1 ? 0.02 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Center the 3D scene nicely around the domain centroid
  const domainCenter = useMemo<[number, number, number]>(() => {
    const cx = 0.5 * (preset.xBounds[0] + preset.xBounds[1]);
    const cy = 0.5 * (preset.yBounds[0] + preset.yBounds[1]);
    return [cx, cy, 0.4];
  }, [preset]);

  // Build top surface mesh, base domain mesh, and signed-volume side walls
  const { topGeom, baseGeom, wallGeom, entryCurve, exitCurve } = useMemo(() => {
    const nu = 56;
    const nv = 40;
    const [x0, x1] = preset.xBounds;

    const topPos: number[] = [];
    const topCol: number[] = [];
    const basePos: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= nu; i++) {
      const x = x0 + (i / nu) * (x1 - x0);
      const [yLo, yHi] = preset.yGivenX(x);
      for (let j = 0; j <= nv; j++) {
        const y = yLo + (j / nv) * (yHi - yLo);
        const zRaw = preset.fn(x, y);
        const z = zRaw * preset.zDisplayScale;
        topPos.push(x, y, z);
        basePos.push(x, y, 0.008);
        // Signed volume color: Royal blue for z >= 0, coral-red for z < 0
        if (zRaw >= 0) {
          topCol.push(0.18, 0.45, 0.92);
        } else {
          topCol.push(0.95, 0.28, 0.38);
        }
      }
    }

    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j;
        const b = a + 1;
        const c = a + (nv + 1);
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const tGeom = new THREE.BufferGeometry();
    tGeom.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    tGeom.setAttribute('color', new THREE.Float32BufferAttribute(topCol, 3));
    tGeom.setIndex(indices);
    tGeom.computeVertexNormals();

    const bGeom = new THREE.BufferGeometry();
    bGeom.setAttribute('position', new THREE.Float32BufferAttribute(basePos, 3));
    bGeom.setIndex(indices);
    bGeom.computeVertexNormals();

    // Vertical boundary walls around perimeter of D
    const perim: [number, number][] = [];
    for (let i = 0; i <= nu; i++) {
      const x = x0 + (i / nu) * (x1 - x0);
      perim.push([x, preset.yGivenX(x)[0]]);
    }
    for (let i = nu; i >= 0; i--) {
      const x = x0 + (i / nu) * (x1 - x0);
      perim.push([x, preset.yGivenX(x)[1]]);
    }
    perim.push(perim[0]);

    const wPos: number[] = [];
    const wCol: number[] = [];
    const wIdx: number[] = [];
    for (let k = 0; k < perim.length; k++) {
      const [px, py] = perim[k];
      const zRaw = preset.fn(px, py);
      const z = zRaw * preset.zDisplayScale;
      const col: [number, number, number] =
        zRaw >= 0 ? [0.23, 0.51, 0.96] : [0.96, 0.32, 0.42];
      wPos.push(px, py, 0, px, py, z);
      wCol.push(...col, ...col);
      if (k < perim.length - 1) {
        const base = k * 2;
        wIdx.push(base, base + 2, base + 3, base, base + 3, base + 1);
      }
    }
    const wGeom = new THREE.BufferGeometry();
    wGeom.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
    wGeom.setAttribute('color', new THREE.Float32BufferAttribute(wCol, 3));
    wGeom.setIndex(wIdx);
    wGeom.computeVertexNormals();

    // Entry (lower bound) and Exit (upper bound) highlighted curves on xy-plane
    const entry: [number, number, number][] = [];
    const exit: [number, number, number][] = [];
    const samples = 64;
    if (order === 'dydx') {
      for (let i = 0; i <= samples; i++) {
        const x = x0 + (i / samples) * (x1 - x0);
        const [yLo, yHi] = preset.yGivenX(x);
        entry.push([x, yLo, 0.025]);
        exit.push([x, yHi, 0.025]);
      }
    } else {
      const [y0, y1] = preset.yBounds;
      for (let i = 0; i <= samples; i++) {
        const y = y0 + (i / samples) * (y1 - y0);
        const [xLo, xHi] = preset.xGivenY(y);
        entry.push([xLo, y, 0.025]);
        exit.push([xHi, y, 0.025]);
      }
    }

    return {
      topGeom: tGeom,
      baseGeom: bGeom,
      wallGeom: wGeom,
      entryCurve: entry,
      exitCurve: exit,
    };
  }, [preset, order]);

  // Active Fubini cross-sectional slice mesh + outline
  const { sliceGeom, sliceTopLine, sliceBaseLine, sliceCoord, sliceSpan, sliceArea } =
    useMemo(() => {
      const samples = 50;
      const pos: number[] = [];
      const col: number[] = [];
      const idx: number[] = [];
      const topLine: [number, number, number][] = [];
      const baseLine: [number, number, number][] = [];

      let coord = 0;
      let span: [number, number] = [0, 0];
      let area = 0;

      if (order === 'dydx') {
        const [x0, x1] = preset.xBounds;
        coord = x0 + sliceFrac * (x1 - x0);
        const [yLo, yHi] = preset.yGivenX(coord);
        span = [yLo, yHi];
        const dy = (yHi - yLo) / samples;
        for (let k = 0; k <= samples; k++) {
          const y = yLo + k * dy;
          const zRaw = preset.fn(coord, y);
          const z = zRaw * preset.zDisplayScale;
          if (k < samples) {
            const zNext = preset.fn(coord, y + dy);
            area += 0.5 * (zRaw + zNext) * dy;
          }
          const c: [number, number, number] =
            zRaw >= 0 ? [0.96, 0.62, 0.04] : [0.88, 0.11, 0.28];
          pos.push(coord, y, 0, coord, y, z);
          col.push(...c, ...c);
          topLine.push([coord, y, z + 0.02]);
          baseLine.push([coord, y, 0.03]);
          if (k < samples) {
            const b = k * 2;
            idx.push(b, b + 2, b + 3, b, b + 3, b + 1);
          }
        }
      } else {
        const [y0, y1] = preset.yBounds;
        coord = y0 + sliceFrac * (y1 - y0);
        const [xLo, xHi] = preset.xGivenY(coord);
        span = [xLo, xHi];
        const dx = (xHi - xLo) / samples;
        for (let k = 0; k <= samples; k++) {
          const x = xLo + k * dx;
          const zRaw = preset.fn(x, coord);
          const z = zRaw * preset.zDisplayScale;
          if (k < samples) {
            const zNext = preset.fn(x + dx, coord);
            area += 0.5 * (zRaw + zNext) * dx;
          }
          const c: [number, number, number] =
            zRaw >= 0 ? [0.96, 0.62, 0.04] : [0.88, 0.11, 0.28];
          pos.push(x, coord, 0, x, coord, z);
          col.push(...c, ...c);
          topLine.push([x, coord, z + 0.02]);
          baseLine.push([x, coord, 0.03]);
          if (k < samples) {
            const b = k * 2;
            idx.push(b, b + 2, b + 3, b, b + 3, b + 1);
          }
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();

      return {
        sliceGeom: g,
        sliceTopLine: topLine,
        sliceBaseLine: baseLine,
        sliceCoord: coord,
        sliceSpan: span,
        sliceArea: area,
      };
    }, [preset, order, sliceFrac]);

  const extent = Math.max(
    3.5,
    Math.abs(preset.xBounds[0]),
    Math.abs(preset.xBounds[1]),
    Math.abs(preset.yBounds[0]),
    Math.abs(preset.yBounds[1])
  ) + 0.8;

  return (
    <div className="relative w-full h-full">
      <SceneShell
        cameraPreset={cameraPreset}
        presetTick={presetTick}
        extent={extent}
        target={domainCenter}
      >
        {/* Base Domain D on xy-plane */}
        <mesh geometry={baseGeom}>
          <meshStandardMaterial
            color="#94A3B8"
            transparent
            opacity={0.28}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Translucent Vertical Signed-Volume Walls */}
        <mesh geometry={wallGeom}>
          <meshStandardMaterial
            vertexColors
            transparent
            opacity={0.24}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Top Surface z = f(x, y) over D */}
        <mesh geometry={topGeom}>
          <meshStandardMaterial
            vertexColors
            transparent
            opacity={0.62}
            side={THREE.DoubleSide}
            depthWrite={false}
            roughness={0.4}
          />
        </mesh>

        {/* Highlighted Entry (Emerald) & Exit (Amber) Bound Curves */}
        <Line points={entryCurve} color="#059669" lineWidth={3.2} />
        <Line points={exitCurve} color="#D97706" lineWidth={3.2} />

        {/* Active Fubini Cross-Sectional Slice */}
        <mesh geometry={sliceGeom}>
          <meshStandardMaterial
            vertexColors
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {sliceTopLine.length > 1 && (
          <Line points={sliceTopLine} color="#B45309" lineWidth={3.4} />
        )}
        {sliceBaseLine.length > 1 && (
          <Line points={sliceBaseLine} color="#0F172A" lineWidth={3.0} />
        )}
      </SceneShell>

      {/* Left Control Panel */}
      {!presentationMode && (
        <aside className="studio-panel studio-scroll absolute top-3 left-3 w-80 max-h-[calc(100%-160px)] overflow-y-auto rounded-2xl p-4 flex flex-col gap-3.5 z-10">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Week 5 Double Integral Preset
            </label>
            <select
              value={preset.id}
              onChange={(e) => {
                const found = DOUBLE_INTEGRAL_PRESETS.find((p) => p.id === e.target.value);
                if (found) selectPreset(found);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {DOUBLE_INTEGRAL_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.source}] {p.title}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              {preset.description}
            </p>
          </div>

          {/* Fubini Integration Order Toggle */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Fubini Slicing Order
            </span>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setOrder('dydx')}
                className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  order === 'dydx'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Type I (dy dx)
              </button>
              <button
                onClick={() => setOrder('dxdy')}
                className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  order === 'dxdy'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Type II (dx dy)
              </button>
            </div>
          </div>

          {/* Animated Slice Scrubber */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Slice at {order === 'dydx' ? 'x' : 'y'} = {sliceCoord.toFixed(2)}
              </span>
              <button
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 transition-colors"
              >
                {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {playing ? 'Pause' : 'Sweep'}
              </button>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={0.02}
              max={0.98}
              step={0.01}
              value={sliceFrac}
              onChange={(e) => {
                setPlaying(false);
                setSliceFrac(parseFloat(e.target.value));
              }}
            />

            {/* Entry / Exit Curve Legend */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 flex flex-col gap-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  Entry (Lower):
                </span>
                <MathTex
                  tex={order === 'dydx' ? preset.typeIEntryLatex : preset.typeIIEntryLatex}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-amber-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                  Exit (Upper):
                </span>
                <MathTex
                  tex={order === 'dydx' ? preset.typeIExitLatex : preset.typeIIExitLatex}
                />
              </div>
              <div className="pt-1 mt-0.5 border-t border-slate-200 flex items-center justify-between font-mono text-[10px] text-slate-600">
                <span>
                  Span: [{sliceSpan[0].toFixed(2)}, {sliceSpan[1].toFixed(2)}]
                </span>
                <span>Slice Area ≈ {sliceArea.toFixed(2)}</span>
              </div>
            </div>

            {/* Signed Volume Key */}
            <div className="flex items-center justify-between text-[10px] text-slate-500 px-0.5">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-blue-500" /> z &gt; 0 (+Vol)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-rose-500" /> z &lt; 0 (−Vol)
              </span>
            </div>
          </div>
        </aside>
      )}

      {/* Bottom-Left KaTeX Overlay */}
      <div className="studio-panel absolute bottom-3 left-3 rounded-xl px-4 py-2.5 max-w-2xl z-10">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
            {preset.source}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {preset.week} · {order === 'dydx' ? 'Type I (dy dx)' : 'Type II (dx dy)'}
          </span>
        </div>
        <div className="text-sm text-slate-900 overflow-x-auto">
          <MathTex
            tex={`${order === 'dydx' ? preset.typeILatex : preset.typeIILatex} = ${preset.exactValueLatex}`}
          />
        </div>
      </div>
    </div>
  );
};
