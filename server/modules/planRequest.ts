// Trust boundary: validate everything that comes from the browser, then turn it into the AI's user message.
import type { UserContent } from 'ai';
import { BUDGETS, DIFFICULTIES, IMAGE_TYPES } from '@shared/constants';
import { levelRule } from '@shared/levels';
import type { PlanRequestBody } from '@shared/types';

export function parseRequest(body: unknown): PlanRequestBody | { error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, any>;
  const { prompt = '', image, city = '', difficulty = 'קל', budget = 'זול', answers = [], tools = [], revise } = b;
  if (typeof prompt !== 'string' || prompt.length > 4000) return { error: 'תיאור לא תקין' };
  if (!prompt.trim() && !image) return { error: 'צריך תיאור או תמונה' };
  if (image && (!(IMAGE_TYPES as readonly string[]).includes(image.mediaType) || typeof image.data !== 'string' || image.data.length > 12e6)) return { error: 'פורמט תמונה לא נתמך' };
  if (typeof city !== 'string' || city.length > 60) return { error: 'עיר לא תקינה' };
  if (!DIFFICULTIES.includes(difficulty) || !BUDGETS.includes(budget)) return { error: 'רמת קושי או תקציב לא תקינים' };
  if (!Array.isArray(answers) || answers.length > 10 || !answers.every((a) => typeof a?.q === 'string' && typeof a?.a === 'string' && a.q.length < 300 && a.a.length < 500))
    return { error: 'תשובות לא תקינות' };
  if (!Array.isArray(tools) || tools.length > 40 || !tools.every((t) => typeof t === 'string' && t.length <= 60)) return { error: 'רשימת כלים לא תקינה' };
  if (revise !== undefined) {
    const ok = revise && typeof revise === 'object' && revise.plan && typeof revise.plan === 'object' && !Array.isArray(revise.plan)
      && typeof revise.message === 'string' && revise.message.trim() && revise.message.length <= 1500
      && Array.isArray(revise.focus) && revise.focus.length <= 10 && revise.focus.every((f: unknown) => typeof f === 'string' && f.length <= 80)
      && JSON.stringify(revise.plan).length <= 400_000;
    if (!ok) return { error: 'בקשת השינוי לא תקינה' };
  }
  return { prompt: prompt.trim(), image, city: city.trim(), difficulty, budget, answers, tools, revise: revise && { plan: revise.plan, message: revise.message.trim(), focus: revise.focus } };
}

export function userContent({ prompt, image, city, difficulty, budget, answers, tools, revise }: PlanRequestBody): UserContent {
  const lines = [
    `${image ? 'מצורפת תמונה של הפריט שאני רוצה לבנות. ' : ''}${prompt || 'בנה לי את מה שבתמונה.'}`,
    levelRule(difficulty),
    `תקציב: ${budget}.`,
    `מיקום לחיפוש חנויות ומחירים: ${city || 'ישראל'}`,
  ];
  if (answers.length) lines.push('תשובות לשאלות ההבהרה:', ...answers.map((x) => `- ${x.q} → ${x.a}`));
  lines.push(tools.length ? `כלים שיש לי בבית: ${tools.join(', ')}` : 'לא ציינתי אילו כלים יש לי.');
  if (revise) {
    const { sources: _s, request: _r, groups: _g, ...current } = revise.plan as Record<string, unknown>;
    lines.push('', 'זו התוכנית הנוכחית (JSON):', JSON.stringify(current), '', `בקשת שינוי: ${revise.message}`);
    if (revise.focus.length) lines.push(`הבקשה מתייחסת לחלקים: ${revise.focus.join(', ')}`);
  }
  return [
    ...(image ? [{ type: 'image' as const, image: image.data, mediaType: image.mediaType }] : []),
    { type: 'text' as const, text: lines.join('\n') },
  ];
}
