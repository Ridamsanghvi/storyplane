# Database Guide (`STORYPLANE`)

No database is used or needed for this application.

- Active Story layouts, photo transforms, color-grade sliders, sticker layers, and live text live directly in React browser memory (`src/App.tsx`).
- Users save their finished `1080×1920` Story directly to their device as a `.png` or `.jpg` file.

## Adding Persistence Later (Optional)

If you ever want saved project drafts across devices, add a lightweight backend + database (e.g., SQLite/Turso or PostgreSQL) storing serialized `StoryProjectState` JSON records alongside uploaded object storage URLs.
