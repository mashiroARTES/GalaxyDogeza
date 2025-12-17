import React, { useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { PowerGauge } from './components/PowerGauge';
import { GameState } from './types';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [power, setPower] = useState(0);
  const [finalScore, setFinalScore] = useState<{ depth: number, rank: string } | null>(null);

  const startGame = () => {
    setGameState(GameState.CHARGING);
    setPower(0);
    setFinalScore(null);
  };

  const handlePowerLock = (lockedPower: number) => {
    setPower(lockedPower);
    setGameState(GameState.DOGEZA);
    // Animation is handled by GameCanvas, which calls onAnimationComplete
  };

  const calculateRank = (depth: number) => {
    if (depth < 1) return "新入社員レベル（反省不足）";
    if (depth < 100) return "係長クラスの謝罪";
    if (depth < 1000) return "社長級の謝罪";
    if (depth < 5000) return "世界的謝罪会見";
    if (depth < 20000) return "地球を救う土下座";
    return "全宇宙が泣いた謝罪";
  };

  const handleAnimationComplete = (finalDepth: number) => {
    // Determine visuals units
    setFinalScore({
      depth: Math.floor(finalDepth),
      rank: calculateRank(finalDepth)
    });
    setGameState(GameState.RESULT);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden select-none">
      <GameCanvas 
        gameState={gameState} 
        power={power} 
        onAnimationComplete={handleAnimationComplete}
      />

      <PowerGauge gameState={gameState} onPowerLock={handlePowerLock} />

      {/* --- UI LAYER --- */}

      {/* Start Screen */}
      {gameState === GameState.IDLE && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm text-white animate-fade-in">
          <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-red-600 mb-8 tracking-tighter drop-shadow-[0_5px_5px_rgba(255,255,255,0.5)] text-center">
            銀河級<br/>ドゲザ
          </h1>
          <p className="text-xl md:text-2xl mb-8 font-light text-center max-w-md px-4">
            上司が激怒している。<br/>
            <span className="font-bold text-yellow-300">ゲージを止めて</span> 誠意を見せつけろ！
          </p>
          <button 
            onClick={startGame}
            className="px-12 py-6 bg-red-600 hover:bg-red-500 text-white font-bold text-2xl rounded-full shadow-[0_0_20px_rgba(255,0,0,0.6)] transition-all hover:scale-110 active:scale-95 border-4 border-white"
          >
            謝罪を開始する
          </button>
        </div>
      )}

      {/* In-Game Instructions (Charging) */}
      {gameState === GameState.CHARGING && (
        <div className="absolute top-20 w-full text-center z-20 pointer-events-none">
           <h2 className="text-4xl text-white font-black drop-shadow-lg animate-bounce">
             クリックで土下座！
           </h2>
        </div>
      )}

      {/* Result Screen */}
      {gameState === GameState.RESULT && finalScore && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/80 text-white p-4">
          <div className="text-yellow-400 text-2xl font-bold mb-2 uppercase tracking-widest">
            謝罪結果
          </div>
          
          <div className="text-7xl md:text-9xl font-black mb-4 font-comic text-center leading-none text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]">
             {finalScore.depth > 10000 ? 
               `${(finalScore.depth / 9460).toFixed(2)} 光年` : 
               finalScore.depth > 1000 ? `${(finalScore.depth / 1000).toFixed(2)} km` :
               `${finalScore.depth} m`
             }
          </div>

          <div className="text-3xl md:text-4xl text-center font-bold text-red-500 mb-8 border-t-4 border-b-4 border-red-500 py-4 bg-black">
            {finalScore.rank}
          </div>

          {power < 30 && (
             <div className="text-gray-400 mb-6 text-xl">
                「誠意が全く感じられない...」
             </div>
          )}

          <button 
            onClick={startGame}
            className="px-10 py-4 bg-white text-black font-bold text-xl rounded shadow-lg hover:bg-gray-200 transition-colors"
          >
            もう一度謝る
          </button>
        </div>
      )}

      {/* Overlay Effects */}
      {/* Click Area for Gauge Stop (Invisible, covers screen) */}
      {gameState === GameState.CHARGING && (
          <div 
            className="absolute inset-0 z-10 cursor-pointer" 
            onClick={() => { /* Handled by PowerGauge internal logic via prop pass-through if we wanted, but PowerGauge is absolute positioned. 
            For better UX on mobile, let's make the whole screen clickable for the gauge. */
                const gaugeButton = document.querySelector('button[aria-label="Stop Gauge"]') as HTMLButtonElement;
                if(gaugeButton) gaugeButton.click();
            }}
          ></div>
      )}
    </div>
  );
}