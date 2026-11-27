// Pure helpers: make an AI plan safe to render, group identical parts, compute totals.
import { MATERIALS, SHAPES } from './constants';
import type { Cut, CutBoard, Hardware, Part, PartGroup, Plan, Vec3 } from './types';

const HEB = 'אבגדהוזחטיכלמנסעפצקרשת';
const num = (v: unknown, d = 0) => (Number.isFinite(+(v as number)) ? +(v as number) : d);
const vec = <D extends Vec3 | null = Vec3>(v: unknown, d = [0, 0, 0] as D): Vec3 | D =>
  Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(+x)) ? (v.map(Number) as Vec3) : d;
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
// The AI's output is untrusted: every field below is checked one by one, so the loose `any` stays inside this function.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const isHttp = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\//.test(v);

export function normalizePlan(raw: unknown): Plan {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p: any = raw && typeof raw === 'object' ? raw : {};
  const steps = arr(p.steps).map((s, i) => ({
    title: str(s?.title, `שלב ${i + 1}`),
    section: str(s?.section),
    description: str(s?.description),
    tools: arr(s?.tools).filter((t) => typeof t === 'string'),
    hardware: arr(s?.hardware).map((h) => ({ name: str(h?.name), qty: num(h?.qty, 1) })).filter((h) => h.name),
    tip: str(s?.tip),
    warning: str(s?.warning),
    finish: !!s?.finish,
  }));
  if (!steps.length) steps.push({ title: 'הרכבה', section: '', description: '', tools: [], hardware: [], tip: '', warning: '', finish: false });
  const last = steps.length - 1;

  const parts = arr(p.parts)
    .map((q, i): Part | null => {
      const shape = SHAPES.find((s) => s === q?.shape) ?? 'box';
      const part: Part = {
        id: str(q?.id, `p${i}`) || `p${i}`,
        name: str(q?.name, 'חלק'),
        shape,
        size: vec<null>(q?.size, null),
        radius: Math.max(0.05, num(q?.radius, 2)),
        length: Math.max(0.1, num(q?.length, 10)),
        wall: Math.max(0.05, num(q?.wall, 0.2)),
        position: vec(q?.position) as Vec3,
        rotation: vec(q?.rotation) as Vec3,
        material: q?.material in MATERIALS ? q.material : 'pine',
        color: /^#[0-9a-f]{6}$/i.test(q?.color) ? q.color : null,
        step: Math.min(last, Math.max(0, Math.round(num(q?.step)))),
        from: vec<null>(q?.from, null),
      };
      if ((shape === 'box' || shape === 'squareTube') && !(part.size && part.size.every((x) => x > 0))) return null;
      return part;
    })
    .filter((x): x is Part => x !== null);

  const shopping = arr(p.shopping).map((s) => ({
    item: str(s?.item, 'פריט'), spec: str(s?.spec), qty: Math.max(0, num(s?.qty, 1)), unit: str(s?.unit, 'יח׳'),
    unitPrice: Math.max(0, num(s?.unitPrice)), store: str(s?.store), url: isHttp(s?.url) ? s.url : '',
    estimated: !!s?.estimated,
  }));

  const cutList: CutBoard[] = arr(p.cutList)
    .map((b) => ({
      stock: str(b?.stock, 'חומר גלם'), stockLength: num(b?.stockLength), stockWidth: num(b?.stockWidth),
      cuts: arr(b?.cuts).map((c) => ({ name: str(c?.name), length: num(c?.length), width: num(c?.width), angle: num(c?.angle) })).filter((c) => c.length > 0),
    }))
    .filter((b) => b.stockLength > 0);

  addMissingHardware(steps, shopping);

  return {
    title: str(p.title, 'פרויקט ללא שם'),
    summary: str(p.summary),
    difficulty: p.difficulty === 'מתקדם' ? 'קשה' : str(p.difficulty, 'בינוני'),
    timeHours: num(p.timeHours),
    dimensions: { width: num(p.dimensions?.width), height: num(p.dimensions?.height), depth: num(p.dimensions?.depth) },
    parts, steps, shopping, cutList,
    tools: arr(p.tools).map((t) => ({ name: str(t?.name), purpose: str(t?.purpose), essential: t?.essential !== false, estPrice: num(t?.estPrice) })).filter((t) => t.name),
    priceNote: str(p.priceNote),
    stores: arr(p.stores).map((x) => ({
      name: str(x?.name), location: str(x?.location), url: isHttp(x?.url) ? x.url : '',
      sells: str(x?.sells), cutService: !!x?.cutService, note: str(x?.note),
    })).filter((x) => x.name),
    simplifications: arr(p.simplifications).filter((x): x is string => typeof x === 'string' && !!x),
    sources: arr(p.sources).filter((s) => isHttp(s?.url)).map((s) => ({ url: s.url as string, title: str(s.title, s.url) })),
    request: p.request || {},
    groups: groupParts(parts),
  };
}

/** Extent of a part's own geometry, before rotation: [x,y,z]. */
export function partDims(p: Part): Vec3 {
  if ((p.shape === 'box' || p.shape === 'squareTube') && p.size) return p.size;
  return [p.radius * 2, p.length, p.radius * 2];
}

export function groupParts(parts: Part[]): PartGroup[] {
  const map = new Map<string, Omit<PartGroup, 'letter'>>();
  for (const p of parts) {
    const dims = partDims(p).map((d) => Math.round(d * 10) / 10).sort((a, b) => b - a);
    const key = [p.shape, p.material, dims.join('x')].join('|'); // same piece even if the AI named copies differently ("רגל שמאל"/"רגל ימין")
    if (!map.has(key)) map.set(key, { key, name: p.name, shape: p.shape, material: p.material, dims, ids: [], sample: p });
    map.get(key)!.ids.push(p.id);
  }
  return [...map.values()]
    .sort((a, b) => b.dims[0]! - a.dims[0]!)
    .map((g, i) => ({ ...g, letter: HEB[i % HEB.length]! + (i >= HEB.length ? Math.floor(i / HEB.length) + 1 : '') }));
}

export const groupOf = (plan: Plan, partId: string): PartGroup => plan.groups.find((g) => g.ids.includes(partId))!;

export function totals(plan: Plan) {
  const materials = plan.shopping.reduce((s, x) => s + x.qty * x.unitPrice, 0);
  const tools = plan.tools.reduce((s, t) => s + (t.estPrice || 0), 0);
  return { materials: Math.round(materials), tools: Math.round(tools) };
}

/** Parts that a step adds, grouped. */
export function stepParts(plan: Plan, stepIdx: number): { group: PartGroup; qty: number }[] {
  const out = new Map<PartGroup, number>();
  for (const p of plan.parts) if (p.step === stepIdx) {
    const g = groupOf(plan, p.id);
    out.set(g, (out.get(g) || 0) + 1);
  }
  return [...out].map(([group, qty]) => ({ group, qty }));
}

const sizeOf = (s: string) => s.replace(/\s/g, '').match(/\d+(\.\d+)?[x×]\d+/)?.[0].replace('×', 'x');

/** Every screw/fitting the steps use must be on the shopping list: the AI sometimes forgets them, so add a line for the exact count. */
function addMissingHardware(steps: Plan['steps'], shopping: Plan['shopping']) {
  const totals = hardwareTotals({ steps } as Plan);
  for (const h of totals) {
    // Loose match ("בורג" vs "ברגים", "תחתית" vs "תחתיות"): same size, or two words sharing their first 3 letters.
    const size = sizeOf(h.name), stems = h.name.split(/\s+/).filter((w) => w.length >= 3).map((w) => w.slice(0, 3));
    const listed = shopping.some(({ item, spec }) => { const t = item + ' ' + spec; return t.includes(h.name) || (size ? sizeOf(t) === size : stems.filter((x) => t.includes(x)).length >= 2); });
    // shortcut: rough per-unit prices (screw / bracket / other), marked as estimates; the AI's own line wins when it has one.
    if (!listed) shopping.push({ item: h.name, spec: `נדרשים ${h.qty} יח׳ לפי שלבי ההרכבה`, qty: h.qty, unit: 'יח׳', unitPrice: /בורג|ברג|אום|דסקית/.test(h.name) ? 0.3 : /זווית|פרזול|ציר/.test(h.name) ? 3 : 2, store: '', url: '', estimated: true });
  }
}

/** Exact count of each fastener over all steps (step hardware is per step). */
export function hardwareTotals(plan: Plan): Hardware[] {
  const m = new Map<string, number>();
  for (const s of plan.steps) for (const h of s.hardware) m.set(h.name, (m.get(h.name) || 0) + h.qty);
  return [...m].map(([name, qty]) => ({ name, qty }));
}

/** Runs of consecutive steps sharing a section; steps without one are chunked by 10 so the step bar stays short. */
export function stepSections(plan: Plan): { name: string; from: number; to: number }[] {
  const out: { name: string; from: number; to: number }[] = [];
  plan.steps.forEach((s, i) => {
    const last = out[out.length - 1];
    if (last && last.name === s.section && (s.section || i - last.from < 10)) last.to = i;
    else out.push({ name: s.section, from: i, to: i });
  });
  return out;
}

export interface PlacedCut { name: string; length: number; width: number; angle: number; x: number; y: number; w: number; h: number; overflow: boolean }

/** Simple row packing of sheet cuts for drawing (the AI already chose which sheet). */
export function packSheet(board: Pick<CutBoard, 'stockLength' | 'stockWidth'> & { cuts: Partial<Cut>[] }, kerf = 0.3): PlacedCut[] {
  let x = 0, y = 0, rowH = 0;
  const placed: PlacedCut[] = [];
  for (const c of [...board.cuts].sort((a, b) => (b.width || 0) - (a.width || 0))) {
    const w = c.length ?? 0, h = c.width || 5;
    if (x + w > board.stockLength + 0.01) { x = 0; y += rowH + kerf; rowH = 0; }
    placed.push({ name: c.name ?? '', length: w, width: c.width ?? 0, angle: c.angle ?? 0, x, y, w, h, overflow: y + h > board.stockWidth + 0.01 });
    x += w + kerf; rowH = Math.max(rowH, h);
  }
  return placed;
}

export const fmtCm = (v: number) => `${Math.round(v * 10) / 10} ס״מ`;
export const fmtILS = (v: number) => `₪${Math.round(v).toLocaleString('he-IL')}`;
export const materialName = (m: string) => (MATERIALS as Record<string, string>)[m] || EXTRA_NAMES[m] || m;

// Names for materials the user can pick in the customize tab (not part of the AI's schema).
const EXTRA_NAMES: Record<string, string> = { wenge: 'וונגה', whitewash: 'עץ מולבן', black_matte: 'שחור מט', black_gloss: 'שחור מבריק', raw_steel: 'ברזל גולמי', white_coat: 'ברזל צבוע לבן' };
