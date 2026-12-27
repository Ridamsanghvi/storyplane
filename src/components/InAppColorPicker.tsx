import { useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';

export const IN_APP_SWATCHES = [
  '#FFFFFF',
  '#0A0A0A',
  '#C8D0DC',
  '#FFB6D9',
  '#F43F8A',
  '#E5251B',
  '#4B6C96',
  '#7DD3FC',
  '#6EE7B7',
  '#C8FF4D',
  '#FDE047',
  '#FDBA74',
  '#D8B4FE',
  '#D6D3CD',
];

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const col = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * col)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').padEnd(6, 'f').slice(0, 6);
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return [330, 85, 78];
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

interface InAppColorPickerProps {
  label: string;
  value?: string;
  onChange: (hex: string | undefined) => void;
  allowReset?: boolean;
  disabled?: boolean;
}

export function InAppColorPicker({
  label,
  value,
  onChange,
  allowReset = false,
  disabled = false,
}: InAppColorPickerProps) {
  const [showCustom, setShowCustom] = useState(false);
  const activeHex = (value || '#FFB6D9').toUpperCase();
  const [h, s, l] = hexToHsl(activeHex);

  return (
    <div className="inapp-color-box">
      <div className="section-head" style={{ marginBottom: '6px' }}>
        <span className="section-note" style={{ fontWeight: 700, color: 'var(--ink)' }}>
          {label} {value ? `· ${value.toUpperCase()}` : '· Original'}
        </span>
        <div className="chip-row">
          {allowReset && value && (
            <button
              type="button"
              className="btn btn-pill"
              disabled={disabled}
              onClick={() => onChange(undefined)}
              title="Reset to original color"
            >
              <RotateCcw size={11} />
              <span>Original</span>
            </button>
          )}
          <button
            type="button"
            className={`btn btn-pill ${showCustom ? 'active' : ''}`}
            disabled={disabled}
            onClick={() => setShowCustom((v) => !v)}
            title="Custom in-app color sliders"
          >
            <Sliders size={11} />
            <span>Mix</span>
          </button>
        </div>
      </div>

      <div className="swatch-grid" role="group" aria-label={`${label} swatches`}>
        {IN_APP_SWATCHES.map((hex) => {
          const isSelected = value?.toUpperCase() === hex.toUpperCase();
          return (
            <button
              key={hex}
              type="button"
              disabled={disabled}
              className={`swatch-btn ${isSelected ? 'active' : ''}`}
              style={{ backgroundColor: hex }}
              aria-label={`Color ${hex}`}
              title={hex}
              onClick={() => onChange(hex)}
            />
          );
        })}
      </div>

      {showCustom && (
        <div className="custom-hsl-mix">
          <div className="slider-row">
            <label htmlFor={`${label}-hue`}>Hue</label>
            <input
              id={`${label}-hue`}
              type="range"
              min="0"
              max="359"
              step="1"
              disabled={disabled}
              className="hue-slider"
              value={h}
              onChange={(e) => onChange(hslToHex(Number(e.target.value), Math.max(25, s), Math.min(88, Math.max(20, l))))}
            />
            <span className="slider-val">{h}°</span>
          </div>
          <div className="slider-row">
            <label htmlFor={`${label}-sat`}>Vibrance</label>
            <input
              id={`${label}-sat`}
              type="range"
              min="0"
              max="100"
              step="2"
              disabled={disabled}
              value={s}
              onChange={(e) => onChange(hslToHex(h, Number(e.target.value), l))}
            />
            <span className="slider-val">{s}%</span>
          </div>
          <div className="slider-row">
            <label htmlFor={`${label}-light`}>Light</label>
            <input
              id={`${label}-light`}
              type="range"
              min="10"
              max="96"
              step="2"
              disabled={disabled}
              value={l}
              onChange={(e) => onChange(hslToHex(h, s, Number(e.target.value)))}
            />
            <span className="slider-val">{l}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
