import { describe, expect, it } from 'vitest';
import { applyPatch } from './revise';

const plan = {
  title: 'שולחן', shopping: [{ item: 'קורה' }],
  steps: [{ title: 'א' }, { title: 'ב' }, { title: 'ג' }],
  parts: [{ id: 'p0', step: 0 }, { id: 'p1', step: 1 }, { id: 'p2', step: 2 }],
};

describe('applyPatch', () => {
  it('inserting a step moves later parts with it', () => {
    const r = applyPatch(plan, { ops: [{ op: 'insert_step', index: 1, step: { title: 'חדש' } }, { op: 'upsert_part', part: { id: 'n', step: 1 } }] });
    expect((r.steps as { title: string }[]).map((s) => s.title)).toEqual(['א', 'חדש', 'ב', 'ג']);
    expect((r.parts as { id: string; step: number }[]).map((p) => [p.id, p.step])).toEqual([['p0', 0], ['p1', 2], ['p2', 3], ['n', 1]]);
  });
  it('removing a step folds its parts into the step before', () => {
    const r = applyPatch(plan, { ops: [{ op: 'remove_step', index: 1 }] });
    expect((r.parts as { step: number }[]).map((p) => p.step)).toEqual([0, 0, 1]);
    expect(r.steps).toHaveLength(2);
  });
  it('updates and removes parts, replaces only the lists it sends, ignores junk', () => {
    const r = applyPatch(plan, { ops: [{ op: 'upsert_part', part: { id: 'p1', size: [1, 2, 3] } }, { op: 'remove_part', id: 'p2' }, { op: 'update_step', index: 9, step: {} }, null as never], set: { title: 'חדש', bogus: 1 }, tools: [] });
    expect(r.parts).toEqual([{ id: 'p0', step: 0 }, { id: 'p1', step: 1, size: [1, 2, 3] }]);
    expect(r.title).toBe('חדש');
    expect(r.bogus).toBeUndefined();
    expect(r.shopping).toBe(plan.shopping);
    expect(r.tools).toEqual([]);
    expect(plan.parts[1]).toEqual({ id: 'p1', step: 1 }); // input untouched
  });
});

import { staleMentions } from './revise';

describe('staleMentions', () => {
  const metalFrame = {
    parts: [{ id: 'leg', material: 'black_steel', size: [4, 42, 4] }, { id: 'top', material: 'pine', size: [100, 2, 9] }],
    steps: [{ title: 'ריתוך המסגרת', description: 'רתכו את הרגליים', tools: ['רתכת'] }, { title: 'הברגת המשטח', description: 'בורג לכל לוח', tools: ['מברגה'] }],
    tools: [{ name: 'רתכת', purpose: 'חיבור הפרופילים' }], shopping: [{ item: 'קורת אורן' }],
  };
  it('flags text about a material the change removed', () => {
    const wood = { ...metalFrame, parts: [{ id: 'leg', material: 'pine', size: [5, 42, 5] }, { id: 'top', material: 'pine', size: [100, 2, 9] }, { id: 'br', material: 'steel', size: [3, 3, 3] }] };
    const s = staleMentions(metalFrame, wood);
    expect(s.some((x) => x.startsWith('שלב 1'))).toBe(true);
    expect(s.some((x) => x.startsWith('רשימת כלים'))).toBe(true);
    expect(s.some((x) => x.startsWith('שלב 2'))).toBe(false);
  });
  it('stays quiet when the material is still in the build', () => {
    expect(staleMentions(metalFrame, metalFrame)).toEqual([]);
  });
});
