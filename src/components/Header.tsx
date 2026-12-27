import { ArrowLeft, Download, HelpCircle, RotateCcw, Share2, Undo2 } from 'lucide-react';

interface HeaderProps {
  onGoHome?: () => void;
  modeLabel?: string;
  onUndo: () => void;
  canUndo: boolean;
  onReset: () => void;
  onOpenHelp: () => void;
  onGoToSave: () => void;
  onShareStory: () => void;
  canShare: boolean;
}

export function Header({
  onGoHome,
  modeLabel = '9:16 // 1080×1920',
  onUndo,
  canUndo,
  onReset,
  onOpenHelp,
  onGoToSave,
  onShareStory,
  canShare,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        {onGoHome ? (
          <button
            type="button"
            className="btn"
            onClick={onGoHome}
            title="Back to Home"
            aria-label="Back to Home"
          >
            <ArrowLeft size={15} strokeWidth={1.75} />
            <span className="btn-hide-xs">Home</span>
          </button>
        ) : (
          <div className="brand-mark" aria-hidden="true" />
        )}
        <div>
          <h1 className="brand-title">STORYPLANE</h1>
        </div>
        <span className="brand-sub">{modeLabel}</span>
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
        {canShare && (
          <button type="button" className="btn" onClick={onShareStory} title="Share Story" aria-label="Share">
            <Share2 size={15} strokeWidth={1.75} />
          </button>
        )}
        <button type="button" className="btn btn-accent" onClick={onGoToSave}>
          <Download size={15} strokeWidth={1.75} />
          <span>Save</span>
        </button>
      </div>
    </header>
  );
}
