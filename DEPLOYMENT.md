# DEPLOYMENT.md — Cloudflare Workers (Free Plan) & Node.js Fallback

## Recommended: Cloudflare Workers with Static Assets (\$0 Free Plan)

Viral LinkedIn Studio ships with a native Cloudflare Worker (`src/server/worker.ts`) configured via `wrangler.jsonc` — zero cold-sleeping servers.

### Cloudflare Dashboard (Git Integration) Configuration

| Setting | Value |
| --- | --- |
| **Root directory** | `/` *(repository root)* |
| **Build command** | `npm run build` |
| **Deploy command** | `npx wrangler deploy` |
| **Worker name** | `viral-linkedin-studio` |
| **Assets directory** | `./dist` *(configured in `wrangler.jsonc`)* |
| **SPA fallback** | `single-page-application` |
| **Worker-first routes** | `/api/*` *(never falls back to `index.html`)* |
| **Compatibility date** | `2026-12-01` |
| **Compatibility flags** | `nodejs_compat` |

### Local Commands

```bash
npm run cf:dev       # Run local Workers runtime (wrangler dev)
npm run cf:preview   # Build + run local Workers runtime
npm run cf:dry-run   # Build + validate bundle without deploying
npm run cf:deploy    # Build + deploy publicly to Cloudflare Workers
```

### Required & Optional Environment Variables / Secrets

No API key is required — without any key configured, the Worker runs on the deterministic **Local Grounded Engine (\$0)**.

Add secrets securely in **Cloudflare Dashboard → Worker → Settings → Variables and Secrets** (type: **Secret**) or via CLI:

```bash
npx wrangler secret put GEMINI_API_KEY
```

**Optional AI Provider Secrets (configure one):**
- `GEMINI_API_KEY` *(optional `GEMINI_MODEL`, default `gemini-2.5-flash`)*
- `GROQ_API_KEY` *(optional `GROQ_MODEL`, default `openai/gpt-oss-120b`)*
- `LOVABLE_API_KEY` *(optional `LOVABLE_AI_GATEWAY_URL`, `LOVABLE_MODEL`)*
- `AI_API_KEY` + `AI_BASE_URL` *(optional `AI_MODEL`)*

**Optional Non-Secret Vars (already set in `wrangler.jsonc`):**
- `RATE_LIMIT_MAX_PER_MIN` (`12`)
- `RATE_LIMIT_MAX_PER_HOUR` (`60`)
- `MAX_CONCURRENT_REQUESTS` (`4`)
- `REQUEST_TIMEOUT_MS` (`25000`)
- `GITHUB_TOKEN` *(optional secret to raise public GitHub API limits from 60 to 5,000 req/hr)*

For local `wrangler dev` secrets, place keys in `.dev.vars` (gitignored — never commit).

### Cloudflare Free Plan Limitations

- **Isolate-local rate limiting:** The in-memory `SlidingWindowRateLimiter` and `ConcurrencyGuard` are per Worker isolate and reset on recycle. They are **not** globally consistent across Cloudflare PoPs. Before exposing a paid AI key broadly, add a **Cloudflare WAF Rate Limiting Rule** in the dashboard (free tier includes basic rate-limiting rules).
- **No database/KV/R2/Durable Objects:** Kept intentionally zero-cost; user content stays in browser `localStorage`.
- **Worker CPU/request limits:** Deterministic generation and API proxy calls stay well within free-plan limits. Heavy PDF rendering happens strictly client-side in the browser.

---

## Alternative: Standalone Node.js Server

```bash
npm ci
npm run build
npm start   # Serves dist/ + /api/* on http://127.0.0.1:4173
```

---

## Estimated AI Operating Costs (Verified Dec 2026)

- **Local Grounded Engine:** **\$0.00** (unlimited)
- **Google Gemini 2.5 Flash Free Tier:** **\$0.00** within project RPM/RPD caps (free-tier inputs may be used to improve product)
- **Google Gemini 2.5 Flash Paid Tier** (`~$0.30/1M in`, `$2.50/1M out`): `~$0.0021 / post` (`~$0.04` for 20 posts/mo)
- **Groq Free Tier** (`openai/gpt-oss-120b`): **\$0.00** within 10 RPM / 100 RPD / 8K TPM / 200K TPD caps
- **Carousel PDF & 3 Cover Graphics:** **\$0.00** (client-side HTML5 Canvas + jsPDF)
