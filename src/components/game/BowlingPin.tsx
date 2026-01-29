import { useRef, useEffect } from 'react';
import { useCompoundBody } from '@react-three/cannon';
import * as THREE from 'three';

interface BowlingPinProps {
  position: [number, number, number];
  onFall?: () => void;
}

export function BowlingPin({ position, onFall }: BowlingPinProps) {
  const [ref, api] = useCompoundBody(() => ({
    mass: 0.8,
    position,
    shapes: [
      { type: 'Sphere', position: [0, 0, 0], args: [0.12] },
      { type: 'Cylinder', position: [0, 0.15, 0], args: [0.05, 0.05, 0.3, 8] },
      { type: 'Sphere', position: [0, 0.3, 0], args: [0.08] },
    ],
    linearDamping: 0.1,
    angularDamping: 0.1,
    material: {
      friction: 0.3,
      restitution: 0.4,
    },
  }));

  const hasFallen = useRef(false);

  useEffect(() => {
    const unsubscribe = api.rotation.subscribe((rotation) => {
      const [x, y, z] = rotation;
      const tiltAngle = Math.abs(Math.atan2(x, z));
      
      if (!hasFallen.current && tiltAngle > Math.PI / 4) {
        hasFallen.current = true;
        if (onFall) {
          setTimeout(onFall, 100);
        }
      }
    });

    return () => unsubscribe();
  }, [api, onFall]);

  return (
    <group ref={ref as any} castShadow>
      {/* 핀 하단 */}
      <mesh position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial 
          color="#ffffff" 
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      
      {/* 핀 몸통 */}
      <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.3, 8]} />
        <meshStandardMaterial 
          color="#ffffff" 
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      
      {/* 핀 상단 */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial 
          color="#ffffff" 
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      
      {/* 빨간 줄무늬 */}
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.053, 0.053, 0.05, 8]} />
        <meshStandardMaterial color="#ff4444" />
      </mesh>
    </group>
  );
}
