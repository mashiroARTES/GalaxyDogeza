import React, { useEffect, useRef, useState } from 'react';
import { GameState } from '../types';

interface PowerGaugeProps {
  gameState: GameState;
  onPowerLock: (power: number) => void;
}

export const PowerGauge: React.FC<PowerGaugeProps> = ({ gameState, onPowerLock }) => {
  const [displayPower, setDisplayPower] = useState(0);
  const requestRef = useRef<number>();
  const startTimeRef = useRef<number>(0);
  
  // Configuration
  const SPEED_FACTOR = 0.008; // Speed of oscillation

  const calculatePower = (time: number) => {
    // Uses a sine wave mapped to 0-100
    // Math.sin oscillates between -1 and 1. 
    // We adjust it to be 0 to 1, then multiply by 100.
    const raw = Math.sin(time * SPEED_FACTOR);
    // Make it sharper at the top for difficulty
    const adjusted = Math.pow(Math.abs(raw), 0.8); 
    return Math.floor(adjusted * 100);
  };

  const animate = (time: number) => {
    if (gameState === GameState.CHARGING) {
      const power = calculatePower(time);
      setDisplayPower(power);
      requestRef.current = requestAnimationFrame(animate);
    }
  };

  useEffect(() => {
    if (gameState === GameState.CHARGING) {
      startTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(animate);
    } else if (gameState === GameState.IDLE) {
      setDisplayPower(0);
    }
    
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState]);

  const handleClick = () => {
    if (gameState === GameState.CHARGING) {
      onPowerLock(displayPower);
    }
  };

  // Color gradient for the bar
  const getBarColor = (p: number) => {
    if (p < 30) return 'bg-blue-500';
    if (p < 70) return 'bg-yellow-400';
    if (p < 90) return 'bg-orange-500';
    return 'bg-red-600 animate-pulse';
  };

  if (gameState !== GameState.CHARGING && gameState !== GameState.DOGEZA && gameState !== GameState.RESULT) {
    return null;
  }

  return (
    <div className="absolute top-1/2 right-4 transform -translate-y-1/2 h-64 w-12 bg-gray-800 border-4 border-white rounded-lg overflow-hidden flex flex-col justify-end z-20 shadow-xl">
      <div 
        className={`w-full transition-all duration-75 ${getBarColor(displayPower)}`}
        style={{ height: `${displayPower}%` }}
      />
      
      {/* Target Zone Marker */}
      <div className="absolute top-[5%] left-0 w-full h-1 bg-white opacity-50 pointer-events-none"></div>
      <div className="absolute top-[15%] left-0 w-full h-1 bg-white opacity-30 pointer-events-none"></div>
      
      <div className="absolute bottom-2 left-0 w-full text-center text-white font-bold text-xs pointer-events-none">
        {displayPower}%
      </div>

      {gameState === GameState.CHARGING && (
         <button 
         className="absolute inset-0 w-full h-full cursor-pointer opacity-0"
         onClick={handleClick}
         aria-label="Stop Gauge"
       />
      )}
    </div>
  );
};