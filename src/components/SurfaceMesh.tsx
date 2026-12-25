import React, { useMemo } from 'react';
import * as THREE from 'three';
import { heightToColor, SurfaceFn } from '../utils/mathParser';

interface SurfaceMeshProps {
  fn: SurfaceFn;
  xRange: [number, number];
  yRange: [number, number];
  zClamp?: [number, number];
  zScale?: number;
  resolution?: number;
  opacity?: number;
  wireframeOverlay?: boolean;
  onPointerMoveXY?: (x: number, y: number) => void;
  onClickXY?: (x: number, y: number) => void;
}

export const SurfaceMesh: React.FC<SurfaceMeshProps> = ({
  fn,
  xRange,
  yRange,
  zClamp = [-5, 5],
  zScale = 1,
  resolution = 84,
  opacity = 0.88,
  wireframeOverlay = true,
  onPointerMoveXY,
  onClickXY,
}) => {
  const { geometry, gridLines } = useMemo(() => {
    const nx = resolution;
    const ny = resolution;
    const [xMin, xMax] = xRange;
    const [yMin, yMax] = yRange;
    const [zMinClamp, zMaxClamp] = zClamp;

    const zVals = new Float32Array((nx + 1) * (ny + 1));
    let actualMin = Infinity;
    let actualMax = -Infinity;

    for (let j = 0; j <= ny; j++) {
      const y = yMin + (j / ny) * (yMax - yMin);
      for (let i = 0; i <= nx; i++) {
        const x = xMin + (i / nx) * (xMax - xMin);
        let z = fn(x, y);
        if (!Number.isFinite(z)) {
          z = NaN;
        } else {
          z = Math.max(zMinClamp, Math.min(zMaxClamp, z)) * zScale;
          if (z < actualMin) actualMin = z;
          if (z > actualMax) actualMax = z;
        }
        zVals[j * (nx + 1) + i] = z;
      }
    }

    if (!Number.isFinite(actualMin) || actualMax - actualMin < 1e-6) {
      actualMin = -1;
      actualMax = 1;
    }

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    for (let j = 0; j <= ny; j++) {
      const y = yMin + (j / ny) * (yMax - yMin);
      for (let i = 0; i <= nx; i++) {
        const x = xMin + (i / nx) * (xMax - xMin);
        const z = zVals[j * (nx + 1) + i];
        const safeZ = Number.isFinite(z) ? z : 0;
        positions.push(x, y, safeZ);
        const t = (safeZ - actualMin) / (actualMax - actualMin);
        const [r, g, b] = heightToColor(t);
        colors.push(r, g, b);
      }
    }

    const jumpLimit = (zMaxClamp - zMinClamp) * zScale * 0.45;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        const b = a + 1;
        const c = a + (nx + 1);
        const d = c + 1;
        const za = zVals[a];
        const zb = zVals[b];
        const zc = zVals[c];
        const zd = zVals[d];
        if (
          Number.isFinite(za) &&
          Number.isFinite(zb) &&
          Number.isFinite(zc) &&
          Number.isFinite(zd)
        ) {
          const spread =
            Math.max(za, zb, zc, zd) - Math.min(za, zb, zc, zd);
          if (spread < jumpLimit) {
            indices.push(a, b, d);
            indices.push(a, d, c);
          }
        }
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    // Subtle iso-parameter mesh lines (every 8 steps) for crisp depth perception
    const linePositions: number[] = [];
    const step = Math.max(4, Math.floor(resolution / 12));
    for (let j = 0; j <= ny; j += step) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        const b = a + 1;
        if (
          Number.isFinite(zVals[a]) &&
          Number.isFinite(zVals[b]) &&
          Math.abs(zVals[a] - zVals[b]) < jumpLimit
        ) {
          linePositions.push(
            positions[a * 3],
            positions[a * 3 + 1],
            positions[a * 3 + 2] + 0.004,
            positions[b * 3],
            positions[b * 3 + 1],
            positions[b * 3 + 2] + 0.004
          );
        }
      }
    }
    for (let i = 0; i <= nx; i += step) {
      for (let j = 0; j < ny; j++) {
        const a = j * (nx + 1) + i;
        const c = a + (nx + 1);
        if (
          Number.isFinite(zVals[a]) &&
          Number.isFinite(zVals[c]) &&
          Math.abs(zVals[a] - zVals[c]) < jumpLimit
        ) {
          linePositions.push(
            positions[a * 3],
            positions[a * 3 + 1],
            positions[a * 3 + 2] + 0.004,
            positions[c * 3],
            positions[c * 3 + 1],
            positions[c * 3 + 2] + 0.004
          );
        }
      }
    }

    const linesGeom = new THREE.BufferGeometry();
    linesGeom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(linePositions, 3)
    );

    return { geometry: geom, gridLines: linesGeom };
  }, [fn, xRange, yRange, zClamp, zScale, resolution]);

  return (
    <group>
      <mesh
        geometry={geometry}
        onClick={(e) => {
          if (onClickXY) {
            e.stopPropagation();
            onClickXY(e.point.x, e.point.y);
          }
        }}
        onPointerMove={(e) => {
          if (onPointerMoveXY && e.buttons === 1) {
            onPointerMoveXY(e.point.x, e.point.y);
          }
        }}
      >
        <meshStandardMaterial
          vertexColors
          side={THREE.DoubleSide}
          transparent={opacity < 0.99}
          opacity={opacity}
          roughness={0.42}
          metalness={0.04}
          depthWrite={opacity > 0.75}
        />
      </mesh>
      {wireframeOverlay && (
        <lineSegments geometry={gridLines}>
          <lineBasicMaterial
            color="#0F172A"
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </lineSegments>
      )}
    </group>
  );
};
