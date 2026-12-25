import React, { useMemo } from 'react';
import * as THREE from 'three';

interface Arrow3DProps {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  radius?: number;
  headLength?: number;
  headRadius?: number;
}

export const Arrow3D: React.FC<Arrow3DProps> = ({
  start,
  end,
  color,
  radius = 0.032,
  headLength = 0.22,
  headRadius = 0.085,
}) => {
  const { position, quaternion, shaftLen, tipPos, valid } = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(e, s);
    const len = dir.length();
    if (len < 1e-4) {
      return {
        position: s,
        quaternion: new THREE.Quaternion(),
        shaftLen: 0,
        tipPos: e,
        valid: false,
      };
    }
    const unit = dir.clone().normalize();
    const actualHead = Math.min(headLength, len * 0.45);
    const sLen = Math.max(0.001, len - actualHead);

    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      unit
    );
    const mid = s.clone().addScaledVector(unit, sLen / 2);
    const tip = s.clone().addScaledVector(unit, sLen + actualHead / 2);

    return {
      position: mid,
      quaternion: quat,
      shaftLen: sLen,
      tipPos: tip,
      valid: true,
    };
  }, [start, end, headLength]);

  if (!valid) return null;

  const actualHead = Math.min(
    headLength,
    new THREE.Vector3(...end).distanceTo(new THREE.Vector3(...start)) * 0.45
  );

  return (
    <group>
      <mesh position={position} quaternion={quaternion}>
        <cylinderGeometry args={[radius, radius, shaftLen, 14]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh position={tipPos} quaternion={quaternion}>
        <coneGeometry args={[headRadius, actualHead, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.05} />
      </mesh>
    </group>
  );
};
