// Change requests come back as a small list of edits, not a whole new plan: far fewer tokens, so faster and cheaper.
// The result is still untrusted (RawPlan): normalizePlan validates it like any plan.
import type { RawPlan } from './types';

export interface PlanOp { op: 'update_step' | 'insert_step' | 'remove_step' | 'upsert_part' | 'remove_part'; index?: number; step?: unknown; part?: unknown; id?: string }
export interface PlanPatch {
  note?: string;
  ops?: PlanOp[];
  set?: Record<string, unknown>;
  shopping?: unknown[]; cutList?: unknown[]; tools?: unknown[]; stores?: unknown[]; simplifications?: unknown[];
}

const SET_KEYS = ['title', 'summary', 'difficulty', 'timeHours', 'dimensions', 'priceNote'];
const LISTS = ['shopping', 'cutList', 'tools', 'stores', 'simplifications'] as const;
type RawPart = Record<string, unknown> & { id?: unknown; step?: unknown };

/** Applies the edits in order; each index refers to the plan as it is at that moment. Part step indices follow inserted/removed steps. */
export function applyPatch(plan: RawPlan, patch: PlanPatch): RawPlan {
  let parts = (Array.isArray(plan.parts) ? plan.parts : []).map((p) => ({ ...(p as RawPart) }));
  const steps = Array.isArray(plan.steps) ? [...plan.steps] : [];
  const shift = (from: number, by: number, removed?: number) => {
    for (const p of parts) {
      if (typeof p.step !== 'number') continue;
      if (removed !== undefined && p.step === removed) p.step = Math.max(0, removed - 1); // its step is gone: it now goes in with the step before
      else if (p.step >= from) p.step += by;
    }
  };
  for (const o of Array.isArray(patch.ops) ? patch.ops : []) {
    const i = Number.isInteger(o?.index) ? o.index! : -1;
    const step = o?.step && typeof o.step === 'object' ? o.step : null;
    if (o?.op === 'update_step' && step && i >= 0 && i < steps.length) steps[i] = step;
    else if (o?.op === 'insert_step' && step) { const at = Math.max(0, Math.min(steps.length, i < 0 ? steps.length : i)); steps.splice(at, 0, step); shift(at, 1); }
    else if (o?.op === 'remove_step' && i >= 0 && i < steps.length && steps.length > 1) { steps.splice(i, 1); shift(i + 1, -1, i); }
    else if (o?.op === 'upsert_part' && o.part && typeof o.part === 'object' && typeof (o.part as RawPart).id === 'string') {
      const np = o.part as RawPart, k = parts.findIndex((p) => p.id === np.id);
      if (k >= 0) parts[k] = { ...parts[k], ...np }; else parts.push(np);
    } else if (o?.op === 'remove_part' && typeof o.id === 'string') parts = parts.filter((p) => p.id !== o.id);
  }
  const out: RawPlan = { ...plan, parts, steps };
  const set = patch.set && typeof patch.set === 'object' ? patch.set : {};
  for (const k of SET_KEYS) if (set[k] !== undefined && set[k] !== null) out[k] = set[k];
  for (const k of LISTS) if (Array.isArray(patch[k])) out[k] = patch[k];
  return out;
}

// A change that removes a whole material (an iron frame rebuilt in wood) must not leave steps or lists talking about it.
// These are the words that give a leftover away; small hardware (brackets, screws) does not count as "the material is still there".
const FAMILIES = [
  { materials: ['steel', 'black_steel', 'galvanized', 'stainless', 'aluminum'], words: /ריתוך|רתכ|מרותכ|משחזת|פרופיל|ברזל|נירוסטה|אלומיניום|פריימר/ },
  { materials: ['pine', 'pine_treated', 'beech', 'oak', 'walnut', 'teak', 'plywood', 'mdf', 'osb'], words: /אורן|בוק|אלון|דיקט|לביד|MDF|OSB|קורת עץ|לוח עץ/ },
];
const STRUCTURAL = 12; // cm: a piece longer than this is part of the build, not hardware

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const arr = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];
function hasFamily(plan: RawPlan, materials: string[]) {
  return arr(plan.parts).some((p) => materials.includes(str(p.material)) && Math.max(...(Array.isArray(p.size) ? p.size : [Number(p.length) || 0]).map(Number)) > STRUCTURAL);
}

/** Text that still mentions a material the change removed: "שלב 3: …ריתוך…". Empty when the plan is consistent. */
export function staleMentions(before: RawPlan, after: RawPlan): string[] {
  const words = FAMILIES.filter((f) => hasFamily(before, f.materials) && !hasFamily(after, f.materials)).map((f) => f.words);
  if (!words.length) return [];
  const texts: [string, string][] = [['כותרת', str(after.title)], ['תקציר', str(after.summary)]];
  arr(after.steps).forEach((s, i) => {
    const hw = arr(s.hardware).map((h) => str(h.name));
    texts.push([`שלב ${i + 1}`, [s.title, s.description, s.tip, s.warning, ...(Array.isArray(s.tools) ? s.tools : []), ...hw].map(str).join(' | ')]);
  });
  arr(after.tools).forEach((t) => texts.push(['רשימת כלים', `${str(t.name)} — ${str(t.purpose)}`]));
  arr(after.shopping).forEach((x) => texts.push(['רשימת קניות', `${str(x.item)} ${str(x.spec)}`]));
  arr(after.cutList).forEach((c) => texts.push(['רשימת חיתוך', str(c.stock)]));
  const out: string[] = [];
  for (const [where, text] of texts) {
    const hit = words.map((w) => w.exec(text)).find(Boolean);
    if (hit) out.push(`${where}: "…${text.slice(Math.max(0, hit.index - 40), hit.index + 50)}…"`);
  }
  return out.slice(0, 20);
}
