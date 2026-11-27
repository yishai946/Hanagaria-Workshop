import { describe, expect, it } from 'vitest';
import { parseRequest, userContent } from './planRequest';

describe('parseRequest', () => {
  it('accepts tools and a revision, and puts both in the AI message', () => {
    const r = parseRequest({ prompt: 'שולחן', tools: ['מסור עגול'], revise: { plan: { title: 'ש', sources: [1], request: { a: 1 } }, message: ' הגבה ', focus: ['רגל'] } });
    if ('error' in r) throw new Error(r.error);
    expect(r.revise?.message).toBe('הגבה');
    const text = (userContent(r).at(-1) as { text: string }).text;
    expect(text).toContain('כלים שיש לי בבית: מסור עגול');
    expect(text).toContain('בקשת שינוי: הגבה');
    expect(text).toContain('הבקשה מתייחסת לחלקים: רגל');
    expect(text).not.toContain('sources'); // derived fields are not sent back to the AI
  });
  it('rejects bad tools and empty or oversized revisions', () => {
    expect(parseRequest({ prompt: 'x', tools: 'saw' })).toHaveProperty('error');
    expect(parseRequest({ prompt: 'x', revise: { plan: {}, message: '  ', focus: [] } })).toHaveProperty('error');
    expect(parseRequest({ prompt: 'x', revise: { plan: { a: 'x'.repeat(400_001) }, message: 'a', focus: [] } })).toHaveProperty('error');
  });
});

describe('difficulty limit', () => {
  it('tells the AI what the easy level forbids, and nothing is forbidden at the hard level', () => {
    const easy = parseRequest({ prompt: 'ספסל', difficulty: 'קל' });
    const hard = parseRequest({ prompt: 'ספסל', difficulty: 'קשה' });
    if ('error' in easy || 'error' in hard) throw new Error('bad request');
    const text = (r: typeof easy) => (userContent(r).at(-1) as { text: string }).text;
    expect(text(easy)).toMatch(/אסור להשתמש ב:.*ריתוך/);
    expect(text(easy)).toContain('מסור עגול');
    expect(text(hard)).toContain('כל הכלים והטכניקות מותרים');
  });
});
