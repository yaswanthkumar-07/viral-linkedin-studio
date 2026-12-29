# Viral LinkedIn Studio

**Live Production App:** [https://viral-linkedin-studio.kyaswanth865.workers.dev](https://viral-linkedin-studio.kyaswanth865.workers.dev)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)](https://viral-linkedin-studio.kyaswanth865.workers.dev)
![Release](https://img.shields.io/badge/Release-v1.0.0-6366F1)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/Vitest-25_passed-10B981?logo=vitest&logoColor=white)

**Turn achievements into opportunities.**

AI-powered personal branding studio for students and early-career professionals, **released as `v1.0.0` and deployed live on Cloudflare Workers with Static Assets**. Transform certifications, events, projects, and learning experiences into authentic, fact-grounded LinkedIn content — complete with editing tools, feed preview, programmatic PDF carousels, cover graphics, and manual publishing preparation.

> **Engine Status:** The deterministic **Local Grounded Engine (\$0)** is currently **active in production**. External AI providers (Google Gemini, Groq, Lovable AI Gateway, or custom OpenAI-compatible APIs) are completely **optional**.

---

## Problem Statement

Students, fresh graduates, and first-time LinkedIn users regularly complete certifications, attend conferences, join hackathons, and build projects — yet struggle to share them because:
- Small milestones feel insignificant compared to polished highlight reels.
- Generic AI post generators rely on repetitive clichés (*"I'm thrilled to announce…"*), undermining authenticity.
- Over-claiming expertise, event attendance, or solo repo authorship damages credibility.
- Paid writing and carousel tools are out of reach on student budgets.

## Solution

Viral LinkedIn Studio eliminates these barriers with an **authenticity-first workflow**:

`CAPTURE → UNDERSTAND → PERSONALIZE → STRATEGIZE → GENERATE → EVALUATE → REFINE → VISUALIZE → EXPORT → LEARN`

- Every post is grounded strictly in user-provided or verified facts — never fabricated metrics, awards, employers, or attendance claims.
- Runs **out of the box at \$0** via a transparent, deterministic **Local Grounded Engine**, and seamlessly upgrades to live LLMs (Google Gemini, Groq, Lovable AI Gateway, or any OpenAI-compatible API) when a server-side API key is configured.

---

## Key Features

### Universal Achievement Studio
- **5 Input Modes:**
  - **Plain Text** (500-character topic input limit, starter prompts, optional notes & personal role field).
  - **Certificate PDF / Image** (client-side PDF text extraction via `pdfjs-dist` so raw documents stay in your browser; image preview with manual verification prompt).
  - **Event Poster** (explicit *"I confirm I actually attended this event"* checkbox so attendance is never assumed from a poster alone).
  - **GitHub to Post** (SSRF-safe public repo analyzer fetching metadata, languages, topics, license, and README excerpt, with authorship confirmation prompt).
  - **Speak to Post** (browser Web Speech API dictation in English, Telugu, or Hindi with transcript review).
- **22 Auto-Detected Content Categories** (Certifications, Online Courses, Learning Milestones, Conferences, Events, Workshops, Hackathons, Competitions, Project Launches, Open-Source Contributions, Internships, Job Announcements, Academic Achievements, Volunteering, Leadership Experiences, Technical Discoveries, Career Reflections, Failures & Lessons, Professional Insights, Community Participation, Research & Innovation, General Milestone).
- **Goals & Tones:**
  - **5 Classic Goals** (`Personal Branding`, `Lead Generation`, `Thought Leadership`, `Engagement Farming`, `Hiring/Recruiting`) + **8 Student Goals**.
  - **5 Classic Tones** (`Story`, `Bold Take`, `How-To`, `Listicle`, `Contrarian`) + **9 Student Styles** (`Professional`, `Personal & Reflective`, `Technical`, `Concise`, `Achievement-Focused`, `Learning-Focused`, `Networking-Focused`, `Educational`, `Confident & Understated`).

### Fact Grounding & Editorial Quality Engine
- Tags facts by provenance: `user_provided`, `document_extracted`, `repo_verified`, `user_confirmed`, and `inferred_suggestion`.
- Flags unverified claims (unconfirmed event attendance, solo authorship assumptions on public repos, unconfirmed deployment status, hackathon participation vs. award, certificate completion vs. mastery).
- Detects AI clichés and ungrounded hype metrics.
- Preserves the structured `viralScore` and `scoreBreakdown` contract (`hookStrength`, `storytelling`, `valueDensity`, `ctaPower`), labeled transparently as **Engagement Readiness Score** — never as a guarantee of virality.

### Editorial Studio & LinkedIn Preview
- Direct editing with **Undo / Redo** stacks and live **3,000-character meter**.
- **LinkedIn Feed Preview** simulating the `~210`-character *"…see more"* fold.
- **3 Narrative Angles** (`Narrative`, `Structured Notes`, `Concise Update`).
- **Hook Lab** with 5 clickable, grounded opening lines.
- **8 Granular Refinement Actions:** `Shorten`, `Expand`, `Simplify English`, `More Professional`, `More Technical`, `Remove Clichés`, `Remove Emojis`, and `Fresh Hooks`.

### Visual Studio (Zero-Cost Rendering)
- **Carousel Builder (5–8 slides):** Programmatic HTML5 `<canvas>` slides in **4:5 Portrait (`1080×1350`)** or **1:1 Square (`1080×1080`)** across **4 themes** (`Obsidian Indigo`, `Midnight Emerald`, `Graphite Mono`, `Warm Editorial`). Edit title, body copy, and visual prompt per slide, export single PNGs, or download a **multi-page LinkedIn Document PDF** via `jsPDF`.
- **3 Cover Graphics (`1200×627`):** `Professional`, `Bold`, and `Cinematic` styles rendered locally as PNGs and clearly labeled as editorial illustrations.

### Personal Growth Ecosystem
- **My Content:** Browser-local history (up to 50 saved drafts), search, status filtering, one-click Restore, copy, delete, clear history, and JSON export.
- **Achievement Journal:** Everyday learning capture, duplicate-topic detection, 7-day summary, and one-click **Turn into Post**.
- **Ideas, Campaigns & Networking:** Content ideas from your Brand Brain and Journal, an **8-post Project Campaign planner**, and a **Networking Assistant** (connection notes ≤300 chars, comments ≤1,250 chars, event follow-ups, mentor/recruiter/collab outreach).
- **Publishing Prep Calendar:** Manual planning with timezone selection (IST default) and **single & batch RFC 5545 `.ics` export**.
- **Personal Brand Brain & Writing DNA:** Optional local profile plus writing-sample analyzer measuring sentence pacing, paragraph count, emoji rate, question frequency, and cliché habits — with one-click reset.
- **Settings & Transparency:** Live provider health, monthly cost estimator, local storage usage meter, JSON backup/restore, and one-click data wipe.

---

## Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Lucide Icons
- **Validation & Docs:** Zod, `pdfjs-dist` (client-side PDF extraction), `jsPDF` (multi-page PDF carousel export)
- **Backend / API:** Node.js HTTP server (`src/server/prod.ts`) sharing a framework-agnostic handler (`src/server/apiHandler.ts`) mounted in both Vite dev middleware and production
- **AI Providers (server-side):** Lovable AI Gateway, Google Gemini API (`gemini-2.5-flash`), Groq API (`openai/gpt-oss-120b`), custom OpenAI-compatible endpoints, and deterministic Local Grounded Engine fallback
- **Testing:** Vitest

---

## Architecture Overview

```text
Browser (React 19 + Canvas + pdfjs-dist + jsPDF + localStorage)
   │
   ├── GET  /api/health     → Active AI provider, limits & pricing metadata
   ├── POST /api/generate   → Zod validation → Security scan → Classifier & Fact Extractor
   │                          → Live LLM (if key set) OR Local Grounded Engine ($0)
   │                          → Editorial Rubric Scorer → Structured ViralOutput JSON
   ├── POST /api/refine     → Targeted editorial refinement or fresh hooks
   └── POST /api/github     → SSRF-safe public GitHub repository & README analyzer
```

### AI Generation Workflow
1. Validate input schema, topic length (≤500 chars), rate limit, and concurrency guard.
2. Scan and sanitize untrusted text, neutralise prompt-injection patterns, and fence inputs in `<untrusted_data>` tags.
3. Classify content across 22 categories and extract grounded facts with provenance metadata.
4. Apply optional Personal Brand Brain and Writing DNA preferences.
5. Call configured server-side LLM provider with strict JSON validation, or fall back honestly to the deterministic Local Grounded Engine.
6. Evaluate draft against the editorial rubric (`viralScore`, `scoreBreakdown`, clichés, ungrounded metrics, readability, fold length).
7. Return structured JSON alongside carousel slides, cover specs, alternative hooks, variations, and verification warnings.

---

## Project Structure

```text
viral-linkedin-studio/
├── index.html                    # Dark-mode editorial shell
├── vite.config.ts                # Vite 6 + Tailwind v4 + /api middleware
├── tsconfig.json                 # Strict client TypeScript configuration
├── tsconfig.server.json          # Strict NodeNext server TypeScript configuration
├── .env.example                  # Safe server-side environment variable template
├── .gitignore                    # Excludes secrets, build outputs, caches & local artifacts
├── src/
│   ├── main.tsx                  # React 19 entry point
│   ├── App.tsx                   # Responsive layout (desktop sidebar + mobile bottom nav)
│   ├── index.css                 # Theme tokens & utilities
│   ├── components/
│   │   ├── LinkedInPreview.tsx   # LinkedIn feed preview with ~210-char fold
│   │   └── VisualStudio.tsx      # Canvas carousel editor, PDF/PNG export & 3 covers
│   ├── views/
│   │   ├── StudioView.tsx        # Core achievement-to-post studio
│   │   ├── MyContentView.tsx     # Local history, search, restore & export
│   │   ├── JournalView.tsx       # Achievement Journal & duplicate detection
│   │   ├── IdeasView.tsx         # Ideas, 8-post campaign & Networking Assistant
│   │   ├── CalendarView.tsx      # Manual publishing prep calendar & batch ICS export
│   │   ├── BrandView.tsx         # Personal Brand Brain & Writing DNA analyzer
│   │   └── SettingsView.tsx      # Provider status, cost estimator & backup/wipe
│   ├── lib/
│   │   ├── viral.functions.ts    # Typed client API wrapper
│   │   ├── canvasVisuals.ts      # HTML5 Canvas renderer & jsPDF export
│   │   ├── pdfExtract.ts         # Browser-local PDF text extraction
│   │   ├── storage.ts            # Versioned localStorage & JSON backup I/O
│   │   └── ics.ts                # Single & batch .ics download utilities
│   ├── shared/
│   │   ├── constants.ts          # Verified LinkedIn limits, categories & clichés
│   │   ├── schema.ts             # Zod schemas & backward-compatible ViralOutput
│   │   ├── intelligence.ts       # Classifier, fact grounding, rubric & DNA engines
│   │   └── security.ts           # Injection defense, SSRF GitHub validator & ICS escape
│   ├── server/
│   │   ├── apiHandler.ts         # Shared /api/* HTTP handler
│   │   ├── providers.ts          # Multi-provider LLM adapter & fallback logic
│   │   ├── localComposer.ts      # Deterministic $0 Local Grounded Engine
│   │   ├── github.ts             # SSRF-safe GitHub API client
│   │   ├── rateLimit.ts          # Sliding-window rate limiter & concurrency guard
│   │   └── prod.ts               # Standalone Node static + API production server
│   └── tests/
│       └── intelligence.test.ts  # 25 unit, security & grounding evaluation tests
├── SECURITY.md                   # Threat model & implemented controls
├── DEPLOYMENT.md                 # Hosting options & verified cost estimates
└── DECISIONS.md                  # Architecture Decision Records
```

---

## Installation & Environment Configuration

### Prerequisites
- **Node.js 20+** (verified on `v24.15.0`)
- **npm 10+** (verified on `11.12.1`)

### Install

```bash
git clone https://github.com/yaswanthkumar-07/viral-linkedin-studio.git
cd viral-linkedin-studio
npm install
```

### Environment Variables (Optional)

Copy `.env.example` to `.env` to enable a live LLM provider. Without any API key set, the app runs on the Local Grounded Engine (`$0`).

| Variable(s) | Provider | Default Model |
| --- | --- | --- |
| `LOVABLE_API_KEY` | Lovable AI Gateway | `google/gemini-2.5-flash` |
| `GEMINI_API_KEY` | Google Gemini API (Google AI Studio) | `gemini-2.5-flash` |
| `GROQ_API_KEY` | Groq API (OpenAI-compatible) | `openai/gpt-oss-120b` |
| `AI_API_KEY` + `AI_BASE_URL` | Custom OpenAI-compatible API | `AI_MODEL` (`gpt-4o-mini`) |

Server safety defaults: `PORT=4173`, `RATE_LIMIT_MAX_PER_MIN=12`, `RATE_LIMIT_MAX_PER_HOUR=60`, `MAX_CONCURRENT_REQUESTS=4`, `REQUEST_TIMEOUT_MS=25000`, optional `GITHUB_TOKEN`.

Never expose API keys with a `VITE_` prefix.

---

## Local Development, Build & Testing

```bash
# Development (frontend + /api middleware at http://localhost:5173)
npm run dev

# Run Vitest suite (25 unit, security & evaluation tests)
npm test

# Strict TypeScript check (client + server)
npm run typecheck

# Production build (outputs dist/ and dist-server/)
npm run build

# Start standalone production server (http://127.0.0.1:4173)
npm start
```

---

## Security & Privacy Considerations

- API keys live exclusively on the server (`src/server/*`) and are never bundled into client assets.
- Strict Zod request validation, `256 KB` JSON body cap (`413`), and `5 MB` client upload cap.
- SSRF-safe GitHub fetcher (HTTPS `github.com` only, strict regex, no credentials/custom ports/IPs, `redirect: 'error'`).
- Prompt-injection pattern detection, tag neutralization, and `<untrusted_data>` fencing.
- Sliding-window rate limiting (`429` + `Retry-After`), concurrency limiting (`503`), and `25s` upstream timeouts.
- Security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cache-Control: no-store` on API routes).
- Raw certificate PDFs and uploaded images remain inside your browser.

See [SECURITY.md](./SECURITY.md) for the full threat model and pre-public-launch recommendations.

---

## Deployment

**Status:** Deployed live as `v1.0.0` on **Cloudflare Workers with Static Assets** at [https://viral-linkedin-studio.kyaswanth865.workers.dev](https://viral-linkedin-studio.kyaswanth865.workers.dev).

Configured via `wrangler.jsonc` (`src/server/worker.ts` + `./dist` assets with `run_worker_first: ["/api/*"]`, SPA fallback, and `nodejs_compat`):

- **Production URL:** `https://viral-linkedin-studio.kyaswanth865.workers.dev`
- **Worker name:** `viral-linkedin-studio`
- **Root directory:** `/`
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
- **Active engine:** Local Grounded Engine (`$0`, no external API key required)
- **Local Workers commands:**

```bash
npm run cf:dev       # Run local Cloudflare Workers runtime
npm run cf:dry-run   # Build + validate bundle without deploying
npm run cf:deploy    # Build + deploy to Cloudflare Workers
```

External AI providers (`GEMINI_API_KEY`, `GROQ_API_KEY`, `LOVABLE_API_KEY`, or `AI_API_KEY` + `AI_BASE_URL`) are optional and can be added as encrypted Worker secrets in **Cloudflare Dashboard → Settings → Variables and Secrets** or via `npx wrangler secret put <NAME>`. For local `wrangler dev`, use `.dev.vars` (gitignored).

> **Note:** In-memory rate limiting is isolate-local across Cloudflare PoPs; add a Cloudflare WAF Rate Limiting Rule before exposing paid API keys publicly.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full configuration details and verified provider pricing.

---

## Current Limitations

- Does **not** connect to LinkedIn accounts, scrape LinkedIn profiles, retrieve real LinkedIn analytics, auto-publish posts, or send messages.
- Suggested posting windows (IST default) are general guidance, not personalized audience analytics.
- Scanned image-only certificate PDFs and raw photo OCR require a vision API or manual text entry.
- Telugu/Hindi → English semantic translation requires an optional live LLM key (`GEMINI_API_KEY` or `GROQ_API_KEY`); Local Grounded Engine preserves original script verbatim.
- All user data is stored locally in `localStorage` — no user accounts, cloud backups, or cross-device sync.

---

## Author

**Kolla Yaswanth Kumar**  
- GitHub: [@yaswanthkumar-07](https://github.com/yaswanthkumar-07)  
- Portfolio: [https://yaswanthkumar.xyz](https://yaswanthkumar.xyz)
