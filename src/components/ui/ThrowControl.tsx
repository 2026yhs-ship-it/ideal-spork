import { useState, useRef, useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';

export function ThrowControl() {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [power, setPower] = useState(0);
  const [angle, setAngle] = useState(0);
  
  const setThrowPower = useGameStore((state) => state.setThrowPower);
  const setThrowAngle = useGameStore((state) => state.setThrowAngle);
  const throwBall = useGameStore((state) => state.throwBall);
  const ballThrown = useGameStore((state) => state.ballThrown);
  const gameOver = useGameStore((state) => state.gameOver);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (ballThrown || gameOver) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const deltaY = dragStart.y - e.clientY;
    const deltaX = e.clientX - dragStart.x;
    
    const calculatedPower = Math.max(0, Math.min(100, deltaY / 3));
    const calculatedAngle = Math.max(-30, Math.min(30, deltaX / 5));
    
    setPower(calculatedPower);
    setAngle(calculatedAngle);
  };

  const handleMouseUp = () => {
    if (!isDragging || ballThrown || gameOver) return;
    
    setIsDragging(false);
    
    if (power > 10) {
      setThrowPower(power);
      setThrowAngle(angle);
      throwBall();
      
      setTimeout(() => {
        setPower(0);
        setAngle(0);
      }, 500);
    } else {
      setPower(0);
      setAngle(0);
    }
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{
        position: 'absolute',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '400px',
        height: '150px',
        background: 'rgba(255, 255, 255, 0.9)',
        borderRadius: '15px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
        cursor: ballThrown || gameOver ? 'not-allowed' : 'grab',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
        userSelect: 'none',
      }}
    >
      {!ballThrown && !gameOver && (
        <>
          <div style={{
            fontSize: '18px',
            fontWeight: 'bold',
            color: '#333',
            marginBottom: '10px',
          }}>
            {isDragging ? '던지는 중...' : '클릭하고 위로 드래그해서 던지기'}
          </div>
          
          {isDragging && (
            <>
              <div style={{
                width: '100%',
                padding: '0 20px',
                marginBottom: '10px',
              }}>
                <div style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                }}>
                  파워: {Math.round(power)}%
                </div>
                <div style={{
                  width: '100%',
                  height: '20px',
                  background: '#e0e0e0',
                  borderRadius: '10px',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    width: `${power}%`,
                    height: '100%',
                    background: power > 70 ? '#ff4444' : power > 40 ? '#ffa500' : '#4169e1',
                    transition: 'width 0.1s',
                  }} />
                </div>
              </div>
              
              <div style={{
                width: '100%',
                padding: '0 20px',
              }}>
                <div style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                }}>
                  각도: {Math.round(angle)}°
                </div>
                <div style={{
                  width: '100%',
                  height: '20px',
                  background: '#e0e0e0',
                  borderRadius: '10px',
                  position: 'relative',
                }}>
                  <div style={{
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    width: '2px',
                    height: '100%',
                    background: '#999',
                  }} />
                  <div style={{
                    position: 'absolute',
                    left: `${50 + (angle / 30) * 50}%`,
                    top: '50%',
                    width: '10px',
                    height: '10px',
                    background: '#4169e1',
                    borderRadius: '50%',
                    transform: 'translate(-50%, -50%)',
                  }} />
                </div>
              </div>
            </>
          )}
        </>
      )}
      
      {ballThrown && (
        <div style={{
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#4169e1',
        }}>
          공이 굴러가는 중...
        </div>
      )}
      
      {gameOver && (
        <div style={{
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#ff4444',
        }}>
          게임 종료
        </div>
      )}
    </div>
  );
}
