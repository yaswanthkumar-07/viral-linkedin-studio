# DEPLOYMENT.md — Production Setup & Zero-Budget Cost Estimate

## Prerequisites
- Node.js 20+ (verified on Node v24.15.0)
- Optional: **one** AI API key (`GEMINI_API_KEY`, `GROQ_API_KEY`, or `LOVABLE_API_KEY`)

## Steps
1. Install dependencies: `npm ci`
2. Build client + server: `npm run build`
   - Outputs static SPA to `dist/`
   - Outputs compiled Node API + static server to `dist-server/server/prod.js`
3. Configure environment variables (see `.env.example`):
   - `PORT=4173` (or host-assigned port)
   - `GEMINI_API_KEY=...` (recommended free-tier starter)
   - `RATE_LIMIT_MAX_PER_MIN=12`
   - `RATE_LIMIT_MAX_PER_HOUR=60`
4. Run: `npm start`

## Free-Tier Hosting Options
- **Local / Self-hosted Node**: $0/mo
- **Render Web Service (Free)**: Runs `npm start` directly (cold starts after inactivity)
- **Railway / Fly.io**: Small container deploying `dist/` + `dist-server/`
- **Note for Serverless (Vercel / Cloudflare)**: Adapt `src/server/apiHandler.ts` (zero framework coupling) into a serverless handler route.

## Estimated AI Operating Costs (Verified Dec 2026)
Assuming ~850 input + ~750 output tokens per generated post pack:
- **Local Grounded Engine**: **$0.00** (unlimited, deterministic fallback)
- **Google Gemini 2.5 Flash Free Tier**: **$0.00** within project RPM/RPD caps (note: Google may use free-tier inputs to improve products)
- **Google Gemini 2.5 Flash Paid Tier** (~$0.30/1M in, $2.50/1M out): **~$0.0021 / post** (~$0.04 for 20 posts/mo; ~$0.21 for 100 posts/mo)
- **Groq Free Tier** (`openai/gpt-oss-120b`): **$0.00** within 10 RPM / 100 RPD / 8K TPM / 200K TPD caps
- **Carousel & Cover Visuals**: **$0.00** (rendered programmatically via HTML5 Canvas + jsPDF)
