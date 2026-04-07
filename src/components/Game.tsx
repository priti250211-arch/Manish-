import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Player, Obstacle, Particle, LANES, LANE_WIDTH, ROAD_WIDTH, PLAYER_WIDTH, PLAYER_HEIGHT, OBSTACLE_WIDTH, OBSTACLE_HEIGHT, CAR_MODELS } from '../types';
import { useGameLoop } from '../hooks/useGameLoop';

interface GameProps {
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  onFuelUpdate: (fuel: number) => void;
  onLevelUpdate: (level: number) => void;
  isPaused: boolean;
  selectedCarId: string;
}

const Game: React.FC<GameProps> = ({ onGameOver, onScoreUpdate, onFuelUpdate, onLevelUpdate, isPaused, selectedCarId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectedCar = CAR_MODELS.find(c => c.id === selectedCarId) || CAR_MODELS[0];
  
  const [player, setPlayer] = useState<Player>({
    x: LANE_WIDTH + (LANE_WIDTH - PLAYER_WIDTH) / 2,
    y: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    lane: 1,
    targetX: LANE_WIDTH + (LANE_WIDTH - PLAYER_WIDTH) / 2,
    rotation: 0,
  });

  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [gameSpeed, setGameSpeed] = useState(6);
  const [score, setScore] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [level, setLevel] = useState(1);
  const [roadOffset, setRoadOffset] = useState(0);
  const [screenShake, setScreenShake] = useState(0);
  
  const scoreRef = useRef(0);
  const fuelRef = useRef(100);
  const levelRef = useRef(1);
  const speedRef = useRef(6);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const playerRef = useRef(player);
  const roadOffsetRef = useRef(0);

  // Sync refs
  useEffect(() => { playerRef.current = player; }, [player]);
  useEffect(() => { speedRef.current = gameSpeed; }, [gameSpeed]);
  useEffect(() => { obstaclesRef.current = obstacles; }, [obstacles]);
  useEffect(() => { particlesRef.current = particles; }, [particles]);

  const handleResize = useCallback(() => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      canvas.width = ROAD_WIDTH;
      canvas.height = window.innerHeight;
      setPlayer(prev => ({ ...prev, y: canvas.height - PLAYER_HEIGHT - 80 }));
    }
  }, []);

  useEffect(() => {
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [handleResize]);

  const createParticles = (x: number, y: number, color: string, count: number, speed = 2) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      newParticles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed,
        life: 1.0,
        color,
        size: Math.random() * 4 + 2
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  const spawnObstacle = useCallback(() => {
    const lane = LANES[Math.floor(Math.random() * LANES.length)];
    const typeRand = Math.random();
    let type: Obstacle['type'] = 'car';
    let color = '#ef4444';
    let width = OBSTACLE_WIDTH;
    let height = OBSTACLE_HEIGHT;

    if (typeRand > 0.95) {
      type = 'fuel';
      color = '#facc15';
      width = 24; height = 24;
    } else if (typeRand > 0.9) {
      type = 'boost';
      color = '#22c55e';
      width = 24; height = 24;
    } else if (typeRand > 0.85) {
      type = 'oil';
      color = '#3b82f6';
      width = 40; height = 20;
    } else if (typeRand > 0.75) {
      type = 'truck';
      color = '#64748b';
      height = OBSTACLE_HEIGHT * 1.8;
    }

    const newObstacle: Obstacle = {
      id: Math.random().toString(36).substr(2, 9),
      x: lane * LANE_WIDTH + (LANE_WIDTH - width) / 2,
      y: -height - 100,
      width,
      height,
      speed: type === 'car' || type === 'truck' ? speedRef.current * (0.4 + Math.random() * 0.4) : 0,
      type,
      color,
      lane
    };

    setObstacles(prev => [...prev, newObstacle]);
  }, []);

  const update = useCallback((deltaTime: number) => {
    if (isPaused) return;

    const dt = deltaTime / 16.67;
    
    // Screen shake decay
    if (screenShake > 0) setScreenShake(prev => Math.max(0, prev - 0.5 * dt));

    // Update fuel
    fuelRef.current = Math.max(0, fuelRef.current - 0.05 * dt);
    setFuel(fuelRef.current);
    onFuelUpdate(fuelRef.current);
    if (fuelRef.current <= 0) onGameOver(scoreRef.current);

    // Update road
    roadOffsetRef.current = (roadOffsetRef.current + speedRef.current * dt) % 100;
    setRoadOffset(roadOffsetRef.current);

    // Update player
    const p = playerRef.current;
    if (Math.abs(p.x - p.targetX) > 0.5) {
      const dx = (p.targetX - p.x) * selectedCar.handling * dt;
      const rotation = dx * 0.05;
      setPlayer(prev => ({ ...prev, x: prev.x + dx, rotation }));
    } else {
      setPlayer(prev => ({ ...prev, rotation: prev.rotation * 0.8 }));
    }

    // Exhaust particles
    if (Math.random() < 0.3) {
      createParticles(p.x + p.width / 2, p.y + p.height, 'rgba(255,255,255,0.2)', 1, 1);
    }

    // Update particles
    setParticles(prev => prev.map(part => ({
      ...part,
      x: part.x + part.vx * dt,
      y: part.y + part.vy * dt + speedRef.current * 0.5 * dt,
      life: part.life - 0.02 * dt
    })).filter(part => part.life > 0));

    // Update obstacles
    const currentObstacles = obstaclesRef.current;
    const nextObstacles: Obstacle[] = [];
    let collision = false;

    for (const obs of currentObstacles) {
      let nextY = obs.y + (obs.speed + speedRef.current * 0.5) * dt;
      let nextX = obs.x;

      // Simple AI: some cars change lanes
      if (obs.type === 'car' && Math.random() < 0.002 * dt) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        const nextLane = Math.max(0, Math.min(LANES.length - 1, obs.lane + dir));
        nextX = nextLane * LANE_WIDTH + (LANE_WIDTH - obs.width) / 2;
      }

      // Collision
      const p = playerRef.current;
      if (
        p.x < obs.x + obs.width &&
        p.x + p.width > obs.x &&
        p.y < obs.y + obs.height &&
        p.y + p.height > obs.y
      ) {
        if (obs.type === 'car' || obs.type === 'truck') {
          collision = true;
          createParticles(p.x + p.width / 2, p.y, '#facc15', 20, 5);
          setScreenShake(10);
        } else if (obs.type === 'boost') {
          scoreRef.current += 100;
          speedRef.current = Math.min(speedRef.current + 2, 20);
          createParticles(obs.x, obs.y, '#22c55e', 10);
          continue;
        } else if (obs.type === 'fuel') {
          fuelRef.current = Math.min(100, fuelRef.current + 30);
          createParticles(obs.x, obs.y, '#facc15', 10);
          continue;
        } else if (obs.type === 'oil') {
          speedRef.current = Math.max(speedRef.current - 3, 4);
          setScreenShake(3);
          continue;
        }
      }

      if (nextY < window.innerHeight + 200) {
        nextObstacles.push({ ...obs, y: nextY, x: nextX });
      } else {
        if (obs.type === 'car' || obs.type === 'truck') {
          scoreRef.current += 20;
          onScoreUpdate(scoreRef.current);
          setScore(scoreRef.current);
          
          // Level up logic
          if (scoreRef.current > levelRef.current * 1000) {
            levelRef.current += 1;
            setLevel(levelRef.current);
            onLevelUpdate(levelRef.current);
            speedRef.current += 1;
          }
        }
      }
    }

    setObstacles(nextObstacles);
    if (collision) onGameOver(scoreRef.current);

    // Spawn logic
    const spawnRate = 0.02 + (levelRef.current * 0.005);
    if (Math.random() < spawnRate * dt && nextObstacles.length < 8) {
      spawnObstacle();
    }
  }, [isPaused, onGameOver, onScoreUpdate, onFuelUpdate, onLevelUpdate, spawnObstacle, selectedCar]);

  useGameLoop(update, !isPaused);

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.save();
      if (screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Road
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Lane Lines
      ctx.setLineDash([40, 60]);
      ctx.lineDashOffset = -roadOffset * 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 4;
      for (let i = 1; i < LANES.length; i++) {
        ctx.beginPath();
        ctx.moveTo(i * LANE_WIDTH, 0);
        ctx.lineTo(i * LANE_WIDTH, canvas.height);
        ctx.stroke();
      }

      // Particles
      for (const part of particles) {
        ctx.globalAlpha = part.life;
        ctx.fillStyle = part.color;
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Obstacles
      for (const obs of obstacles) {
        ctx.save();
        ctx.translate(obs.x + obs.width / 2, obs.y + obs.height / 2);
        
        if (obs.type === 'car' || obs.type === 'truck') {
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.fillRect(-obs.width / 2 + 4, -obs.height / 2 + 4, obs.width, obs.height);
          
          // Body
          ctx.fillStyle = obs.color;
          ctx.fillRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height);
          
          // Windows
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-obs.width / 2 + 4, -obs.height / 2 + 8, obs.width - 8, 12);
          ctx.fillRect(-obs.width / 2 + 4, obs.height / 2 - 16, obs.width - 8, 8);
        } else if (obs.type === 'boost') {
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.moveTo(0, -12); ctx.lineTo(10, 12); ctx.lineTo(-10, 12);
          ctx.fill();
        } else if (obs.type === 'fuel') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-10, -10, 20, 20);
          ctx.fillStyle = '#000';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('F', -4, 4);
        } else if (obs.type === 'oil') {
          ctx.fillStyle = 'rgba(59, 130, 246, 0.5)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Player
      ctx.save();
      ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
      ctx.rotate(player.rotation);
      
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-player.width / 2 + 5, -player.height / 2 + 5, player.width, player.height);
      
      // Body
      const gradient = ctx.createLinearGradient(0, -player.height/2, 0, player.height/2);
      gradient.addColorStop(0, selectedCar.color);
      gradient.addColorStop(1, '#000');
      ctx.fillStyle = gradient;
      ctx.fillRect(-player.width / 2, -player.height / 2, player.width, player.height);
      
      // Windows
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-player.width / 2 + 4, -player.height / 2 + 10, player.width - 8, 14);
      ctx.fillRect(-player.width / 2 + 4, player.height / 2 - 20, player.width - 8, 10);
      
      // Headlights
      ctx.fillStyle = '#fff';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#fff';
      ctx.fillRect(-player.width / 2 + 4, -player.height / 2 + 2, 8, 4);
      ctx.fillRect(player.width / 2 - 12, -player.height / 2 + 2, 8, 4);
      
      ctx.restore();
      ctx.restore();

      requestAnimationFrame(render);
    };

    const animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [player, obstacles, particles, roadOffset, screenShake, selectedCar]);

  // Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPaused) return;
      setPlayer(prev => {
        let nextLane = prev.lane;
        if (e.key === 'ArrowLeft' && prev.lane > 0) nextLane--;
        if (e.key === 'ArrowRight' && prev.lane < LANES.length - 1) nextLane++;
        return {
          ...prev,
          lane: nextLane,
          targetX: nextLane * LANE_WIDTH + (LANE_WIDTH - PLAYER_WIDTH) / 2
        };
      });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaused]);

  return (
    <div className="relative w-full h-full flex justify-center bg-slate-950 overflow-hidden">
      {/* Parallax Background */}
      <div className="absolute inset-0 flex justify-center pointer-events-none opacity-20">
        <div className="w-[600px] h-full bg-slate-900 flex justify-between px-10">
          <div className="w-1 h-full bg-slate-800" />
          <div className="w-1 h-full bg-slate-800" />
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="shadow-[0_0_50px_rgba(0,0,0,0.5)] border-x-8 border-slate-800"
      />
      
      {/* Touch Controls */}
      <div className="absolute inset-0 grid grid-cols-2 pointer-events-none">
        <div className="pointer-events-auto active:bg-white/5" onClick={() => setPlayer(p => {
          const nextLane = Math.max(0, p.lane - 1);
          return { ...p, lane: nextLane, targetX: nextLane * LANE_WIDTH + (LANE_WIDTH - PLAYER_WIDTH) / 2 };
        })} />
        <div className="pointer-events-auto active:bg-white/5" onClick={() => setPlayer(p => {
          const nextLane = Math.min(LANES.length - 1, p.lane + 1);
          return { ...p, lane: nextLane, targetX: nextLane * LANE_WIDTH + (LANE_WIDTH - PLAYER_WIDTH) / 2 };
        })} />
      </div>
    </div>
  );
};

export default Game;
