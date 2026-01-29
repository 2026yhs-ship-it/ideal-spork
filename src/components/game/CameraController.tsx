import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';

export function CameraController() {
  const { camera } = useThree();
  const ballThrown = useGameStore((state) => state.ballThrown);
  const targetPosition = useRef(new THREE.Vector3(0, 3, 12));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, -5));

  useEffect(() => {
    if (ballThrown) {
      // 공을 던졌을 때 카메라가 공을 따라가도록
      targetPosition.current.set(0, 2, 5);
      targetLookAt.current.set(0, 0, -10);
      
      // 4초 후 원래 위치로
      setTimeout(() => {
        targetPosition.current.set(0, 3, 12);
        targetLookAt.current.set(0, 0, -5);
      }, 4000);
    }
  }, [ballThrown]);

  useFrame(() => {
    // 부드러운 카메라 이동
    camera.position.lerp(targetPosition.current, 0.05);
    
    const currentLookAt = new THREE.Vector3();
    camera.getWorldDirection(currentLookAt);
    currentLookAt.multiplyScalar(10).add(camera.position);
    currentLookAt.lerp(targetLookAt.current, 0.05);
    camera.lookAt(currentLookAt);
  });

  return null;
}
