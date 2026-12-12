import type { Camera, Lens } from '../types/gear';
import { LAB_SCENES, type LabSceneId } from '../data/labScenes';
import {
  APERTURE_STOPS, ISO_STOPS, SHUTTER_STOPS, cocFor, depthOfField, formatAperture, formatIso, formatMeters, formatShutter, log2
} from './exposure';
import { maxApertureAt, mfdAt } from './lens';

/**
 * Simulación educativa de exposición. No es una medición óptica exacta: usa modelos
 * simplificados (EV100 de la escena, ruido de disparo, disco de desenfoque de lente
 * delgada y una tasa de temblor de pulso) para mostrar tendencias y compromisos.
 */
export type LabMode = 'M' | 'A' | 'S' | 'M+AUTO';

export interface SimParams {
  scene: LabSceneId;
  mode: LabMode;
  lensId: string;
  focal: number;
  aperture: number;
  shutter: number;
  iso: number;
  expComp: number;
  subjectM: number;
  backgroundM: number; // distancia del fondo DETRÁS del sujeto
  speedMs: number;
  lightOffset: number; // pasos de luz respecto a la escena base
  wbK: number;
  eShutter: boolean;
  supported: boolean; // cámara apoyada: sin trepidación
}

export interface SimResult {
  aperture: number;
  shutter: number;
  iso: number;
  ev100: number;
  /** luz capturada en pasos respecto a la exposición correcta a ISO 100 */
  captured: number;
  /** brillo final de la imagen en pasos respecto a la exposición correcta */
  exposure: number;
  /** lo que marcaría el exposímetro en M (positivo = sobreexpuesto) */
  meter: number;
  clamped: string | null;
  limits: { apertures: number[]; shutters: number[]; isos: number[]; focalMin: number; focalMax: number; wideOpen: number; mfd: number };
  dof: { near: number; far: number; total: number };
  bgBlurMm: number;
  bgBlurPct: number;
  motionMm: number;
  motionPct: number;
  shakeMm: number;
  shakePct: number;
  noisePct: number;
  highlightClipPct: number;
  shadowClipPct: number;
  wbGains: [number, number, number];
  wbShift: number; // mired; positivo = más cálido
  subjectHeightPct: number;
  sharpness: { motion: Verdict; shake: Verdict };
  effects: string[];
}

export type Verdict = 'nítido' | 'leve' | 'movido';

const SENSOR_W = 36;
const MID_PHOTONS = 4000; // fotones (aprox.) en un gris medio con exposición correcta a ISO base
const SHAKE_RAD_S = 0.03; // ≈ 1,7°/s: reproduce la regla 1/focal sin estabilizar
const IBIS_PRACTICAL_STOPS = 3; // no los 7 pasos CIPA: prudencia en campo
export const ACCEPT_MM = 0.03; // círculo de confusión FF

function snap(list: number[], v: number) {
  let best = list[0];
  for (const x of list) if (Math.abs(Math.log(x / v)) < Math.abs(Math.log(best / v))) best = x;
  return best;
}

export const verdict = (mm: number): Verdict => (mm <= ACCEPT_MM * 1.5 ? 'nítido' : mm <= ACCEPT_MM * 6 ? 'leve' : 'movido');

export function wbGains(wbK: number): { gains: [number, number, number]; shift: number } {
  // La paleta de la escena está definida con WB Daylight (5500 K).
  const shift = 1e6 / 5500 - 1e6 / wbK; // negativo: WB más baja → imagen más fría
  const s = shift / 260;
  return { gains: [Math.pow(2, s), Math.pow(2, s * 0.15), Math.pow(2, -s)], shift };
}

export function simLimits(lens: Lens, cam: Camera | undefined, focal: number, eShutter: boolean) {
  const wideOpen = maxApertureAt(lens, focal);
  const apertures = APERTURE_STOPS.filter((a) => a >= wideOpen - 0.05 && a <= lens.minAperture + 0.01);
  if (!apertures.includes(lens.maxApertureWide) && Math.abs(wideOpen - lens.maxApertureWide) < 0.05) apertures.unshift(lens.maxApertureWide);
  const fastest = eShutter ? cam?.eShutterFastest ?? 1 / 8000 : cam?.mechShutterFastest ?? 1 / 4000;
  const slowest = cam?.slowestShutter ?? 30;
  const shutters = SHUTTER_STOPS.filter((t) => t >= fastest * 0.999 && t <= slowest).sort((a, b) => a - b);
  const isos = ISO_STOPS.filter((i) => i >= (cam?.isoMin ?? 100) && i <= (cam?.isoMax ?? 51200));
  return { apertures, shutters, isos, focalMin: lens.focalMin, focalMax: lens.focalMax, wideOpen, mfd: mfdAt(lens, focal) };
}

export function simulate(p: SimParams, lens: Lens, cam?: Camera): SimResult {
  const scene = LAB_SCENES[p.scene];
  const focal = Math.min(lens.focalMax, Math.max(lens.focalMin, p.focal));
  const lim = simLimits(lens, cam, focal, p.eShutter);
  const ev = scene.ev100 + p.lightOffset;
  const autoMax = cam?.autoIsoMax ?? 12800;
  let N = snap(lim.apertures, p.aperture);
  let t = snap(lim.shutters, p.shutter);
  let iso = snap(lim.isos, p.iso);
  let clamped: string | null = null;
  const ec = p.mode === 'M' ? 0 : p.expComp;

  if (p.mode === 'A') {
    const ideal = ((N * N) / (Math.pow(2, ev) * (iso / 100))) * Math.pow(2, ec);
    t = snap(lim.shutters, ideal);
    if (ideal < lim.shutters[0] * 0.9) clamped = `Con ${formatAperture(N)} e ${formatIso(iso)} haría falta ${formatShutter(ideal)}, más rápido que el límite de ${formatShutter(lim.shutters[0])}${p.eShutter ? '' : ' del obturador mecánico'}. La imagen saldrá sobreexpuesta: cierra el diafragma, baja el ISO${p.eShutter ? '' : ' o activa el obturador electrónico'}.`;
    if (ideal > lim.shutters[lim.shutters.length - 1] * 1.1) clamped = `Haría falta ${formatShutter(ideal)}, más de 30 s. La imagen saldrá oscura: abre el diafragma o sube el ISO.`;
  } else if (p.mode === 'S') {
    const ideal = Math.sqrt(t * Math.pow(2, ev) * (iso / 100) * Math.pow(2, -ec));
    N = snap(lim.apertures, ideal);
    if (ideal < lim.apertures[0] * 0.95) clamped = `Haría falta ${formatAperture(ideal)}, más luminoso que el ${formatAperture(lim.apertures[0])} de este objetivo. Saldrá oscura: velocidad más lenta, más ISO o más luz.`;
    if (ideal > lim.apertures[lim.apertures.length - 1] * 1.05) clamped = `Haría falta ${formatAperture(ideal)}, más cerrado que el mínimo (${formatAperture(lim.apertures[lim.apertures.length - 1])}). Saldrá sobreexpuesta: velocidad más rápida o menos ISO.`;
  } else if (p.mode === 'M+AUTO') {
    const ideal = 100 * ((N * N) / (t * Math.pow(2, ev))) * Math.pow(2, ec);
    iso = snap(lim.isos.filter((i) => i <= autoMax), Math.max(100, ideal));
    if (ideal > autoMax * 1.1) clamped = `ISO AUTO necesitaría ${formatIso(ideal)}, por encima de su límite (${autoMax}). Saldrá oscura: abre, alarga el tiempo o añade luz.`;
    if (ideal < 90) clamped = 'Hay más luz de la que ISO 100 puede compensar: saldrá sobreexpuesta. Cierra el diafragma o acorta el tiempo.';
  }

  const captured = log2((t * Math.pow(2, ev)) / (N * N));
  const exposure = captured + log2(iso / 100);
  const meter = exposure;

  // Profundidad de campo y desenfoque del fondo (lente delgada)
  const subjectM = Math.max(p.subjectM, lim.mfd);
  const dofR = depthOfField(focal, N, subjectM, cocFor(cam?.cropFactor ?? 1));
  const s = subjectM * 1000;
  const D = (p.subjectM + p.backgroundM) * 1000;
  const bgBlurMm = ((focal * focal) / (N * (s - focal))) * ((D - s) / D);
  const bgBlurPct = (bgBlurMm / SENSOR_W) * 100;

  // Movimiento del sujeto (horizontal) y trepidación
  const motionMm = (p.speedMs * 1000 * t * focal) / s;
  const motionPct = (motionMm / SENSOR_W) * 100;
  const ibisDiv = cam?.ibis || lens.ois ? Math.pow(2, IBIS_PRACTICAL_STOPS) : 1;
  const shakeMm = p.supported ? 0 : (focal * SHAKE_RAD_S * t) / ibisDiv;
  const shakePct = (shakeMm / SENSOR_W) * 100;

  // Ruido: depende de la luz CAPTURADA, no del ISO
  const photons = MID_PHOTONS * Math.pow(2, captured);
  const noisePct = Math.min(60, 100 * Math.sqrt(1 / photons + Math.pow(1.5 / photons, 2)));

  // Recortes a partir de las zonas tonales de la escena
  const { gains, shift } = wbGains(p.wbK);
  const G = Math.pow(2, exposure);
  let hi = 0;
  let lo = 0;
  for (const r of scene.regions) {
    const peak = Math.max(...r.lin.map((v, i) => v * gains[i])) * G;
    const low = Math.max(...r.lin.map((v, i) => v * gains[i])) * G;
    if (!r.sun && peak >= 1) hi += r.area;
    if (low < 0.004) lo += r.area;
  }

  const subjectHeightPct = Math.min(140, ((scene.subjectHeightM * 1000 * focal) / s / 24) * 100);
  const sharpness = { motion: verdict(motionMm), shake: verdict(shakeMm) };

  const effects: string[] = [];
  if (Math.abs(exposure) <= 0.34) effects.push('Exposición correcta para la luz de la escena.');
  else if (exposure > 0) effects.push(`Sobreexpuesta ${exposure.toFixed(1)} pasos: ${hi > 0.01 ? 'altas luces quemadas sin detalle.' : 'imagen clara, aún sin recortes importantes.'}`);
  else effects.push(`Subexpuesta ${Math.abs(exposure).toFixed(1)} pasos: ${lo > 0.05 ? 'sombras empastadas.' : 'imagen oscura; aclararla en edición aumentará el ruido.'}`);
  if (log2(iso / 100) > 0.1) effects.push(`${formatIso(iso)} aclara la imagen ${log2(iso / 100).toFixed(1)} pasos amplificando la señal. No añade luz: el ruido depende de que solo se capturó luz para ${captured.toFixed(1)} pasos.`);
  if (noisePct > 5) effects.push(`Ruido aproximado del ${noisePct.toFixed(1)} % en tonos medios: visible, sobre todo en sombras.`);
  if (N <= 2.8) effects.push(`A ${formatAperture(N)} la zona nítida va de ${formatMeters(dofR.near)} a ${formatMeters(dofR.far)}: poco margen de enfoque.`);
  if (N >= 13) effects.push(`A ${formatAperture(N)} la difracción empieza a restar detalle fino en un sensor de 33 MP.`);
  if (bgBlurPct >= 1.5) effects.push('Fondo claramente desenfocado: el sujeto se separa bien.');
  else if (bgBlurPct < 0.4) effects.push('Fondo casi nítido: compite con el sujeto. Abre, acércate, usa más focal o aleja el fondo.');
  if (sharpness.motion !== 'nítido' && p.speedMs > 0) effects.push(`El sujeto se desplaza ${motionMm.toFixed(2)} mm en el sensor durante la exposición: ${sharpness.motion === 'leve' ? 'ligeramente movido' : 'claramente movido'}.`);
  if (sharpness.shake !== 'nítido') effects.push(`Riesgo de trepidación a ${formatShutter(t)} y ${focal} mm a mano alzada, incluso con estabilizador.`);
  if (Math.abs(shift) > 40) effects.push(shift > 0 ? 'Dominante cálida por el balance de blancos.' : 'Dominante fría por el balance de blancos.');
  if (p.eShutter && p.speedMs >= 4) effects.push('Obturador electrónico con sujeto rápido: posible deformación (rolling shutter) en un sensor no apilado.');

  return {
    aperture: N, shutter: t, iso, ev100: ev, captured, exposure, meter, clamped,
    limits: lim,
    dof: { near: dofR.near, far: dofR.far, total: dofR.total },
    bgBlurMm, bgBlurPct, motionMm, motionPct, shakeMm, shakePct, noisePct,
    highlightClipPct: hi * 100, shadowClipPct: lo * 100,
    wbGains: gains, wbShift: shift, subjectHeightPct, sharpness, effects
  };
}

/** Combinaciones equivalentes (misma exposición) para enseñar la reciprocidad. */
export function equivalents(r: SimResult): { n: number; t: number; iso: number }[] {
  const out: { n: number; t: number; iso: number }[] = [];
  const { apertures, shutters } = r.limits;
  const i = apertures.indexOf(r.aperture);
  for (const d of [-6, -3, 3, 6]) {
    const n = apertures[i + d];
    if (!n) continue;
    const t = r.shutter * (n * n) / (r.aperture * r.aperture);
    if (t < shutters[0] || t > shutters[shutters.length - 1]) continue;
    out.push({ n, t: snap(shutters, t), iso: r.iso });
  }
  return out.slice(0, 3);
}

export interface Experiment {
  id: string;
  title: string;
  goal: string;
  start: Partial<SimParams>;
  hints: string[];
  check: (r: SimResult, p: SimParams) => { ok: boolean; items: { label: string; ok: boolean }[] };
  lesson: string;
}

export const EXPERIMENTS: Experiment[] = [
  {
    id: 'blur-bg',
    title: 'Desenfoca el fondo sin sobreexponer',
    goal: 'Separa a la persona de la playa con el fondo desenfocado, a pleno sol, sin quemar la arena ni las nubes.',
    start: { scene: 'beach', mode: 'M', lensId: 'sigma-24-70-ii', focal: 35, aperture: 8, shutter: 1 / 500, iso: 100, subjectM: 3, backgroundM: 30, speedMs: 0, lightOffset: 0, wbK: 5500, eShutter: false, expComp: 0 },
    hints: ['Abrir el diafragma desenfoca, pero cada paso deja entrar el doble de luz.', 'Compensa con una velocidad más rápida; si llegas a 1/4000, prueba el obturador electrónico.', 'Más focal y fondo más lejos también desenfocan.'],
    check: (r) => {
      const items = [
        { label: 'Fondo desenfocado (≥ 1,5 % del encuadre)', ok: r.bgBlurPct >= 1.5 },
        { label: 'Exposición correcta (±0,5 pasos)', ok: Math.abs(r.exposure) <= 0.5 },
        { label: 'Altas luces sin recortar (≤ 2 %)', ok: r.highlightClipPct <= 2 }
      ];
      return { ok: items.every((i) => i.ok), items };
    },
    lesson: 'Apertura y velocidad son recíprocas: ganar desenfoque abriendo obliga a acortar el tiempo. A pleno sol, f/2.8 ya pide 1/4000 s a ISO 100; con f/1.8 necesitas el obturador electrónico.'
  },
  {
    id: 'freeze-dog',
    title: 'Congela el movimiento de un perro',
    goal: 'El perro corre a unos 8 m/s. Consigue que salga nítido y bien expuesto.',
    start: { scene: 'park', mode: 'M', lensId: 'sigma-24-70-ii', focal: 50, aperture: 5.6, shutter: 1 / 125, iso: 100, subjectM: 5, backgroundM: 15, speedMs: 8, lightOffset: 0, wbK: 5500, eShutter: false, expComp: 0 },
    hints: ['Calcula: a 50 mm y 5 m, el perro recorre demasiados milímetros en el sensor a 1/125.', 'Cada vez que dupliques la velocidad pierdes un paso: recupéralo abriendo o con ISO.', 'Prueba el modo M + ISO AUTO: fijas f/ y velocidad, la cámara ajusta el ISO.'],
    check: (r) => {
      const items = [
        { label: 'Perro nítido', ok: r.sharpness.motion === 'nítido' },
        { label: 'Exposición correcta (±0,5 pasos)', ok: Math.abs(r.exposure) <= 0.5 },
        { label: 'Ruido moderado (≤ 6 %)', ok: r.noisePct <= 6 }
      ];
      return { ok: items.every((i) => i.ok), items };
    },
    lesson: 'Con sujetos rápidos la velocidad manda: primero fija la que congela (aquí ~1/1600–1/2000), luego abre el diafragma y deja que el ISO complete. Algo de ruido es mejor que un perro movido.'
  },
  {
    id: 'sunset-highlights',
    title: 'Atardecer conservando las altas luces',
    goal: 'Que el cielo junto al sol conserve color (el disco solar puede quemarse) sin que la foto quede demasiado oscura.',
    start: { scene: 'sunset', mode: 'A', lensId: 'sigma-24-70-ii', focal: 50, aperture: 8, shutter: 1 / 125, iso: 100, subjectM: 8, backgroundM: 200, speedMs: 0, lightOffset: 0, wbK: 4000, eShutter: false, expComp: 0.3 },
    hints: ['Observa el extremo derecho del histograma.', 'En modo A, la compensación de exposición es tu herramienta.', 'El balance en Daylight (5500 K) mantiene los naranjas; valores bajos enfrían el cielo.'],
    check: (r, p) => {
      const items = [
        { label: 'Cielo sin recortar (≤ 1 %)', ok: r.highlightClipPct <= 1 },
        { label: 'No demasiado oscura (≥ −1,7 pasos)', ok: r.exposure >= -1.7 },
        { label: 'Calidez del atardecer (WB ≥ 5000 K)', ok: p.wbK >= 5000 }
      ];
      return { ok: items.every((i) => i.ok), items };
    },
    lesson: 'En escenas de mucho contraste se expone para las luces: en RAW recuperas sombras, pero una zona quemada no tiene datos. El disco del sol casi siempre se recorta y es aceptable.'
  },
  {
    id: 'low-noise',
    title: 'Reduce el ruido sin producir una imagen movida',
    goal: 'Retrato en el salón con poca luz. Baja el ruido por debajo del 5 % sin que la persona ni la cámara salgan movidas.',
    start: { scene: 'indoor', mode: 'M', lensId: 'sigma-24-70-ii', focal: 35, aperture: 2.8, shutter: 1 / 250, iso: 3200, subjectM: 3, backgroundM: 3, speedMs: 0.3, lightOffset: 0, wbK: 5500, eShutter: false, expComp: 0 },
    hints: ['Bajar el ISO no reduce el ruido si la imagen queda oscura: hace falta capturar más luz.', 'Un objetivo más luminoso o un tiempo algo más largo capturan más luz.', 'También puedes acercar a la persona a la lámpara (Luz de la escena +1).', 'El balance de blancos no afecta al ruido, pero aquí la luz es muy cálida.'],
    check: (r) => {
      const items = [
        { label: 'Ruido ≤ 5 %', ok: r.noisePct <= 5 },
        { label: 'Persona nítida', ok: r.sharpness.motion === 'nítido' },
        { label: 'Sin trepidación', ok: r.sharpness.shake === 'nítido' },
        { label: 'Exposición correcta (±0,5 pasos)', ok: Math.abs(r.exposure) <= 0.5 }
      ];
      return { ok: items.every((i) => i.ok), items };
    },
    lesson: 'El ruido viene de la poca luz capturada, no del número ISO. El Viltrox a f/1.8 recoge 1,3 pasos más que f/2.8; sumado a 1/125 s (aún seguro con un sujeto casi quieto) o a acercar la lámpara, el ruido baja sin mover la imagen.'
  }
];
