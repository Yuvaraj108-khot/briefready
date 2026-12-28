# BriefReady

Turn a vague client request into a clear, honest project brief. Built by **VaultX** (Trishal, Shrinidhi, Yuvaraj, and Shravya).

## Core Rule

BriefReady never guesses. Every extracted item must be one of:

- **Confirmed** — clearly stated in the client text and backed by a verified quote.
- **Unclear** — mentioned vaguely (e.g. `"modern"`, `"ASAP"`), with the quote and a plain follow-up question.
- **Missing** — not stated. Shown as `"To be confirmed"` with a follow-up question.

Code enforces this rule after the AI runs ([`shared/verifier.ts`](shared/verifier.ts)): no matching quote means an item cannot stay Confirmed.

## Quick Start

```bash
npm install
cp .env.example .env.local
# Fill in LLM_PROVIDER, LLM_API_KEY, and LLM_MODEL in .env.local
npm run dev
```

Open the local URL printed by Vite.

Every request to `POST /api/analyze` runs live through the exact same handler used in production ([`api/_lib/handler.ts`](api/_lib/handler.ts)). There is no mock or fake fallback mode at runtime; if credentials are missing, the API honestly returns HTTP `503` telling you which environment variables to set.

### Environment Variables

| Variable | Purpose | Required |
|---|---|---|
| `GROQ_API_KEY` | Shortcut for Groq (auto-selects `groq` + `openai/gpt-oss-120b` with strict JSON schema output). | Yes (unless using `LLM_API_KEY`) |
| `LLM_PROVIDER` | `"groq"`, `"gemini"`, or `"openai"`. Kept behind one adapter ([`api/_lib/llmAdapter.ts`](api/_lib/llmAdapter.ts)). | Optional |
| `LLM_API_KEY` | Provider API key. Never prefix with `VITE_` and never expose to the browser. | Yes (if not using `GROQ_API_KEY`) |
| `LLM_MODEL` | Model identifier (defaults to `openai/gpt-oss-120b` for Groq; required for Gemini/OpenAI). | Optional for Groq |

## Commands

```bash
npm run dev       # Start Vite dev server with local POST /api/analyze middleware
npm test          # Run Vitest unit & API tests
npm run lint      # Run oxlint
npm run typecheck # Run TypeScript check (app + api + shared)
npm run build     # Typecheck and build production bundle
```

## Architecture

```text
Browser (React + Vite + Tailwind)
  PasteScreen / ResultsScreen / ItemCard / QuestionsPanel / ClientReplyPanel
        |
        | POST /api/analyze  { text, replyText? }
        v
Serverless Handler (api/_lib/handler.ts)
  1. Method check (POST only) + sliding-window rate limit (20 req/min/IP)
  2. Zod input validation (<= 4000 chars, >= 20 chars)
  3. api/_lib/llmAdapter.ts (Gemini x-goog-api-key or OpenAI Bearer, structured JSON output, 25s timeout, retry once)
  4. shared/verifier.ts (deterministic quote check, downgrades, absent categories)
        |
        v
Shared Pure Helpers (shared/)
  - schema.ts        Zod schemas & constants shared across frontend & backend
  - verifier.ts      Normalized quote matching (case, spaces, curly quotes)
  - priority.ts      Question ordering, readiness stats, reply merge, Markdown export
  - samples.ts       Raw input message examples for "Try a sample" (no canned outputs)
  - testFixtures.ts  Vitest-only expected outputs for automated tests
```

## How Verification & Honesty Work

1. The AI system prompt ([`api/_lib/prompt.ts`](api/_lib/prompt.ts)) wraps pasted client text inside XML tags as untrusted data and forbids adding unstated features, budgets, dates, pages, or technologies.
2. Output is validated with Zod (`resultSchema`). Invalid JSON or schema mismatches trigger **one retry**, then return a friendly error.
3. `verifyResult` checks every quote against the original message (plus client reply when present), ignoring case, extra spaces, and curly quotes.
4. Any Confirmed item with no quote or an invented quote is removed/downgraded to **Unclear**, set to `"To be confirmed"`, given a plain question, and reported in a visible warning banner.
5. Every category (`pages`, `features`, `content`, `style`, `deadline`, `done_criteria`) is guaranteed to appear at least once.
6. Client questions are ordered in plain code: `done_criteria`, `pages`, `features`, `deadline`, `content`, `style` (missing before unclear within each category).

## Privacy & Safety

- No login, no database, and no analytics that capture pasted text.
- Pasted text is kept in React memory only (never stored in `localStorage` or logged on the server).
- Before submitting, the UI states: *"Your text is sent to an AI provider for processing. Remove private details you don't need."*
- Nothing is ever sent to the client automatically.
- Includes input limits (`4,000` chars), a `25s` timeout, and basic in-memory rate limiting.

## Deploying to Vercel

1. Push the repository to GitHub and import it into Vercel.
2. [`vercel.json`](vercel.json) is already configured for Vite + `/api/*`.
3. Set `LLM_PROVIDER`, `LLM_API_KEY`, and `LLM_MODEL` in Vercel Project Settings.
4. Deploy and test the sample requests plus empty, very short, and custom messages.

## Limitations

- The in-memory rate limiter is best-effort per serverless instance (swap for Upstash/Redis for high-traffic production).
- The non-project text check uses a conservative keyword heuristic.
- Live AI output quality depends on the configured provider and model, though deterministic quote verification protects against hallucinated quotes.

## Libraries & AI Tools Disclosure

- **Core libraries:** React 19, Vite 8, TypeScript 7, Tailwind CSS v4, Zod 4, Vitest 5, oxlint.
- **Fonts:** Bricolage Grotesque, Inter, Caveat (Google Fonts).
- **Runtime AI:** Server-side adapter supporting Google Gemini (`generateContent` with `responseJsonSchema`) and OpenAI (`chat/completions` with `json_schema` strict structured outputs).

## License

See [LICENSE](LICENSE).