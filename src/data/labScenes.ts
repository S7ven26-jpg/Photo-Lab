/**
 * Escenas del Exposure Lab. Los colores están en RGB lineal tal como se verían con
 * White Balance en Daylight (5500 K) y exposición correcta (0 EV). Valores > 1 son
 * más brillantes que el blanco de la imagen: se recortan si no bajas la exposición.
 * `regions` resume las zonas tonales y su área para calcular recortes de forma analítica.
 */
export type LabSceneId = 'beach' | 'sunset' | 'park' | 'indoor';
export type SubjectKind = 'person' | 'dog';
export type RGB = [number, number, number];

export interface LabRegion {
  name: string;
  lin: RGB;
  area: number; // fracción del encuadre (aprox.)
  sun?: boolean; // el disco solar: se recorta casi siempre y no cuenta en la métrica
}

export interface LabScene {
  id: LabSceneId;
  title: string;
  ev100: number;
  lightK: number;
  subject: SubjectKind;
  subjectHeightM: number;
  /** encuadre de referencia en el que el fondo se dibuja a escala 1 */
  ref: { focal: number; subjectM: number; backgroundM: number };
  description: string;
  palette: Record<string, RGB>;
  regions: LabRegion[];
}

export const LAB_SCENES: Record<LabSceneId, LabScene> = {
  beach: {
    id: 'beach',
    ref: { focal: 35, subjectM: 3, backgroundM: 30 },
    title: 'Playa a pleno sol',
    ev100: 15,
    lightK: 5600,
    subject: 'person',
    subjectHeightM: 1.7,
    description: 'Mediodía en la costa: mucha luz, arena clara y nubes brillantes.',
    palette: {
      skyTop: [0.16, 0.32, 0.78], skyLow: [0.5, 0.65, 0.85], cloud: [0.88, 0.89, 0.92], sea: [0.04, 0.2, 0.32],
      seaLight: [0.2, 0.45, 0.55], sand: [0.62, 0.52, 0.36], palm: [0.03, 0.05, 0.02], skin: [0.45, 0.28, 0.2],
      shirt: [0.62, 0.08, 0.06], hair: [0.05, 0.03, 0.02], shorts: [0.08, 0.12, 0.3], foam: [0.88, 0.89, 0.91]
    },
    regions: [
      { name: 'Nubes y espuma', lin: [0.88, 0.89, 0.92], area: 0.06 },
      { name: 'Arena', lin: [0.62, 0.52, 0.36], area: 0.3 },
      { name: 'Cielo', lin: [0.35, 0.5, 0.82], area: 0.35 },
      { name: 'Mar', lin: [0.05, 0.22, 0.33], area: 0.2 },
      { name: 'Sombras', lin: [0.03, 0.05, 0.02], area: 0.09 }
    ]
  },
  sunset: {
    id: 'sunset',
    ref: { focal: 50, subjectM: 8, backgroundM: 200 },
    title: 'Atardecer en el muelle',
    ev100: 12,
    lightK: 3200,
    subject: 'person',
    subjectHeightM: 1.7,
    description: 'Sol bajo sobre el Golfo: cielo muy brillante junto al sol y primer plano oscuro.',
    palette: {
      skyTop: [0.1, 0.05, 0.18], skyMid: [0.55, 0.2, 0.12], glow: [1.15, 0.7, 0.3], sun: [4, 3.4, 2.4], sea: [0.1, 0.05, 0.07],
      seaGlow: [0.75, 0.42, 0.18], pier: [0.012, 0.01, 0.012], skin: [0.16, 0.08, 0.05], shirt: [0.05, 0.03, 0.04], hair: [0.01, 0.01, 0.01], shorts: [0.02, 0.02, 0.03]
    },
    regions: [
      { name: 'Disco solar', lin: [4, 3.4, 2.4], area: 0.01, sun: true },
      { name: 'Cielo junto al sol', lin: [1.15, 0.7, 0.3], area: 0.12 },
      { name: 'Reflejo en el agua', lin: [0.75, 0.42, 0.18], area: 0.06 },
      { name: 'Cielo', lin: [0.45, 0.17, 0.12], area: 0.36 },
      { name: 'Mar', lin: [0.1, 0.05, 0.07], area: 0.25 },
      { name: 'Muelle y figura', lin: [0.015, 0.012, 0.014], area: 0.2 }
    ]
  },
  park: {
    id: 'park',
    ref: { focal: 50, subjectM: 5, backgroundM: 15 },
    title: 'Perro en el parque (golden hour)',
    ev100: 12,
    lightK: 3800,
    subject: 'dog',
    subjectHeightM: 0.6,
    description: 'Luz cálida de tarde, césped y árboles; tu perro corriendo.',
    palette: {
      skyTop: [0.35, 0.42, 0.6], skyLow: [0.95, 0.7, 0.42], tree: [0.04, 0.07, 0.02], treeLit: [0.14, 0.18, 0.04],
      grass: [0.12, 0.17, 0.04], grassLit: [0.32, 0.32, 0.08], dog: [0.42, 0.22, 0.08], dogDark: [0.12, 0.06, 0.02]
    },
    regions: [
      { name: 'Cielo bajo', lin: [0.95, 0.7, 0.42], area: 0.12 },
      { name: 'Cielo', lin: [0.4, 0.45, 0.6], area: 0.18 },
      { name: 'Césped iluminado', lin: [0.32, 0.32, 0.08], area: 0.2 },
      { name: 'Perro', lin: [0.42, 0.22, 0.08], area: 0.06 },
      { name: 'Césped', lin: [0.12, 0.17, 0.04], area: 0.24 },
      { name: 'Árboles', lin: [0.04, 0.07, 0.02], area: 0.2 }
    ]
  },
  indoor: {
    id: 'indoor',
    ref: { focal: 35, subjectM: 3, backgroundM: 3 },
    title: 'Interior con lámpara',
    ev100: 6,
    lightK: 2900,
    subject: 'person',
    subjectHeightM: 1.3,
    description: 'Salón al anochecer con una lámpara cálida y una ventana.',
    palette: {
      wall: [0.2, 0.12, 0.05], wallDark: [0.05, 0.03, 0.015], window: [0.5, 0.55, 0.75], lamp: [2.2, 1.4, 0.6], lampGlow: [0.9, 0.55, 0.22],
      sofa: [0.15, 0.05, 0.03], floor: [0.09, 0.05, 0.02], skin: [0.5, 0.28, 0.15], shirt: [0.25, 0.25, 0.3], hair: [0.03, 0.02, 0.01], shorts: [0.06, 0.06, 0.1]
    },
    regions: [
      { name: 'Bombilla', lin: [2.2, 1.4, 0.6], area: 0.01, sun: true },
      { name: 'Halo de la lámpara', lin: [0.9, 0.55, 0.22], area: 0.08 },
      { name: 'Ventana', lin: [0.5, 0.55, 0.75], area: 0.08 },
      { name: 'Piel y paredes', lin: [0.4, 0.24, 0.1], area: 0.35 },
      { name: 'Muebles', lin: [0.12, 0.05, 0.03], area: 0.28 },
      { name: 'Rincones', lin: [0.04, 0.025, 0.012], area: 0.2 }
    ]
  }
};

export const SPEED_PRESETS: { label: string; ms: number }[] = [
  { label: 'Quieto', ms: 0 },
  { label: 'Gesto leve', ms: 0.3 },
  { label: 'Caminando', ms: 1.4 },
  { label: 'Niño corriendo', ms: 4 },
  { label: 'Perro a la carrera', ms: 8 },
  { label: 'Ave en vuelo', ms: 15 }
];
