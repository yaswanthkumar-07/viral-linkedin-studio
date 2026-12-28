# SECURITY.md — Threat Model & Implemented Controls

All user text, uploaded PDFs, external GitHub READMEs, and AI outputs are treated as **untrusted**.

## Implemented Controls
- **Server-side secret isolation**: AI and GitHub keys are read solely from `process.env` in `src/server/*` — never exposed via `VITE_*` variables or client bundles.
- **Input & payload validation**: Strict Zod schemas (`GenerateRequestSchema`, `RefineRequestSchema`, `GithubAnalyzeRequestSchema`), 500-char topic limit, 256 KB JSON request body cap (`413` on overflow), and 5 MB client file upload cap.
- **SSRF-safe GitHub URL fetch (`src/shared/security.ts`)**: Allows only `https://github.com/<owner>/<repo>` with strict regex validation, blocks custom ports, embedded credentials, IP literals, localhost, non-HTTPS, and sets `redirect: 'error'` on upstream `fetch`.
- **Prompt-injection defense**: Pattern scanner flags override/jailbreak/secret-exfiltration/fabrication attempts, strips null bytes and pseudo-system tags, and fences all untrusted inputs inside `<untrusted_data>` blocks in LLM prompts.
- **Abuse & cost controls**: Per-client sliding-window rate limiter (`12 req/min`, `60 req/hr` defaults returning HTTP `429` with `Retry-After`), concurrency guard (`4` active requests returning `503`), and upstream `AbortController` timeouts (`25s`).
- **Response headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store` on API routes.
- **RFC 5545 `.ics` escaping**: Escapes `\`, `,`, `;`, and newlines to prevent calendar injection.
- **Client-side PDF privacy**: `pdfjs-dist` extracts text locally in the browser; raw certificate PDFs/images are never uploaded to our server.

## Remaining Risks Before Broad Public Launch
- Rate limiter is in-memory per Node process (use Redis/Upstash or edge rate limiting if running horizontally scaled instances).
- No app-owned authentication (acceptable for personal/local-first use; add auth + strict spend caps before opening public paid-key endpoints).
- `pdfjs-dist` loads its worker from `unpkg.com` matching the installed version — self-host the worker file in `public/` for strict offline or CSP environments.
