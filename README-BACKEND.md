# Backend Guide (`STORYPLANE`)

No backend server is used or needed for this application.

- All photo uploads (`URL.createObjectURL`), pixelation, metallic color grading, sticker compositing, live text rendering, vibe detection, AI prompt building, and PNG/JPG exports run **100% client-side in the browser** via React and HTML5 Canvas.
- Zero API keys, secrets, or server-side proxies exist in the codebase.

## Adding a Backend Later (Optional)

If you ever add server-side features (such as automated social posting or remote Gemini API image generation):
1. Create a minimal API proxy (e.g., Cloudflare Worker, Vercel Serverless Function, or FastAPI service) holding secret keys in server `.env` variables—never in `VITE_*` client env vars.
2. Point the frontend only to your own sanitized proxy route.
