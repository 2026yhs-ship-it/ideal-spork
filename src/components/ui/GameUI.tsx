import { useGameStore } from '../../store/gameStore';

export function GameUI() {
  const resetGame = useGameStore((state) => state.resetGame);
  const currentFrame = useGameStore((state) => state.currentFrame);
  const gameOver = useGameStore((state) => state.gameOver);

  return (
    <>
      {/* 게임 정보 */}
      <div style={{
        position: 'absolute',
        top: '120px',
        right: '20px',
        background: 'rgba(255, 255, 255, 0.9)',
        padding: '15px',
        borderRadius: '10px',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)',
        zIndex: 10,
      }}>
        <div style={{
          fontSize: '16px',
          fontWeight: 'bold',
          color: '#333',
          marginBottom: '10px',
        }}>
          🎳 현재 프레임: {currentFrame + 1}/10
        </div>
        
        <button
          onClick={resetGame}
          style={{
            width: '100%',
            padding: '10px',
            background: '#4169e1',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            fontSize: '14px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#3151b1'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#4169e1'}
        >
          새 게임
        </button>
      </div>

      {/* 게임 타이틀 */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        zIndex: 10,
      }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: 'bold',
          color: 'white',
          textShadow: '2px 2px 4px rgba(0, 0, 0, 0.5)',
          margin: 0,
        }}>
          🎳 Wii 볼링
        </h1>
        <p style={{
          fontSize: '14px',
          color: 'white',
          textShadow: '1px 1px 2px rgba(0, 0, 0, 0.5)',
          margin: '5px 0 0 0',
        }}>
          클릭하고 위로 드래그해서 공을 던지세요!
        </p>
      </div>

      {/* 게임 오버 화면 */}
      {gameOver && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
        }}>
          <div style={{
            background: 'white',
            padding: '40px',
            borderRadius: '20px',
            textAlign: 'center',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
          }}>
            <h2 style={{
              fontSize: '48px',
              fontWeight: 'bold',
              color: '#4169e1',
              margin: '0 0 20px 0',
            }}>
              게임 종료!
            </h2>
            <p style={{
              fontSize: '24px',
              color: '#666',
              margin: '0 0 30px 0',
            }}>
              최종 점수: <strong style={{ color: '#4169e1' }}>
                {useGameStore.getState().totalScore}
              </strong>
            </p>
            <button
              onClick={resetGame}
              style={{
                padding: '15px 40px',
                background: '#4169e1',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '18px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#3151b1'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#4169e1'}
            >
              다시 시작
            </button>
          </div>
        </div>
      )}
    </>
  );
}
