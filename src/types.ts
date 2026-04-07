export interface CarModel {
  id: string;
  name: string;
  color: string;
  speedMultiplier: number;
  handling: number;
  price: number;
}

export interface GameState {
  score: number;
  highScore: number;
  isGameOver: boolean;
  isPaused: boolean;
  speed: number;
  distance: number;
  fuel: number;
  level: number;
  selectedCarId: string;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  lane: number;
  targetX: number;
  rotation: number;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  type: 'car' | 'truck' | 'oil' | 'boost' | 'fuel';
  color: string;
  lane: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export const LANES = [0, 1, 2, 3];
export const LANE_WIDTH = 70;
export const ROAD_WIDTH = LANE_WIDTH * LANES.length;
export const PLAYER_WIDTH = 36;
export const PLAYER_HEIGHT = 64;
export const OBSTACLE_WIDTH = 36;
export const OBSTACLE_HEIGHT = 64;

export const CAR_MODELS: CarModel[] = [
  { id: 'classic', name: 'Classic Red', color: '#ef4444', speedMultiplier: 1, handling: 0.2, price: 0 },
  { id: 'sport', name: 'Neon Sport', color: '#22c55e', speedMultiplier: 1.2, handling: 0.25, price: 1000 },
  { id: 'beast', name: 'The Beast', color: '#f59e0b', speedMultiplier: 1.5, handling: 0.15, price: 5000 },
];
