import { APICallError, LoadAPIKeyError } from 'ai';

export function friendlyError(err: unknown): string {
  if (LoadAPIKeyError.isInstance(err)) return 'חסר מפתח API. הוסף AI_API_KEY (או המפתח של הספק) לקובץ .env והפעל מחדש.';
  if (APICallError.isInstance(err)) {
    const s = err.statusCode;
    if (s === 401 || s === 403) return 'מפתח ה-API לא תקין. בדוק את AI_API_KEY בקובץ .env';
    if (s === 429) return 'יותר מדי בקשות כרגע. נסה שוב בעוד דקה.';
    if (s) return `שגיאת שרת AI (${s}). נסה שוב.`;
    return 'אין חיבור לשרת ה-AI. בדוק את החיבור לאינטרנט.';
  }
  const message = err instanceof Error ? err.message : '';
  if (/credentials|apiKey|API key/i.test(message)) return 'חסר מפתח API. הוסף AI_API_KEY לקובץ .env והפעל מחדש.';
  return message || 'שגיאה לא צפויה';
}
