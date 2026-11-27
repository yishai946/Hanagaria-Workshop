// The one place that knows about providers: the model, its built-in web search tool, and per-provider options.
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import type { LanguageModel, SystemModelMessage, ToolSet } from 'ai';
import { API_KEY, BASE_URL, MODEL, PROVIDER } from '../config';

type Provider = ReturnType<typeof createAnthropic> | ReturnType<typeof createGoogleGenerativeAI> | ReturnType<typeof createOpenAI>;
let provider: Provider | undefined;

/** Created on first use so the server starts (and the demo works) without an API key. */
function getProvider(): Provider {
  if (provider) return provider;
  const opts = { apiKey: API_KEY, baseURL: BASE_URL };
  if (PROVIDER === 'anthropic') provider = createAnthropic(opts);
  else if (PROVIDER === 'google') provider = createGoogleGenerativeAI(opts);
  else if (PROVIDER === 'openai') provider = createOpenAI(opts);
  else throw new Error(`AI_PROVIDER לא נתמך: ${PROVIDER} (anthropic / google / openai)`);
  return provider;
}

export function getModel(): LanguageModel {
  const p = getProvider();
  // OpenAI-compatible servers speak Chat Completions, not OpenAI's Responses API.
  return PROVIDER === 'openai' && BASE_URL ? (p as ReturnType<typeof createOpenAI>).chat(MODEL) : p(MODEL);
}

/** The provider's own web search (it runs on their side). None for OpenAI-compatible servers: prices are then estimated. */
export function searchTools(maxUses: number): ToolSet {
  const p = getProvider();
  if (PROVIDER === 'anthropic') return { web_search: (p as ReturnType<typeof createAnthropic>).tools.webSearch_20260209({ maxUses }) };
  if (PROVIDER === 'google') return { google_search: (p as ReturnType<typeof createGoogleGenerativeAI>).tools.googleSearch({}) };
  if (PROVIDER === 'openai' && !BASE_URL) return { web_search: (p as ReturnType<typeof createOpenAI>).tools.webSearch({}) };
  return {};
}

/** The system prompt; Anthropic caches it between calls. */
export const system = (content: string): SystemModelMessage => ({ role: 'system', content, providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } } });
