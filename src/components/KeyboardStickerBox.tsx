import { useRef, useState } from 'react';
import { Keyboard, Plus, Smile } from 'lucide-react';

interface KeyboardStickerBoxProps {
  onAddStickerSrc: (name: string, src: string, width?: number) => void;
}

function renderEmojiToPngDataUrl(text: string): string {
  const clean = text.trim();
  const canvas = document.createElement('canvas');
  const size = 512;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const fontFamily =
    '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Archivo", sans-serif';
  let fontSize = clean.length <= 2 ? 320 : clean.length <= 4 ? 220 : 140;
  ctx.font = `700 ${fontSize}px ${fontFamily}`;

  // Scale down cleanly so multi-emoji keyboard stickers never clip horizontally
  const measured = ctx.measureText(clean).width || size;
  if (measured > size * 0.84) {
    fontSize = Math.max(48, Math.floor(fontSize * ((size * 0.84) / measured)));
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clean, size / 2, size / 2 + fontSize * 0.04);
  return canvas.toDataURL('image/png');
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function clearEditableBox(box: HTMLDivElement | null) {
  try {
    window.getSelection()?.removeAllRanges();
  } catch {
    // Ignore selection cleanup error
  }
  if (box) box.innerHTML = '';
}

const QUICK_EMOJIS = ['✨', '🎀', '🪩', '💿', '🎧', '⭐', '🤍', '🔥'];

export function KeyboardStickerBox({ onAddStickerSrc }: KeyboardStickerBoxProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [textValue, setTextValue] = useState('');
  const [feedback, setFeedback] = useState('');

  function flashFeedback(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? '' : curr));
    }, 2400);
  }

  async function extractImagesFromContainer() {
    const el = boxRef.current;
    if (!el) return false;
    const imgs = Array.from(el.querySelectorAll('img'));
    if (imgs.length === 0) return false;

    for (const img of imgs) {
      const src = img.getAttribute('src') || '';
      if (!src) continue;
      if (src.startsWith('data:') || src.startsWith('blob:')) {
        try {
          if (src.startsWith('blob:')) {
            const resp = await fetch(src);
            const blob = await resp.blob();
            const dataUrl = await blobToDataUrl(blob);
            onAddStickerSrc('Keyboard Sticker', dataUrl, 340);
          } else {
            onAddStickerSrc('Keyboard Sticker', src, 340);
          }
          flashFeedback('Added keyboard sticker to Story');
        } catch {
          onAddStickerSrc('Keyboard Sticker', src, 340);
        }
      }
      img.remove();
    }
    setTextValue(el.innerText.trim());
    return true;
  }

  async function handleFileList(files: FileList | DataTransferItemList | null) {
    if (!files) return false;
    const list = Array.from(files as Iterable<File | DataTransferItem>);
    for (const entry of list) {
      const file =
        'getAsFile' in entry ? entry.getAsFile() : (entry as File);
      if (file && file.type.startsWith('image/')) {
        const dataUrl = await blobToDataUrl(file);
        onAddStickerSrc('Keyboard Sticker', dataUrl, 340);
        flashFeedback('Added keyboard image sticker');
        clearEditableBox(boxRef.current);
        setTextValue('');
        return true;
      }
    }
    return false;
  }

  async function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    if (await handleFileList(e.clipboardData.files)) {
      e.preventDefault();
      return;
    }
    if (await handleFileList(e.clipboardData.items)) {
      e.preventDefault();
      return;
    }
    const html = e.clipboardData.getData('text/html');
    const match = html.match(/src=["']([^"']+)["']/i);
    if (match && match[1]) {
      e.preventDefault();
      onAddStickerSrc('Keyboard Sticker', match[1], 340);
      flashFeedback('Pasted sticker onto Story');
      clearEditableBox(boxRef.current);
      setTextValue('');
    }
  }

  function handleAddEmojiText(customEmoji?: string) {
    const clean = (customEmoji ?? boxRef.current?.innerText ?? textValue).trim();
    if (!clean) return;
    const pngUrl = renderEmojiToPngDataUrl(clean);
    onAddStickerSrc(clean.slice(0, 12), pngUrl, clean.length <= 2 ? 260 : 340);
    if (!customEmoji) {
      clearEditableBox(boxRef.current);
      setTextValue('');
    }
    flashFeedback(`Added ${clean} as sticker`);
  }

  return (
    <div className="kbd-sticker-panel">
      <div className="section-head">
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>
          <Keyboard size={14} />
          Mobile Keyboard / Emoji Sticker
        </span>
        {feedback && (
          <span className="section-note" style={{ color: 'var(--accent)', fontWeight: 700 }}>
            {feedback}
          </span>
        )}
      </div>

      <div className="kbd-sticker-row">
        <div
          ref={boxRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="Tap to type emoji or paste keyboard sticker"
          data-placeholder="Tap & insert Gboard sticker, copied image, or emoji ✨"
          className={`kbd-sticker-input ${!textValue ? 'empty' : ''}`}
          onInput={async () => {
            const handledImg = await extractImagesFromContainer();
            if (!handledImg && boxRef.current) {
              setTextValue(boxRef.current.innerText.trim());
            }
          }}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleAddEmojiText();
            }
          }}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={!textValue}
          onClick={() => handleAddEmojiText()}
          title="Place emoji or symbol onto canvas as a movable sticker"
        >
          <Plus size={14} />
          <span>Add</span>
        </button>
      </div>

      <div className="chip-row" aria-label="Quick emoji stickers">
        {QUICK_EMOJIS.map((em) => (
          <button
            key={em}
            type="button"
            className="btn btn-pill"
            style={{ minHeight: '30px', padding: '0 8px', fontSize: '14px' }}
            onClick={() => handleAddEmojiText(em)}
            title={`Add ${em} sticker`}
          >
            {em}
          </button>
        ))}
      </div>

      <span className="section-note">
        <Smile size={11} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
        Tap inside with Gboard / mobile keyboard to paste rich image stickers or insert emoji (if your browser blocks direct Gboard image paste, use <strong>Upload Custom</strong> above).
      </span>
    </div>
  );
}
