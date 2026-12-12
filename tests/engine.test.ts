import { describe, expect, it } from 'vitest';
import { DEFAULT_INVENTORY } from '../src/data/gear-catalog';
import { buildFieldPlan } from '../src/engine/field';
import {
  backgroundBlurPct,
  depthOfField,
  ev100,
  formatShutter,
  hyperfocalM,
  horizontalFov,
  isoFor,
  shutterAtLeast,
  shutterFor
} from '../src/engine/exposure';
import { maxApertureAt } from '../src/engine/lens';
import type { FieldInput } from '../src/types/field';
import type { Inventory } from '../src/types/gear';

const inv = DEFAULT_INVENTORY;
const base: FieldInput = {
  genre: 'portrait', light: 'bright-shade', motion: 'static', place: 'outdoor',
  intent: 'isolate', lensId: 'auto', distance: 'near', accessoryIds: []
};

describe('matemática de exposición (casos conocidos)', () => {
  it('Sunny 16: f/16, 1/100, ISO 100 ≈ EV 15', () => {
    expect(ev100(16, 1 / 100)).toBeCloseTo(14.64, 1);
    expect(ev100(16, 1 / 125)).toBeCloseTo(15, 0);
  });
  it('f/1 a 1 s = EV 0', () => expect(ev100(1, 1)).toBe(0));
  it('doblar el ISO resta un paso de EV100 equivalente', () => {
    expect(ev100(8, 1 / 125, 200) - ev100(8, 1 / 125, 100)).toBeCloseTo(-1, 5);
  });
  it('ISO necesario es inverso a la luz', () => {
    expect(isoFor(16, 1 / 125, 15)).toBeCloseTo(100 * 256 * 125 / 32768, 3);
    expect(isoFor(2, 1 / 60, 6)).toBeCloseTo(375, 3);
    expect(isoFor(2, 1 / 60, 4)).toBeCloseTo(1500, 3);
  });
  it('shutterFor e isoFor son coherentes', () => {
    const t = shutterFor(4, 400, 10);
    expect(isoFor(4, t, 10)).toBeCloseTo(400, 6);
  });
  it('formato y redondeo de velocidades', () => {
    expect(formatShutter(1 / 250)).toBe('1/250');
    expect(formatShutter(2)).toBe('2"');
    expect(shutterAtLeast(1 / 70)).toBeCloseTo(1 / 80, 6);
  });
});

describe('óptica', () => {
  it('hiperfocal 35 mm f/8 ≈ 5,1 m (CoC 0,03)', () => expect(hyperfocalM(35, 8)).toBeCloseTo(5.14, 1));
  it('DOF 50 mm f/2.8 a 3 m ≈ 0,60 m', () => {
    const d = depthOfField(50, 2.8, 3);
    expect(d.total).toBeGreaterThan(0.55);
    expect(d.total).toBeLessThan(0.65);
  });
  it('enfocado a la hiperfocal, far = ∞ y near ≈ H/2', () => {
    const H = hyperfocalM(24, 8);
    const d = depthOfField(24, 8, H);
    expect(d.far).toBe(Infinity);
    expect(d.near).toBeCloseTo(H / 2, 1);
  });
  it('FOV horizontal 24 mm FF ≈ 73,7°', () => expect(horizontalFov(24)).toBeCloseTo(73.74, 1));
  it('desenfoque: 70 mm f/2.8 > 35 mm f/1.8 con mismo encuadre', () => {
    // mismo encuadre → el sujeto está al doble de distancia con 70 mm
    expect(backgroundBlurPct(70, 2.8, 4)).toBeGreaterThan(backgroundBlurPct(35, 1.8, 2));
  });
});

describe('motor del asistente de campo', () => {
  it('respeta la apertura máxima del objetivo elegido', () => {
    const p = buildFieldPlan({ ...base, lensId: 'sigma-24-70-ii', light: 'indoor-dim' }, inv);
    expect(p.aperture.value).toBeGreaterThanOrEqual(2.8);
    const p2 = buildFieldPlan({ ...base, lensId: 'viltrox-35-evo-ii', light: 'indoor-dim' }, inv);
    expect(p2.aperture.value).toBe(1.8);
    expect(p2.focal).toBe(35);
  });
  it('la focal nunca sale del rango del objetivo', () => {
    for (const genre of ['wildlife', 'landscape', 'portrait', 'closeup'] as const) {
      const p = buildFieldPlan({ ...base, genre, lensId: 'sigma-24-70-ii' }, inv);
      expect(p.focal).toBeGreaterThanOrEqual(24);
      expect(p.focal).toBeLessThanOrEqual(70);
    }
  });
  it('retrato aislando elige el Sigma a 70 mm (más desenfoque para el mismo encuadre)', () => {
    const p = buildFieldPlan(base, inv);
    expect(p.lens?.id).toBe('sigma-24-70-ii');
    expect(p.focal).toBe(70);
  });
  it('interior con poca luz prefiere el Viltrox f/1.8', () => {
    const p = buildFieldPlan({ ...base, genre: 'event', light: 'indoor-dim', intent: 'natural' }, inv);
    expect(p.lens?.id).toBe('viltrox-35-evo-ii');
  });
  it('sujetos rápidos: M + ISO AUTO y ≥ 1/1000 s', () => {
    const p = buildFieldPlan({ ...base, genre: 'pets', motion: 'fast', intent: 'freeze', light: 'golden', distance: 'mid' }, inv);
    expect(p.mode.value).toBe('M + ISO AUTO');
    expect(p.shutter.value).toBeLessThanOrEqual(1 / 1000);
    expect(p.focusMode.value).toBe('AF-C');
    expect(p.recognition.value).toBe('Animal');
  });
  it('modo A define ISO AUTO Min. SS', () => {
    const p = buildFieldPlan({ ...base, motion: 'walking', intent: 'natural' }, inv);
    expect(p.mode.value).toBe('A');
    expect(p.minSS?.value).toBe('1/500');
  });
  it('larga exposición sin trípode avisa y propone alternativa', () => {
    const p = buildFieldPlan({ ...base, genre: 'seascape', light: 'blue-hour', motion: 'fast', intent: 'show-motion', distance: 'far' }, inv);
    expect(p.mode.value).toBe('M');
    expect(p.warnings.join(' ')).toMatch(/trípode/i);
    expect(p.optionalGear.join(' ')).toMatch(/no registrado/);
  });
  it('sin ND de día avisa de que no se puede sedar el agua', () => {
    const tripodInv: Inventory = { ...inv, accessories: [{ id: 'tri', kind: 'accessory', type: 'tripod', name: 'Trípode' }] };
    const p = buildFieldPlan({ ...base, genre: 'seascape', light: 'harsh-sun', motion: 'fast', intent: 'show-motion', distance: 'far', accessoryIds: ['tri'] }, tripodInv);
    expect(p.warnings.join(' ')).toMatch(/ND/);
    expect(p.stabilization.value).toBe('Off');
  });
  it('con trípode y ND calcula un tiempo largo', () => {
    const inv2: Inventory = { ...inv, accessories: [
      { id: 'tri', kind: 'accessory', type: 'tripod', name: 'Trípode' },
      { id: 'nd10', kind: 'accessory', type: 'nd', name: 'ND 10', ndStops: 10 }
    ] };
    const p = buildFieldPlan({ ...base, genre: 'seascape', light: 'overcast', motion: 'fast', intent: 'show-motion', distance: 'far', accessoryIds: ['tri', 'nd10'] }, inv2);
    expect(p.mode.value).toBe('M');
    expect(p.shutter.value).toBeGreaterThan(1);
  });
  it('close-up avisa de que no es macro 1:1', () => {
    const p = buildFieldPlan({ ...base, genre: 'closeup', distance: 'close' }, inv);
    expect(p.warnings.join(' ')).toMatch(/no macro real 1:1/);
  });
  it('fauna con 70 mm advierte focal insuficiente', () => {
    const p = buildFieldPlan({ ...base, genre: 'wildlife', distance: 'far' }, inv);
    expect(p.warnings.join(' ')).toMatch(/focal más larga es 70 mm/);
  });
  it('noche a mano alzada marca exposición ajustada o no viable', () => {
    const p = buildFieldPlan({ ...base, genre: 'kids', light: 'night-city', motion: 'running', intent: 'freeze' }, inv);
    expect(['tight', 'not-feasible']).toContain(p.exposure.feasible);
  });
  it('sin objetivos no se rompe', () => {
    const p = buildFieldPlan(base, { ...inv, lenses: [] });
    expect(p.lens).toBeNull();
  });
  it('apertura variable: interpola entre extremos', () => {
    const l = { ...inv.lenses[0], maxApertureWide: 3.5, maxApertureTele: 5.6, focalMin: 28, focalMax: 200 };
    expect(maxApertureAt(l, 28)).toBeCloseTo(3.5);
    expect(maxApertureAt(l, 200)).toBeCloseTo(5.6);
  });
});
