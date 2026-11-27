// AI provider settings from .env. Any provider works: pick it with AI_PROVIDER (or let the MODEL name decide).
export const PORT = Number(process.env.API_PORT) || 8787;
export const MODEL = process.env.MODEL || 'claude-opus-5-5';
/** anthropic | google | openai; anything OpenAI-compatible (OpenRouter, Groq, DeepSeek, Ollama…) = openai + AI_BASE_URL. */
export const PROVIDER = (process.env.AI_PROVIDER || (/^gemini/i.test(MODEL) ? 'google' : /^(gpt|o\d|chatgpt)/i.test(MODEL) ? 'openai' : 'anthropic')).toLowerCase();
/** Optional: otherwise each provider reads its usual key (ANTHROPIC_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, OPENAI_API_KEY). */
export const API_KEY = process.env.AI_API_KEY || undefined;
export const BASE_URL = process.env.AI_BASE_URL || undefined;
export const EFFORT = (process.env.EFFORT || 'high') as 'low' | 'medium' | 'high' | 'xhigh' | 'max';
/** Effort for change requests: they only edit a plan, so they can think less. */
export const REVISE_EFFORT = (process.env.REVISE_EFFORT || 'low') as typeof EFFORT;
