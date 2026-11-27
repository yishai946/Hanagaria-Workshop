import type { RawPlan } from './types';

// Hand-built example so the site works (and can be tested) without an API key.
const legs = [[-46, -23.5], [-46, 23.5], [46, -23.5], [46, 23.5]].map(([x, z], i) => ({
  id: `leg${i}`, name: 'רגל', shape: 'squareTube', size: [4, 42.5, 4], wall: 0.2, position: [x, 21.25, z], material: 'black_steel', step: 1, from: [0, 30, 0],
}));
const sideRails = [-46, 46].flatMap((x, i) => [
  { id: `st${i}`, name: 'קורה קצרה', shape: 'squareTube', size: [4, 4, 43], wall: 0.2, position: [x, 40.5, 0], material: 'black_steel', step: 1, from: [x > 0 ? 25 : -25, 0, 0] },
  { id: `sb${i}`, name: 'קורה קצרה', shape: 'squareTube', size: [4, 4, 43], wall: 0.2, position: [x, 10, 0], material: 'black_steel', step: 1, from: [x > 0 ? 25 : -25, 0, 0] },
]);
const longTop = [-23.5, 23.5].map((z, i) => ({ id: `lt${i}`, name: 'קורה ארוכה', shape: 'squareTube', size: [88, 4, 4], wall: 0.2, position: [0, 40.5, z], material: 'black_steel', step: 2, from: [0, 0, z > 0 ? 30 : -30] }));
const longBottom = [-23.5, 23.5].map((z, i) => ({ id: `lb${i}`, name: 'קורה ארוכה', shape: 'squareTube', size: [88, 4, 4], wall: 0.2, position: [0, 10, z], material: 'black_steel', step: 3, from: [0, 0, z > 0 ? 30 : -30] }));
const slats = [-36, -24, -12, 0, 12, 24, 36].map((x, i) => ({ id: `sl${i}`, name: 'שלב מדף', shape: 'box', size: [9.5, 2.2, 51], position: [x, 13.1, 0], material: 'pine', step: 5, from: [0, 25, 0] }));
const top = [-23, -13.8, -4.6, 4.6, 13.8, 23].map((z, i) => ({ id: `tp${i}`, name: 'לוח משטח', shape: 'box', size: [100, 2.5, 9], position: [0, 43.75, z], material: 'pine', step: 6, from: [0, 30, 0] }));
// Screws: 4x25 driven up from under the rails into the wood, one part each so the booklet shows every one going in.
const SCREW = 'בורג פח לעץ 4x25';
const screw = (id: string, x: number, y: number, z: number, step: number) => ({ id, name: SCREW, shape: 'cylinder', radius: 0.2, length: 2.5, position: [x, y, z], material: 'stainless', step, from: [0, -10, 0] });
const slatScrews = [-36, -24, -12, 0, 12, 24, 36].flatMap((x, i) => [-23.5, 23.5].map((z, j) => screw(`ss${i}${j}`, x, 13.25, z, 5)));
const topScrews = [-23, -13.8, -4.6, 4.6, 13.8, 23].flatMap((z, i) => [-46, 46].map((x, j) => screw(`ts${i}${j}`, x, 43.6, z, 6)));

export const DEMO_PLAN: RawPlan = {
  title: 'שולחן קפה תעשייתי',
  summary: 'מסגרת פרופיל ברזל 40x40 צבועה שחור, משטח לוחות אורן ומדף תחתון. 100x55 ס״מ, גובה 45 ס״מ.',
  difficulty: 'בינוני',
  timeHours: 8,
  dimensions: { width: 100, height: 45, depth: 55 },
  parts: [...legs, ...sideRails, ...longTop, ...longBottom, ...slats, ...top, ...slatScrews, ...topScrews],
  steps: [
    { title: 'חיתוך הפרופילים', section: 'הכנה', description: 'סמנו וחתכו מפרופיל 40x40 (עובי דופן 2 מ״מ): 4 רגליים באורך 42.5 ס״מ, 4 קורות קצרות באורך 43 ס״מ ו-4 קורות ארוכות באורך 88 ס״מ. חתכו בזווית 90° בדיוק עם מסור גרונג או משחזת עם דיסק חיתוך, והסירו גרדים (שבבים חדים) עם דיסק ליטוש.', tools: ['משחזת זווית', 'דיסק חיתוך', 'סרגל זווית', 'מטר', 'טוש לסימון'], hardware: [], tip: 'חתכו את כל החלקים הזהים ברצף עם עצירה (מלחציים + פיסת עץ) — כך כולם יוצאים זהים באורכם.', warning: 'משקפי מגן, כפפות ואטמי אוזניים. ודאו שהדיסק מתאים למהירות המשחזת.' },
    { title: 'ריתוך שתי מסגרות הצד', section: 'מסגרת ברזל', description: 'הניחו שתי רגליים על משטח ישר במרחק 43 ס״מ זו מזו. הכניסו קורה קצרה עליונה (סמוך לקצה העליון) וקורה תחתונה כך שמרכזה בגובה 10 ס״מ מהרצפה. בדקו ישרות בזווית, נקדו ריתוך בכל פינה, בדקו אלכסונים שווים ורק אז השלימו ריתוך מלא. חזרו על כך לצד השני.', tools: ['רתכת', 'מסכת ריתוך', 'מלחציים', 'זוויתן מגנטי'], hardware: [], tip: 'בנו את המסגרת השנייה ישירות על הראשונה כתבנית — הן ייצאו זהות.', warning: 'ריתוך רק באזור מאוורר, הרחק מחומרים דליקים, עם מסכה וכפפות עור.' },
    { title: 'חיבור הצדדים בקורות עליונות', section: 'מסגרת ברזל', description: 'העמידו את שתי מסגרות הצד וחברו ביניהן את שתי הקורות הארוכות העליונות (88 ס״מ) בגובה הקורות הקצרות העליונות. נקדו, בדקו שהמסגרת ישרה ואלכסוני המלבן העליון שווים, ואז ריתוך מלא.', tools: ['רתכת', 'מלחציים', 'פלס', 'מטר'], hardware: [], tip: 'אם האלכסונים לא שווים — דחפו בעדינות את הפינה הארוכה לפני הריתוך המלא.' },
    { title: 'קורות תחתונות למדף', section: 'מסגרת ברזל', description: 'רתכו את שתי הקורות הארוכות התחתונות בגובה 10 ס״מ (מרכז), בקו אחד עם הקורות הקצרות התחתונות. קדחו בכל קורה ארוכה תחתונה 7 חורים של 4 מ״מ במרווחים של 12 ס״מ — דרכם יוברג המדף.', tools: ['רתכת', 'מקדחה', 'מקדח לברזל 4 מ״מ'], hardware: [], tip: 'נקודה קטנה עם נקר לפני הקידוח מונעת מהמקדח "לברוח".' },
    { title: 'ניקוי וצביעת המסגרת', section: 'מסגרת ברזל', description: 'השחיזו את הריתוכים עם דיסק ליטוש עד שהם חלקים, נקו שומנים עם טינר, ריססו פריימר לברזל ואז 2 שכבות צבע שחור מט, 20 דקות בין שכבות.', tools: ['משחזת זווית', 'דיסק ליטוש', 'מברשת פלדה'], hardware: [{ name: 'ספריי פריימר', qty: 1 }, { name: 'ספריי שחור מט', qty: 2 }], tip: 'צבעו קודם את החלק הפנימי והתחתון, ובסוף את הפנים הגלויים.', warning: 'ריסוס בחוץ עם מסכה.', finish: true },
    { title: 'התקנת המדף התחתון', section: 'עץ', description: 'חתכו 7 שלבים מקורת אורן 2.2x9.5 באורך 51 ס״מ, שייפו (120 ואז 180) ומקמו אותם על הקורות הארוכות התחתונות במרווח 2.5 ס״מ ביניהם. הבריגו מלמטה דרך החורים בבורג פח לעץ 4x25.', tools: ['מסור עגול / יד', 'מלטשת', 'מברגה'], hardware: [{ name: 'בורג פח לעץ 4x25', qty: 14 }], tip: 'השתמשו בבלוק מרווח של 2.5 ס״מ כדי שכל המרווחים יהיו זהים.' },
    { title: 'הרכבת המשטח', section: 'עץ', description: 'חתכו 6 לוחות אורן 2.5x9 באורך 100 ס״מ. הפכו אותם על משטח נקי עם מרווח 2 מ״מ, הניחו עליהם את המסגרת הפוכה (בליטה של 2 ס״מ מכל צד), קדחו 4 חורים בכל קורה ארוכה עליונה והבריגו מלמטה.', tools: ['מברגה', 'מקדחה', 'מלחציים'], hardware: [{ name: 'בורג פח לעץ 4x25', qty: 12 }], tip: 'חורים מוארכים בקורות העליונות מאפשרים לעץ להתרחב ולהתכווץ בלי להיסדק.' },
    { title: 'גימור העץ', section: 'גימור', description: 'שייפו את המשטח והמדף ב-180 ואז 240, נקו אבק ומרחו 2 שכבות שמן לעץ (או לכה מים). בין שכבות — ליטוש קל בספוג 320. הדביקו רגליות לבד מתחת לרגליים.', tools: ['מלטשת', 'סמרטוטים'], hardware: [{ name: 'רגליות לבד', qty: 4 }], tip: 'סמרטוטים ספוגי שמן — לייבש פרושים בחוץ, הם עלולים להתלקח מעצמם.', finish: true },
  ],
  tools: [
    { name: 'משחזת זווית', purpose: 'חיתוך פרופילים וליטוש ריתוכים', essential: true, estPrice: 250 },
    { name: 'רתכת אינוורטר', purpose: 'ריתוך המסגרת', essential: true, estPrice: 550 },
    { name: 'מסכת ריתוך אוטומטית', purpose: 'הגנה על העיניים בריתוך', essential: true, estPrice: 120 },
    { name: 'מקדחה / מברגה', purpose: 'קידוח בברזל והברגה', essential: true, estPrice: 350 },
    { name: 'מלחציים (4)', purpose: 'קיבוע בזמן ריתוך והרכבה', essential: true, estPrice: 120 },
    { name: 'זוויתן מגנטי', purpose: 'החזקת פרופילים ב-90°', essential: false, estPrice: 40 },
    { name: 'מלטשת אקסצנטרית', purpose: 'שיוף העץ', essential: false, estPrice: 250 },
    { name: 'סרגל זווית ומטר', purpose: 'סימון ומדידה', essential: true, estPrice: 45 },
  ],
  shopping: [
    { item: 'פרופיל ברזל 40x40', spec: 'דופן 2 מ״מ, 6 מטר', qty: 1, unit: 'מוט', unitPrice: 165, store: 'מחסן ברזל מקומי', estimated: true },
    { item: 'פרופיל ברזל 40x40', spec: 'דופן 2 מ״מ, 2 מטר', qty: 1, unit: 'מוט', unitPrice: 60, store: 'מחסן ברזל מקומי', estimated: true },
    { item: 'קורת אורן 2.5x9', spec: 'אורך 3.6 מ׳, מוקצעת', qty: 2, unit: 'קורה', unitPrice: 42, store: 'הום סנטר / מחסן עצים', estimated: true },
    { item: 'קורת אורן 2.2x9.5', spec: 'אורך 3 מ׳', qty: 2, unit: 'קורה', unitPrice: 28, store: 'הום סנטר / מחסן עצים', estimated: true },
    { item: 'בורג פח לעץ 4x25', spec: 'נירוסטה, ראש שטוח, קופסה 100 יח׳ — נדרשים 26 יח׳', qty: 1, unit: 'קופסה', unitPrice: 25, store: 'ACE', estimated: true },
    { item: 'אלקטרודות 2.5 מ״מ', spec: 'חבילה 1 ק״ג', qty: 1, unit: 'חבילה', unitPrice: 40, store: 'ACE', estimated: true },
    { item: 'דיסק חיתוך + דיסק ליטוש', spec: '115 מ״מ', qty: 1, unit: 'סט', unitPrice: 30, store: 'ACE', estimated: true },
    { item: 'ספריי פריימר + 2 ספריי שחור מט', spec: '400 מ״ל', qty: 3, unit: 'פחית', unitPrice: 32, store: 'טמבור', estimated: true },
    { item: 'שמן לעץ', spec: '0.75 ליטר', qty: 1, unit: 'פחית', unitPrice: 69, store: 'טמבור', estimated: true },
    { item: 'רגליות לבד', spec: 'מארז', qty: 1, unit: 'מארז', unitPrice: 15, store: 'ACE', estimated: true },
  ],
  cutList: [
    { stock: 'פרופיל ברזל 40x40', stockLength: 600, cuts: [...Array(4)].map(() => ({ name: 'קורה ארוכה', length: 88 })).concat([...Array(4)].map(() => ({ name: 'רגל', length: 42.5 }))) },
    { stock: 'פרופיל ברזל 40x40', stockLength: 200, cuts: [...Array(4)].map(() => ({ name: 'קורה קצרה', length: 43 })) },
    { stock: 'קורת אורן 2.5x9', stockLength: 360, cuts: [...Array(3)].map(() => ({ name: 'לוח משטח', length: 100 })) },
    { stock: 'קורת אורן 2.5x9', stockLength: 360, cuts: [...Array(3)].map(() => ({ name: 'לוח משטח', length: 100 })) },
    { stock: 'קורת אורן 2.2x9.5', stockLength: 300, cuts: [...Array(5)].map(() => ({ name: 'שלב מדף', length: 51 })) },
    { stock: 'קורת אורן 2.2x9.5', stockLength: 300, cuts: [...Array(2)].map(() => ({ name: 'שלב מדף', length: 51 })) },
  ],
  priceNote: 'פרויקט לדוגמה — המחירים הם הערכה. בפרויקט שתיצור, ה-AI יחפש מחירים עדכניים בחנויות באזור שלך.',
  stores: [
    { name: 'מחסן עצים באזור שלך', sells: 'קורות האורן למשטח ולמדף', cutService: true, note: 'רוב מחסני העצים חותכים לפי מידה תמורת תשלום קטן — אז לא צריך מסור.' },
    { name: 'מחסן ברזל / מסגרייה', sells: 'פרופיל 40x40', cutService: true, note: 'בקשו לחתוך לפי רשימת החיתוך — חוסך משחזת ודיסקים.' },
    { name: 'ACE / הום סנטר', sells: 'ברגים, ספריי צבע, שמן לעץ, רגליות' },
  ],
  simplifications: ['כל החיבורים בזווית ישרה של 90° — בלי חיתוכי מיטר.', 'משטח מלוחות אורן במקום לוח עץ מלא — זול בהרבה.'],
  sources: [],
  request: { prompt: 'שולחן קפה תעשייתי מברזל ועץ', city: '' },
};
