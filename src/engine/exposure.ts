/**
 * Matemática de exposición.
 *
 * EV100 (valor de exposición referido a ISO 100) describe cuánta luz hay en la escena.
 *   EV = log2(N² / t)            (a ISO 100)
 *   ISO necesario = 100 · N² / (t · 2^EV100)
 *
 * Importante: subir el ISO NO aumenta los fotones que llegan al sensor; solo amplifica
 * la señal ya capturada. La cantidad de luz depende de la apertura (N) y del tiempo (t).
 */

export const SHUTTER_STOPS: number[] = [
  30, 25, 20, 15, 13, 10, 8, 6, 5, 4, 3.2, 2.5, 2, 1.6, 1.3, 1, 0.8, 0.6, 0.5, 0.4, 0.3,
  1 / 4, 1 / 5, 1 / 6, 1 / 8, 1 / 10, 1 / 13, 1 / 15, 1 / 20, 1 / 25, 1 / 30, 1 / 40, 1 / 50,
  1 / 60, 1 / 80, 1 / 100, 1 / 125, 1 / 160, 1 / 200, 1 / 250, 1 / 320, 1 / 400, 1 / 500,
  1 / 640, 1 / 800, 1 / 1000, 1 / 1250, 1 / 1600, 1 / 2000, 1 / 2500, 1 / 3200, 1 / 4000,
  1 / 5000, 1 / 6400, 1 / 8000
];

export const APERTURE_STOPS: number[] = [
  1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16,
  18, 20, 22
];

export const ISO_STOPS: number[] = [
  50, 64, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500,
  3200, 4000, 5000, 6400, 8000, 10000, 12800, 16000, 20000, 25600, 32000, 40000, 51200
];

export const log2 = (x: number) => Math.log(x) / Math.LN2;

export function ev100(n: number, t: number, iso = 100): number {
  return log2((n * n) / t) - log2(iso / 100);
}

export function isoFor(n: number, t: number, ev: number): number {
  return (100 * n * n) / (t * Math.pow(2, ev));
}

export function shutterFor(n: number, iso: number, ev: number): number {
  return (n * n) / (Math.pow(2, ev) * (iso / 100));
}

/** Diferencia en pasos entre dos combinaciones (positivo = la segunda capta más luz). */
export function stopsBetween(
  a: { n: number; t: number; iso: number },
  b: { n: number; t: number; iso: number }
): number {
  return ev100(a.n, a.t, a.iso) - ev100(b.n, b.t, b.iso);
}

function nearest(list: number[], value: number, logScale = true): number {
  let best = list[0];
  let bestD = Infinity;
  for (const v of list) {
    const d = logScale ? Math.abs(Math.log(v) - Math.log(value)) : Math.abs(v - value);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

export const nearestShutter = (t: number) => nearest(SHUTTER_STOPS, t);
export const nearestAperture = (n: number) => nearest(APERTURE_STOPS, n);
export const nearestIso = (iso: number) => nearest(ISO_STOPS, iso);

/** Primera velocidad estándar igual o más rápida que t. */
export function shutterAtLeast(t: number): number {
  const sorted = [...SHUTTER_STOPS].sort((a, b) => b - a);
  for (const s of sorted) if (s <= t * 1.0001) return s;
  return sorted[sorted.length - 1];
}

export function formatShutter(t: number): string {
  if (!isFinite(t)) return '—';
  if (t >= 0.3) {
    const v = t >= 10 ? Math.round(t) : Math.round(t * 10) / 10;
    return `${v}"`;
  }
  return `1/${Math.round(1 / nearestShutter(t))}`;
}

export function formatAperture(n: number): string {
  return `f/${Number.isInteger(n) ? n : n.toFixed(1).replace(/\.0$/, '')}`;
}

export function formatIso(iso: number): string {
  return `ISO ${Math.round(nearestIso(iso))}`;
}

/** Rangos orientativos de EV100 por tipo de luz (tablas clásicas de exposición). */
export const LIGHT_EV: Record<string, [number, number]> = {
  'harsh-sun': [14, 16],
  'bright-shade': [11, 13],
  overcast: [11, 13],
  golden: [10, 13],
  backlit: [11, 14],
  'blue-hour': [5, 9],
  storm: [9, 12],
  'indoor-window': [7, 10],
  'indoor-dim': [4, 7],
  'night-city': [3, 7],
  'night-dark': [-5, -2]
};

// ---------- Profundidad de campo ----------

/** Círculo de confusión en mm (convención 0,03 mm para full frame). */
export const cocFor = (cropFactor: number) => 0.03 / cropFactor;

export function hyperfocalM(focalMm: number, n: number, coc = 0.03): number {
  return ((focalMm * focalMm) / (n * coc) + focalMm) / 1000;
}

export function depthOfField(focalMm: number, n: number, subjectM: number, coc = 0.03) {
  const f = focalMm;
  const s = subjectM * 1000;
  const H = (f * f) / (n * coc) + f;
  const near = (s * (H - f)) / (H + s - 2 * f);
  const far = s < H ? (s * (H - f)) / (H - s) : Infinity;
  return {
    near: near / 1000,
    far: far / 1000,
    total: isFinite(far) ? (far - near) / 1000 : Infinity,
    hyperfocal: H / 1000,
    subjectM
  };
}

/** Diámetro relativo del desenfoque de un fondo en el infinito (% del ancho del sensor). */
export function backgroundBlurPct(focalMm: number, n: number, subjectM: number, sensorWidthMm = 36): number {
  const s = subjectM * 1000;
  const blurMm = (focalMm * focalMm) / (n * (s - focalMm));
  return (blurMm / sensorWidthMm) * 100;
}

/** Campo de visión horizontal en grados para un formato dado. */
export function horizontalFov(focalMm: number, sensorWidthMm = 36): number {
  return (2 * Math.atan(sensorWidthMm / (2 * focalMm)) * 180) / Math.PI;
}

export function formatMeters(m: number): string {
  if (!isFinite(m)) return '∞';
  if (m < 1) return `${Math.round(m * 100)} cm`;
  if (m < 10) return `${(Math.round(m * 100) / 100).toFixed(2)} m`;
  return `${Math.round(m * 10) / 10} m`;
}
