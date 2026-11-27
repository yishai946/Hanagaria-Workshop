# הנגרייה — לנגריות

A carpentry shop's customer describes (or photographs) the furniture they imagine. The AI designs it and shows a 3D model they can resize, restyle, change in free text and view in their room (AR).

## Run

```
npm install
copy .env.example .env      # pick a MODEL and put its provider's API key in it
npm run dev                 # http://localhost:5173
```

Production: `npm run build` then `npm start` (serves the site and API on port 8787).

A demo design ("שולחן קפה תעשייתי") works without an API key.

## Layout

TypeScript throughout, split by layer (same idea as Trace: one folder per layer, `@shared` for code both sides use).

```
server/                      API (Express, run with tsx)
  index.ts  app.ts  config.ts  errors.ts
  ai/                        client, prompts (system prompt), schemas (submit_plan tool, questions)
  modules/
    planRequest.ts           validates the browser request, builds the AI message
    plan/                    POST /api/plan: Claude + web search, SSE progress (routes + service)
    questions/               POST /api/questions: clarifying questions (routes + service)
shared/                      used by server and web
  constants.ts  types.ts     materials, difficulty/budget, Plan types
  plan.ts  demoPlan.ts       normalizes/validates the AI plan, groups parts, totals; demo project
web/                         React + Vite front-end (Hebrew RTL)
  src/App.tsx                state orchestration
  src/pages/                 home, questions, generating, project
  src/components/            Icon, Brand, BgModel, customize pane, change box
  src/three/                 Viewer3D (react-three-fiber), procedural wood/metal assets
  src/api/ cloud/ lib/       server calls, Supabase accounts, storage / customize / finishes
supabase/schema.sql
```

Checks: `npm run typecheck`, `npm test` (vitest).

## AR ("AR בחדר שלי")

The project page exports the assembled model at real size: iPhone/iPad open it in AR Quick Look (USDZ), Android in Google Scene Viewer (GLB, served for 15 minutes from `/api/ar`). Both need the site on **https** (a phone can't reach `localhost`); on desktop the button is disabled. To test from a phone in dev: `npm run dev`, then `npx cloudflared tunnel --url http://localhost:5173` and open the printed `https://….trycloudflare.com` address on the phone (Vite allows that host).

Settings in `.env`: `MODEL` plus its key (Claude, Gemini, OpenAI or any OpenAI-compatible API via `AI_BASE_URL`; see `.env.example`), `EFFORT`, `REVISE_EFFORT`, `API_PORT`. The AI layer is the Vercel AI SDK; `server/ai/model.ts` is the only provider-specific file.

Change requests ("שינוי חופשי עם AI") don't regenerate the plan: the AI returns a short list of edits (`submit_changes`) that `shared/revise.ts` merges in, so a small change takes seconds and costs a fraction of a new plan.

## Accounts (optional)

Signed-in users get their projects saved to their account; everyone else keeps saving in the browser. It uses Supabase (free tier: 50k monthly users, 500 MB; a project with no activity for a week is paused and wakes with one click).

1. Create a project at https://supabase.com and run `supabase/schema.sql` in the SQL Editor.
2. Authentication → Providers: email is on by default (magic link); enable Google if you want it (needs a Google OAuth client).
3. Authentication → URL Configuration: add your site URL (and `http://localhost:5173`) to the allowed redirect URLs.
4. Put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` and rebuild (`npm run build`).
