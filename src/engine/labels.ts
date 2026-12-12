import type { CreativeIntent, Distance, Genre, LightCondition, MotionLevel, TimeOfDay } from '../types/field';

export const GENRE_LABEL: Record<Genre, string> = {
  portrait: 'Retrato',
  family: 'Familia / grupo',
  kids: 'Niños jugando',
  pets: 'Mascotas',
  landscape: 'Paisaje',
  seascape: 'Playa y mar',
  sunset: 'Atardecer / amanecer',
  travel: 'Viaje',
  street: 'Calle',
  architecture: 'Arquitectura',
  interior: 'Interior',
  closeup: 'Close-up (aproximación)',
  wildlife: 'Fauna',
  night: 'Noche',
  motion: 'Movimiento creativo',
  silhouette: 'Silueta',
  event: 'Evento / cumpleaños'
};

export const LIGHT_LABEL: Record<LightCondition, string> = {
  'harsh-sun': 'Sol fuerte',
  'bright-shade': 'Sombra abierta',
  overcast: 'Nublado',
  golden: 'Golden hour',
  backlit: 'Contraluz',
  'blue-hour': 'Hora azul',
  storm: 'Tormenta (desde lugar seguro)',
  'indoor-window': 'Interior con ventana',
  'indoor-dim': 'Interior con poca luz',
  'night-city': 'Noche urbana',
  'night-dark': 'Noche oscura'
};

export const MOTION_LABEL: Record<MotionLevel, string> = {
  static: 'Quieto',
  slight: 'Movimiento leve',
  walking: 'Caminando',
  running: 'Corriendo',
  fast: 'Muy rápido'
};

export const INTENT_LABEL: Record<CreativeIntent, string> = {
  natural: 'Natural',
  isolate: 'Aislar al sujeto',
  'all-sharp': 'Todo nítido',
  freeze: 'Congelar movimiento',
  'show-motion': 'Mostrar movimiento',
  dramatic: 'Dramático',
  silhouette: 'Silueta',
  'soft-bright': 'Luminoso y suave'
};

export const TIME_LABEL: Record<TimeOfDay, string> = {
  sunrise: 'Amanecer',
  morning: 'Mañana',
  midday: 'Mediodía',
  afternoon: 'Tarde',
  sunset: 'Atardecer',
  'blue-hour': 'Hora azul',
  night: 'Noche'
};

export const DISTANCE_LABEL: Record<Distance, string> = {
  close: 'Muy cerca (< 1 m)',
  near: 'Cerca (1–3 m)',
  mid: 'Media (3–10 m)',
  far: 'Lejos (> 10 m)'
};

export const DIFFICULTY_LABEL = { 1: 'Básico', 2: 'Intermedio', 3: 'Avanzado' } as const;

export const CATEGORY_LABEL = {
  people: 'Personas y familia',
  landscape: 'Paisaje y viaje',
  nature: 'Naturaleza y animales',
  street: 'Calle y arquitectura',
  creative: 'Fotografía creativa'
} as const;
