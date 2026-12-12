import type { Lens } from '../types/gear';
import { cocFor, depthOfField } from './exposure';

/**
 * Óptica del Lens Lab con un modelo estenopeico (pinhole) + lente delgada para el desenfoque.
 * La perspectiva depende SOLO de la posición de la cámara: la focal decide cuánto
 * de esa perspectiva entra en el encuadre.
 */
export const FF = { w: 36, h: 24 };
export const APSC_SONY = { w: 23.5, h: 15.6, crop: 1.5 };

export function fovDeg(focal: number, sensorMm: number): number {
  return (2 * Math.atan(sensorMm / (2 * focal)) * 180) / Math.PI;
}

export function fov(focal: number, crop = 1) {
  const w = FF.w / crop;
  const h = FF.h / crop;
  return { h: fovDeg(focal, w), v: fovDeg(focal, h), d: fovDeg(focal, Math.hypot(w, h)) };
}

/** Ancho y alto (m) de la escena que cabe en el encuadre a una distancia dada. */
export function frameSizeAt(focal: number, distanceM: number, crop = 1) {
  return { w: (distanceM * FF.w) / crop / focal, h: (distanceM * FF.h) / crop / focal };
}

/** Proyección: tamaño en el sensor (fracción del alto del fotograma) de un objeto de altura h a distancia d. */
export function frameFraction(focal: number, objectM: number, distanceM: number, crop = 1) {
  return (objectM * focal) / distanceM / (FF.h / crop);
}

/** Modo “mismo tamaño de sujeto”: distancia necesaria con otra focal. */
export function distanceForSameSize(refFocal: number, refDistance: number, focal: number) {
  return (refDistance * focal) / refFocal;
}

/**
 * Tamaño relativo del fondo respecto al sujeto: (s / (s + b)).
 * Con el sujeto del mismo tamaño, una focal larga (más lejos) agranda el fondo: “compresión”.
 */
export function backgroundToSubjectRatio(subjectM: number, bgBehindM: number) {
  return subjectM / (subjectM + bgBehindM);
}

/** Desenfoque (mm en el sensor) de un objeto a distancia D cuando se enfoca a s. */
export function blurDiscMm(focal: number, n: number, subjectM: number, objectM: number) {
  const s = subjectM * 1000;
  const D = objectM * 1000;
  if (s <= focal) return 0;
  return ((focal * focal) / (n * (s - focal))) * (Math.abs(D - s) / D);
}

export interface FocalView {
  focal: number;
  distance: number;
  maxAperture: number;
  dof: { near: number; far: number; total: number; hyperfocal: number };
  bgBlurPct: number;
  frameW: number;
  subjectFrac: number;
  bgRatio: number;
  fovH: number;
}

export function focalView(focal: number, distance: number, n: number, bgBehind: number, crop = 1, subjectH = 1.7): FocalView {
  const d = depthOfField(focal, n, distance, cocFor(crop));
  return {
    focal,
    distance,
    maxAperture: n,
    dof: { near: d.near, far: d.far, total: d.total, hyperfocal: d.hyperfocal },
    bgBlurPct: (blurDiscMm(focal, n, distance, distance + bgBehind) / (FF.w / crop)) * 100,
    frameW: frameSizeAt(focal, distance, crop).w,
    subjectFrac: frameFraction(focal, subjectH, distance, crop),
    bgRatio: backgroundToSubjectRatio(distance, bgBehind),
    fovH: fov(focal, crop).h
  };
}

/** Equivalencias de un objetivo en APS-C respecto a full frame. */
export function apscEquivalent(focal: number, n: number, crop = APSC_SONY.crop) {
  return {
    focalEq: focal * crop,
    dofApertureEq: n * crop, // misma profundidad de campo con el mismo encuadre y distancia
    exposureAperture: n, // la exposición NO cambia: f/2.8 sigue dejando pasar la misma luz por unidad de área
    megapixelsAt33: 33 / (crop * crop)
  };
}

/** Objetivos hipotéticos GENÉRICOS (no son la ficha de un modelo concreto). */
export const HYPOTHETICAL: Lens[] = [
  { id: 'hyp-85-18', kind: 'lens', brand: 'Genérico', model: '85mm f/1.8 (hipotético)', mount: 'Sony E', coverage: 'full-frame', focalMin: 85, focalMax: 85, maxApertureWide: 1.8, maxApertureTele: 1.8, minAperture: 22, mfdWideM: 0.8, mfdTeleM: 0.8, ois: false },
  { id: 'hyp-70-200-4', kind: 'lens', brand: 'Genérico', model: '70-200mm f/4 (hipotético)', mount: 'Sony E', coverage: 'full-frame', focalMin: 70, focalMax: 200, maxApertureWide: 4, maxApertureTele: 4, minAperture: 22, mfdWideM: 0.6, mfdTeleM: 1.0, ois: true },
  { id: 'hyp-70-200-28', kind: 'lens', brand: 'Genérico', model: '70-200mm f/2.8 (hipotético)', mount: 'Sony E', coverage: 'full-frame', focalMin: 70, focalMax: 200, maxApertureWide: 2.8, maxApertureTele: 2.8, minAperture: 22, mfdWideM: 0.4, mfdTeleM: 0.8, ois: true },
  { id: 'hyp-100-400', kind: 'lens', brand: 'Genérico', model: '100-400mm f/4.5-5.6 (hipotético)', mount: 'Sony E', coverage: 'full-frame', focalMin: 100, focalMax: 400, maxApertureWide: 4.5, maxApertureTele: 5.6, minAperture: 32, mfdWideM: 1.0, mfdTeleM: 1.5, ois: true },
  { id: 'hyp-200-600', kind: 'lens', brand: 'Genérico', model: '200-600mm f/5.6-6.3 (hipotético)', mount: 'Sony E', coverage: 'full-frame', focalMin: 200, focalMax: 600, maxApertureWide: 5.6, maxApertureTele: 6.3, minAperture: 36, mfdWideM: 2.4, mfdTeleM: 2.4, ois: true }
];
