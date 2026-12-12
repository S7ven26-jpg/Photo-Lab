import type { Lens } from './gear';

export type Genre =
  | 'portrait'
  | 'family'
  | 'kids'
  | 'pets'
  | 'landscape'
  | 'seascape'
  | 'sunset'
  | 'travel'
  | 'street'
  | 'architecture'
  | 'interior'
  | 'closeup'
  | 'wildlife'
  | 'night'
  | 'motion'
  | 'silhouette'
  | 'event';

export type LightCondition =
  | 'harsh-sun'
  | 'bright-shade'
  | 'overcast'
  | 'golden'
  | 'backlit'
  | 'blue-hour'
  | 'storm'
  | 'indoor-window'
  | 'indoor-dim'
  | 'night-city'
  | 'night-dark';

export type MotionLevel = 'static' | 'slight' | 'walking' | 'running' | 'fast';

export type CreativeIntent =
  | 'natural'
  | 'isolate'
  | 'all-sharp'
  | 'freeze'
  | 'show-motion'
  | 'dramatic'
  | 'silhouette'
  | 'soft-bright';

export type TimeOfDay = 'sunrise' | 'morning' | 'midday' | 'afternoon' | 'sunset' | 'blue-hour' | 'night';

export type Distance = 'close' | 'near' | 'mid' | 'far';

export interface FieldInput {
  genre: Genre;
  light: LightCondition;
  motion: MotionLevel;
  place: 'outdoor' | 'indoor';
  time?: TimeOfDay;
  intent: CreativeIntent;
  /** id de objetivo del inventario o 'auto' */
  lensId: string;
  distance: Distance;
  /** ids de accesorios disponibles para esta salida */
  accessoryIds: string[];
}

export type ShootingMode = 'A' | 'S' | 'M' | 'M + ISO AUTO' | 'P';

export interface Reasoned<T> {
  value: T;
  label: string;
  why: string;
}

export interface DofResult {
  near: number;
  far: number; // Infinity cuando alcanza el infinito
  total: number;
  hyperfocal: number;
  subjectM: number;
}

export interface ExposureCheck {
  ev100: [number, number];
  /** ISO necesario estimado (rango) con apertura y velocidad propuestas */
  isoEstimate: [number, number];
  /** Velocidad que daría la cámara en A con ISO base (rango, segundos) */
  shutterAtBase?: [number, number];
  feasible: 'ok' | 'tight' | 'not-feasible';
  note: string;
}

export interface Alternative {
  kind: 'classic' | 'cinematic' | 'experimental';
  title: string;
  settings: string;
  description: string;
}

export interface Troubleshoot {
  problem: string;
  fixes: string[];
}

export interface FieldPlan {
  input: FieldInput;
  lens: Lens | null;
  focal: number;
  focalLabel: string;
  lensReason: string;
  altLens?: { lens: Lens; focal: number; reason: string };
  mode: Reasoned<ShootingMode>;
  aperture: Reasoned<number>;
  shutter: Reasoned<number>;
  iso: Reasoned<string>;
  autoIsoRange?: string;
  minSS?: Reasoned<string>;
  focusMode: Reasoned<string>;
  focusArea: Reasoned<string>;
  recognition: Reasoned<string>;
  metering: Reasoned<string>;
  expComp: Reasoned<string>;
  whiteBalance: Reasoned<string>;
  drive: Reasoned<string>;
  stabilization: Reasoned<string>;
  shutterType: Reasoned<string>;
  fileFormat: Reasoned<string>;
  approach: { label: string; text: string }[];
  troubleshooting: Troubleshoot[];
  alternatives: Alternative[];
  warnings: string[];
  assumptions: string[];
  exposure: ExposureCheck;
  dof?: DofResult;
  optionalGear: string[];
}
