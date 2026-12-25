import * as THREE from 'three';
import { CompiledSurface } from './customMath';

export interface DomainBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  zMin: number;
  zMax: number;
}

export type Vec3 = [number, number, number];
export type Segment3D = [Vec3, Vec3];

type Predicate3D = (x: number, y: number, z: number) => boolean;

/** Binary-search exact boundary crossing along segment pIn -> pOut */
function clipEdge(
  pIn: Vec3,
  pOut: Vec3,
  inside: Predicate3D,
  iters = 6
): Vec3 {
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < iters; k++) {
    const mid = 0.5 * (lo + hi);
    const mx = pIn[0] + (pOut[0] - pIn[0]) * mid;
    const my = pIn[1] + (pOut[1] - pIn[1]) * mid;
    const mz = pIn[2] + (pOut[2] - pIn[2]) * mid;
    if (inside(mx, my, mz)) lo = mid;
    else hi = mid;
  }
  const t = 0.5 * (lo + hi);
  return [
    pIn[0] + (pOut[0] - pIn[0]) * t,
    pIn[1] + (pOut[1] - pIn[1]) * t,
    pIn[2] + (pOut[2] - pIn[2]) * t,
  ];
}

/** Clip a single 3D triangle cleanly against predicate; pushes 0, 1, or 2 triangles */
function emitClippedTriangle(
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  inside: Predicate3D,
  outPos: number[]
) {
  const i0 = inside(p0[0], p0[1], p0[2]);
  const i1 = inside(p1[0], p1[1], p1[2]);
  const i2 = inside(p2[0], p2[1], p2[2]);
  const count = (i0 ? 1 : 0) + (i1 ? 1 : 0) + (i2 ? 1 : 0);

  if (count === 0) return;
  if (count === 3) {
    outPos.push(...p0, ...p1, ...p2);
    return;
  }

  const pts: Vec3[] = [p0, p1, p2];
  const flags = [i0, i1, i2];

  if (count === 1) {
    const a = flags.indexOf(true);
    const b = (a + 1) % 3;
    const c = (a + 2) % 3;
    const ab = clipEdge(pts[a], pts[b], inside);
    const ac = clipEdge(pts[a], pts[c], inside);
    outPos.push(...pts[a], ...ab, ...ac);
  } else {
    // count === 2
    const outIdx = flags.indexOf(false);
    const a = (outIdx + 1) % 3;
    const b = (outIdx + 2) % 3;
    const ao = clipEdge(pts[a], pts[outIdx], inside);
    const bo = clipEdge(pts[b], pts[outIdx], inside);
    outPos.push(...pts[a], ...pts[b], ...bo);
    outPos.push(...pts[a], ...bo, ...ao);
  }
}

/** Build an explicit z = f(x, y) mesh cleanly clipped to bounding box & restrictions */
export function buildExplicitGeometry(
  evalExplicit: (x: number, y: number) => number,
  bounds: DomainBounds,
  restriction: Predicate3D,
  res = 72
): THREE.BufferGeometry {
  const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds;
  const dx = (xMax - xMin) / res;
  const dy = (yMax - yMin) / res;

  const gridZ = new Float32Array((res + 1) * (res + 1));
  for (let j = 0; j <= res; j++) {
    const y = yMin + j * dy;
    for (let i = 0; i <= res; i++) {
      const x = xMin + i * dx;
      gridZ[j * (res + 1) + i] = evalExplicit(x, y);
    }
  }

  const insideAll: Predicate3D = (x, y, z) =>
    z >= zMin && z <= zMax && restriction(x, y, z);

  const outPos: number[] = [];
  const zJump = (zMax - zMin) * 0.65;

  for (let j = 0; j < res; j++) {
    const y0 = yMin + j * dy;
    const y1 = y0 + dy;
    for (let i = 0; i < res; i++) {
      const x0 = xMin + i * dx;
      const x1 = x0 + dx;
      const z00 = gridZ[j * (res + 1) + i];
      const z10 = gridZ[j * (res + 1) + i + 1];
      const z11 = gridZ[(j + 1) * (res + 1) + i + 1];
      const z01 = gridZ[(j + 1) * (res + 1) + i];
      if (!Number.isFinite(z00) || !Number.isFinite(z10) || !Number.isFinite(z11) || !Number.isFinite(z01)) {
        continue;
      }
      const spread = Math.max(z00, z10, z11, z01) - Math.min(z00, z10, z11, z01);
      if (spread > zJump) continue;

      const p00: Vec3 = [x0, y0, z00];
      const p10: Vec3 = [x1, y0, z10];
      const p11: Vec3 = [x1, y1, z11];
      const p01: Vec3 = [x0, y1, z01];

      emitClippedTriangle(p00, p10, p11, insideAll, outPos);
      emitClippedTriangle(p00, p11, p01, insideAll, outPos);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  geom.computeVertexNormals();
  return geom;
}

// 6-tetrahedra decomposition of a unit cube (0..7 corner indices)
// Corners: 0:(0,0,0) 1:(1,0,0) 2:(1,1,0) 3:(0,1,0) 4:(0,0,1) 5:(1,0,1) 6:(1,1,1) 7:(0,1,1)
const CUBE_TETS: [number, number, number, number][] = [
  [0, 5, 1, 6],
  [0, 1, 2, 6],
  [0, 2, 3, 6],
  [0, 3, 7, 6],
  [0, 7, 4, 6],
  [0, 4, 5, 6],
];

function interpPt(pA: Vec3, pB: Vec3, vA: number, vB: number): Vec3 {
  const denom = vA - vB;
  const t = Math.abs(denom) < 1e-12 ? 0.5 : vA / denom;
  const tc = Math.max(0, Math.min(1, t));
  return [
    pA[0] + (pB[0] - pA[0]) * tc,
    pA[1] + (pB[1] - pA[1]) * tc,
    pA[2] + (pB[2] - pA[2]) * tc,
  ];
}

/** Build an implicit F(x, y, z) = 0 mesh using Marching Tetrahedra + gradient normals */
export function buildImplicitGeometry(
  evalImplicit: (x: number, y: number, z: number) => number,
  bounds: DomainBounds,
  restriction: Predicate3D,
  res = 28
): THREE.BufferGeometry {
  const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds;
  const n = res;
  const dx = (xMax - xMin) / n;
  const dy = (yMax - yMin) / n;
  const dz = (zMax - zMin) / n;

  const strideY = n + 1;
  const strideZ = (n + 1) * (n + 1);
  const vals = new Float32Array((n + 1) * (n + 1) * (n + 1));

  for (let k = 0; k <= n; k++) {
    const z = zMin + k * dz;
    for (let j = 0; j <= n; j++) {
      const y = yMin + j * dy;
      for (let i = 0; i <= n; i++) {
        const x = xMin + i * dx;
        vals[k * strideZ + j * strideY + i] = evalImplicit(x, y, z);
      }
    }
  }

  const outPos: number[] = [];

  for (let k = 0; k < n; k++) {
    const z0 = zMin + k * dz;
    const z1 = z0 + dz;
    for (let j = 0; j < n; j++) {
      const y0 = yMin + j * dy;
      const y1 = y0 + dy;
      for (let i = 0; i < n; i++) {
        const x0 = xMin + i * dx;
        const x1 = x0 + dx;

        const base = k * strideZ + j * strideY + i;
        const cv = [
          vals[base],
          vals[base + 1],
          vals[base + strideY + 1],
          vals[base + strideY],
          vals[base + strideZ],
          vals[base + strideZ + 1],
          vals[base + strideZ + strideY + 1],
          vals[base + strideZ + strideY],
        ];

        // Quick skip if cube doesn't straddle zero or has NaN
        let hasPos = false;
        let hasNeg = false;
        let valid = true;
        for (let c = 0; c < 8; c++) {
          const v = cv[c];
          if (!Number.isFinite(v)) {
            valid = false;
            break;
          }
          if (v >= 0) hasPos = true;
          if (v < 0) hasNeg = true;
        }
        if (!valid || !hasPos || !hasNeg) continue;

        const cp: Vec3[] = [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y1, z0],
          [x0, y1, z0],
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ];

        for (let t = 0; t < 6; t++) {
          const tet = CUBE_TETS[t];
          const posIdx: number[] = [];
          const negIdx: number[] = [];
          for (let v = 0; v < 4; v++) {
            const idx = tet[v];
            if (cv[idx] >= 0) posIdx.push(idx);
            else negIdx.push(idx);
          }

          if (posIdx.length === 0 || negIdx.length === 0) continue;

          if (posIdx.length === 1 || negIdx.length === 1) {
            const lone = posIdx.length === 1 ? posIdx[0] : negIdx[0];
            const others = posIdx.length === 1 ? negIdx : posIdx;
            const p0 = interpPt(cp[lone], cp[others[0]], cv[lone], cv[others[0]]);
            const p1 = interpPt(cp[lone], cp[others[1]], cv[lone], cv[others[1]]);
            const p2 = interpPt(cp[lone], cp[others[2]], cv[lone], cv[others[2]]);
            emitClippedTriangle(p0, p1, p2, restriction, outPos);
          } else {
            // 2 positive, 2 negative -> quad split into 2 triangles
            const a = posIdx[0];
            const b = posIdx[1];
            const c = negIdx[0];
            const d = negIdx[1];
            const ac = interpPt(cp[a], cp[c], cv[a], cv[c]);
            const ad = interpPt(cp[a], cp[d], cv[a], cv[d]);
            const bc = interpPt(cp[b], cp[c], cv[b], cv[c]);
            const bd = interpPt(cp[b], cp[d], cv[b], cv[d]);
            emitClippedTriangle(ac, ad, bd, restriction, outPos);
            emitClippedTriangle(ac, bd, bc, restriction, outPos);
          }
        }
      }
    }
  }

  // Compute smooth vertex normals from ∇F(x, y, z)
  const outNormals = new Float32Array(outPos.length);
  const h = Math.min(dx, dy, dz) * 0.15;
  for (let i = 0; i < outPos.length; i += 3) {
    const x = outPos[i];
    const y = outPos[i + 1];
    const z = outPos[i + 2];
    const nx = evalImplicit(x + h, y, z) - evalImplicit(x - h, y, z);
    const ny = evalImplicit(x, y + h, z) - evalImplicit(x, y - h, z);
    const nz = evalImplicit(x, y, z + h) - evalImplicit(x, y, z - h);
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-9 && Number.isFinite(len)) {
      outNormals[i] = nx / len;
      outNormals[i + 1] = ny / len;
      outNormals[i + 2] = nz / len;
    } else {
      outNormals[i] = 0;
      outNormals[i + 1] = 0;
      outNormals[i + 2] = 1;
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(outNormals, 3));
  return geom;
}

/** Clip a 3D segment cleanly against predicate */
function clipSegment3D(
  a: Vec3,
  b: Vec3,
  inside: Predicate3D
): Segment3D | null {
  const ia = inside(a[0], a[1], a[2]);
  const ib = inside(b[0], b[1], b[2]);
  if (ia && ib) return [a, b];
  if (!ia && !ib) return null;
  if (ia) return [a, clipEdge(a, b, inside)];
  return [clipEdge(b, a, inside), b];
}

/** Compute 3D intersection segments between Surface A and Surface B */
export function computeIntersectionCurve(
  surfA: CompiledSurface,
  surfB: CompiledSurface,
  bounds: DomainBounds,
  restriction: Predicate3D
): Segment3D[] {
  if (!surfA.ok || !surfB.ok) return [];

  const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds;
  const insideAll: Predicate3D = (x, y, z) =>
    x >= xMin - 1e-6 &&
    x <= xMax + 1e-6 &&
    y >= yMin - 1e-6 &&
    y <= yMax + 1e-6 &&
    z >= zMin - 1e-6 &&
    z <= zMax + 1e-6 &&
    restriction(x, y, z);

  // Case 1: Both Explicit -> Marching Squares on f1(x,y) - f2(x,y) = 0 lifted to z = f1(x,y)
  if (surfA.kind === 'explicit' && surfB.kind === 'explicit') {
    const n = 76;
    const dx = (xMax - xMin) / n;
    const dy = (yMax - yMin) / n;
    const diff = new Float32Array((n + 1) * (n + 1));

    for (let j = 0; j <= n; j++) {
      const y = yMin + j * dy;
      for (let i = 0; i <= n; i++) {
        const x = xMin + i * dx;
        diff[j * (n + 1) + i] = surfA.evalExplicit(x, y) - surfB.evalExplicit(x, y);
      }
    }

    const interp1D = (v1: number, v2: number, a: number, b: number) => {
      const d = v1 - v2;
      if (Math.abs(d) < 1e-12) return 0.5 * (a + b);
      return a + (v1 / d) * (b - a);
    };

    const segs: Segment3D[] = [];
    for (let j = 0; j < n; j++) {
      const y0 = yMin + j * dy;
      const y1 = y0 + dy;
      for (let i = 0; i < n; i++) {
        const x0 = xMin + i * dx;
        const x1 = x0 + dx;
        const v00 = diff[j * (n + 1) + i];
        const v10 = diff[j * (n + 1) + i + 1];
        const v11 = diff[(j + 1) * (n + 1) + i + 1];
        const v01 = diff[(j + 1) * (n + 1) + i];
        if (!Number.isFinite(v00) || !Number.isFinite(v10) || !Number.isFinite(v11) || !Number.isFinite(v01)) {
          continue;
        }
        const pts: [number, number][] = [];
        if ((v00 >= 0) !== (v10 >= 0)) pts.push([interp1D(v00, v10, x0, x1), y0]);
        if ((v10 >= 0) !== (v11 >= 0)) pts.push([x1, interp1D(v10, v11, y0, y1)]);
        if ((v11 >= 0) !== (v01 >= 0)) pts.push([interp1D(v01, v11, x0, x1), y1]);
        if ((v01 >= 0) !== (v00 >= 0)) pts.push([x0, interp1D(v00, v01, y0, y1)]);

        const pairs: [number, number][] = pts.length === 4 ? [[0, 1], [2, 3]] : pts.length >= 2 ? [[0, 1]] : [];
        for (const [ia, ib] of pairs) {
          const [ax, ay] = pts[ia];
          const [bx, by] = pts[ib];
          const az = surfA.evalExplicit(ax, ay);
          const bz = surfA.evalExplicit(bx, by);
          if (!Number.isFinite(az) || !Number.isFinite(bz)) continue;
          const clipped = clipSegment3D([ax, ay, az], [bx, by, bz], insideAll);
          if (clipped) segs.push(clipped);
        }
      }
    }
    return segs;
  }

  // Case 2: General Implicit/Mixed -> Marching Tetrahedra 2x2 Barycentric Intersection Solver
  const n = 30;
  const dx = (xMax - xMin) / n;
  const dy = (yMax - yMin) / n;
  const dz = (zMax - zMin) / n;

  const strideY = n + 1;
  const strideZ = (n + 1) * (n + 1);
  const total = (n + 1) * (n + 1) * (n + 1);
  const f1Vals = new Float32Array(total);
  const f2Vals = new Float32Array(total);

  for (let k = 0; k <= n; k++) {
    const z = zMin + k * dz;
    for (let j = 0; j <= n; j++) {
      const y = yMin + j * dy;
      for (let i = 0; i <= n; i++) {
        const x = xMin + i * dx;
        const idx = k * strideZ + j * strideY + i;
        f1Vals[idx] = surfA.evalImplicit(x, y, z);
        f2Vals[idx] = surfB.evalImplicit(x, y, z);
      }
    }
  }

  const faces: [number, number, number][] = [
    [0, 1, 2],
    [0, 1, 3],
    [0, 2, 3],
    [1, 2, 3],
  ];

  const segs: Segment3D[] = [];
  const eps = 1e-5;

  for (let k = 0; k < n; k++) {
    const z0 = zMin + k * dz;
    const z1 = z0 + dz;
    for (let j = 0; j < n; j++) {
      const y0 = yMin + j * dy;
      const y1 = y0 + dy;
      for (let i = 0; i < n; i++) {
        const x0 = xMin + i * dx;
        const x1 = x0 + dx;
        const base = k * strideZ + j * strideY + i;

        const cIdx = [
          base,
          base + 1,
          base + strideY + 1,
          base + strideY,
          base + strideZ,
          base + strideZ + 1,
          base + strideZ + strideY + 1,
          base + strideZ + strideY,
        ];

        // Early-out: both F1 and F2 must change sign inside this cube
        let p1 = false, n1 = false, p2 = false, n2 = false, ok = true;
        for (let c = 0; c < 8; c++) {
          const v1 = f1Vals[cIdx[c]];
          const v2 = f2Vals[cIdx[c]];
          if (!Number.isFinite(v1) || !Number.isFinite(v2)) {
            ok = false;
            break;
          }
          if (v1 >= 0) p1 = true;
          if (v1 <= 0) n1 = true;
          if (v2 >= 0) p2 = true;
          if (v2 <= 0) n2 = true;
        }
        if (!ok || !p1 || !n1 || !p2 || !n2) continue;

        const cp: Vec3[] = [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y1, z0],
          [x0, y1, z0],
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ];

        for (let t = 0; t < 6; t++) {
          const tet = CUBE_TETS[t];
          const hits: Vec3[] = [];

          for (let f = 0; f < 4; f++) {
            const [la, lb, lc] = faces[f];
            const ia = tet[la];
            const ib = tet[lb];
            const ic = tet[lc];

            const a0 = f1Vals[cIdx[ia]];
            const a1 = f1Vals[cIdx[ib]] - a0;
            const a2 = f1Vals[cIdx[ic]] - a0;

            const b0 = f2Vals[cIdx[ia]];
            const b1 = f2Vals[cIdx[ib]] - b0;
            const b2 = f2Vals[cIdx[ic]] - b0;

            // Solve: a1*u + a2*v = -a0, b1*u + b2*v = -b0
            const det = a1 * b2 - a2 * b1;
            if (Math.abs(det) < 1e-11) continue;
            const u = (-a0 * b2 + a2 * b0) / det;
            const v = (-a1 * b0 + a0 * b1) / det;
            if (u >= -eps && v >= -eps && u + v <= 1 + eps) {
              const uc = Math.max(0, Math.min(1, u));
              const vc = Math.max(0, Math.min(1 - uc, v));
              const wc = 1 - uc - vc;
              const pa = cp[ia];
              const pb = cp[ib];
              const pc = cp[ic];
              const pt: Vec3 = [
                wc * pa[0] + uc * pb[0] + vc * pc[0],
                wc * pa[1] + uc * pb[1] + vc * pc[1],
                wc * pa[2] + uc * pb[2] + vc * pc[2],
              ];
              // Avoid duplicate vertex hits on shared edges
              if (
                !hits.some(
                  (hPt) =>
                    Math.hypot(hPt[0] - pt[0], hPt[1] - pt[1], hPt[2] - pt[2]) < 1e-4
                )
              ) {
                hits.push(pt);
              }
            }
          }

          if (hits.length >= 2) {
            const clipped = clipSegment3D(hits[0], hits[1], insideAll);
            if (clipped) segs.push(clipped);
          }
        }
      }
    }
  }

  return segs;
}
