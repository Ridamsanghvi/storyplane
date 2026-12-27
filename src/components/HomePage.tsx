import { ArrowRight, HelpCircle, Image as ImageIcon, Megaphone, UserCircle2 } from 'lucide-react';
import { StudioAppMode } from '../types';

interface HomePageProps {
  onSelectMode: (mode: Exclude<StudioAppMode, 'home'>) => void;
  onOpenHelp: () => void;
  hasActiveWork: boolean;
}

export function HomePage({ onSelectMode, onOpenHelp, hasActiveWork }: HomePageProps) {
  return (
    <div className="home-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <h1 className="brand-title">STORYPLANE</h1>
          </div>
          <span className="brand-sub">PERSONAL STUDIO</span>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn"
            onClick={onOpenHelp}
            title="How to use STORYPLANE"
            aria-label="Help"
          >
            <HelpCircle size={15} strokeWidth={1.75} />
            <span className="btn-hide-xs">Help</span>
          </button>
        </div>
      </header>

      <main className="home-main">
        <div className="home-hero">
          <span className="stage-badge">CHOOSE STUDIO MODE</span>
          <h2 className="home-headline">What are you creating today?</h2>
          <p className="home-subcopy">
            Client-side browser composer — nothing is posted externally until you save.
          </p>
        </div>

        <div className="home-grid">
          <button
            type="button"
            className="home-mode-card"
            onClick={() => onSelectMode('story')}
          >
            <div className="home-mode-top">
              <span className="home-mode-num">01</span>
              <ImageIcon size={20} strokeWidth={1.75} />
            </div>
            <h3>Story // Post</h3>
            <p>
              Minimal, Scenery, Denim &amp; Pink, Frames Only (1–4 slots), and 2000s templates in{' '}
              9:16 Story, 4:5 Post, or 1:1 Square.
            </p>
            <div className="home-mode-foot">
              <span>{hasActiveWork ? 'Resume / Edit Story' : 'Open Story Studio'}</span>
              <ArrowRight size={15} />
            </div>
          </button>

          <button
            type="button"
            className="home-mode-card"
            onClick={() => onSelectMode('pfp')}
          >
            <div className="home-mode-top">
              <span className="home-mode-num">02</span>
              <UserCircle2 size={20} strokeWidth={1.75} />
            </div>
            <h3>PFP Maker</h3>
            <p>
              Classic Circle + Semicircle avatar silhouette with photo fill and 21,000+ searchable
              caps, cute kittens, animals, towers, shades &amp; stars.
            </p>
            <div className="home-mode-foot">
              <span>Open PFP Studio (1:1)</span>
              <ArrowRight size={15} />
            </div>
          </button>

          <button
            type="button"
            className="home-mode-card"
            onClick={() => onSelectMode('ad')}
          >
            <div className="home-mode-top">
              <span className="home-mode-num">03</span>
              <Megaphone size={20} strokeWidth={1.75} />
            </div>
            <h3>Advertisement Story // Post</h3>
            <p>
              Promo templates for product drops, flash sales, event flyers, and minimal brand
              launches with CTA tags in 9:16, 4:5, or 1:1.
            </p>
            <div className="home-mode-foot">
              <span>Open Ad Studio</span>
              <ArrowRight size={15} />
            </div>
          </button>
        </div>
      </main>
    </div>
  );
}
