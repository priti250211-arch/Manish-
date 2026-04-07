import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, Pause, HelpCircle, X, Fuel, Zap, Settings2 } from 'lucide-react';
import Game from './components/Game';
import { GameState, CAR_MODELS } from './types';

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    highScore: parseInt(localStorage.getItem('turbo-drift-highscore') || '0'),
    isGameOver: false,
    isPaused: false,
    speed: 6,
    distance: 0,
    fuel: 100,
    level: 1,
    selectedCarId: localStorage.getItem('turbo-drift-car') || 'classic',
  });

  const [gameStarted, setGameStarted] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showGarage, setShowGarage] = useState(false);

  const handleGameOver = useCallback((finalScore: number) => {
    setGameState(prev => {
      const newHighScore = Math.max(prev.highScore, finalScore);
      if (newHighScore > prev.highScore) {
        localStorage.setItem('turbo-drift-highscore', newHighScore.toString());
      }
      return {
        ...prev,
        isGameOver: true,
        highScore: newHighScore,
      };
    });
  }, []);

  const handleScoreUpdate = useCallback((score: number) => {
    setGameState(prev => ({ ...prev, score }));
  }, []);

  const handleFuelUpdate = useCallback((fuel: number) => {
    setGameState(prev => ({ ...prev, fuel }));
  }, []);

  const handleLevelUpdate = useCallback((level: number) => {
    setGameState(prev => ({ ...prev, level }));
  }, []);

  const startGame = () => {
    setGameState(prev => ({
      ...prev,
      score: 0,
      fuel: 100,
      level: 1,
      isGameOver: false,
      isPaused: false,
    }));
    setGameStarted(true);
  };

  const selectCar = (id: string) => {
    setGameState(prev => ({ ...prev, selectedCarId: id }));
    localStorage.setItem('turbo-drift-car', id);
    setShowGarage(false);
  };

  const togglePause = () => {
    setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  };

  const selectedCar = CAR_MODELS.find(c => c.id === gameState.selectedCarId) || CAR_MODELS[0];

  return (
    <div className="fixed inset-0 bg-slate-950 text-white font-sans overflow-hidden select-none">
      <AnimatePresence mode="wait">
        {!gameStarted ? (
          <motion.div
            key="menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center p-6 z-50 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: -50 }}
              animate={{ y: 0 }}
              className="text-center mb-12"
            >
              <h1 className="text-6xl md:text-9xl font-black tracking-tighter italic text-yellow-400 mb-2 drop-shadow-[0_5px_25px_rgba(250,204,21,0.5)] font-display">
                TURBO DRIFT
              </h1>
              <div className="flex items-center justify-center gap-4">
                <div className="h-[1px] w-12 bg-slate-700" />
                <p className="text-slate-400 font-medium tracking-[0.3em] uppercase text-xs">
                  Pro Circuit Edition
                </p>
                <div className="h-[1px] w-12 bg-slate-700" />
              </div>
            </motion.div>

            <div className="flex flex-col gap-4 w-full max-w-xs">
              <button
                onClick={startGame}
                className="group relative flex items-center justify-center gap-3 bg-yellow-400 text-slate-950 py-5 px-8 rounded-2xl font-black text-2xl transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-yellow-400/30"
              >
                <Play className="fill-current" size={28} />
                RACE NOW
              </button>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setShowGarage(true)}
                  className="flex flex-col items-center justify-center gap-2 bg-slate-900 text-white p-4 rounded-2xl border border-white/5 hover:bg-slate-800 transition-all active:scale-95"
                >
                  <Settings2 size={24} className="text-yellow-400" />
                  <span className="text-xs font-bold uppercase tracking-widest">Garage</span>
                </button>
                <button
                  onClick={() => setShowInstructions(true)}
                  className="flex flex-col items-center justify-center gap-2 bg-slate-900 text-white p-4 rounded-2xl border border-white/5 hover:bg-slate-800 transition-all active:scale-95"
                >
                  <HelpCircle size={24} className="text-blue-400" />
                  <span className="text-xs font-bold uppercase tracking-widest">Guide</span>
                </button>
              </div>
            </div>

            <div className="mt-16 flex flex-col items-center gap-2">
              <div className="flex items-center gap-3 text-slate-500">
                <Trophy size={18} className="text-yellow-400" />
                <span className="font-mono text-xl tracking-widest uppercase">Best: {gameState.highScore}</span>
              </div>
              <div className="text-[10px] text-slate-600 uppercase tracking-[0.5em] font-bold">
                Selected: {selectedCar.name}
              </div>
            </div>
          </motion.div>
        ) : (
          <div key="game-container" className="w-full h-full relative">
            <Game
              onGameOver={handleGameOver}
              onScoreUpdate={handleScoreUpdate}
              onFuelUpdate={handleFuelUpdate}
              onLevelUpdate={handleLevelUpdate}
              isPaused={gameState.isPaused || gameState.isGameOver}
              selectedCarId={gameState.selectedCarId}
            />

            {/* HUD */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start pointer-events-none">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em]">Score</span>
                  <span className="text-5xl font-black font-mono text-yellow-400 drop-shadow-lg">
                    {gameState.score.toString().padStart(6, '0')}
                  </span>
                </div>
                
                <div className="flex flex-col gap-1 w-48">
                  <div className="flex justify-between items-end mb-1">
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-1">
                      <Fuel size={10} /> Fuel
                    </span>
                    <span className={`text-[10px] font-mono font-bold ${gameState.fuel < 20 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                      {Math.ceil(gameState.fuel)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-900/80 rounded-full overflow-hidden border border-white/5">
                    <motion.div 
                      className={`h-full ${gameState.fuel < 20 ? 'bg-red-500' : 'bg-yellow-400'}`}
                      animate={{ width: `${gameState.fuel}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-6 pointer-events-auto">
                <button
                  onClick={togglePause}
                  className="p-4 bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-white/10 hover:bg-slate-800 transition-all shadow-xl"
                >
                  <Pause size={24} />
                </button>
                
                <div className="flex flex-col items-end gap-1">
                  <span className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em]">Level</span>
                  <div className="bg-slate-900/80 backdrop-blur-xl px-4 py-2 rounded-xl border border-white/10">
                    <span className="text-2xl font-black font-mono text-blue-400 italic">
                      {gameState.level}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Game Over Overlay */}
            <AnimatePresence>
              {gameState.isGameOver && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 flex items-center justify-center z-50 bg-slate-950/95 backdrop-blur-xl p-6"
                >
                  <div className="text-center max-w-sm w-full">
                    <motion.div
                      initial={{ scale: 0.5, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                    >
                      <h2 className="text-6xl font-black text-red-500 mb-2 italic tracking-tighter font-display">WRECKED!</h2>
                      <p className="text-slate-500 mb-8 uppercase tracking-[0.3em] text-[10px] font-bold">Race Over • Level {gameState.level}</p>
                    </motion.div>
                    
                    <div className="bg-slate-900/50 rounded-3xl p-8 mb-8 border border-white/5 shadow-2xl backdrop-blur-sm">
                      <div className="mb-8">
                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-widest block mb-2">Final Score</span>
                        <span className="text-7xl font-black font-mono text-yellow-400">{gameState.score}</span>
                      </div>
                      
                      {gameState.score >= gameState.highScore && gameState.score > 0 && (
                        <div className="bg-green-500/10 text-green-400 py-2 px-4 rounded-full font-bold text-[10px] uppercase tracking-widest mb-6 inline-block border border-green-500/20">
                          New World Record!
                        </div>
                      )}

                      <div className="flex items-center justify-center gap-3 text-slate-500 pt-6 border-t border-white/5">
                        <Trophy size={16} className="text-yellow-400" />
                        <span className="font-mono text-sm tracking-widest uppercase">Best: {gameState.highScore}</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <button
                        onClick={startGame}
                        className="flex items-center justify-center gap-3 bg-yellow-400 text-slate-950 py-5 px-8 rounded-2xl font-black text-xl transition-all hover:scale-105 active:scale-95 shadow-xl shadow-yellow-400/20"
                      >
                        <RotateCcw size={24} />
                        RESTART RACE
                      </button>
                      <button
                        onClick={() => setGameStarted(false)}
                        className="text-slate-500 hover:text-white transition-colors py-2 font-bold uppercase tracking-widest text-xs"
                      >
                        Return to Menu
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pause Overlay */}
            <AnimatePresence>
              {gameState.isPaused && !gameState.isGameOver && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center z-50 bg-slate-950/70 backdrop-blur-md"
                >
                  <div className="text-center">
                    <h2 className="text-7xl font-black text-white mb-12 italic tracking-tighter font-display">PAUSED</h2>
                    <button
                      onClick={togglePause}
                      className="flex items-center justify-center gap-4 bg-yellow-400 text-slate-950 py-6 px-16 rounded-2xl font-black text-2xl transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-yellow-400/30"
                    >
                      <Play className="fill-current" size={32} />
                      CONTINUE
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </AnimatePresence>

      {/* Garage Modal */}
      <AnimatePresence>
        {showGarage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/95 backdrop-blur-xl"
          >
            <div className="max-w-4xl w-full">
              <div className="flex justify-between items-center mb-12">
                <div>
                  <h3 className="text-4xl font-black italic tracking-tight text-yellow-400 font-display">THE GARAGE</h3>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-[0.3em]">Select your machine</p>
                </div>
                <button
                  onClick={() => setShowGarage(false)}
                  className="p-3 bg-slate-900 rounded-full text-slate-500 hover:text-white transition-colors border border-white/5"
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {CAR_MODELS.map((car) => (
                  <motion.div
                    key={car.id}
                    whileHover={{ y: -10 }}
                    className={`relative p-8 rounded-3xl border-2 transition-all cursor-pointer ${
                      gameState.selectedCarId === car.id 
                        ? 'bg-slate-900 border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.1)]' 
                        : 'bg-slate-900/50 border-white/5 hover:border-white/20'
                    }`}
                    onClick={() => selectCar(car.id)}
                  >
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-12 h-20 rounded-lg shadow-2xl" style={{ backgroundColor: car.color }}>
                        <div className="w-full h-4 bg-slate-950/40 mt-3" />
                        <div className="w-full h-2 bg-slate-950/40 mt-8" />
                      </div>
                      {gameState.selectedCarId === car.id && (
                        <div className="bg-yellow-400 text-slate-950 px-2 py-1 rounded-md text-[8px] font-black uppercase">Active</div>
                      )}
                    </div>
                    
                    <h4 className="text-xl font-black mb-4 uppercase tracking-tighter">{car.name}</h4>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        <span>Speed</span>
                        <div className="flex gap-1">
                          {[...Array(5)].map((_, i) => (
                            <div key={i} className={`w-3 h-1 rounded-full ${i < car.speedMultiplier * 3 ? 'bg-yellow-400' : 'bg-slate-800'}`} />
                          ))}
                        </div>
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        <span>Handling</span>
                        <div className="flex gap-1">
                          {[...Array(5)].map((_, i) => (
                            <div key={i} className={`w-3 h-1 rounded-full ${i < car.handling * 20 ? 'bg-blue-400' : 'bg-slate-800'}`} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instructions Modal */}
      <AnimatePresence>
        {showInstructions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/95 backdrop-blur-xl"
          >
            <div className="bg-slate-900 border border-white/10 p-10 rounded-[2.5rem] max-w-md w-full relative shadow-2xl">
              <button
                onClick={() => setShowInstructions(false)}
                className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>
              
              <h3 className="text-4xl font-black mb-8 italic tracking-tight text-yellow-400 font-display">RACE GUIDE</h3>
              
              <div className="space-y-8">
                <div className="flex items-start gap-5">
                  <div className="bg-slate-800 p-4 rounded-2xl text-yellow-400 font-black shadow-xl border border-white/5">
                    ← →
                  </div>
                  <div>
                    <p className="font-black text-white uppercase tracking-widest text-xs mb-1">Steering</p>
                    <p className="text-slate-400 text-sm leading-relaxed">Use Arrow Keys or tap screen edges. Better cars have sharper handling.</p>
                  </div>
                </div>

                <div className="flex items-start gap-5">
                  <div className="bg-slate-800 p-4 rounded-2xl text-yellow-400 font-black shadow-xl border border-white/5">
                    <Fuel size={24} />
                  </div>
                  <div>
                    <p className="font-black text-white uppercase tracking-widest text-xs mb-1">Fuel Management</p>
                    <p className="text-slate-400 text-sm leading-relaxed">Collect yellow fuel tanks to stay in the race. Running out means game over!</p>
                  </div>
                </div>

                <div className="flex items-start gap-5">
                  <div className="bg-slate-800 p-4 rounded-2xl text-green-500 font-black shadow-xl border border-white/5">
                    <Zap size={24} />
                  </div>
                  <div>
                    <p className="font-black text-white uppercase tracking-widest text-xs mb-1">Powerups</p>
                    <p className="text-slate-400 text-sm leading-relaxed">Green bolts boost speed and score. Blue oil slicks slow you down.</p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowInstructions(false)}
                className="w-full mt-12 bg-yellow-400 hover:bg-yellow-300 text-slate-950 py-5 rounded-2xl font-black text-lg transition-all active:scale-95 shadow-xl shadow-yellow-400/20 uppercase tracking-widest"
              >
                Let's Go
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
