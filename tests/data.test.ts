import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '../src/data/scenarios';
import { DOCS } from '../src/data/sources';
import { DEFAULT_INVENTORY } from '../src/data/gear-catalog';
import { buildFieldPlan } from '../src/engine/field';

describe('integridad del contenido', () => {
  it('hay al menos 50 escenarios con id único', () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length);
  });
  it('cada categoría está cubierta', () => {
    for (const c of ['people', 'landscape', 'nature', 'street', 'creative']) {
      expect(SCENARIOS.filter((s) => s.category === c).length).toBeGreaterThanOrEqual(9);
    }
  });
  it('todas las referencias apuntan a documentos existentes y con páginas válidas', () => {
    for (const s of SCENARIOS) for (const r of s.refs) {
      expect(DOCS[r.doc]).toBeDefined();
      const nums = r.pages.match(/\d+/g)!.map(Number);
      for (const n of nums) expect(n).toBeLessThanOrEqual(DOCS[r.doc].pages);
    }
  });
  it('cada escenario genera un plan válido con el equipo por defecto', () => {
    for (const s of SCENARIOS) {
      const p = buildFieldPlan({ ...s.preset, lensId: 'auto', accessoryIds: [] }, DEFAULT_INVENTORY);
      expect(p.lens, s.id).not.toBeNull();
      expect(p.aperture.value, s.id).toBeGreaterThanOrEqual(1.8);
      expect(p.aperture.value, s.id).toBeLessThanOrEqual(22);
      expect(Number.isFinite(p.shutter.value), s.id).toBe(true);
      expect(p.approach.length, s.id).toBeGreaterThan(4);
      expect(p.alternatives.length, s.id).toBe(3);
    }
  });
  it('close-up no se presenta como macro', () => {
    for (const s of SCENARIOS.filter((x) => x.preset.genre === 'closeup')) {
      expect(JSON.stringify(s).toLowerCase()).not.toMatch(/macro 1:1 con tu/);
    }
  });
});
