# DECISIONS.md — Architecture Decision Log

## ADR-001: Standalone Repository Architecture
- **Context:** Viral LinkedIn Studio is maintained as its own dedicated repository, separate from the owner's personal portfolio website.
- **Decision:** Keep Viral LinkedIn Studio isolated in its own standalone directory (`viral-linkedin-studio/`) with zero shared build or state coupling to other repositories.
- **Tradeoff:** Cleanly portable and independently deployable on any Node.js host or Lovable/GitHub workflow.

## ADR-002: React 19 + TypeScript + Vite + Tailwind CSS v4 + Server API Middleware
- **Context:** TanStack Start RC versions have shifting Vite adapter APIs across Node 24/Windows environments, while we need rock-solid local dev, production build, and strict server-side secret isolation.
- **Decision:** Build with React 19, strict TypeScript, Vite 6, Tailwind CSS v4, Lucide icons, Zod, jsPDF, pdfjs-dist, and Vitest, paired with a single shared Node HTTP/middleware API handler (`src/server/apiHandler.ts`) mounted in both Vite dev/preview middleware AND a standalone production Node server (`server.ts` / `dist-server/index.mjs`). Keep `src/lib/viral.functions.ts` as the clean typed client-to-server contract matching the original architecture.
- **Tradeoff:** Cleanly portable to TanStack Start server functions, Vercel Functions, or Cloudflare Workers without rewriting business logic.

## ADR-003: Honestly-Labeled Zero-Key Local Grounded Engine + Multi-Provider AI
- **Context:** Zero-budget-first philosophy and no API keys configured in the environment.
- **Decision:** Support Lovable AI Gateway, Google Gemini (`gemini-2.5-flash`), Groq (`openai/gpt-oss-120b`), and any OpenAI-compatible endpoint strictly server-side. When no API key is configured (or upstream fails/times out), fall back gracefully to a deterministic fact-grounded composer explicitly badged in the UI as **"Local Grounded Engine"** — never pretending deterministic output is an LLM response.

## ADR-004: Programmatic Canvas + jsPDF Carousel & Cover Rendering
- **Context:** Generating 5–8 AI images per post is expensive, slow, and often produces garbled text.
- **Decision:** Render crisp 1080×1350 (4:5) / 1080×1080 (1:1) carousel slides and 1200×627 cover graphics (Professional, Bold, Cinematic) client-side on HTML5 `<canvas>`, export directly to multi-page PDF via `jspdf` and PNG. Zero API cost, fast on Celeron N4500, accurate typography, and explicitly labeled as generated graphics rather than documentary evidence.

## ADR-005: Browser-Local Storage First (No Fake Cloud Auth)
- **Context:** Zero-budget launch; prompt warns against misrepresenting local storage as cloud sync.
- **Decision:** Persist history, drafts, journal, brand brain, writing DNA, and calendar in `localStorage` with schema versioning, size reporting, full JSON export/import, and one-click wipe. Clearly document that accounts/cloud sync are deferred P2 infrastructure requiring external auth/DB credentials.
