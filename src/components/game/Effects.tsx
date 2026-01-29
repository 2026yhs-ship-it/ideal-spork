import { useState, useEffect } from 'react';

interface EffectsProps {
  strikeCount?: number;
  spareCount?: number;
}

export function Effects({ strikeCount = 0, spareCount = 0 }: EffectsProps) {
  const [showStrike, setShowStrike] = useState(false);
  const [showSpare, setShowSpare] = useState(false);

  useEffect(() => {
    if (strikeCount > 0) {
      setShowStrike(true);
      const timer = setTimeout(() => setShowStrike(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [strikeCount]);

  useEffect(() => {
    if (spareCount > 0) {
      setShowSpare(true);
      const timer = setTimeout(() => setShowSpare(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [spareCount]);

  return (
    <>
      {showStrike && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 1000,
          animation: 'strikeEffect 2s ease-out',
          pointerEvents: 'none',
        }}>
          <div style={{
            fontSize: '120px',
            fontWeight: 'bold',
            color: '#ffd700',
            textShadow: `
              0 0 20px rgba(255, 215, 0, 0.8),
              0 0 40px rgba(255, 215, 0, 0.6),
              0 0 60px rgba(255, 215, 0, 0.4),
              5px 5px 10px rgba(0, 0, 0, 0.5)
            `,
            WebkitTextStroke: '2px #ff8800',
          }}>
            STRIKE!
          </div>
          <div style={{
            fontSize: '40px',
            textAlign: 'center',
            color: '#fff',
            textShadow: '2px 2px 4px rgba(0, 0, 0, 0.5)',
            marginTop: '10px',
          }}>
            🎳 완벽해요! 🎳
          </div>
        </div>
      )}

      {showSpare && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 1000,
          animation: 'spareEffect 2s ease-out',
          pointerEvents: 'none',
        }}>
          <div style={{
            fontSize: '100px',
            fontWeight: 'bold',
            color: '#4169e1',
            textShadow: `
              0 0 20px rgba(65, 105, 225, 0.8),
              0 0 40px rgba(65, 105, 225, 0.6),
              5px 5px 10px rgba(0, 0, 0, 0.5)
            `,
            WebkitTextStroke: '2px #1e3a8a',
          }}>
            SPARE!
          </div>
          <div style={{
            fontSize: '35px',
            textAlign: 'center',
            color: '#fff',
            textShadow: '2px 2px 4px rgba(0, 0, 0, 0.5)',
            marginTop: '10px',
          }}>
            👍 훌륭해요! 👍
          </div>
        </div>
      )}

      <style>{`
        @keyframes strikeEffect {
          0% {
            transform: translate(-50%, -50%) scale(0) rotate(-15deg);
            opacity: 0;
          }
          30% {
            transform: translate(-50%, -50%) scale(1.3) rotate(5deg);
            opacity: 1;
          }
          60% {
            transform: translate(-50%, -50%) scale(1) rotate(-2deg);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.1) rotate(0deg);
            opacity: 0;
          }
        }

        @keyframes spareEffect {
          0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 0;
          }
          40% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 1;
          }
          70% {
            transform: translate(-50%, -50%) scale(0.95);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0;
          }
        }
      `}</style>
    </>
  );
}
