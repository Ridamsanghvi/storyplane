import { X } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

const HELP_SECTIONS = [
  {
    title: '1. Templates, Scenery & Frames Only',
    body: 'Open Template to choose Minimal, Scenery, Denim & Pink, or Y2K vibes. Pick Frames Only to place 1–4 plain photo slots, and use + Add BG to upload or pick any backdrop.',
  },
  {
    title: '2. Moving Photos vs Moving Assets',
    body: 'Drag inside any photo slot to pan. Stickers and text have a generous touch cushion so dragging an asset does not shift the photo behind it.',
  },
  {
    title: '3. Double-Tap to Crop',
    body: 'Double-tap directly on any photo to cycle its crop ratio (Auto -> 1:1 -> 4:5 -> 3:4 -> 16:9), just like Instagram.',
  },
  {
    title: '4. Tap & Hold to Lock or Solo Grade',
    body: 'Hold down on a photo for half a second to Lock Layer (freezes crop, drag, resize & delete — only Color Grade still works) or open Solo Color Grade.',
  },
  {
    title: '5. Presets vs Manual Color Adjust',
    body: 'Inside Style -> Grade or the single-screen Solo Grade editor, pick either 12 one-tap Presets OR Manual Adjust sliders. Hold the photo inside Solo Grade to compare against the original.',
  },
  {
    title: '6. Keyboard Stickers & Asset Recoloring',
    body: 'In Style -> Assets, use the Mobile Keyboard Box to paste Gboard image stickers or turn emojis into movable stickers, then pick any in-app color swatch (tap Mix for custom hues).',
  },
  {
    title: '7. Spotify + Instagram Music Frame',
    body: 'Add a Spotify square frame (placed at the top by default), export your PNG in Save, and drop Instagram’s square Music sticker inside the frame box.',
  },
  {
    title: '8. Home Modes: Story // Post, PFP Maker & Ads',
    body: 'Use Home to pick 9:16/4:5/1:1 Story & Post, Advertisement Story // Post, or the Circle + Semicircle PFP Maker with custom photo fill, curated hats/kittens/towers, and 21,000+ searchable add-ons.',
  },
];

export function HelpModal({ onClose }: HelpModalProps) {
  return (
    <div className="confirm-backdrop" role="dialog" aria-modal="true" aria-label="How to use STORYPLANE">
      <div className="confirm-modal help-modal">
        <div className="section-head">
          <h2 className="section-title" style={{ fontSize: '15px' }}>
            How to Use STORYPLANE
          </h2>
          <button type="button" className="btn btn-pill" onClick={onClose} aria-label="Close help">
            <X size={14} />
            <span>Close</span>
          </button>
        </div>

        <div className="help-list">
          {HELP_SECTIONS.map((sec) => (
            <div key={sec.title} className="help-item">
              <strong>{sec.title}</strong>
              <p>{sec.body}</p>
            </div>
          ))}
        </div>

        <button type="button" className="btn btn-primary btn-full" onClick={onClose}>
          Got It
        </button>
      </div>
    </div>
  );
}
