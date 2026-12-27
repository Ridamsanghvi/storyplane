import { useEffect, useState } from 'react';
import { Loader2, Plus, Search } from 'lucide-react';

const QUICK_TOPICS = [
  '2026',
  'heart',
  'star',
  'sparkle',
  'music',
  'bow',
  'headphones',
  'butterfly',
  'cherry',
  'lightning',
];

interface IconifyStickerBrowserProps {
  onAddSvgSticker: (name: string, dataUrl: string) => void;
}

export function IconifyStickerBrowser({ onAddSvgSticker }: IconifyStickerBrowserProps) {
  const [query, setQuery] = useState('sparkle');
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function runSearch(term: string) {
    const clean = term.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `https://api.iconify.design/search?query=${encodeURIComponent(clean)}&limit=36`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { icons?: string[] };
      setResults(Array.isArray(json.icons) ? json.icons : []);
    } catch {
      setErrorMsg('Live search offline — built-in sticker packs work offline above.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch('sparkle');
  }, []);

  async function handlePickIcon(iconId: string) {
    const [prefix, name] = iconId.split(':');
    if (!prefix || !name || addingId) return;
    setAddingId(iconId);
    setErrorMsg('');
    try {
      const svgUrl = `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg?height=512`;
      const res = await fetch(svgUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let svgText = await res.text();
      // Replace currentColor with pure crisp white so stickers shine on photos and recolor cleanly
      svgText = svgText.replace(/currentColor/gi, '#ffffff');
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
      const prettyName = name.replace(/[-_]+/g, ' ').slice(0, 22);
      onAddSvgSticker(prettyName || iconId, dataUrl);
    } catch {
      setErrorMsg('Could not load that icon — try another sticker.');
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <form
        className="search-row"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
      >
        <input
          type="search"
          className="input-field"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 150k+ stickers (heart, 2026, bow, music...)"
          aria-label="Search external stickers"
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
          <span>Search</span>
        </button>
      </form>

      <div className="chip-row">
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            className={`btn btn-pill ${query.toLowerCase() === topic ? 'active' : ''}`}
            onClick={() => {
              setQuery(topic);
              runSearch(topic);
            }}
          >
            {topic}
          </button>
        ))}
      </div>

      {errorMsg && <span className="section-note" style={{ color: 'var(--accent)' }}>{errorMsg}</span>}

      <div className="iconify-grid">
        {results.map((iconId) => {
          const [prefix, name] = iconId.split(':');
          const thumbUrl = `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg?height=72&color=%230a0a0a`;
          const shortLabel = (name || iconId).replace(/-/g, ' ');
          const isBusy = addingId === iconId;
          return (
            <button
              key={iconId}
              type="button"
              className="iconify-tile"
              disabled={isBusy}
              onClick={() => handlePickIcon(iconId)}
              title={`Add ${iconId}`}
            >
              <img src={thumbUrl} alt={shortLabel} loading="lazy" />
              <span>{isBusy ? 'Adding...' : shortLabel}</span>
              <Plus size={11} style={{ position: 'absolute', top: '4px', right: '4px', opacity: 0.55 }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
