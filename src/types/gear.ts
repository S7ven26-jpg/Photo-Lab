// Inventario de equipo. Todo el motor de recomendaciones lee de aquí,
// así que añadir un objetivo nuevo actualiza automáticamente las sugerencias.

export interface SourceRef {
  label: string;
  url: string;
}

export type SensorFormat = 'full-frame' | 'aps-c' | 'micro-four-thirds' | 'phone' | 'other';

export interface Camera {
  id: string;
  kind: 'camera';
  brand: string;
  model: string;
  modelCode?: string;
  mount?: string;
  role: 'primary' | 'secondary';
  sensor: SensorFormat;
  cropFactor: number;
  megapixels?: number;
  isoMin?: number;
  isoMax?: number;
  /** Límite superior de ISO AUTO según especificación */
  autoIsoMax?: number;
  /** Velocidad más rápida con obturador mecánico, en segundos (1/4000 = 0.00025) */
  mechShutterFastest?: number;
  /** Velocidad más rápida con obturador electrónico, en segundos */
  eShutterFastest?: number;
  slowestShutter?: number;
  burstFps?: number;
  ibis: boolean;
  ibisStopsCipa?: number;
  firmware?: string;
  notes?: string;
  sources?: SourceRef[];
  verifiedAt?: string;
  userAdded?: boolean;
}

export interface Lens {
  id: string;
  kind: 'lens';
  brand: string;
  model: string;
  mount: string;
  coverage: 'full-frame' | 'aps-c';
  focalMin: number;
  focalMax: number;
  /** Apertura máxima en el extremo angular (número f) */
  maxApertureWide: number;
  /** Apertura máxima en el extremo tele (igual a wide en zooms de apertura constante y fijos) */
  maxApertureTele: number;
  minAperture: number;
  /** Distancia mínima de enfoque en metros (angular / tele) */
  mfdWideM: number;
  mfdTeleM: number;
  /** Ampliación máxima como fracción (1:4 = 0.25) */
  maxMagnification?: number;
  filterMm?: number;
  ois: boolean;
  blades?: number;
  weightG?: number;
  afMotor?: string;
  weatherResistant?: string;
  notes?: string;
  sources?: SourceRef[];
  verifiedAt?: string;
  userAdded?: boolean;
}

export type AccessoryType =
  | 'tripod'
  | 'nd'
  | 'cpl'
  | 'flash'
  | 'reflector'
  | 'remote'
  | 'diffuser'
  | 'other';

export interface Accessory {
  id: string;
  kind: 'accessory';
  type: AccessoryType;
  name: string;
  /** Solo para filtros ND: pasos de luz que resta */
  ndStops?: number;
  notes?: string;
  userAdded?: boolean;
}

export type GearItem = Camera | Lens | Accessory;

export interface Inventory {
  cameras: Camera[];
  lenses: Lens[];
  accessories: Accessory[];
}
