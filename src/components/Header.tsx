import { Download, HelpCircle, RotateCcw, Share2, Undo2 } from 'lucide-react';

interface HeaderProps {
  onUndo: () => void;
  canUndo: boolean;
  onReset: () => void;
  onOpenHelp: () => void;
  onGoToSave: () => void;
  onShareStory: () => void;
  canShare: boolean;
  saveUnlocked: boolean;
}

export function Header({
  onUndo,
  canUndo,
  onReset,
  onOpenHelp,
  onGoToSave,
  onShareStory,
  canShare,
  saveUnlocked,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true" />
        <div>
          <h1 className="brand-title">STORYPLANE</h1>
        </div>
        <span className="brand-sub">9:16 // 1080×1920</span>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="btn"
          onClick={onOpenHelp}
          title="Help & Gestures Guide"
          aria-label="Help"
        >
          <HelpCircle size={15} strokeWidth={1.75} />
          <span className="btn-hide-xs">Help</span>
        </button>
        <button
          type="button"
          className="btn"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo last change"
          aria-label="Undo"
        >
          <Undo2 size={15} strokeWidth={1.75} />
          <span className="btn-hide-xs">Undo</span>
        </button>
        <button type="button" className="btn" onClick={onReset} title="Reset current template" aria-label="Reset">
          <RotateCcw size={15} strokeWidth={1.75} />
          <span className="btn-hide-xs">Reset</span>
        </button>
        {saveUnlocked && canShare && (
          <button type="button" className="btn" onClick={onShareStory} title="Share Story" aria-label="Share">
            <Share2 size={15} strokeWidth={1.75} />
          </button>
        )}
        {saveUnlocked && (
          <button type="button" className="btn btn-accent" onClick={onGoToSave}>
            <Download size={15} strokeWidth={1.75} />
            <span>Save</span>
          </button>
        )}
      </div>
    </header>
  );
}
