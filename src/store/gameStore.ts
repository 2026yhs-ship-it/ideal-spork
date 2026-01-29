import { create } from 'zustand';

export interface Frame {
  rolls: number[];
  score: number;
}

interface GameState {
  currentFrame: number;
  currentRoll: number;
  frames: Frame[];
  totalScore: number;
  gameOver: boolean;
  throwPower: number;
  throwAngle: number;
  ballThrown: boolean;
  pinsDown: boolean[];
  
  // Actions
  resetGame: () => void;
  setThrowPower: (power: number) => void;
  setThrowAngle: (angle: number) => void;
  throwBall: () => void;
  recordRoll: (pinsKnocked: number) => void;
  resetPins: () => void;
}

const calculateScore = (frames: Frame[]): number => {
  let total = 0;
  
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    
    if (i < 9) {
      // 1-9 프레임
      if (frame.rolls[0] === 10) {
        // Strike
        total += 10;
        if (frames[i + 1]) {
          total += frames[i + 1].rolls[0] || 0;
          total += frames[i + 1].rolls[1] || frames[i + 2]?.rolls[0] || 0;
        }
      } else if ((frame.rolls[0] || 0) + (frame.rolls[1] || 0) === 10) {
        // Spare
        total += 10;
        if (frames[i + 1]) {
          total += frames[i + 1].rolls[0] || 0;
        }
      } else {
        // Open frame
        total += (frame.rolls[0] || 0) + (frame.rolls[1] || 0);
      }
    } else {
      // 10번째 프레임
      total += frame.rolls.reduce((sum, roll) => sum + (roll || 0), 0);
    }
  }
  
  return total;
};

export const useGameStore = create<GameState>((set, get) => ({
  currentFrame: 0,
  currentRoll: 0,
  frames: Array(10).fill(null).map(() => ({ rolls: [], score: 0 })),
  totalScore: 0,
  gameOver: false,
  throwPower: 0,
  throwAngle: 0,
  ballThrown: false,
  pinsDown: Array(10).fill(false),
  
  resetGame: () => set({
    currentFrame: 0,
    currentRoll: 0,
    frames: Array(10).fill(null).map(() => ({ rolls: [], score: 0 })),
    totalScore: 0,
    gameOver: false,
    throwPower: 0,
    throwAngle: 0,
    ballThrown: false,
    pinsDown: Array(10).fill(false),
  }),
  
  setThrowPower: (power: number) => set({ throwPower: power }),
  setThrowAngle: (angle: number) => set({ throwAngle: angle }),
  
  throwBall: () => set({ ballThrown: true }),
  
  recordRoll: (pinsKnocked: number) => {
    const { currentFrame, currentRoll, frames } = get();
    
    if (currentFrame >= 10) return;
    
    const newFrames = [...frames];
    newFrames[currentFrame].rolls[currentRoll] = pinsKnocked;
    
    let nextFrame = currentFrame;
    let nextRoll = currentRoll + 1;
    
    // 10번째 프레임이 아닌 경우
    if (currentFrame < 9) {
      if (pinsKnocked === 10 || nextRoll === 2) {
        nextFrame++;
        nextRoll = 0;
      }
    } else {
      // 10번째 프레임
      const frameTotal = newFrames[9].rolls.reduce((sum, roll) => sum + (roll || 0), 0);
      if (nextRoll === 2 && frameTotal < 10) {
        nextFrame = 10; // 게임 종료
      } else if (nextRoll === 3) {
        nextFrame = 10; // 게임 종료
      }
    }
    
    const totalScore = calculateScore(newFrames);
    
    set({
      frames: newFrames,
      currentFrame: nextFrame,
      currentRoll: nextRoll,
      totalScore,
      gameOver: nextFrame >= 10,
      ballThrown: false,
    });
  },
  
  resetPins: () => set({ pinsDown: Array(10).fill(false) }),
}));
