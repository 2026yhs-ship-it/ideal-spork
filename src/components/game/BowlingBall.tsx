import { useRef, useEffect } from 'react';
import { useSphere } from '@react-three/cannon';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';

interface BowlingBallProps {
  onThrow?: (power: number, angle: number) => void;
}

export function BowlingBall({ onThrow }: BowlingBallProps) {
  const ballThrown = useGameStore((state) => state.ballThrown);
  const throwPower = useGameStore((state) => state.throwPower);
  const throwAngle = useGameStore((state) => state.throwAngle);
  
  const [ref, api] = useSphere(() => ({
    mass: 7,
    position: [0, 0.3, 10],
    args: [0.25],
    material: {
      friction: 0.3,
      restitution: 0.05,
    },
    linearDamping: 0.2,
    angularDamping: 0.2,
  }));

  const hasThrown = useRef(false);

  useEffect(() => {
    if (ballThrown && !hasThrown.current) {
      hasThrown.current = true;
      
      // 파워와 각도에 따라 공 던지기
      const power = Math.max(15, Math.min(35, throwPower));
      const angleRad = (throwAngle * Math.PI) / 180;
      
      api.velocity.set(
        Math.sin(angleRad) * power * 0.5,
        0,
        -power * 1.5
      );
      
      // 스핀 추가
      api.angularVelocity.set(
        Math.random() * 2 - 1,
        0,
        Math.random() * 2 - 1
      );
      
      if (onThrow) {
        onThrow(power, throwAngle);
      }
      
      // 5초 후 리셋
      setTimeout(() => {
        hasThrown.current = false;
        api.position.set(0, 0.3, 10);
        api.velocity.set(0, 0, 0);
        api.angularVelocity.set(0, 0, 0);
      }, 5000);
    }
  }, [ballThrown, throwPower, throwAngle, api, onThrow]);

  return (
    <mesh ref={ref as any} castShadow>
      <sphereGeometry args={[0.25, 32, 32]} />
      <meshStandardMaterial 
        color="#4169e1" 
        roughness={0.4}
        metalness={0.6}
      />
      {/* 공 무늬 */}
      <mesh position={[0, 0, 0.26]}>
        <circleGeometry args={[0.05, 16]} />
        <meshStandardMaterial color="#1e3a8a" />
      </mesh>
      <mesh position={[0.15, 0, 0.2]}>
        <circleGeometry args={[0.03, 16]} />
        <meshStandardMaterial color="#1e3a8a" />
      </mesh>
      <mesh position={[-0.15, 0, 0.2]}>
        <circleGeometry args={[0.03, 16]} />
        <meshStandardMaterial color="#1e3a8a" />
      </mesh>
    </mesh>
  );
}
