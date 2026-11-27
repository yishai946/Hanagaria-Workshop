// Quick clarifying questions before the long, costly plan generation.
import { generateText, jsonSchema, Output } from 'ai';
import type { PlanRequestBody, Questions } from '@shared/types';
import { getModel, system } from '../../ai/model';
import { QUESTIONS_PROMPT } from '../../ai/prompts';
import { QUESTIONS_SCHEMA } from '../../ai/schemas';
import { userContent } from '../planRequest';

/** Returns null when the model refused. */
export async function generateQuestions(r: PlanRequestBody): Promise<Questions | null> {
  const res = await generateText({
    model: getModel(),
    system: system(QUESTIONS_PROMPT),
    messages: [{ role: 'user', content: userContent(r) }],
    output: Output.object({ schema: jsonSchema<Questions>(QUESTIONS_SCHEMA) }),
    maxOutputTokens: 8000,
    reasoning: 'low',
  });
  if (res.finishReason === 'content-filter') return null;
  return res.output;
}
