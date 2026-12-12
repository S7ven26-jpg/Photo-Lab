import type { Lens } from '../types/gear';
import type { FieldInput, Genre } from '../types/field';

/** Distancia focal ideal (equivalente full frame) y rango aceptable por género. */
export const GENRE_FOCAL: Record<Genre, { ideal: number; range: [number, number]; why: string }> = {
  portrait: { ideal: 70, range: [50, 85], why: 'Entre 50 y 85 mm las proporciones de la cara se ven naturales porque trabajas a 1,5–3 m del sujeto.' },
  family: { ideal: 35, range: [24, 50], why: 'Un 35 mm te deja contar la escena y a la vez acercarte para la emoción, sin tener que alejarte demasiado de un grupo.' },
  kids: { ideal: 50, range: [35, 70], why: 'De 35 a 70 mm puedes seguir la acción sin invadir el juego ni tener que estar encima.' },
  pets: { ideal: 50, range: [35, 70], why: 'Una focal media te mantiene a una distancia cómoda para el animal y aísla el fondo.' },
  landscape: { ideal: 24, range: [24, 35], why: 'El angular abarca la escena y facilita incluir un primer plano que dé profundidad.' },
  seascape: { ideal: 24, range: [24, 35], why: 'Con 24 mm puedes poner rocas, arena mojada o el muelle muy cerca y el horizonte lejos.' },
  sunset: { ideal: 50, range: [24, 70], why: 'A 24 mm cuentas el lugar; a 70 mm el sol y las nubes ocupan más del encuadre.' },
  travel: { ideal: 35, range: [24, 50], why: 'Focal de “ojo de viajero”: lugar y personas en el mismo encuadre.' },
  street: { ideal: 35, range: [28, 50], why: 'El 35 mm obliga a acercarte y da una perspectiva cercana a la mirada humana.' },
  architecture: { ideal: 24, range: [24, 35], why: 'El angular cabe en espacios reducidos; mantén la cámara nivelada para evitar líneas convergentes.' },
  interior: { ideal: 24, range: [24, 35], why: 'En interiores el espacio para retroceder es limitado.' },
  closeup: { ideal: 70, range: [50, 70], why: 'A 70 mm tienes más distancia de trabajo (menos sombra propia y menos sustos al insecto); a 24 mm consigues más ampliación pero casi tocando el sujeto.' },
  wildlife: { ideal: 400, range: [200, 600], why: 'La fauna suele requerir teleobjetivo largo para no molestarla.' },
  night: { ideal: 35, range: [24, 50], why: 'La apertura luminosa importa más que la focal; 24–35 mm son fáciles de sujetar a velocidades lentas.' },
  motion: { ideal: 35, range: [24, 70], why: 'Para barridos una focal media facilita seguir al sujeto.' },
  silhouette: { ideal: 50, range: [35, 70], why: 'Una focal media separa el perfil del sujeto contra el cielo brillante.' },
  event: { ideal: 35, range: [24, 50], why: 'En interiores con gente cerca, un 35 mm luminoso cubre grupos y detalles.' }
};

export const maxApertureAt = (lens: Lens, focal: number): number => {
  if (lens.focalMax === lens.focalMin) return lens.maxApertureWide;
  const p = (focal - lens.focalMin) / (lens.focalMax - lens.focalMin);
  // Interpolación logarítmica entre extremos (suficiente para zooms de apertura variable)
  return Math.exp(Math.log(lens.maxApertureWide) + p * (Math.log(lens.maxApertureTele) - Math.log(lens.maxApertureWide)));
};

export const mfdAt = (lens: Lens, focal: number): number => {
  if (lens.focalMax === lens.focalMin) return lens.mfdWideM;
  const p = (focal - lens.focalMin) / (lens.focalMax - lens.focalMin);
  return lens.mfdWideM + p * (lens.mfdTeleM - lens.mfdWideM);
};

export const clampFocal = (lens: Lens, focal: number) => Math.min(lens.focalMax, Math.max(lens.focalMin, focal));

export const isZoom = (lens: Lens) => lens.focalMax > lens.focalMin;

export function lensLabel(lens: Lens): string {
  return `${lens.brand} ${lens.model}`;
}

export function shortLensLabel(lens: Lens): string {
  const f = isZoom(lens) ? `${lens.focalMin}-${lens.focalMax}mm` : `${lens.focalMin}mm`;
  return `${lens.brand} ${f} f/${lens.maxApertureWide}`;
}

const LOW_LIGHT = new Set(['indoor-dim', 'night-city', 'night-dark', 'blue-hour']);

/** Focal preferida según género e intención. */
export function preferredFocal(input: Pick<FieldInput, 'genre' | 'intent' | 'distance'>): number {
  const g = GENRE_FOCAL[input.genre];
  let f = g.ideal;
  if (input.genre === 'portrait' && input.intent === 'natural') f = 50;
  if (input.genre === 'portrait' && input.distance === 'mid') f = 35; // retrato ambiental
  if (input.genre === 'family' && input.intent === 'isolate') f = 50;
  if (input.genre === 'sunset' && input.intent === 'silhouette') f = 70;
  if (input.genre === 'landscape' && input.distance === 'far' && input.intent === 'dramatic') f = 70; // compresión de capas
  return f;
}

export interface LensScore {
  lens: Lens;
  focal: number;
  score: number;
  reason: string;
}

/**
 * Puntúa cada objetivo del inventario para la situación.
 * Para aislar al sujeto con el mismo encuadre, el desenfoque de un fondo lejano
 * es aproximadamente proporcional a focal / número f (no solo a la apertura).
 */
export function scoreLenses(lenses: Lens[], input: FieldInput): LensScore[] {
  const want = preferredFocal(input);
  const lowLight = LOW_LIGHT.has(input.light);
  return lenses
    .map((lens) => {
      const focal = clampFocal(lens, want);
      const n = maxApertureAt(lens, focal);
      let score = 0;
      const notes: string[] = [];
      const miss = Math.abs(Math.log(focal / want));
      score += 10 - miss * 12;
      if (miss < 0.05) notes.push(`cubre los ${want} mm ideales`);
      else notes.push(`lo más cerca de ${want} mm que permite es ${focal} mm`);

      if (lowLight) {
        const fast = Math.log2((2.8 * 2.8) / (n * n)); // pasos frente a f/2.8
        score += fast * 4;
        if (fast > 0.5) notes.push(`f/${n} recoge ${fast.toFixed(1)} pasos más de luz que f/2.8`);
      }
      if (input.intent === 'isolate') {
        const blurIdx = focal / n;
        score += blurIdx / 6;
        notes.push(`índice de desenfoque (focal/f) ≈ ${blurIdx.toFixed(0)}`);
      }
      if (input.genre === 'closeup') {
        score += (lens.maxMagnification ?? 0.1) * 20;
      }
      if (input.genre === 'kids' || input.genre === 'pets' || input.genre === 'event') {
        if (isZoom(lens)) score += 1.5; // reencuadrar rápido
      }
      return { lens, focal, score, reason: notes.join('; ') };
    })
    .sort((a, b) => b.score - a.score);
}
