import { Suspense, useState, useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/cannon';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { BowlingLane } from './BowlingLane';
import { BowlingBall } from './BowlingBall';
import { BowlingPin } from './BowlingPin';
import { CameraController } from './CameraController';
import { Effects } from './Effects';
import { useGameStore } from '../../store/gameStore';
import { useSound } from '../../hooks/useSound';

export function GameScene() {
  const recordRoll = useGameStore((state) => state.recordRoll);
  const resetPins = useGameStore((state) => state.resetPins);
  const currentRoll = useGameStore((state) => state.currentRoll);
  const [pinsKnockedDown, setPinsKnockedDown] = useState(0);
  const [strikeCount, setStrikeCount] = useState(0);
  const [spareCount, setSpareCount] = useState(0);
  const [pinResetKey, setPinResetKey] = useState(0);
  const { playRollSound, playHitSound, playStrikeSound, playSpareSound } = useSound();
  const previousPinsRef = useRef(0);

  // 핀 위치 설정 (표준 볼링 배열)
  const pinPositions: [number, number, number][] = [
    [0, 0.3, -10],          // 1번 핀
    [-0.3, 0.3, -10.5],     // 2번 핀
    [0.3, 0.3, -10.5],      // 3번 핀
    [-0.6, 0.3, -11],       // 4번 핀
    [0, 0.3, -11],          // 5번 핀
    [0.6, 0.3, -11],        // 6번 핀
    [-0.9, 0.3, -11.5],     // 7번 핀
    [-0.3, 0.3, -11.5],     // 8번 핀
    [0.3, 0.3, -11.5],      // 9번 핀
    [0.9, 0.3, -11.5],      // 10번 핀
  ];

  const handlePinFall = useCallback(() => {
    setPinsKnockedDown((prev) => {
      const newCount = prev + 1;
      playHitSound();
      return newCount;
    });
  }, [playHitSound]);

  const handleBallThrow = useCallback(() => {
    playRollSound();
    previousPinsRef.current = pinsKnockedDown;
    
    setTimeout(() => {
      const pinsThisRoll = pinsKnockedDown;
      recordRoll(pinsThisRoll);
      
      // 첫 번째 투구에서 스트라이크
      if (currentRoll === 0 && pinsThisRoll === 10) {
        playStrikeSound();
        setStrikeCount(prev => prev + 1);
      }
      // 두 번째 투구에서 스페어
      else if (currentRoll === 1 && previousPinsRef.current + pinsThisRoll === 10) {
        playSpareSound();
        setSpareCount(prev => prev + 1);
      }
      
      setTimeout(() => {
        setPinsKnockedDown(0);
        resetPins();
        // 핀 재생성을 위해 key 변경
        setPinResetKey(prev => prev + 1);
      }, 3000);
    }, 4000);
  }, [pinsKnockedDown, currentRoll, recordRoll, resetPins, playRollSound, playStrikeSound, playSpareSound]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Effects strikeCount={strikeCount} spareCount={spareCount} />
      
      <Canvas shadows>
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[0, 3, 12]} fov={60} />
          <CameraController />
          <OrbitControls 
            enablePan={false}
            minDistance={8}
            maxDistance={20}
            maxPolarAngle={Math.PI / 2.5}
            enabled={false}
          />
          
          {/* 조명 */}
          <ambientLight intensity={0.5} />
          <directionalLight
            position={[10, 10, 5]}
            intensity={1}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <spotLight
            position={[0, 10, -10]}
            angle={0.6}
            penumbra={1}
            intensity={1}
            castShadow
          />
          
          {/* 환경 */}
          <Environment preset="city" />
          
          {/* 배경 색상 */}
          <color attach="background" args={['#87ceeb']} />
          
          {/* 물리 엔진 */}
          <Physics
            gravity={[0, -25, 0]}
            iterations={20}
            defaultContactMaterial={{
              friction: 0.3,
              restitution: 0.2,
            }}
          >
            <BowlingLane />
            <BowlingBall onThrow={handleBallThrow} />
            
            {pinPositions.map((position, index) => (
              <BowlingPin
                key={`${index}-${pinResetKey}`}
                position={position}
                onFall={handlePinFall}
              />
            ))}
          </Physics>
        </Suspense>
      </Canvas>
    </div>
  );
}
