export enum GameState {
  IDLE = 'IDLE',
  CHARGING = 'CHARGING',
  DOGEZA = 'DOGEZA',
  RESULT = 'RESULT',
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

export interface ApologyText {
  x: number;
  y: number;
  text: string;
  speed: number;
  size: number;
  opacity: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
}