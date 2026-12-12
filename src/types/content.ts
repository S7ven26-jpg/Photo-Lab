import type { FieldInput } from './field';
import type { AccessoryType } from './gear';

export type ScenarioCategory = 'people' | 'landscape' | 'nature' | 'street' | 'creative';

export type RefKey = 'curso' | 'techniques' | 'extra' | 'macro' | 'cheats' | 'cinematic';

export interface PdfRef {
  doc: RefKey;
  pages: string;
  note?: string;
}

export type ArtKind =
  | 'portrait' | 'family' | 'kids' | 'beach' | 'sunset' | 'sunrise' | 'pier' | 'palms'
  | 'mountain' | 'waterfall' | 'lake' | 'city' | 'storm' | 'overcast' | 'panorama'
  | 'dog' | 'cat' | 'bird' | 'flower' | 'insect' | 'drops' | 'texture'
  | 'street' | 'night' | 'building' | 'symmetry' | 'shadows' | 'neon' | 'walkers'
  | 'silhouette' | 'bokeh' | 'flare' | 'panning' | 'motion' | 'longexp' | 'icm'
  | 'lightpaint' | 'minimal' | 'bw' | 'cinematic' | 'abstract' | 'refraction' | 'highkey' | 'lowkey'
  | 'window' | 'couple' | 'birthday' | 'waves' | 'blue' | 'golden';

export interface Scenario {
  id: string;
  title: string;
  category: ScenarioCategory;
  /** Qué quiero transmitir */
  intent: string;
  difficulty: 1 | 2 | 3;
  art: ArtKind;
  /** Preajuste para el motor del asistente de campo */
  preset: Omit<FieldInput, 'lensId' | 'accessoryIds'>;
  compositions: string[];
  tips: string[];
  mistakes: string[];
  /** Idea concreta para el suroeste de Florida */
  floridaIdea?: string;
  /** Accesorios que la técnica necesita de verdad */
  requires?: AccessoryType[];
  /** Qué hacer sin esos accesorios (sin prometer el mismo resultado) */
  fallback?: string;
  /** Aviso importante (seguridad, macro vs close-up, etc.) */
  note?: string;
  keywords: string[];
  refs: PdfRef[];
}

export interface Tip {
  id: string;
  text: string;
  topic: string;
}

export interface CompositionTechnique {
  id: string;
  name: string;
  es: string;
  definition: string;
  why: string;
  lens: string;
  exercise: string;
  overlay: 'thirds' | 'leading' | 'symmetry' | 'frame' | 'negative' | 'diagonal' | 'layers' | 'golden';
}

export interface MiniChallenge {
  id: string;
  title: string;
  goal: string;
  steps: string[];
  minutes: number;
  difficulty: 1 | 2 | 3;
  lensHint: string;
}
