import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Circle,
  Contrast,
  Droplets,
  Film,
  Grid,
  RotateCcw,
  Sparkles,
  Sun,
  SunDim,
  Tv,
} from 'lucide-react';
import { ImageCache, loadImageCached, renderSoloPhotoGradeCanvas } from '../canvasRenderer';
import { GRADE_PRESETS } from '../templates';
import { GradeMode, GradePresetId, PhotoGradeSettings, PhotoSlot } from '../types';

type AdjustParamKey =
  | 'pixelSize'
  | 'metallicContrast'
  | 'chromeTint'
  | 'shadowLift'
  | 'saturation'
  | 'grain'
  | 'halation'
  | 'vignette'
  | 'scanlines';

interface ParamMeta {
  key: AdjustParamKey;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
}

const PARAMS: ParamMeta[] = [
  { key: 'metallicContrast', label: 'Metallic Contrast', shortLabel: 'Contrast', min: -40, max: 60, step: 1, defaultValue: 0 },
  { key: 'chromeTint', label: 'Chrome Tint (Warm/Cool)', shortLabel: 'Chrome', min: -50, max: 60, step: 1, defaultValue: 0 },
  { key: 'pixelSize', label: 'Pixelation Block Size', shortLabel: 'Pixel', min: 1, max: 28, step: 1, defaultValue: 1, unit: 'px' },
  { key: 'shadowLift', label: 'Shadow Lift (Analog)', shortLabel: 'Shadows', min: 0, max: 45, step: 1, defaultValue: 0 },
  { key: 'saturation', label: 'Color Saturation', shortLabel: 'Sat', min: -60, max: 40, step: 1, defaultValue: 0 },
  { key: 'grain', label: 'Digicam Film Grain', shortLabel: 'Grain', min: 0, max: 40, step: 1, defaultValue: 0 },
  { key: 'halation', label: 'Flash Glow / Halation', shortLabel: 'Glow', min: 0, max: 45, step: 1, defaultValue: 0 },
  { key: 'vignette', label: 'Edge Vignette', shortLabel: 'Vignette', min: 0, max: 60, step: 1, defaultValue: 0 },
  { key: 'scanlines', label: 'CRT Scanlines', shortLabel: 'Scanlines', min: 0, max: 1, step: 1, defaultValue: 0 },
];

function renderParamIcon(key: AdjustParamKey) {
  switch (key) {
    case 'pixelSize':
      return <Grid size={16} />;
    case 'metallicContrast':
      return <Contrast size={16} />;
    case 'chromeTint':
      return <Sparkles size={16} />;
    case 'shadowLift':
      return <SunDim size={16} />;
    case 'saturation':
      return <Droplets size={16} />;
    case 'grain':
      return <Film size={16} />;
    case 'halation':
      return <Sun size={16} />;
    case 'vignette':
      return <Circle size={16} />;
    case 'scanlines':
      return <Tv size={16} />;
  }
}

interface SoloGradeOverlayProps {
  slotIndex: number;
  slot: PhotoSlot | undefined;
  totalSlots: number;
  imageCacheRef: React.MutableRefObject<ImageCache>;
  onSelectSlot: (idx: number) => void;
  onChangeGradeMode: (mode: GradeMode) => void;
  onApplyPreset: (presetId: GradePresetId) => void;
  onUpdateGrade: (patch: Partial<PhotoGradeSettings>) => void;
  onApplyToAll: () => void;
  onDone: () => void;
}

export function SoloGradeOverlay({
  slotIndex,
  slot,
  totalSlots,
  imageCacheRef,
  onSelectSlot,
  onChangeGradeMode,
  onApplyPreset,
  onUpdateGrade,
  onApplyToAll,
  onDone,
}: SoloGradeOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dockTab: GradeMode = slot?.gradeMode || 'preset';
  const [activeParam, setActiveParam] = useState<AdjustParamKey>('metallicContrast');
  const [peekingOriginal, setPeekingOriginal] = useState(false);
  const [imgTick, setImgTick] = useState(0);

  useEffect(() => {
    if (!slot?.src) return;
    const cached = imageCacheRef.current.get(slot.src);
    if (cached && cached.complete && cached.naturalWidth > 0) return;
    let cancelled = false;
    loadImageCached(slot.src, imageCacheRef.current).then(() => {
      if (!cancelled) setImgTick((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [slot?.src, imageCacheRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderSoloPhotoGradeCanvas(canvas, slot, imageCacheRef.current, peekingOriginal);
  }, [slot, peekingOriginal, imgTick, imageCacheRef]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onDone();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDone]);

  const grade = slot?.grade;
  const currentMeta = PARAMS.find((p) => p.key === activeParam) || PARAMS[0];
  const currentNumericVal =
    grade && activeParam !== 'scanlines' ? (grade[activeParam] as number) : 0;

  return (
    <div className="solo-editor-modal" role="dialog" aria-label="Solo Photo Color Editor">
      {/* Compact single-bar top bar */}
      <header className="solo-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span className="stage-badge">SOLO · 0{slotIndex + 1}</span>
          {slot?.locked && <span className="section-note">[LOCKED]</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="btn btn-pill"
            onClick={() => onApplyPreset('raw-clean')}
            title="Reset grade back to original colors"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
          {totalSlots > 1 && (
            <button type="button" className="btn btn-pill" onClick={onApplyToAll}>
              <span>All Slots</span>
            </button>
          )}
          <button type="button" className="btn btn-accent" onClick={onDone}>
            <Check size={14} />
            <span>Done</span>
          </button>
        </div>
      </header>

      {/* Enlarged center image stage (hold image = Original comparison) */}
      <div
        className="solo-stage"
        onPointerDown={() => setPeekingOriginal(true)}
        onPointerUp={() => setPeekingOriginal(false)}
        onPointerLeave={() => setPeekingOriginal(false)}
        onPointerCancel={() => setPeekingOriginal(false)}
      >
        <div className={`solo-peek-tag ${peekingOriginal ? 'active' : ''}`}>
          {peekingOriginal ? 'ORIGINAL (UNGRADED)' : 'HOLD PHOTO TO COMPARE'}
        </div>
        <canvas ref={canvasRef} className="solo-canvas" />
      </div>

      {/* Unified fixed bottom iOS-Photos-style dock */}
      {grade && (
        <div className="solo-dock">
          {/* Multi-slot quick switch + Preset vs Manual segmented toggle */}
          {totalSlots > 1 && (
            <div className="chip-row" style={{ paddingBottom: '2px' }}>
              {Array.from({ length: totalSlots }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`btn btn-pill ${slotIndex === idx ? 'active' : ''}`}
                  style={{ minHeight: '28px', fontSize: '10px', padding: '0 9px' }}
                  onClick={() => onSelectSlot(idx)}
                >
                  Slot 0{idx + 1}
                </button>
              ))}
            </div>
          )}

          <div className="solo-dock-head">
            <div className="chip-row">
              <button
                type="button"
                className={`btn btn-pill ${dockTab === 'preset' ? 'active' : ''}`}
                onClick={() => onChangeGradeMode('preset')}
              >
                Presets ({Object.keys(GRADE_PRESETS).length})
              </button>
              <button
                type="button"
                className={`btn btn-pill ${dockTab === 'manual' ? 'active' : ''}`}
                onClick={() => onChangeGradeMode('manual')}
              >
                Manual Adjust
              </button>
            </div>
            <span className="section-note" style={{ fontWeight: 700, color: 'var(--ink)' }}>
              {dockTab === 'preset'
                ? GRADE_PRESETS[slot?.gradePreset || 'raw-clean']?.name.toUpperCase()
                : activeParam === 'scanlines'
                  ? `SCANLINES: ${grade.scanlines ? 'ON' : 'OFF'}`
                  : `${currentMeta.label.toUpperCase()}: ${currentNumericVal}${currentMeta.unit || ''}`}
            </span>
          </div>

          {dockTab === 'manual' ? (
            <>
              {/* Active single precision control bar */}
              <div className="solo-active-slider">
                {activeParam === 'scanlines' ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                    }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>
                      CRT Horizontal Scanline Overlay
                    </span>
                    <button
                      type="button"
                      className={`btn btn-pill ${grade.scanlines ? 'active' : ''}`}
                      onClick={() => onUpdateGrade({ scanlines: !grade.scanlines })}
                    >
                      {grade.scanlines ? 'Scanlines: ON' : 'Scanlines: OFF'}
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() =>
                        onUpdateGrade({ [currentMeta.key]: currentMeta.defaultValue })
                      }
                      title="Reset this slider"
                    >
                      <RotateCcw size={11} />
                    </button>
                    <input
                      type="range"
                      min={currentMeta.min}
                      max={currentMeta.max}
                      step={currentMeta.step}
                      value={currentNumericVal}
                      aria-label={currentMeta.label}
                      onChange={(e) =>
                        onUpdateGrade({ [currentMeta.key]: Number(e.target.value) })
                      }
                    />
                    <span className="slider-val">
                      {currentNumericVal}
                      {currentMeta.unit || ''}
                    </span>
                  </>
                )}
              </div>

              {/* Horizontal dial selector row (iOS-style 1-tap parameter switching) */}
              <div className="solo-dial-strip" role="tablist" aria-label="Color adjustments">
                {PARAMS.map((param) => {
                  const isActive = activeParam === param.key;
                  const val =
                    param.key === 'scanlines'
                      ? grade.scanlines
                        ? 'ON'
                        : 'OFF'
                      : `${grade[param.key]}${param.unit || ''}`;
                  const isModified =
                    param.key === 'scanlines'
                      ? grade.scanlines
                      : grade[param.key] !== param.defaultValue;
                  return (
                    <button
                      key={param.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`solo-dial-btn ${isActive ? 'active' : ''} ${
                        isModified ? 'modified' : ''
                      }`}
                      onClick={() => {
                        if (param.key === 'scanlines' && isActive) {
                          onUpdateGrade({ scanlines: !grade.scanlines });
                        } else {
                          setActiveParam(param.key);
                        }
                      }}
                    >
                      <div className="solo-dial-ring">{renderParamIcon(param.key)}</div>
                      <span className="solo-dial-name">{param.shortLabel}</span>
                      <span className="solo-dial-val">{val}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="solo-preset-strip">
              {Object.values(GRADE_PRESETS).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`solo-preset-chip ${
                    slot?.gradePreset === preset.id ? 'active' : ''
                  }`}
                  onClick={() => onApplyPreset(preset.id)}
                >
                  <strong>{preset.name}</strong>
                  <small>{preset.note}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
