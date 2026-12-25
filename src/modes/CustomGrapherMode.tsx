import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Eye, EyeOff, Grid3X3, Plus, Trash2 } from 'lucide-react';
import { CameraPreset, SceneShell } from '../components/SceneShell';
import { MathTex } from '../components/MathTex';
import {
  ProjectionGraph2D,
  ProjectionPlane,
} from '../components/ProjectionGraph2D';
import {
  compileRestrictions,
  compileSurfaceEquation,
  CompiledSurface,
} from '../utils/customMath';
import {
  buildExplicitGeometry,
  buildImplicitGeometry,
  computeIntersectionCurve,
  DomainBounds,
  Segment3D,
} from '../utils/surfaceSolvers';

interface CustomGrapherModeProps {
  cameraPreset: CameraPreset;
  presetTick: number;
  presentationMode: boolean;
}

interface SurfaceEntry {
  id: string;
  label: string;
  equation: string;
  color: string;
  opacity: number;
  wireframe: boolean;
  visible: boolean;
}

interface QuickExample {
  name: string;
  surfaces: { equation: string; color: string; opacity: number }[];
  bounds: DomainBounds;
  restrictions: string;
}

const DEFAULT_COLORS = ['#2563EB', '#F59E0B', '#059669', '#7C3AED', '#0EA5E9', '#EC4899'];

const QUICK_EXAMPLES: QuickExample[] = [
  {
    name: 'Paraboloid ∩ Plane',
    surfaces: [
      { equation: 'z = x^2 + y^2', color: '#2563EB', opacity: 0.62 },
      { equation: 'z = 2 - x', color: '#F59E0B', opacity: 0.56 },
    ],
    bounds: { xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5, zMin: -1, zMax: 4.5 },
    restrictions: 'x >= 0',
  },
  {
    name: 'Sphere ∩ Shifted Cylinder',
    surfaces: [
      { equation: 'x^2 + y^2 + z^2 = 4', color: '#2563EB', opacity: 0.48 },
      { equation: 'x^2 + y^2 = 2*x', color: '#059669', opacity: 0.56 },
    ],
    bounds: { xMin: -2.4, xMax: 2.4, yMin: -2.4, yMax: 2.4, zMin: -2.4, zMax: 2.4 },
    restrictions: 'z >= 0',
  },
  {
    name: 'Cone ∩ Paraboloid',
    surfaces: [
      { equation: 'z = sqrt(x^2 + y^2)', color: '#7C3AED', opacity: 0.58 },
      { equation: 'z = 2 - x^2 - y^2', color: '#F59E0B', opacity: 0.58 },
    ],
    bounds: { xMin: -2, xMax: 2, yMin: -2, yMax: 2, zMin: 0, zMax: 2.5 },
    restrictions: 'x^2 + y^2 <= 2.25',
  },
];

/** Renders a compiled custom surface mesh */
const CustomSurfaceObject: React.FC<{
  compiled: CompiledSurface;
  bounds: DomainBounds;
  restriction: (x: number, y: number, z: number) => boolean;
  color: string;
  opacity: number;
  wireframe: boolean;
}> = ({ compiled, bounds, restriction, color, opacity, wireframe }) => {
  const geometry = useMemo(() => {
    if (!compiled.ok) return null;
    if (compiled.kind === 'explicit') {
      return buildExplicitGeometry(compiled.evalExplicit, bounds, restriction, 68);
    }
    return buildImplicitGeometry(compiled.evalImplicit, bounds, restriction, 28);
  }, [compiled, bounds, restriction]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        transparent={opacity < 0.99}
        opacity={opacity}
        wireframe={wireframe}
        side={THREE.DoubleSide}
        depthWrite={opacity > 0.8}
        roughness={0.38}
        metalness={0.04}
      />
    </mesh>
  );
};

/** Renders 3D intersection segments + optional dashed drop lines onto a coordinate plane */
const IntersectionLines3D: React.FC<{
  segments: Segment3D[];
  color: string;
  dropPlane: ProjectionPlane | 'none';
}> = ({ segments, color, dropPlane }) => {
  const { curveGeom, projGeom, dropGeom } = useMemo(() => {
    const cPos: number[] = [];
    const pPos: number[] = [];
    const dPos: number[] = [];

    const projectTo3D = (p: [number, number, number]): [number, number, number] => {
      if (dropPlane === 'xy') return [p[0], p[1], 0.015];
      if (dropPlane === 'xz') return [p[0], 0.015, p[2]];
      return [0.015, p[1], p[2]];
    };

    const dropEvery = Math.max(1, Math.floor(segments.length / 26));

    for (let i = 0; i < segments.length; i++) {
      const [a, b] = segments[i];
      cPos.push(a[0], a[1], a[2], b[0], b[1], b[2]);

      if (dropPlane !== 'none') {
        const pa = projectTo3D(a);
        const pb = projectTo3D(b);
        pPos.push(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]);

        if (i % dropEvery === 0) {
          dPos.push(a[0], a[1], a[2], pa[0], pa[1], pa[2]);
        }
      }
    }

    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));

    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));

    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));

    return { curveGeom: cg, projGeom: pg, dropGeom: dg };
  }, [segments, dropPlane]);

  if (segments.length === 0) return null;

  return (
    <group>
      {/* Bold 3D intersection curve */}
      <lineSegments geometry={curveGeom}>
        <lineBasicMaterial color={color} linewidth={3} />
      </lineSegments>

      {/* Optional projected curve + drop lines inside 3D viewport */}
      {dropPlane !== 'none' && (
        <>
          <lineSegments geometry={projGeom}>
            <lineBasicMaterial color={color} transparent opacity={0.75} />
          </lineSegments>
          <lineSegments geometry={dropGeom}>
            <lineBasicMaterial color="#64748B" transparent opacity={0.5} />
          </lineSegments>
        </>
      )}
    </group>
  );
};

export const CustomGrapherMode: React.FC<CustomGrapherModeProps> = ({
  cameraPreset,
  presetTick,
  presentationMode,
}) => {
  const [surfaces, setSurfaces] = useState<SurfaceEntry[]>(() =>
    QUICK_EXAMPLES[0].surfaces.map((s, idx) => ({
      id: `surf-${idx + 1}`,
      label: `S${idx + 1}`,
      equation: s.equation,
      color: s.color,
      opacity: s.opacity,
      wireframe: false,
      visible: true,
    }))
  );

  const [bounds, setBounds] = useState<DomainBounds>(QUICK_EXAMPLES[0].bounds);
  const [restrictionsText, setRestrictionsText] = useState<string>(
    QUICK_EXAMPLES[0].restrictions
  );

  const [showIntersection, setShowIntersection] = useState<boolean>(true);
  const [intersectPair, setIntersectPair] = useState<[string, string]>(['surf-1', 'surf-2']);
  const [intersectionColor, setIntersectionColor] = useState<string>('#E11D48');
  const [dropPlane3D, setDropPlane3D] = useState<ProjectionPlane | 'none'>('xy');

  const [projPlane2D, setProjPlane2D] = useState<ProjectionPlane>('xy');
  const [projExpanded, setProjExpanded] = useState<boolean>(false);

  const applyQuickExample = (ex: QuickExample) => {
    const next: SurfaceEntry[] = ex.surfaces.map((s, idx) => ({
      id: `surf-${idx + 1}`,
      label: `S${idx + 1}`,
      equation: s.equation,
      color: s.color,
      opacity: s.opacity,
      wireframe: false,
      visible: true,
    }));
    setSurfaces(next);
    setBounds(ex.bounds);
    setRestrictionsText(ex.restrictions);
    setIntersectPair([next[0].id, next[1]?.id ?? next[0].id]);
    setShowIntersection(true);
  };

  const addSurface = () => {
    if (surfaces.length >= 6) return;
    const nextNum = surfaces.length + 1;
    const newId = `surf-${Date.now()}`;
    setSurfaces((prev) => [
      ...prev,
      {
        id: newId,
        label: `S${nextNum}`,
        equation: 'z = 1',
        color: DEFAULT_COLORS[(nextNum - 1) % DEFAULT_COLORS.length],
        opacity: 0.55,
        wireframe: false,
        visible: true,
      },
    ]);
  };

  const removeSurface = (id: string) => {
    if (surfaces.length <= 1) return;
    setSurfaces((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSurface = (id: string, patch: Partial<SurfaceEntry>) => {
    setSurfaces((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  // Compile all surfaces
  const compiledMap = useMemo(() => {
    const map: Record<string, CompiledSurface> = {};
    for (const s of surfaces) {
      map[s.id] = compileSurfaceEquation(s.equation);
    }
    return map;
  }, [surfaces]);

  // Compile custom domain restrictions
  const compiledRestrictions = useMemo(
    () => compileRestrictions(restrictionsText),
    [restrictionsText]
  );

  // Resolve valid intersection pair
  const activeSurfA = surfaces.find((s) => s.id === intersectPair[0]) ?? surfaces[0];
  const activeSurfB =
    surfaces.find((s) => s.id === intersectPair[1] && s.id !== activeSurfA?.id) ??
    surfaces.find((s) => s.id !== activeSurfA?.id) ??
    null;

  // Compute 3D intersection segments
  const intersectionSegments = useMemo(() => {
    if (!showIntersection || !activeSurfA || !activeSurfB) return [];
    const cA = compiledMap[activeSurfA.id];
    const cB = compiledMap[activeSurfB.id];
    if (!cA?.ok || !cB?.ok) return [];
    return computeIntersectionCurve(cA, cB, bounds, compiledRestrictions.predicate);
  }, [showIntersection, activeSurfA, activeSurfB, compiledMap, bounds, compiledRestrictions]);

  const extent = useMemo(() => {
    return (
      Math.max(
        2.5,
        Math.abs(bounds.xMin),
        Math.abs(bounds.xMax),
        Math.abs(bounds.yMin),
        Math.abs(bounds.yMax),
        Math.abs(bounds.zMax)
      ) + 0.5
    );
  }, [bounds]);

  const updateBound = (key: keyof DomainBounds, val: string) => {
    const num = parseFloat(val);
    if (!Number.isFinite(num)) return;
    setBounds((prev) => ({ ...prev, [key]: num }));
  };

  return (
    <div className="relative w-full h-full">
      {/* Main 3D Viewport */}
      <SceneShell cameraPreset={cameraPreset} presetTick={presetTick} extent={extent}>
        {surfaces.map((s) => {
          if (!s.visible) return null;
          const comp = compiledMap[s.id];
          if (!comp?.ok) return null;
          return (
            <CustomSurfaceObject
              key={s.id}
              compiled={comp}
              bounds={bounds}
              restriction={compiledRestrictions.predicate}
              color={s.color}
              opacity={s.opacity}
              wireframe={s.wireframe}
            />
          );
        })}

        {showIntersection && (
          <IntersectionLines3D
            segments={intersectionSegments}
            color={intersectionColor}
            dropPlane={dropPlane3D}
          />
        )}
      </SceneShell>

      {/* Left Control Sidebar */}
      {!presentationMode && (
        <aside className="studio-panel studio-scroll absolute top-3 left-3 w-[340px] max-h-[calc(100%-132px)] overflow-y-auto rounded-2xl p-4 flex flex-col gap-3.5 z-10">
          {/* Quick-Fill Examples */}
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Quick-Fill Examples
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex.name}
                  onClick={() => applyQuickExample(ex)}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 transition-colors"
                >
                  {ex.name}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-Surface Equation List */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                3D Surfaces ({surfaces.length}/6)
              </span>
              <button
                onClick={addSurface}
                disabled={surfaces.length >= 6}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 disabled:bg-slate-300 text-white text-[11px] font-semibold hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-3 h-3" /> Add Surface
              </button>
            </div>

            {surfaces.map((s) => {
              const comp = compiledMap[s.id];
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200/90 bg-white/85 p-2.5 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={s.color}
                      onChange={(e) => updateSurface(s.id, { color: e.target.value })}
                      title="Surface color"
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="text-[11px] font-bold text-slate-600 w-5">{s.label}</span>
                    <input
                      type="text"
                      value={s.equation}
                      onChange={(e) => updateSurface(s.id, { equation: e.target.value })}
                      placeholder="z = x^2 + y^2 or x^2+y^2+z^2=4"
                      className="flex-1 min-w-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      onClick={() => updateSurface(s.id, { visible: !s.visible })}
                      title={s.visible ? 'Hide surface' : 'Show surface'}
                      className="p-1 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {s.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => updateSurface(s.id, { wireframe: !s.wireframe })}
                      title="Toggle wireframe"
                      className={`p-1 rounded transition-colors ${
                        s.wireframe
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Grid3X3 className="w-3.5 h-3.5" />
                    </button>
                    {surfaces.length > 1 && (
                      <button
                        onClick={() => removeSurface(s.id)}
                        title="Remove surface"
                        className="p-1 rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Live KaTeX Preview or Inline Syntax Error */}
                  {comp?.ok ? (
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <div className="text-xs text-slate-800 overflow-x-auto">
                        <MathTex tex={comp.latex} />
                      </div>
                      <span className="shrink-0 text-[9px] uppercase font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                        {comp.kind}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[11px] text-red-600 font-medium px-0.5">
                      {comp?.error}
                    </div>
                  )}

                  {/* Opacity Slider */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">Opacity</span>
                    <input
                      type="range"
                      className="studio-slider flex-1"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={s.opacity}
                      onChange={(e) =>
                        updateSurface(s.id, { opacity: parseFloat(e.target.value) })
                      }
                    />
                    <span className="text-[10px] font-mono text-slate-500 w-8 text-right">
                      {Math.round(s.opacity * 100)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Domain & Restrictions Panel */}
          <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Domain & Restrictions
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
              <div className="flex flex-col gap-0.5">
                <span className="text-red-600 font-semibold">x ∈ [min, max]</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step={0.5}
                    value={bounds.xMin}
                    onChange={(e) => updateBound('xMin', e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-slate-800"
                  />
                  <input
                    type="number"
                    step={0.5}
                    value={bounds.xMax}
                    onChange={(e) => updateBound('xMax', e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-slate-800"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-emerald-600 font-semibold">y ∈ [min, max]</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step={0.5}
                    value={bounds.yMin}
                    onChange={(e) => updateBound('yMin', e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-slate-800"
                  />
                  <input
                    type="number"
                    step={0.5}
                    value={bounds.yMax}
                    onChange={(e) => updateBound('yMax', e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-slate-800"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-blue-600 font-semibold">z ∈ [min, max]</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step={0.5}
                    value={bounds.zMin}
                    onChange={(e) => updateBound('zMin', e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-slate-800"
                  />
                  <input
                    type="number"
                    step={0.5}
                    value={bounds.zMax}
                    onChange={(e) => updateBound('zMax', e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium text-slate-600">
                Inequality Restrictions (comma or newline separated)
              </label>
              <textarea
                rows={2}
                value={restrictionsText}
                onChange={(e) => setRestrictionsText(e.target.value)}
                placeholder="e.g. x >= 0, x^2 + y^2 <= 4, 0 <= z <= 3"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-none resize-none"
              />
              {compiledRestrictions.errors.length > 0 && (
                <div className="text-[10px] text-red-600">
                  {compiledRestrictions.errors.join(' · ')}
                </div>
              )}
            </div>
          </div>

          {/* 3D Surface-to-Surface Intersection Panel */}
          {surfaces.length >= 2 && (
            <div className="border-t border-slate-200/70 pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showIntersection}
                    onChange={(e) => setShowIntersection(e.target.checked)}
                    className="accent-rose-600"
                  />
                  3D Intersection Curve
                </label>
                <input
                  type="color"
                  value={intersectionColor}
                  onChange={(e) => setIntersectionColor(e.target.value)}
                  title="Intersection curve color"
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </div>

              {showIntersection && (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={activeSurfA?.id ?? ''}
                      onChange={(e) => setIntersectPair([e.target.value, intersectPair[1]])}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                    >
                      {surfaces.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}: {s.equation}
                        </option>
                      ))}
                    </select>
                    <select
                      value={activeSurfB?.id ?? ''}
                      onChange={(e) => setIntersectPair([intersectPair[0], e.target.value])}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                    >
                      {surfaces.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}: {s.equation}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3D Drop Projection Plane Toggle */}
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span>3D Drop Shadow:</span>
                    <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
                      {(['none', 'xy', 'xz', 'yz'] as const).map((opt) => (
                        <button
                          key={opt}
                          onClick={() => {
                            setDropPlane3D(opt);
                            if (opt !== 'none') setProjPlane2D(opt);
                          }}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase transition-all ${
                            dropPlane3D === opt
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </aside>
      )}

      {/* Docked 2D Projection Panel (Bottom-Right) */}
      {!presentationMode && (
        <div className="absolute bottom-3 right-3 z-20">
          <ProjectionGraph2D
            plane={projPlane2D}
            onChangePlane={setProjPlane2D}
            segments={intersectionSegments}
            curveColor={intersectionColor}
            bounds={bounds}
            restriction={compiledRestrictions.predicate}
            hasRestrictions={compiledRestrictions.count > 0}
            expanded={projExpanded}
            onToggleExpand={() => setProjExpanded((e) => !e)}
          />
        </div>
      )}

      {/* Bottom-Left KaTeX Summary Overlay */}
      <div className="studio-panel absolute bottom-3 left-3 rounded-xl px-4 py-2.5 max-w-xl z-10">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
            Custom Grapher
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {surfaces.filter((s) => s.visible && compiledMap[s.id]?.ok).length} active surfaces
            {showIntersection && activeSurfA && activeSurfB
              ? ` · ${activeSurfA.label} ∩ ${activeSurfB.label} (${intersectionSegments.length} segs)`
              : ''}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-900">
          {surfaces
            .filter((s) => s.visible && compiledMap[s.id]?.ok)
            .map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <MathTex tex={compiledMap[s.id].latex} />
              </span>
            ))}
        </div>
      </div>
    </div>
  );
};
