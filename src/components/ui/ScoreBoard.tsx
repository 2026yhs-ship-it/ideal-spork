import { useGameStore } from '../../store/gameStore';

export function ScoreBoard() {
  const frames = useGameStore((state) => state.frames);
  const currentFrame = useGameStore((state) => state.currentFrame);
  const totalScore = useGameStore((state) => state.totalScore);
  const gameOver = useGameStore((state) => state.gameOver);

  const getFrameDisplay = (frameIndex: number) => {
    const frame = frames[frameIndex];
    if (!frame || frame.rolls.length === 0) return ['', ''];
    
    if (frameIndex < 9) {
      const first = frame.rolls[0];
      const second = frame.rolls[1];
      
      if (first === 10) return ['', 'X'];
      if (first !== undefined && second !== undefined) {
        if (first + second === 10) return [first.toString(), '/'];
        return [first.toString(), second.toString()];
      }
      if (first !== undefined) return [first.toString(), ''];
      return ['', ''];
    } else {
      // 10번째 프레임
      return frame.rolls.map(roll => {
        if (roll === 10) return 'X';
        return roll?.toString() || '';
      });
    }
  };

  return (
    <div style={{
      position: 'absolute',
      top: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(255, 255, 255, 0.95)',
      padding: '20px',
      borderRadius: '15px',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
      zIndex: 10,
      fontFamily: 'Arial, sans-serif',
    }}>
      <div style={{
        display: 'flex',
        gap: '5px',
        marginBottom: '15px',
      }}>
        {frames.map((frame, index) => {
          const display = getFrameDisplay(index);
          const isActive = currentFrame === index;
          
          return (
            <div
              key={index}
              style={{
                width: index < 9 ? '60px' : '90px',
                border: '2px solid #333',
                borderRadius: '8px',
                overflow: 'hidden',
                background: isActive ? '#ffffcc' : 'white',
              }}
            >
              <div style={{
                background: '#4169e1',
                color: 'white',
                textAlign: 'center',
                padding: '3px',
                fontSize: '14px',
                fontWeight: 'bold',
              }}>
                {index + 1}
              </div>
              
              <div style={{
                display: 'flex',
                borderBottom: '1px solid #ccc',
                height: '30px',
              }}>
                {index < 9 ? (
                  <>
                    <div style={{
                      flex: 1,
                      borderRight: '1px solid #ccc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '16px',
                      fontWeight: 'bold',
                    }}>
                      {display[0]}
                    </div>
                    <div style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '16px',
                      fontWeight: 'bold',
                    }}>
                      {display[1]}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{
                      flex: 1,
                      borderRight: '1px solid #ccc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: 'bold',
                    }}>
                      {display[0]}
                    </div>
                    <div style={{
                      flex: 1,
                      borderRight: '1px solid #ccc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: 'bold',
                    }}>
                      {display[1]}
                    </div>
                    <div style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: 'bold',
                    }}>
                      {display[2]}
                    </div>
                  </>
                )}
              </div>
              
              <div style={{
                textAlign: 'center',
                padding: '5px',
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#333',
              }}>
                {frame.score || ''}
              </div>
            </div>
          );
        })}
      </div>
      
      <div style={{
        textAlign: 'center',
        fontSize: '24px',
        fontWeight: 'bold',
        color: '#4169e1',
        marginTop: '10px',
      }}>
        Total: {totalScore}
      </div>
      
      {gameOver && (
        <div style={{
          textAlign: 'center',
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#ff4444',
          marginTop: '10px',
        }}>
          Game Over!
        </div>
      )}
    </div>
  );
}
