# STORYPLANE

In-browser `1080x1920` Story composer built with React, Vite, and HTML5 Canvas for mobile, tablet, and desktop browsers.
Users pick a pre-made template, upload custom photos or backdrop cards, double-tap to cycle photo crops, tap-and-hold to lock layers or open Solo Color Grade mode, layer Y2K assets and live typography, and export PNG/JPG Stories or Gemini prompts.

## Prerequisites

- Node.js 20+ (verified with Node v22.14.0)
- npm 10+

## Installation

```bash
git clone https://github.com/Ridamsanghvi/storyplane.git
cd storyplane
npm install
```

## Environment Variables

Copy the template configuration file if pointing at a custom CDN asset mirror:

```bash
cp .env.example .env
```

| Variable | Description | Default / Example | Required |
| :--- | :--- | :--- | :--- |
| `VITE_ASSET_CDN_BASE` | Public jsDelivr CDN root serving `manifest.json` and images | `https://cdn.jsdelivr.net/gh/Ridamsanghvi/storyplane-assets@main` | `No` |

## Usage

```bash
# Start development server
npm run dev

# Typecheck and build production static files into dist/
npm run build

# Preview built bundle locally
npm run preview
```

## Architecture Docs

- [`README-FRONTEND.md`](./README-FRONTEND.md)
- [`README-BACKEND.md`](./README-BACKEND.md)
- [`README-DATABASE.md`](./README-DATABASE.md)
