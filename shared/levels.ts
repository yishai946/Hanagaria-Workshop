// What each difficulty level may use. A level allows its own items and everything below it, never anything above.
// The AI prompt is built from this list, and the home page shows the summary, so both always agree.
import { DIFFICULTIES } from './constants';
import type { Difficulty } from './types';

export interface Skill { he: string; en: string; level: Difficulty; kind: 'tool' | 'technique' }

export const SKILLS: Skill[] = [
  // קל — anyone with a cordless drill; the store does the cutting.
  { kind: 'tool', level: 'קל', he: 'מברגה / מקדחה נטענת', en: 'cordless drill-driver (drilling, driving screws)' },
  { kind: 'tool', level: 'קל', he: 'סרט מדידה, עיפרון וזווית נגרים', en: 'tape measure, pencil, square' },
  { kind: 'tool', level: 'קל', he: 'פלס', en: 'spirit level' },
  { kind: 'tool', level: 'קל', he: 'מלחציים', en: 'clamps' },
  { kind: 'tool', level: 'קל', he: 'מברגים, מפתחות ומפתחות אלן', en: 'screwdrivers, spanners, hex keys' },
  { kind: 'tool', level: 'קל', he: 'פטיש וגומי', en: 'hammer / rubber mallet' },
  { kind: 'tool', level: 'קל', he: 'נייר / ספוג שיוף', en: 'sandpaper / sanding sponge by hand' },
  { kind: 'tool', level: 'קל', he: 'מברשת / רולר', en: 'brush / roller' },
  { kind: 'technique', level: 'קל', he: 'חיתוך בחנות לפי רשימת חיתוך', en: 'all wood and metal bought already cut to size by the store (straight 90° cuts only)' },
  { kind: 'technique', level: 'קל', he: 'קידוח קדם וחיבור בברגים', en: 'pilot holes and screws' },
  { kind: 'technique', level: 'קל', he: 'פינות ופלטות מתכת מוכנות', en: 'ready-made metal brackets, corner plates, mending plates' },
  { kind: 'technique', level: 'קל', he: 'ברגים עוברים עם אום', en: 'through-bolts with nuts and washers' },
  { kind: 'technique', level: 'קל', he: 'דבק עץ + ברגים', en: 'wood glue together with screws' },
  { kind: 'technique', level: 'קל', he: 'רגליים, צירים ופרזול מוכנים', en: 'ready-made legs, hairpin/metal legs, hinges, feet, drawer runners screwed on' },
  { kind: 'technique', level: 'קל', he: 'שמן, ווקס או צבע במברשת', en: 'oil, wax or brushed paint/varnish' },

  // בינוני — owns or rents a few power tools, cuts at home.
  { kind: 'tool', level: 'בינוני', he: 'מסור עגול', en: 'circular saw' },
  { kind: 'tool', level: 'בינוני', he: 'מסור גרונג / מיטר', en: 'miter saw' },
  { kind: 'tool', level: 'בינוני', he: 'מסור אנכי (ג׳יקסו)', en: 'jigsaw (gentle curves)' },
  { kind: 'tool', level: 'בינוני', he: 'מלטשת אקסצנטרית', en: 'random-orbit sander' },
  { kind: 'tool', level: 'בינוני', he: 'ג׳יג לחורי כיס (Kreg)', en: 'pocket-hole jig' },
  { kind: 'tool', level: 'בינוני', he: 'משחזת זווית (חיתוך בלבד)', en: 'angle grinder for cutting metal profiles' },
  { kind: 'technique', level: 'בינוני', he: 'חיתוך עצמי וחיתוכי זווית', en: 'cutting at home, miter and bevel cuts' },
  { kind: 'technique', level: 'בינוני', he: 'חורי כיס', en: 'pocket-hole joinery' },
  { kind: 'technique', level: 'בינוני', he: 'דיבלים', en: 'dowel joints' },
  { kind: 'technique', level: 'בינוני', he: 'מסגרת פרופיל ברזל בברגים', en: 'metal profile frames joined with bolts/brackets (cut and drilled at home), no welding' },
  { kind: 'technique', level: 'בינוני', he: 'קידוח במתכת', en: 'drilling metal' },

  // קשה — a workshop.
  { kind: 'tool', level: 'קשה', he: 'רתכת', en: 'welder (MIG/inverter)' },
  { kind: 'tool', level: 'קשה', he: 'מסור שולחני', en: 'table saw' },
  { kind: 'tool', level: 'קשה', he: 'נתב (ראוטר)', en: 'router' },
  { kind: 'tool', level: 'קשה', he: 'מקדחת עמוד', en: 'drill press' },
  { kind: 'tool', level: 'קשה', he: 'אקדח ריסוס', en: 'spray gun' },
  { kind: 'technique', level: 'קשה', he: 'ריתוך', en: 'welding' },
  { kind: 'technique', level: 'קשה', he: 'חיבורי נגרות (שקע-זיז, זנב יונה, חריצים)', en: 'woodworking joints: mortise and tenon, dovetails, dados, rabbets, half-laps' },
  { kind: 'technique', level: 'קשה', he: 'קימורים ועיבוד בנתב', en: 'curves, shaped edges and profiles with the router' },
  { kind: 'technique', level: 'קשה', he: 'כיפוף מתכת', en: 'bending metal' },
  { kind: 'technique', level: 'קשה', he: 'אפוקסי וגימור בריסוס', en: 'epoxy and spray finishing' },
];

const rank = (d: Difficulty) => DIFFICULTIES.indexOf(d);
export const allowedSkills = (d: Difficulty) => SKILLS.filter((s) => rank(s.level) <= rank(d));
export const forbiddenSkills = (d: Difficulty) => SKILLS.filter((s) => rank(s.level) > rank(d));

/** For the system prompt: the full table (the same for every request, so it stays cached). */
export function levelTable(): string {
  return DIFFICULTIES.map((d) => {
    const own = SKILLS.filter((s) => s.level === d);
    const list = (k: Skill['kind']) => own.filter((s) => s.kind === k).map((s) => `${s.en} [${s.he}]`).join('; ');
    return `"${d}" adds — tools: ${list('tool')}. Techniques: ${list('technique')}.`;
  }).join('\n');
}

/** For the user message: the hard limit for this request. */
export function levelRule(d: Difficulty): string {
  const no = forbiddenSkills(d);
  return no.length
    ? `רמת קושי ${d}: מותר רק מה שברמה הזו ומתחתיה. אסור להשתמש ב: ${no.map((s) => s.he).join(', ')}.`
    : `רמת קושי ${d}: כל הכלים והטכניקות מותרים.`;
}

/** One line for the home page, under the difficulty buttons. */
export const LEVEL_SUMMARY: Record<Difficulty, string> = {
  'קל': 'מברגה בלבד: החנות חותכת, מחברים בברגים ובפינות מתכת מוכנות. בלי מסורים חשמליים ובלי ריתוך.',
  'בינוני': 'גם מסור עגול / גרונג, ג׳יקסו, חורי כיס ודיבלים, ומסגרות ברזל בברגים. בלי ריתוך.',
  'קשה': 'הכול: ריתוך, נתב, מסור שולחני וחיבורי נגרות מתקדמים.',
};
