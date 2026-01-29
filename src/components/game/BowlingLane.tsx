import { useRef } from 'react';
import { useBox } from '@react-three/cannon';
import * as THREE from 'three';

export function BowlingLane() {
  // 바닥 (레인) - 물리 충돌만 있고 보이지 않음
  const [floorRef] = useBox(() => ({
    type: 'Static',
    position: [0, -0.1, 0],
    args: [3, 0.2, 25],
  }));
  
  // 가터 (좌)
  const [gutterLeftRef] = useBox(() => ({
    type: 'Static',
    position: [-1.6, 0.2, 0],
    args: [0.2, 0.4, 25],
  }));
  
  // 가터 (우)
  const [gutterRightRef] = useBox(() => ({
    type: 'Static',
    position: [1.6, 0.2, 0],
    args: [0.2, 0.4, 25],
  }));
  
  // 뒷벽
  const [backWallRef] = useBox(() => ({
    type: 'Static',
    position: [0, 1, -13],
    args: [5, 4, 1],
  }));

  return (
    <group>
      {/* 레인 바닥 - 보이지 않음 (물리 충돌용) */}
      <mesh ref={floorRef as any} receiveShadow visible={false}>
        <boxGeometry args={[3, 0.2, 25]} />
        <meshStandardMaterial color="#d4a574" />
      </mesh>
      
      {/* 레인 표면 (실제 보이는 바닥) */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.8, 24]} />
        <meshStandardMaterial 
          color="#e8c9a0" 
          roughness={0.1}
          metalness={0.3}
        />
      </mesh>
      
      {/* 가이드 라인 */}
      {[...Array(5)].map((_, i) => (
        <mesh key={i} position={[-1 + i * 0.5, 0.01, -5]}>
          <boxGeometry args={[0.02, 0.01, 15]} />
          <meshStandardMaterial color="#8b7355" />
        </mesh>
      ))}
      
      {/* 좌측 가터 */}
      <mesh ref={gutterLeftRef as any}>
        <boxGeometry args={[0.2, 0.4, 25]} />
        <meshStandardMaterial color="#4a4a4a" />
      </mesh>
      
      {/* 우측 가터 */}
      <mesh ref={gutterRightRef as any}>
        <boxGeometry args={[0.2, 0.4, 25]} />
        <meshStandardMaterial color="#4a4a4a" />
      </mesh>
      
      {/* 뒷벽 */}
      <mesh ref={backWallRef as any}>
        <boxGeometry args={[5, 4, 1]} />
        <meshStandardMaterial color="#e8e8ff" />
      </mesh>
      
      {/* 핀 영역 표시 */}
      <mesh position={[0, 0.01, -10]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshStandardMaterial 
          color="#ff6b6b" 
          transparent 
          opacity={0.2}
        />
      </mesh>
      
      {/* 조명 효과 */}
      <pointLight position={[0, 5, -10]} intensity={1} color="#fff" />
      <pointLight position={[0, 5, 0]} intensity={0.5} color="#fff" />
    </group>
  );
}
