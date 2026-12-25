import React, { useMemo, useState } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  TRIPLE_SOLID_PRESETS,
  TripleSolidPreset,
} from '../data/syllabusPresets';
import { CameraPreset, SceneShell } from '../components/SceneShell';
import { Arrow3D } from '../components/Arrow3D';
import { MathTex } from '../components/MathTex';

interface TripleIntegralsModeProps {
  cameraPreset: CameraPreset;
  presetTick: number;
  presentationMode: boolean;
}

/** Parametric surface builder helper */
function buildParametricGeometry(
  uSteps: number,
  vSteps: number,
  uRange: [number, number],
  vRange: [number, number],
  evalPt: (u: number, v: number) => [number, number, number]
): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const [u0, u1] = uRange;
  const [v0, v1] = vRange;

  for (let i = 0; i <= uSteps; i++) {
    const u = u0 + (i / uSteps) * (u1 - u0);
    for (let j = 0; j <= vSteps; j++) {
      const v = v0 + (j / vSteps) * (v1 - v0);
      const [x, y, z] = evalPt(u, v);
      pos.push(x, y, z);
    }
  }
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * (vSteps + 1) + j;
      const b = a + 1;
      const c = a + (vSteps + 1);
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Build the 3D surface meshes + xy shadow geometry for each Week 7 solid preset */
function useSolidMeshes(presetId: string) {
  return useMemo(() => {
    const parts: { id: string; geometry: THREE.BufferGeometry }[] = [];
    let shadowGeom: THREE.BufferGeometry;
    let shadowOutline: [number, number, number][] = [];

    if (presetId === 'hw7-ex1a-half-paraboloid') {
      // Paraboloid cap z = 4 - r^2, r in [0, 2], theta in [-pi/2, pi/2]
      parts.push({
        id: 'cap',
        geometry: buildParametricGeometry(32, 48, [0, 2], [-Math.PI / 2, Math.PI / 2], (r, th) => [
          r * Math.cos(th),
          r * Math.sin(th),
          4 - r * r,
        ]),
      });
      // Cut plane x = 0: y in [-2, 2], z in [0, 4 - y^2]
      parts.push({
        id: 'wall',
        geometry: buildParametricGeometry(32, 16, [-2, 2], [0, 1], (y, s) => [
          0,
          y,
          s * (4 - y * y),
        ]),
      });
      // Base half-disk z = 0
      const base = buildParametricGeometry(20, 48, [0, 2], [-Math.PI / 2, Math.PI / 2], (r, th) => [
        r * Math.cos(th),
        r * Math.sin(th),
        0.01,
      ]);
      parts.push({ id: 'base', geometry: base });
      shadowGeom = base;
      for (let i = 0; i <= 48; i++) {
        const th = -Math.PI / 2 + (i / 48) * Math.PI;
        shadowOutline.push([2 * Math.cos(th), 2 * Math.sin(th), 0.02]);
      }
      shadowOutline.push([0, -2, 0.02]);
    } else if (presetId === 'hw7-ex2a-icecream') {
      const R = Math.SQRT2;
      // Sphere cap rho = sqrt(2), phi in [0, pi/4], theta in [0, pi/2]
      parts.push({
        id: 'sphere',
        geometry: buildParametricGeometry(24, 32, [0, Math.PI / 4], [0, Math.PI / 2], (phi, th) => [
          R * Math.sin(phi) * Math.cos(th),
          R * Math.sin(phi) * Math.sin(th),
          R * Math.cos(phi),
        ]),
      });
      // Cone phi = pi/4, rho in [0, sqrt(2)], theta in [0, pi/2]
      parts.push({
        id: 'cone',
        geometry: buildParametricGeometry(20, 32, [0, R], [0, Math.PI / 2], (rho, th) => [
          rho * Math.SQRT1_2 * Math.cos(th),
          rho * Math.SQRT1_2 * Math.sin(th),
          rho * Math.SQRT1_2,
        ]),
      });
      shadowGeom = buildParametricGeometry(16, 32, [0, 1], [0, Math.PI / 2], (r, th) => [
        r * Math.cos(th),
        r * Math.sin(th),
        0.015,
      ]);
      shadowOutline.push([0, 0, 0.02]);
      for (let i = 0; i <= 32; i++) {
        const th = (i / 32) * (Math.PI / 2);
        shadowOutline.push([Math.cos(th), Math.sin(th), 0.02]);
      }
      shadowOutline.push([0, 0, 0.02]);
    } else if (presetId === 'hw7-ex3c-donut') {
      // Munchlax's Horn Torus: rho = 2 sin(phi), phi in [0, pi], theta in [0, 2pi]
      parts.push({
        id: 'torus',
        geometry: buildParametricGeometry(48, 64, [0, Math.PI], [0, Math.PI * 2], (phi, th) => {
          const rho = 2 * Math.sin(phi);
          return [
            rho * Math.sin(phi) * Math.cos(th),
            rho * Math.sin(phi) * Math.sin(th),
            rho * Math.cos(phi),
          ];
        }),
      });
      shadowGeom = buildParametricGeometry(16, 64, [0, 2], [0, Math.PI * 2], (r, th) => [
        r * Math.cos(th),
        r * Math.sin(th),
        0.015,
      ]);
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        shadowOutline.push([2 * Math.cos(th), 2 * Math.sin(th), 0.02]);
      }
    } else if (presetId === 'hw7-ex2b-cone-plane') {
      // Top disk z = 1, r in [0, 1]
      parts.push({
        id: 'plane',
        geometry: buildParametricGeometry(16, 48, [0, 1], [0, Math.PI * 2], (r, th) => [
          r * Math.cos(th),
          r * Math.sin(th),
          1,
        ]),
      });
      // Cone z = r, r in [0, 1]
      parts.push({
        id: 'cone',
        geometry: buildParametricGeometry(20, 48, [0, 1], [0, Math.PI * 2], (r, th) => [
          r * Math.cos(th),
          r * Math.sin(th),
          r,
        ]),
      });
      shadowGeom = buildParametricGeometry(16, 48, [0, 1], [0, Math.PI * 2], (r, th) => [
        r * Math.cos(th),
        r * Math.sin(th),
        0.015,
      ]);
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        shadowOutline.push([Math.cos(th), Math.sin(th), 0.02]);
      }
    } else if (presetId === 'hw7-ex2c-ellipsoid') {
      // First octant ellipsoid: x = 4 sin phi cos th, y = 2 sin phi sin th, z = (4/3) cos phi
      parts.push({
        id: 'ellipsoid',
        geometry: buildParametricGeometry(28, 28, [0, Math.PI / 2], [0, Math.PI / 2], (phi, th) => [
          4 * Math.sin(phi) * Math.cos(th),
          2 * Math.sin(phi) * Math.sin(th),
          (4 / 3) * Math.cos(phi),
        ]),
      });
      // Coordinate plane walls (xy quarter ellipse)
      parts.push({
        id: 'planes',
        geometry: buildParametricGeometry(16, 28, [0, 1], [0, Math.PI / 2], (r, th) => [
          4 * r * Math.cos(th),
          2 * r * Math.sin(th),
          0.01,
        ]),
      });
      shadowGeom = buildParametricGeometry(16, 28, [0, 1], [0, Math.PI / 2], (r, th) => [
        4 * r * Math.cos(th),
        2 * r * Math.sin(th),
        0.015,
      ]);
      shadowOutline.push([0, 0, 0.02]);
      for (let i = 0; i <= 32; i++) {
        const th = (i / 32) * (Math.PI / 2);
        shadowOutline.push([4 * Math.cos(th), 2 * Math.sin(th), 0.02]);
      }
      shadowOutline.push([0, 0, 0.02]);
    } else if (presetId === 'ws1-ex4c-bamboo') {
      // Bamboo solid: cylinder x^2 + y^2 = 1, theta in [0, pi], z in [0, sin(theta)]
      parts.push({
        id: 'cyl',
        geometry: buildParametricGeometry(48, 16, [0, Math.PI], [0, 1], (th, s) => [
          Math.cos(th),
          Math.sin(th),
          s * Math.sin(th),
        ]),
      });
      // Slanted top plane z = y over half-disk
      parts.push({
        id: 'plane',
        geometry: buildParametricGeometry(20, 48, [0, 1], [0, Math.PI], (r, th) => [
          r * Math.cos(th),
          r * Math.sin(th),
          r * Math.sin(th),
        ]),
      });
      shadowGeom = buildParametricGeometry(16, 48, [0, 1], [0, Math.PI], (r, th) => [
        r * Math.cos(th),
        r * Math.sin(th),
        0.015,
      ]);
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI;
        shadowOutline.push([Math.cos(th), Math.sin(th), 0.02]);
      }
      shadowOutline.push([1, 0, 0.02]);
    } else {
      // The Devil's Box: Octahedron |x| + |y| + |z| <= 1
      const g = new THREE.OctahedronGeometry(1, 0);
      // OctahedronGeometry(1,0) already has vertices at (±1,0,0), (0,±1,0), (0,0,±1)!
      parts.push({ id: 'oct', geometry: g });
      const sPos = new Float32Array([
        1, 0, 0.015,
        0, 1, 0.015,
        -1, 0, 0.015,
        0, -1, 0.015,
      ]);
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      sg.setIndex([0, 1, 2, 0, 2, 3]);
      sg.computeVertexNormals();
      shadowGeom = sg;
      shadowOutline = [
        [1, 0, 0.02],
        [0, 1, 0.02],
        [-1, 0, 0.02],
        [0, -1, 0.02],
        [1, 0, 0.02],
      ];
    }

    return { parts, shadowGeom, shadowOutline };
  }, [presetId]);
}

export const TripleIntegralsMode: React.FC<TripleIntegralsModeProps> = ({
  cameraPreset,
  presetTick,
  presentationMode,
}) => {
  const [preset, setPreset] = useState<TripleSolidPreset>(TRIPLE_SOLID_PRESETS[0]);
  const [opacities, setOpacities] = useState<Record<string, number>>(() =>
    Object.fromEntries(TRIPLE_SOLID_PRESETS[0].surfaces.map((s) => [s.id, s.defaultOpacity]))
  );
  const [cutawayEnabled, setCutawayEnabled] = useState(false);
  const [cutawayY, setCutawayY] = useState(0.2);

  const [showShadow, setShowShadow] = useState(true);
  const [showRay, setShowRay] = useState(true);
  const [p1, setP1] = useState(TRIPLE_SOLID_PRESETS[0].rayDefaults.p1);
  const [p2, setP2] = useState(TRIPLE_SOLID_PRESETS[0].rayDefaults.p2);

  const selectPreset = (p: TripleSolidPreset) => {
    setPreset(p);
    setOpacities(Object.fromEntries(p.surfaces.map((s) => [s.id, s.defaultOpacity])));
    setP1(p.rayDefaults.p1);
    setP2(p.rayDefaults.p2);
  };

  const { parts, shadowGeom, shadowOutline } = useSolidMeshes(preset.id);

  // Clipping plane: keeps y >= cutawayY (cuts away front y < cutawayY so user sees inside)
  const clipPlanes = useMemo(() => {
    if (!cutawayEnabled) return [];
    return [new THREE.Plane(new THREE.Vector3(0, 1, 0), -cutawayY)];
  }, [cutawayEnabled, cutawayY]);

  const ray = useMemo(() => preset.computeRay(p1, p2), [preset, p1, p2]);

  // Spherical θ and φ helper arcs when coordSystem === 'spherical'
  const { thetaArc, phiArc } = useMemo(() => {
    if (preset.coordSystem !== 'spherical') return { thetaArc: [], phiArc: [] };
    const th = p1;
    const ph = p2;
    const rArc = 0.65;
    const tPts: [number, number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * th;
      tPts.push([rArc * Math.cos(a), rArc * Math.sin(a), 0.025]);
    }
    const pPts: [number, number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * ph;
      pPts.push([
        rArc * Math.sin(a) * Math.cos(th),
        rArc * Math.sin(a) * Math.sin(th),
        rArc * Math.cos(a),
      ]);
    }
    return { thetaArc: tPts, phiArc: pPts };
  }, [preset.coordSystem, p1, p2]);

  const extent = preset.id === 'hw7-ex2c-ellipsoid' || preset.id === 'hw7-ex1a-half-paraboloid' ? 4.4 : 2.6;

  return (
    <div className="relative w-full h-full">
      <SceneShell cameraPreset={cameraPreset} presetTick={presetTick} extent={extent}>
        {/* Solid Constituent Surfaces */}
        {parts.map((part) => {
          const meta = preset.surfaces.find((s) => s.id === part.id);
          const op = opacities[part.id] ?? meta?.defaultOpacity ?? 0.55;
          return (
            <mesh key={part.id} geometry={part.geometry}>
              <meshStandardMaterial
                color={meta?.color ?? '#2563EB'}
                transparent
                opacity={op}
                side={THREE.DoubleSide}
                depthWrite={false}
                roughness={0.35}
                clippingPlanes={clipPlanes}
              />
            </mesh>
          );
        })}

        {/* Cutaway Plane Visual Indicator */}
        {cutawayEnabled && (
          <mesh position={[0, cutawayY, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[extent * 1.4, extent * 1.1]} />
            <meshStandardMaterial
              color="#64748B"
              transparent
              opacity={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Projected 2D Shadow onto xy-plane (z = 0) */}
        {showShadow && (
          <group>
            <mesh geometry={shadowGeom}>
              <meshStandardMaterial
                color="#10B981"
                transparent
                opacity={0.28}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {shadowOutline.length > 1 && (
              <Line points={shadowOutline} color="#059669" lineWidth={2.6} />
            )}
          </group>
        )}

        {/* Bounds Piercing Ray */}
        {showRay && (
          <group>
            <Arrow3D
              start={ray.entry}
              end={ray.exit}
              color="#0F172A"
              radius={0.032}
              headLength={0.2}
              headRadius={0.08}
            />
            {/* Entry Point (Emerald) */}
            <mesh position={ray.entry}>
              <sphereGeometry args={[0.08, 18, 18]} />
              <meshStandardMaterial color="#059669" />
            </mesh>
            {/* Exit Point (Amber) */}
            <mesh position={ray.exit}>
              <sphereGeometry args={[0.085, 18, 18]} />
              <meshStandardMaterial color="#D97706" />
            </mesh>

            {/* Spherical θ and φ angle arcs */}
            {preset.coordSystem === 'spherical' && (
              <>
                {thetaArc.length > 1 && (
                  <Line points={thetaArc} color="#DC2626" lineWidth={2.8} />
                )}
                {phiArc.length > 1 && (
                  <Line points={phiArc} color="#2563EB" lineWidth={2.8} />
                )}
                {/* Projection of spherical ray onto xy-plane */}
                <Line
                  points={[
                    [0, 0, 0.02],
                    [ray.exit[0], ray.exit[1], 0.02],
                    ray.exit,
                  ]}
                  color="#64748B"
                  lineWidth={1.4}
                  dashed
                  dashSize={0.08}
                  gapSize={0.05}
                />
              </>
            )}
          </group>
        )}
      </SceneShell>

      {/* Left Control Panel */}
      {!presentationMode && (
        <aside className="studio-panel studio-scroll absolute top-3 left-3 w-80 max-h-[calc(100%-160px)] overflow-y-auto rounded-2xl p-4 flex flex-col gap-3.5 z-10">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Week 7 Triple Integral Solid
            </label>
            <select
              value={preset.id}
              onChange={(e) => {
                const found = TRIPLE_SOLID_PRESETS.find((p) => p.id === e.target.value);
                if (found) selectPreset(found);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {TRIPLE_SOLID_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.source}] {p.title}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              {preset.description}
            </p>
          </div>

          {/* Independent Surface Opacity Sliders */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Bounding Surfaces Opacity
            </span>
            {preset.surfaces.map((s) => (
              <div key={s.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    {s.name}
                  </span>
                  <span className="font-mono text-slate-500">
                    {Math.round((opacities[s.id] ?? s.defaultOpacity) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="studio-slider w-full"
                  min={0}
                  max={0.95}
                  step={0.05}
                  value={opacities[s.id] ?? s.defaultOpacity}
                  onChange={(e) =>
                    setOpacities((prev) => ({
                      ...prev,
                      [s.id]: parseFloat(e.target.value),
                    }))
                  }
                />
              </div>
            ))}
          </div>

          {/* 3D Cutaway Clipping Plane */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cutawayEnabled}
                  onChange={(e) => setCutawayEnabled(e.target.checked)}
                  className="accent-slate-900"
                />
                3D Cutaway / Clipping Plane
              </label>
              {cutawayEnabled && (
                <span className="font-mono text-[11px] text-slate-500">
                  y ≥ {cutawayY.toFixed(2)}
                </span>
              )}
            </div>
            {cutawayEnabled && (
              <input
                type="range"
                className="studio-slider w-full"
                min={-2.2}
                max={2.2}
                step={0.05}
                value={cutawayY}
                onChange={(e) => setCutawayY(parseFloat(e.target.value))}
              />
            )}
          </div>

          {/* Shadow & Bounds Ray-Piercing Tool */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Shadow & Ray-Piercing Tool
            </span>
            <label className="flex items-center gap-2 text-xs font-medium text-emerald-800 cursor-pointer">
              <input
                type="checkbox"
                checked={showShadow}
                onChange={(e) => setShowShadow(e.target.checked)}
                className="accent-emerald-600"
              />
              Project Shadow onto xy-plane (z = 0)
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={showRay}
                onChange={(e) => setShowRay(e.target.checked)}
                className="accent-slate-900"
              />
              Bounds Ray ({preset.coordSystem === 'spherical' ? 'Radial ρ' : 'Vertical z'})
            </label>

            {showRay && (
              <div className="flex flex-col gap-2 pl-1">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>{preset.rayDefaults.p1Label}</span>
                    <span className="font-mono">{p1.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider w-full"
                    min={preset.rayDefaults.p1Range[0]}
                    max={preset.rayDefaults.p1Range[1]}
                    step={0.02}
                    value={p1}
                    onChange={(e) => setP1(parseFloat(e.target.value))}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>{preset.rayDefaults.p2Label}</span>
                    <span className="font-mono">{p2.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider w-full"
                    min={preset.rayDefaults.p2Range[0]}
                    max={preset.rayDefaults.p2Range[1]}
                    step={0.02}
                    value={p2}
                    onChange={(e) => setP2(parseFloat(e.target.value))}
                  />
                </div>

                {/* Entry & Exit surface readout */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex flex-col gap-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      Entry
                    </span>
                    <span className="font-mono text-slate-700">{ray.entryValLabel}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 pl-4">
                    {preset.entrySurfaceLabel}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="flex items-center gap-1.5 font-semibold text-amber-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                      Exit
                    </span>
                    <span className="font-mono text-slate-700">{ray.exitValLabel}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 pl-4">
                    {preset.exitSurfaceLabel}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Bottom-Left KaTeX Overlay */}
      <div className="studio-panel absolute bottom-3 left-3 rounded-xl px-4 py-2.5 max-w-2xl z-10">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
            {preset.source}
          </span>
          <span className="text-[11px] font-medium text-slate-500 capitalize">
            {preset.week} · {preset.coordSystem} Coordinates
          </span>
        </div>
        <div className="text-sm text-slate-900 overflow-x-auto">
          <MathTex tex={preset.integralLatex} />
        </div>
      </div>
    </div>
  );
};
