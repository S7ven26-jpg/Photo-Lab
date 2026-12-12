import { describe, expect, it } from 'vitest';
import { DEFAULT_INVENTORY } from '../src/data/gear-catalog';
import { EXPERIMENTS, equivalents, simulate, type SimParams } from '../src/engine/simulate';

const cam = DEFAULT_INVENTORY.cameras[0];
const sigma = DEFAULT_INVENTORY.lenses[0];
const viltrox = DEFAULT_INVENTORY.lenses[1];
const base: SimParams = {
  scene: 'beach', mode: 'M', lensId: sigma.id, focal: 35, aperture: 8, shutter: 1 / 500, iso: 100, expComp: 0,
  subjectM: 3, backgroundM: 30, speedMs: 0, lightOffset: 0, wbK: 5500, eShutter: false, supported: false
};
const run = (p: Partial<SimParams>, lens = sigma) => simulate({ ...base, ...p }, lens, cam);

describe('Exposure Lab — física', () => {
  it('Sunny 16 aproximado: f/8 1/500 ISO100 a EV15 ≈ exposición correcta', () => {
    expect(Math.abs(run({}).exposure)).toBeLessThan(0.1);
  });
  it('un paso de apertura = un paso de exposición', () => {
    expect(run({ aperture: 5.6 }).exposure - run({ aperture: 8 }).exposure).toBeCloseTo(1, 1);
  });
  it('el ISO aclara pero NO cambia la luz capturada ni reduce el ruido', () => {
    const a = run({ iso: 100 });
    const b = run({ iso: 1600 });
    expect(b.captured).toBeCloseTo(a.captured, 6);
    expect(b.noisePct).toBeCloseTo(a.noisePct, 6);
    expect(b.exposure - a.exposure).toBeCloseTo(4, 5);
  });
  it('menos luz capturada = más ruido', () => {
    expect(run({ shutter: 1 / 4000 }).noisePct).toBeGreaterThan(run({ shutter: 1 / 500 }).noisePct);
  });
  it('en modo A la exposición sigue la compensación', () => {
    expect(run({ mode: 'A', expComp: -1 }).exposure).toBeCloseTo(-1, 0);
  });
  it('en A, f/1.8 a pleno sol excede 1/4000 y avisa; el obturador electrónico ayuda', () => {
    const r = run({ mode: 'A', aperture: 1.8 }, viltrox);
    expect(r.clamped).toMatch(/1\/4000/);
    expect(r.exposure).toBeGreaterThan(0.5);
    const e = run({ mode: 'A', aperture: 1.8, eShutter: true }, viltrox);
    expect(e.shutter).toBeLessThan(1 / 4000);
  });
  it('las aperturas respetan el objetivo', () => {
    expect(run({ aperture: 1.4 }).aperture).toBe(2.8);
    expect(run({ aperture: 1.4 }, viltrox).aperture).toBe(1.8);
    expect(run({ aperture: 32 }, viltrox).aperture).toBe(16);
  });
  it('desenfoque del fondo: crece al abrir, con focal y con fondo lejano', () => {
    expect(run({ aperture: 2.8 }).bgBlurPct).toBeGreaterThan(run({ aperture: 8 }).bgBlurPct);
    expect(run({ focal: 70 }).bgBlurPct).toBeGreaterThan(run({ focal: 35 }).bgBlurPct);
    expect(run({ backgroundM: 50 }).bgBlurPct).toBeGreaterThan(run({ backgroundM: 2 }).bgBlurPct);
  });
  it('movimiento del sujeto proporcional a velocidad y tiempo', () => {
    const a = run({ speedMs: 8, shutter: 1 / 125 });
    const b = run({ speedMs: 8, shutter: 1 / 4000 });
    expect(a.motionMm / b.motionMm).toBeCloseTo(32, 0);
    expect(b.sharpness.motion).toBe('nítido');
    expect(a.sharpness.motion).toBe('movido');
  });
  it('trepidación: cámara apoyada = 0', () => {
    expect(run({ shutter: 1, focal: 70 }).sharpness.shake).not.toBe('nítido');
    expect(run({ shutter: 1, focal: 70, supported: true }).shakeMm).toBe(0);
  });
  it('WB más baja enfría; más alta calienta', () => {
    const cold = run({ wbK: 3200 }).wbGains;
    const warm = run({ wbK: 8000 }).wbGains;
    expect(cold[2]).toBeGreaterThan(cold[0]);
    expect(warm[0]).toBeGreaterThan(warm[2]);
  });
  it('equivalentes mantienen la exposición', () => {
    const r = run({});
    for (const e of equivalents(r)) {
      const r2 = run({ aperture: e.n, shutter: e.t });
      expect(Math.abs(r2.exposure - r.exposure)).toBeLessThan(0.35);
    }
  });
});

describe('Experimentos guiados', () => {
  const solve: Record<string, [Partial<SimParams>, typeof sigma]> = {
    'blur-bg': [{ focal: 70, aperture: 2.8, shutter: 1 / 4000 }, sigma],
    'freeze-dog': [{ aperture: 2.8, shutter: 1 / 2000, iso: 400 }, sigma],
    'sunset-highlights': [{ expComp: -0.3, wbK: 5500 }, sigma],
    'low-noise': [{ lensId: viltrox.id, aperture: 1.8, shutter: 1 / 125, iso: 640 }, viltrox]
  };
  for (const ex of EXPERIMENTS) {
    it(`${ex.id}: empieza sin resolver y tiene solución con tu equipo`, () => {
      const start = { ...base, ...ex.start } as SimParams;
      expect(ex.check(simulate(start, sigma, cam), start).ok).toBe(false);
      const [delta, lens] = solve[ex.id];
      const p = { ...start, ...delta };
      const r = simulate(p, lens, cam);
      expect(ex.check(r, p).items.filter((i) => !i.ok).map((i) => i.label)).toEqual([]);
    });
  }
});
