// A full 3D build plan (or, for a change request, a small patch merged into the current plan), reporting progress through `send`.
// Provider-agnostic: the model and its web search come from ai/model.ts.
import { jsonSchema, streamText, tool, type ModelMessage } from 'ai';
import { applyPatch, staleMentions, type PlanPatch } from '@shared/revise';
import type { PlanRequestBody, RawPlan } from '@shared/types';
import { getModel, searchTools, system } from '../../ai/model';
import { NEW_PLAN_PROMPT, REVISE_PROMPT } from '../../ai/prompts';
import { PLAN_TOOL, REVISE_TOOL } from '../../ai/schemas';
import { EFFORT, REVISE_EFFORT } from '../../config';
import { userContent } from '../planRequest';

export type Send = (event: string, data: unknown) => void;

const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;

/** depth 1 = the follow-up pass that fixes text a change left behind (at most one). */
export async function generatePlan(r: PlanRequestBody, send: Send, signal: AbortSignal, depth = 0): Promise<RawPlan> {
  const { prompt, image, city, difficulty, budget, answers, revise } = r;
  const T = revise ? REVISE_TOOL : PLAN_TOOL;
  const messages: ModelMessage[] = [{ role: 'user', content: userContent(r) }];
  const sources = new Map<string, string>();
  send('status', revise ? { stage: 'think', text: 'מיישם את השינוי...' } : { stage: image ? 'image' : 'think', text: image ? 'מנתח את התמונה...' : 'מתכנן את המבנה...' });

  for (let turn = 0; turn < 4; turn++) {
    const result = streamText({
      model: getModel(),
      system: system(revise ? REVISE_PROMPT : NEW_PLAN_PROMPT),
      messages,
      tools: { ...searchTools(revise ? 2 : 8), [T.name]: tool({ description: T.description, inputSchema: jsonSchema(T.input_schema) }) },
      toolChoice: 'auto',
      maxOutputTokens: revise ? 32000 : 64000,
      reasoning: revise ? REVISE_EFFORT : EFFORT,
      abortSignal: signal,
    });

    let input: unknown, toolId = '', buf = '', lastProgress = 0;
    for await (const part of result.fullStream) {
      if (part.type === 'tool-input-start' && part.toolName === T.name) { toolId = part.id; send('status', { stage: 'write', text: revise ? 'כותב את השינויים...' : 'כותב את חוברת ההרכבה...' }); }
      else if (part.type === 'tool-input-delta' && part.id === toolId) {
        buf += part.delta;
        const now = Date.now();
        if (now - lastProgress < 400) continue;
        lastProgress = now;
        const stepsAt = buf.indexOf('"steps"');
        send('progress', {
          parts: count(buf, /"position"/g),
          steps: revise ? count(buf, /"(update|insert)_step"/g) : stepsAt < 0 ? 0 : count(buf.slice(stepsAt), /"description"/g),
          title: revise ? '' : /"title"\s*:\s*"([^"]*)"/.exec(buf)?.[1] || '',
        });
      } else if (part.type === 'tool-call') {
        if (part.toolName === T.name) input = part.input;
        else send('status', { stage: 'search', text: `מחפש: ${String((part.input as { query?: unknown })?.query ?? 'מחירים')}` });
      } else if (part.type === 'source' && part.sourceType === 'url' && sources.size < 12) sources.set(part.url, part.title || part.url);
      else if (part.type === 'error') throw part.error;
    }

    const finish = await result.finishReason;
    if (finish === 'content-filter') throw new Error('הבקשה נדחתה על ידי מערכת הבטיחות. נסה לנסח אחרת.');
    if (input && typeof input === 'object') {
      const old = (revise?.plan ?? {}) as RawPlan & { sources?: unknown; request?: { hadImage?: unknown; changes?: unknown } };
      const plan = revise ? applyPatch(old, input as PlanPatch) : (input as RawPlan);
      if (!Array.isArray(plan.parts) || !Array.isArray(plan.steps)) throw new Error('ה-AI החזיר תוכנית לא תקינה. נסה שוב.');
      plan.sources = sources.size || !Array.isArray(old.sources) ? [...sources].map(([url, title]) => ({ url, title })) : old.sources;
      plan.request = {
        prompt, city, difficulty, budget, answers, hadImage: !!image || old.request?.hadImage === true,
        changes: Array.isArray(old.request?.changes) ? old.request.changes.filter((c) => typeof c === 'string').slice(-20) : [],
      };
      // A change can swap a whole material while its edits leave steps and lists describing the old one: fix exactly those spots.
      const stale = revise && depth === 0 ? staleMentions(old, plan) : [];
      if (stale.length) {
        send('status', { stage: 'write', text: 'מעדכן את השלבים והרשימות בהתאם...' });
        const message = `השינוי "${revise!.message}" כבר הוחל על המודל, אבל הטקסטים האלה עדיין מתארים את החומר או השיטה הקודמים. עדכן כל אחד מהם (שלבים, כלים, קניות, רשימת חיתוך, כותרת) כך שיתאר נכון את המודל הנוכחי, כולל כלים, ברגים וחיבורים מתאימים. אל תשנה את החלקים עצמם.\n${stale.map((x) => `- ${x}`).join('\n')}`;
        return generatePlan({ ...r, revise: { plan, message, focus: [] } }, send, signal, 1);
      }
      return plan;
    }
    if (finish === 'length') throw new Error('התוכנית יצאה ארוכה מדי. נסה פרויקט פשוט יותר או פרט פחות.');
    messages.push(...(await result.response).messages, { role: 'user', content: `עכשיו קרא לכלי ${T.name}.` });
  }
  throw new Error('ה-AI לא סיים לבנות תוכנית. נסה שוב.');
}
