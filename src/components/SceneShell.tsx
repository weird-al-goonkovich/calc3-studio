import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export type CameraPreset = 'iso' | 'top' | 'front' | 'side' | 'reset';

const CAMERA_PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  iso: [5.4, -5.4, 4.2],
  reset: [5.4, -5.4, 4.2],
  top: [0.001, -0.001, 8.8],
  front: [0, -8.5, 0.3],
  side: [8.5, 0, 0.3],
};

interface CameraRigProps {
  preset: CameraPreset;
  presetTick: number;
  target?: [number, number, number];
}

const CameraRig: React.FC<CameraRigProps> = ({
  preset,
  presetTick,
  target = [0, 0, 0],
}) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const goalPos = useRef<THREE.Vector3 | null>(null);
  const goalTarget = useRef<THREE.Vector3>(new THREE.Vector3(...target));

  useEffect(() => {
    camera.up.set(0, 0, 1);
  }, [camera]);

  useEffect(() => {
    if (presetTick === 0) return;
    const [px, py, pz] = CAMERA_PRESET_POSITIONS[preset];
    goalPos.current = new THREE.Vector3(px + target[0], py + target[1], pz + target[2]);
    goalTarget.current.set(...target);
  }, [preset, presetTick, target]);

  useFrame((_, delta) => {
    if (!goalPos.current || !controlsRef.current) return;
    const t = Math.min(1, delta * 7.5);
    camera.position.lerp(goalPos.current, t);
    controlsRef.current.target.lerp(goalTarget.current, t);
    controlsRef.current.update();
    if (camera.position.distanceTo(goalPos.current) < 0.02) {
      camera.position.copy(goalPos.current);
      controlsRef.current.target.copy(goalTarget.current);
      controlsRef.current.update();
      goalPos.current = null;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.75}
      zoomSpeed={0.9}
      onStart={() => {
        goalPos.current = null;
      }}
    />
  );
};

interface Axes3DProps {
  extent?: number;
  showTicks?: boolean;
}

const Axes3D: React.FC<Axes3DProps> = ({ extent = 3.2, showTicks = true }) => {
  const ticks: number[] = [];
  const step = extent > 4 ? 2 : 1;
  for (let v = -Math.floor(extent); v <= Math.floor(extent); v += step) {
    if (v !== 0) ticks.push(v);
  }

  // Subtle xy-plane grid lines at z = 0
  const gridSegments: [[number, number, number], [number, number, number]][] = [];
  const gLim = Math.ceil(extent);
  for (let i = -gLim; i <= gLim; i++) {
    if (i === 0) continue;
    gridSegments.push([
      [i, -gLim, 0],
      [i, gLim, 0],
    ]);
    gridSegments.push([
      [-gLim, i, 0],
      [gLim, i, 0],
    ]);
  }

  return (
    <group>
      {/* Subtle xy reference grid */}
      {gridSegments.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color="#CBD5E1"
          lineWidth={0.75}
          transparent
          opacity={0.45}
        />
      ))}

      {/* X axis (Crimson) */}
      <Line points={[[-extent, 0, 0], [extent, 0, 0]]} color="#DC2626" lineWidth={1.8} />
      <mesh position={[extent + 0.08, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.075, 0.2, 14]} />
        <meshStandardMaterial color="#DC2626" />
      </mesh>
      <Html position={[extent + 0.34, 0, 0]} center>
        <span className="text-[11px] font-bold text-[#DC2626] select-none pointer-events-none">
          x
        </span>
      </Html>

      {/* Y axis (Emerald) */}
      <Line points={[[0, -extent, 0], [0, extent, 0]]} color="#059669" lineWidth={1.8} />
      <mesh position={[0, extent + 0.08, 0]}>
        <coneGeometry args={[0.075, 0.2, 14]} />
        <meshStandardMaterial color="#059669" />
      </mesh>
      <Html position={[0, extent + 0.34, 0]} center>
        <span className="text-[11px] font-bold text-[#059669] select-none pointer-events-none">
          y
        </span>
      </Html>

      {/* Z axis (Royal Blue) */}
      <Line points={[[0, 0, -extent * 0.7], [0, 0, extent]]} color="#2563EB" lineWidth={1.8} />
      <mesh position={[0, 0, extent + 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.075, 0.2, 14]} />
        <meshStandardMaterial color="#2563EB" />
      </mesh>
      <Html position={[0, 0, extent + 0.34]} center>
        <span className="text-[11px] font-bold text-[#2563EB] select-none pointer-events-none">
          z
        </span>
      </Html>

      {/* Labeled numeric ticks */}
      {showTicks &&
        ticks.map((v) => (
          <React.Fragment key={v}>
            <Line points={[[v, -0.07, 0], [v, 0.07, 0]]} color="#DC2626" lineWidth={1.2} />
            <Html position={[v, -0.22, 0]} center>
              <span className="text-[9px] font-mono text-slate-500 select-none pointer-events-none">
                {v}
              </span>
            </Html>
            <Line points={[[-0.07, v, 0], [0.07, v, 0]]} color="#059669" lineWidth={1.2} />
            <Html position={[-0.22, v, 0]} center>
              <span className="text-[9px] font-mono text-slate-500 select-none pointer-events-none">
                {v}
              </span>
            </Html>
            {v > 0 && (
              <>
                <Line points={[[-0.07, 0, v], [0.07, 0, v]]} color="#2563EB" lineWidth={1.2} />
                <Html position={[0.2, 0, v]} center>
                  <span className="text-[9px] font-mono text-slate-500 select-none pointer-events-none">
                    {v}
                  </span>
                </Html>
              </>
            )}
          </React.Fragment>
        ))}
    </group>
  );
};

interface SceneShellProps {
  cameraPreset: CameraPreset;
  presetTick: number;
  extent?: number;
  target?: [number, number, number];
  children: React.ReactNode;
}

export const SceneShell: React.FC<SceneShellProps> = ({
  cameraPreset,
  presetTick,
  extent = 3.2,
  target = [0, 0, 0],
  children,
}) => {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [5.4, -5.4, 4.2], fov: 40, near: 0.05, far: 150, up: [0, 0, 1] }}
      gl={{ antialias: true, localClippingEnabled: true, preserveDrawingBuffer: true }}
      style={{ width: '100%', height: '100%', background: '#F8FAFC' }}
    >
      <color attach="background" args={['#F8FAFC']} />
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#FFFFFF', '#E2E8F0', 0.45]} />
      <directionalLight position={[8, -6, 12]} intensity={0.9} />
      <directionalLight position={[-8, 8, -4]} intensity={0.35} />
      <Axes3D extent={extent} />
      {children}
      <CameraRig preset={cameraPreset} presetTick={presetTick} target={target} />
    </Canvas>
  );
};
