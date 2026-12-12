import { describe, expect, it } from 'vitest';
import { apscEquivalent, blurDiscMm, distanceForSameSize, focalView, fov, frameFraction, frameSizeAt } from '../src/engine/lenslab';

describe('Lens Lab — óptica', () => {
  it('FOV horizontal FF conocidos', () => {
    expect(fov(24).h).toBeCloseTo(73.7, 0);
    expect(fov(35).h).toBeCloseTo(54.4, 0);
    expect(fov(50).h).toBeCloseTo(39.6, 0);
    expect(fov(70).h).toBeCloseTo(28.8, 0);
    expect(fov(50).d).toBeCloseTo(46.8, 0);
  });
  it('encuadre a 3 m con 50 mm = 2,16 × 1,44 m', () => {
    const f = frameSizeAt(50, 3);
    expect(f.w).toBeCloseTo(2.16, 2);
    expect(f.h).toBeCloseTo(1.44, 2);
  });
  it('misma posición: 70 mm es un recorte de 24 mm (proporciones idénticas)', () => {
    const ratio24 = frameFraction(24, 1.7, 3) / frameFraction(24, 10, 33);
    const ratio70 = frameFraction(70, 1.7, 3) / frameFraction(70, 10, 33);
    expect(ratio70).toBeCloseTo(ratio24, 10);
  });
  it('mismo tamaño de sujeto: la distancia escala con la focal y el sujeto ocupa lo mismo', () => {
    const d70 = distanceForSameSize(35, 2, 70);
    expect(d70).toBe(4);
    expect(frameFraction(70, 1.7, d70)).toBeCloseTo(frameFraction(35, 1.7, 2), 10);
  });
  it('mismo tamaño de sujeto: con más focal el fondo se ve más grande (compresión)', () => {
    const v35 = focalView(35, 2, 2.8, 20);
    const v70 = focalView(70, 4, 2.8, 20);
    expect(v70.bgRatio).toBeGreaterThan(v35.bgRatio);
  });
  it('desenfoque: 0 en el plano enfocado, crece con la distancia hacia un límite', () => {
    expect(blurDiscMm(50, 2, 3, 3)).toBe(0);
    expect(blurDiscMm(50, 2, 3, 30)).toBeGreaterThan(blurDiscMm(50, 2, 3, 6));
    expect(blurDiscMm(50, 2, 3, 1e9)).toBeCloseTo((50 * 50) / (2 * 2950), 3);
  });
  it('mismo encuadre: 70/2.8 desenfoca más el infinito que 35/1.8', () => {
    expect(focalView(70, 4, 2.8, 1e6).bgBlurPct).toBeGreaterThan(focalView(35, 2, 1.8, 1e6).bgBlurPct);
  });
  it('APS-C: focal y profundidad equivalentes ×1,5, exposición igual', () => {
    const e = apscEquivalent(35, 1.8);
    expect(e.focalEq).toBeCloseTo(52.5);
    expect(e.dofApertureEq).toBeCloseTo(2.7);
    expect(e.exposureAperture).toBe(1.8);
    expect(e.megapixelsAt33).toBeCloseTo(14.7, 1);
    expect(fov(35, 1.5).h).toBeCloseTo(fov(52.5).h, 5);
  });
});
