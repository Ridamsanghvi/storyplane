import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Music,
  Plus,
  Share2,
  Sliders,
  Trash2,
  Unlock,
  Upload,
  Wand2,
} from 'lucide-react';
import { downloadAssetUrl, ResolvedAssetCatalog } from '../assetManifest';
import { ImageCache } from '../canvasRenderer';
import { getCanvasDimensions, GRID_LAYOUTS } from '../presets';
import { buildGeminiNanoBananaPrompt } from '../promptBuilder';
import { GRADE_PRESETS, PREMADE_TEMPLATES } from '../templates';
import { CopyVibeId, getTotalUniqueTextPoolCount, getVibePoolCount } from '../textGenerator';
import {
  AssetCategoryId,
  BlendModeOption,
  BuiltinAsset,
  CanvasRatioId,
  FrameOverlayId,
  GradeMode,
  GradePresetId,
  GridLayoutId,
  MusicWidgetConfig,
  PhotoGradeSettings,
  PhotoSlot,
  PlaneSettings,
  StickerLayer,
  StoryProjectState,
  TemplateId,
  TextFontStyle,
  TextLayer,
} from '../types';
import { InAppColorPicker } from './InAppColorPicker';
import { KeyboardStickerBox } from './KeyboardStickerBox';
import { SelectionTarget } from './StoryCanvas';
import { TemplateThumb } from './TemplateThumb';
import { WorkbenchStep } from './TopStepNav';

export type StyleSubTab = 'grade' | 'assets' | 'text';

interface ControlPanelProps {
  studioMode: 'story' | 'ad';
  activeStep: WorkbenchStep;
  onChangeStep: (step: WorkbenchStep) => void;
  styleSubTab: StyleSubTab;
  onChangeStyleSubTab: (sub: StyleSubTab) => void;
  state: StoryProjectState;
  activePhotoIndex: number;
  soloGradeIndex: number | null;
  onEnterSoloGrade: (idx: number) => void;
  onExitSoloGrade: () => void;
  onSelectPhotoIndex: (idx: number) => void;
  selection: SelectionTarget | null;
  onSelect: (sel: SelectionTarget | null) => void;
  onApplyTemplate: (id: TemplateId) => void;
  onChangeCanvasRatio: (ratio: CanvasRatioId) => void;
  onUploadPhotos: (files: FileList | null) => void;
  onReplaceSlotPhoto: (index: number, files: FileList | null) => void;
  onDeleteSlotPhoto: (index: number) => void;
  onApplySamplePhoto: (sampleSrc: string, label: string) => void;
  onSelectLayout: (layout: GridLayoutId) => void;
  onUpdatePhotoSlot: (index: number, patch: Partial<PhotoSlot>) => void;
  onApplyPhotoGradePreset: (index: number, presetId: GradePresetId) => void;
  onUpdatePhotoGrade: (index: number, patch: Partial<PhotoGradeSettings>) => void;
  onApplyGradeToAllSlots: (sourceIndex: number) => void;
  onUpdatePlane: (patch: Partial<PlaneSettings>) => void;
  onUploadCustomBgCard: (files: FileList | null) => void;
  onAddSticker: (asset: BuiltinAsset) => void;
  onAddRemoteSticker: (name: string, src: string, width?: number) => void;
  onUploadCustomSticker: (files: FileList | null) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerLayer>) => void;
  onMoveStickerOrder: (id: string, dir: -1 | 1) => void;
  onDeleteSticker: (id: string) => void;
  onAddText: () => void;
  onUpdateText: (id: string, patch: Partial<TextLayer>) => void;
  onMoveTextOrder: (id: string, dir: -1 | 1) => void;
  onDeleteText: (id: string) => void;
  onUpdateMusicWidget: (patch: Partial<MusicWidgetConfig>) => void;
  onApplyGeneratedLine: (vibe: 'party' | 'lofi' | 'digicam' | 'street') => string;
  onExportPng: () => void;
  onExportJpg: () => void;
  onShareStory: () => void;
  canShare: boolean;
  catalog: ResolvedAssetCatalog;
  imageCacheRef: React.MutableRefObject<ImageCache>;
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//.:';

export function ControlPanel({
  studioMode,
  activeStep,
  onChangeStep,
  styleSubTab,
  onChangeStyleSubTab,
  state,
  activePhotoIndex,
  soloGradeIndex,
  onEnterSoloGrade,
  onExitSoloGrade,
  onSelectPhotoIndex,
  selection,
  onSelect,
  onApplyTemplate,
  onChangeCanvasRatio,
  onUploadPhotos,
  onReplaceSlotPhoto,
  onDeleteSlotPhoto,
  onApplySamplePhoto,
  onSelectLayout,
  onUpdatePhotoSlot,
  onApplyPhotoGradePreset,
  onUpdatePhotoGrade,
  onApplyGradeToAllSlots,
  onUpdatePlane,
  onUploadCustomBgCard,
  onAddSticker,
  onAddRemoteSticker,
  onUploadCustomSticker,
  onUpdateSticker,
  onMoveStickerOrder,
  onDeleteSticker,
  onAddText,
  onUpdateText,
  onMoveTextOrder,
  onDeleteText,
  onUpdateMusicWidget,
  onApplyGeneratedLine,
  onExportPng,
  onExportJpg,
  onShareStory,
  canShare,
  catalog,
  imageCacheRef,
}: ControlPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceSlotInputRef = useRef<HTMLInputElement | null>(null);
  const stickerInputRef = useRef<HTMLInputElement | null>(null);
  const bgCardInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [copyVibe, setCopyVibe] = useState<CopyVibeId>('party');
  const [assetFilter, setAssetFilter] = useState<'all' | AssetCategoryId>('all');
  const [templateFilter, setTemplateFilter] = useState<'story' | 'ad' | 'all'>(
    studioMode === 'ad' ? 'ad' : 'story'
  );
  const [scrambleDisplay, setScrambleDisplay] = useState('');
  const [customAiRequest, setCustomAiRequest] = useState('');
  const [promptMode, setPromptMode] = useState<'full' | 'compact'>('full');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    setTemplateFilter(studioMode === 'ad' ? 'ad' : 'story');
  }, [studioMode]);

  const canvasDims = getCanvasDimensions(state.canvasRatio || '9:16');
  const visibleTemplates = PREMADE_TEMPLATES.filter((t) =>
    templateFilter === 'all' ? true : templateFilter === 'ad' ? t.mode === 'ad' : t.mode !== 'ad'
  );

  const activeLayoutMeta = GRID_LAYOUTS.find((g) => g.id === state.layout) || GRID_LAYOUTS[0];
  const activeSlot = state.photos[activePhotoIndex] || state.photos[0];

  const selectedSticker =
    selection?.kind === 'sticker'
      ? state.stickers.find((s) => s.id === selection.id)
      : state.stickers[state.stickers.length - 1];

  const selectedText =
    selection?.kind === 'text'
      ? state.texts.find((t) => t.id === selection.id)
      : state.texts[0];

  const generatedPrompt = buildGeminiNanoBananaPrompt(state, customAiRequest, promptMode);

  useEffect(() => {
    setCopiedPrompt(false);
  }, [generatedPrompt]);

  function triggerLiveGenerate(vibe: 'party' | 'lofi' | 'digicam' | 'street') {
    setCopyVibe(vibe);
    const targetText = onApplyGeneratedLine(vibe);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScrambleDisplay(targetText);
      return;
    }
    let step = 0;
    const maxSteps = 9;
    const timer = window.setInterval(() => {
      step += 1;
      if (step >= maxSteps) {
        setScrambleDisplay(targetText);
        window.clearInterval(timer);
        return;
      }
      const revealCount = Math.floor((step / maxSteps) * targetText.length);
      const out = targetText
        .split('')
        .map((ch, i) =>
          i < revealCount || ch === ' '
            ? ch
            : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
        )
        .join('');
      setScrambleDisplay(out);
    }, 32);
  }

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = generatedPrompt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedPrompt(true);
        window.setTimeout(() => setCopiedPrompt(false), 1800);
      } finally {
        document.body.removeChild(ta);
      }
    }
  }

  return (
    <section className="below-canvas-pane" aria-label="Editor controls below canvas">
      {/* Sub-tabs directly below canvas whenever editing style */}
      {activeStep === 'style' && (
        <div className="style-subnav" role="tablist" aria-label="Grade, Assets, and Text">
          <button
            type="button"
            role="tab"
            aria-selected={styleSubTab === 'grade'}
            className={`subtab-btn ${styleSubTab === 'grade' ? 'active' : ''}`}
            onClick={() => onChangeStyleSubTab('grade')}
          >
            Grade
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={styleSubTab === 'assets'}
            className={`subtab-btn ${styleSubTab === 'assets' ? 'active' : ''}`}
            onClick={() => onChangeStyleSubTab('assets')}
          >
            Assets ({state.stickers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={styleSubTab === 'text'}
            className={`subtab-btn ${styleSubTab === 'text' ? 'active' : ''}`}
            onClick={() => onChangeStyleSubTab('text')}
          >
            Text ({state.texts.length})
          </button>
        </div>
      )}

      <div className="workbench-body">
        <input
          ref={bgCardInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            onUploadCustomBgCard(e.target.files);
            e.target.value = '';
          }}
        />
        {/* STEP 1: CANVAS RATIO + PRE-MADE TEMPLATE FOLDER + FRAME COUNT + ADD BG */}
        {activeStep === 'template' && (
          <>
            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Canvas Format ({canvasDims.width} × {canvasDims.height})</h2>
                <span className="section-note">Story or Feed Post</span>
              </div>
              <div className="chip-row">
                {(['9:16', '4:5', '1:1'] as CanvasRatioId[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    className={`btn btn-pill ${(state.canvasRatio || '9:16') === ratio ? 'active' : ''}`}
                    onClick={() => onChangeCanvasRatio(ratio)}
                  >
                    {ratio === '9:16' ? '9:16 Story' : ratio === '4:5' ? '4:5 Post' : '1:1 Square'}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Pre-Made Templates</h2>
                <div className="chip-row">
                  <button
                    type="button"
                    className={`btn btn-pill ${templateFilter === 'story' ? 'active' : ''}`}
                    onClick={() => setTemplateFilter('story')}
                  >
                    Story
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${templateFilter === 'ad' ? 'active' : ''}`}
                    onClick={() => setTemplateFilter('ad')}
                  >
                    Ads
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${templateFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setTemplateFilter('all')}
                  >
                    All
                  </button>
                </div>
              </div>

              <div className="template-grid">
                {visibleTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`template-card ${state.activeTemplate === tpl.id ? 'active' : ''}`}
                    onClick={() => onApplyTemplate(tpl.id)}
                  >
                    <div className="template-thumb-box">
                      <TemplateThumb template={tpl} imageCacheRef={imageCacheRef} />
                    </div>
                    <div>
                      <strong>{tpl.name}</strong>
                      <small>{tpl.subtitle}</small>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Image Frames ({activeLayoutMeta.slots} slots)</h2>
                <span className="section-note">Choose how many photos</span>
              </div>
              <div className="chip-row">
                {GRID_LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    className={`btn btn-pill ${state.layout === layout.id ? 'active' : ''}`}
                    onClick={() => onSelectLayout(layout.id)}
                    title={layout.hint}
                  >
                    {layout.slots} · {layout.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Template Background</h2>
                <div className="chip-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                    onClick={() => bgCardInputRef.current?.click()}
                  >
                    <Plus size={13} />
                    <span>Add BG</span>
                  </button>
                  {state.plane.planeBgImage && (
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() => onUpdatePlane({ planeBgImage: null })}
                    >
                      Clear BG
                    </button>
                  )}
                </div>
              </div>
              <div className="bg-strip">
                {catalog.cards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`bg-chip-card ${state.plane.planeBgImage === card.src ? 'active' : ''}`}
                    onClick={() => onUpdatePlane({ planeBgImage: card.src })}
                  >
                    <img src={card.src} alt={card.name} crossOrigin="anonymous" loading="lazy" />
                    <span>{card.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => onChangeStep('photos')}
            >
              <span>Next: Add Custom Photos</span>
              <ArrowRight size={15} />
            </button>
          </>
        )}

        {/* STEP 2: UPLOAD CUSTOM PHOTOS, CUSTOM CARD BACKDROP & GRID */}
        {activeStep === 'photos' && (
          <>
            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Upload Custom Photos</h2>
                <span className="section-note">Fills slots 1–4</span>
              </div>

              <div
                className={`dropzone ${dragOver ? 'over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  onUploadPhotos(e.dataTransfer.files);
                }}
              >
                <div>
                  <strong style={{ fontSize: '13px', display: 'block' }}>Add 1–4 custom photos</strong>
                  <span className="section-note">From phone gallery or Pinterest saves</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={15} />
                  <span>Upload Photos</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    onUploadPhotos(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              <div className="section-head" style={{ marginTop: '4px' }}>
                <span className="section-note">Or tap a test image for Slot 0{activePhotoIndex + 1}</span>
              </div>
              <div className="sample-grid">
                {catalog.samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="sample-card"
                    onClick={() => onApplySamplePhoto(s.src, s.label)}
                  >
                    <img src={s.src} alt={s.label} crossOrigin="anonymous" loading="lazy" />
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Grid Layout ({activeLayoutMeta.slots} slots)</h2>
              </div>
              <div className="layout-grid">
                {GRID_LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    className={`layout-option ${state.layout === layout.id ? 'active' : ''}`}
                    onClick={() => onSelectLayout(layout.id)}
                  >
                    <strong>{layout.name}</strong>
                    <small>{layout.hint}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Custom Card Backdrop</h2>
                <div className="chip-row">
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => bgCardInputRef.current?.click()}
                  >
                    <Upload size={12} />
                    <span>Upload Card</span>
                  </button>
                  {state.plane.planeBgImage && (
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() => onUpdatePlane({ planeBgImage: null })}
                    >
                      Clear Card
                    </button>
                  )}
                </div>
              </div>
              <div className="sample-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {catalog.cards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`sample-card ${state.plane.planeBgImage === card.src ? 'active' : ''}`}
                    style={
                      state.plane.planeBgImage === card.src
                        ? { borderColor: 'var(--ink)', boxShadow: 'inset 0 0 0 1px var(--ink)' }
                        : undefined
                    }
                    onClick={() => onUpdatePlane({ planeBgImage: card.src })}
                  >
                    <img src={card.src} alt={card.name} crossOrigin="anonymous" loading="lazy" />
                    <span>{card.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => {
                onChangeStyleSubTab('grade');
                onChangeStep('style');
              }}
            >
              <span>Next: Grade, Assets & Text</span>
              <ArrowRight size={15} />
            </button>
          </>
        )}

        {/* STEP 3A: PER-PHOTO RESIZE, CROP, GRADE, AND DELETE */}
        {activeStep === 'style' && styleSubTab === 'grade' && (
          <>
            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">
                  Slot 0{activePhotoIndex + 1} {activeSlot?.locked ? '(Locked)' : ''}
                </h2>
                <div className="chip-row">
                  {activeSlot && (
                    <button
                      type="button"
                      className={`btn btn-pill ${activeSlot.locked ? 'active' : ''}`}
                      onClick={() =>
                        onUpdatePhotoSlot(activePhotoIndex, { locked: !activeSlot.locked })
                      }
                    >
                      {activeSlot.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      <span>{activeSlot.locked ? 'Locked' : 'Lock'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn btn-pill ${soloGradeIndex === activePhotoIndex ? 'btn-accent' : ''}`}
                    onClick={() =>
                      soloGradeIndex === activePhotoIndex
                        ? onExitSoloGrade()
                        : onEnterSoloGrade(activePhotoIndex)
                    }
                  >
                    {soloGradeIndex === activePhotoIndex ? <Check size={12} /> : <Sliders size={12} />}
                    <span>{soloGradeIndex === activePhotoIndex ? 'Done' : 'Solo Grade'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    disabled={Boolean(activeSlot?.locked)}
                    onClick={() => replaceSlotInputRef.current?.click()}
                  >
                    <Upload size={12} />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    disabled={Boolean(activeSlot?.locked)}
                    onClick={() => onDeleteSlotPhoto(activePhotoIndex)}
                    aria-label={`Delete photo slot 0${activePhotoIndex + 1}`}
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                  <input
                    ref={replaceSlotInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      onReplaceSlotPhoto(activePhotoIndex, e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>

              {activeLayoutMeta.slots > 1 && (
                <div className="chip-row">
                  {Array.from({ length: activeLayoutMeta.slots }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`btn btn-pill ${activePhotoIndex === idx ? 'active' : ''}`}
                      onClick={() => {
                        onSelectPhotoIndex(idx);
                        onSelect({ kind: 'photo', id: String(idx) });
                      }}
                    >
                      Slot 0{idx + 1}
                    </button>
                  ))}
                </div>
              )}

              {activeSlot && (
                <>
                  <div className="section-head" style={{ marginTop: '4px' }}>
                    <span className="section-note">
                      {activeSlot.locked
                        ? 'Locked (tap & hold image to unlock) — Color Grade only'
                        : `Resize & Gesture Tips · Double-tap image to cycle crop (${activeSlot.cropRatio === 'slot' ? 'Auto' : activeSlot.cropRatio})`}
                    </span>
                  </div>

                  {!activeSlot.locked && (
                    <>
                      <div className="slider-row">
                        <label htmlFor="slot-zoom">Resize / Zoom</label>
                        <input
                          id="slot-zoom"
                          type="range"
                          min="0.5"
                          max="2.8"
                          step="0.02"
                          value={activeSlot.zoom}
                          onChange={(e) =>
                            onUpdatePhotoSlot(activePhotoIndex, { zoom: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.zoom.toFixed(2)}x</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="slot-rot">Rotate</label>
                        <input
                          id="slot-rot"
                          type="range"
                          min="-30"
                          max="30"
                          step="0.5"
                          value={activeSlot.rotation}
                          onChange={(e) =>
                            onUpdatePhotoSlot(activePhotoIndex, { rotation: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.rotation}°</span>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {activeSlot && (
              <>
                <div className="panel-section">
                  <div className="section-head">
                    <h2 className="section-title">
                      Color Grade (Slot 0{activePhotoIndex + 1} Only)
                    </h2>
                    {activeLayoutMeta.slots > 1 && (
                      <button
                        type="button"
                        className="btn btn-pill"
                        onClick={() => onApplyGradeToAllSlots(activePhotoIndex)}
                      >
                        Apply to All
                      </button>
                    )}
                  </div>

                  {/* Either choose a Preset OR Manual Adjust (never both mixed) */}
                  <div className="chip-row" role="tablist" aria-label="Color Grade Mode">
                    {(
                      [
                        ['preset', `Use Preset (${Object.keys(GRADE_PRESETS).length})`],
                        ['manual', 'Manual Adjust'],
                      ] as [GradeMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        role="tab"
                        aria-selected={(activeSlot.gradeMode || 'preset') === mode}
                        className={`btn btn-pill ${
                          (activeSlot.gradeMode || 'preset') === mode ? 'active' : ''
                        }`}
                        onClick={() => onUpdatePhotoSlot(activePhotoIndex, { gradeMode: mode })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {(activeSlot.gradeMode || 'preset') === 'preset' ? (
                    <div className="layout-grid">
                      {Object.values(GRADE_PRESETS).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className={`layout-option ${activeSlot.gradePreset === preset.id ? 'active' : ''}`}
                          onClick={() => onApplyPhotoGradePreset(activePhotoIndex, preset.id)}
                        >
                          <strong>{preset.name}</strong>
                          <small>{preset.note}</small>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="slider-row">
                        <label htmlFor="g-pixel">Pixelation</label>
                        <input
                          id="g-pixel"
                          type="range"
                          min="1"
                          max="24"
                          step="1"
                          value={activeSlot.grade.pixelSize}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { pixelSize: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.pixelSize}px</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-chrome">Chrome Tint</label>
                        <input
                          id="g-chrome"
                          type="range"
                          min="-45"
                          max="60"
                          step="1"
                          value={activeSlot.grade.chromeTint}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { chromeTint: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.chromeTint}</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-contrast">Contrast</label>
                        <input
                          id="g-contrast"
                          type="range"
                          min="-30"
                          max="55"
                          step="1"
                          value={activeSlot.grade.metallicContrast}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, {
                              metallicContrast: Number(e.target.value),
                            })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.metallicContrast}</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-lift">Shadow Lift</label>
                        <input
                          id="g-lift"
                          type="range"
                          min="0"
                          max="42"
                          step="1"
                          value={activeSlot.grade.shadowLift}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { shadowLift: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.shadowLift}</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-sat">Saturation</label>
                        <input
                          id="g-sat"
                          type="range"
                          min="-70"
                          max="40"
                          step="1"
                          value={activeSlot.grade.saturation}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { saturation: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.saturation}</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-halation">Flash Bloom</label>
                        <input
                          id="g-halation"
                          type="range"
                          min="0"
                          max="45"
                          step="1"
                          value={activeSlot.grade.halation}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { halation: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.halation}</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-grain">CCD Grain</label>
                        <input
                          id="g-grain"
                          type="range"
                          min="0"
                          max="40"
                          step="1"
                          value={activeSlot.grade.grain}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { grain: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.grain}</span>
                      </div>

                      <div className="slider-row">
                        <label htmlFor="g-vig">Vignette</label>
                        <input
                          id="g-vig"
                          type="range"
                          min="0"
                          max="60"
                          step="1"
                          value={activeSlot.grade.vignette}
                          onChange={(e) =>
                            onUpdatePhotoGrade(activePhotoIndex, { vignette: Number(e.target.value) })
                          }
                        />
                        <span className="slider-val">{activeSlot.grade.vignette}</span>
                      </div>

                      <div className="toggle-row">
                        <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={activeSlot.grade.scanlines}
                            onChange={(e) =>
                              onUpdatePhotoGrade(activePhotoIndex, { scanlines: e.target.checked })
                            }
                          />
                          CRT Scanlines
                        </label>
                      </div>
                    </>
                  )}
                </div>

                <div className="panel-section">
                  <div className="section-head">
                    <h2 className="section-title">Frame Overlay</h2>
                  </div>
                  <div className="chip-row">
                    {(
                      [
                        ['none', 'No Frame'],
                        ['viewfinder', 'Viewfinder'],
                        ['silver-bezel', 'Silver Bezel'],
                        ['film-border', 'Film Strip'],
                      ] as [FrameOverlayId, string][]
                    ).map(([fid, flabel]) => (
                      <button
                        key={fid}
                        type="button"
                        className={`btn btn-pill ${state.plane.frameOverlay === fid ? 'active' : ''}`}
                        onClick={() => onUpdatePlane({ frameOverlay: fid })}
                      >
                        {flabel}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => onChangeStep('save')}
            >
              <span>Next: Save PNG or Prompt</span>
              <ArrowRight size={15} />
            </button>
          </>
        )}

        {/* STEP 3B: ASSETS & CUSTOM CARDS */}
        {activeStep === 'style' && styleSubTab === 'assets' && (
          <>
            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Custom Card / Sticker Pack</h2>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => stickerInputRef.current?.click()}
                >
                  <Plus size={14} />
                  <span>Upload Custom Card</span>
                </button>
                <input
                  ref={stickerInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    onUploadCustomSticker(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              <KeyboardStickerBox
                onAddStickerSrc={(name, src, width) => onAddRemoteSticker(name, src, width)}
              />

              <div className="chip-row">
                {(
                  [
                    ['all', 'All'],
                    ['y2k', 'Y2K'],
                    ['light', 'Lights'],
                    ['spotify', 'Spotify'],
                    ['denim', 'Denim & Pink'],
                    ['badges', '2026'],
                    ['minimal', 'Minimal'],
                    ['poster', 'Posters'],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    className={`btn btn-pill ${assetFilter === cat ? 'active' : ''}`}
                    onClick={() => setAssetFilter(cat)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="sticker-catalog">
                {catalog.assets.filter(
                  (a) => assetFilter === 'all' || a.category === assetFilter
                ).map((asset) => (
                  <div key={asset.id} className="sticker-tile">
                    <a
                      className="sticker-dl"
                      href={asset.src}
                      title={`Download ${asset.name}`}
                      aria-label={`Download ${asset.name}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        downloadAssetUrl(
                          asset.src,
                          `${asset.id}.${asset.src.endsWith('.png') ? 'png' : 'jpg'}`
                        );
                      }}
                    >
                      <Download size={12} />
                    </a>
                    <button
                      type="button"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                      onClick={() => onAddSticker(asset)}
                      title={asset.description}
                    >
                      <div className="sticker-thumb">
                        <img src={asset.src} alt={asset.name} crossOrigin="anonymous" loading="lazy" />
                      </div>
                      <span>+ {asset.name}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {selectedSticker && (
              <div className="panel-section">
                <div className="section-head">
                  <h2 className="section-title">Selected: {selectedSticker.name}</h2>
                  <button
                    type="button"
                    className="btn btn-pill"
                    disabled={selectedSticker.locked}
                    onClick={() => onDeleteSticker(selectedSticker.id)}
                  >
                    <Trash2 size={12} />
                    <span>Remove</span>
                  </button>
                </div>

                <InAppColorPicker
                  label="Asset Color"
                  value={selectedSticker.tintColor}
                  allowReset
                  disabled={selectedSticker.locked}
                  onChange={(hex) =>
                    onUpdateSticker(selectedSticker.id, {
                      tintColor: hex,
                      tintAmount: hex ? selectedSticker.tintAmount ?? 0.88 : undefined,
                    })
                  }
                />

                {selectedSticker.tintColor && (
                  <div className="slider-row">
                    <label htmlFor="st-tint-amt">Color Mix</label>
                    <input
                      id="st-tint-amt"
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      disabled={selectedSticker.locked}
                      value={selectedSticker.tintAmount ?? 0.88}
                      onChange={(e) =>
                        onUpdateSticker(selectedSticker.id, {
                          tintAmount: Number(e.target.value),
                        })
                      }
                    />
                    <span className="slider-val">
                      {Math.round((selectedSticker.tintAmount ?? 0.88) * 100)}%
                    </span>
                  </div>
                )}

                <div className="slider-row">
                  <label htmlFor="st-w">Width</label>
                  <input
                    id="st-w"
                    type="range"
                    min="90"
                    max="1200"
                    step="10"
                    disabled={selectedSticker.locked}
                    value={selectedSticker.width}
                    onChange={(e) =>
                      onUpdateSticker(selectedSticker.id, { width: Number(e.target.value) })
                    }
                  />
                  <span className="slider-val">{selectedSticker.width}px</span>
                </div>

                <div className="slider-row">
                  <label htmlFor="st-rot">Rotate</label>
                  <input
                    id="st-rot"
                    type="range"
                    min="-180"
                    max="180"
                    step="1"
                    disabled={selectedSticker.locked}
                    value={selectedSticker.rotation}
                    onChange={(e) =>
                      onUpdateSticker(selectedSticker.id, { rotation: Number(e.target.value) })
                    }
                  />
                  <span className="slider-val">{selectedSticker.rotation}°</span>
                </div>

                <div className="slider-row">
                  <label htmlFor="st-op">Opacity</label>
                  <input
                    id="st-op"
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.02"
                    value={selectedSticker.opacity}
                    onChange={(e) =>
                      onUpdateSticker(selectedSticker.id, { opacity: Number(e.target.value) })
                    }
                  />
                  <span className="slider-val">{Math.round(selectedSticker.opacity * 100)}%</span>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <select
                    className="select-field"
                    value={selectedSticker.blendMode}
                    onChange={(e) =>
                      onUpdateSticker(selectedSticker.id, {
                        blendMode: e.target.value as BlendModeOption,
                      })
                    }
                    aria-label="Sticker blend mode"
                  >
                    <option value="source-over">Blend: Normal</option>
                    <option value="screen">Blend: Screen (Lights)</option>
                    <option value="overlay">Blend: Overlay</option>
                    <option value="multiply">Blend: Multiply</option>
                  </select>

                  <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                    <input
                      type="checkbox"
                      checked={selectedSticker.pixelated}
                      onChange={(e) =>
                        onUpdateSticker(selectedSticker.id, { pixelated: e.target.checked })
                      }
                    />
                    Pixelate
                  </label>
                </div>
              </div>
            )}

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Lo-Fi Audio Card</h2>
                <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={state.musicWidget.enabled}
                    onChange={(e) => onUpdateMusicWidget({ enabled: e.target.checked })}
                  />
                  Show Card
                </label>
              </div>
              {state.musicWidget.enabled && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <input
                    type="text"
                    className="input-field"
                    value={state.musicWidget.trackTitle}
                    onChange={(e) => onUpdateMusicWidget({ trackTitle: e.target.value })}
                    placeholder="Track title"
                    aria-label="Lo-Fi track title"
                  />
                  <input
                    type="text"
                    className="input-field"
                    value={state.musicWidget.artistName}
                    onChange={(e) => onUpdateMusicWidget({ artistName: e.target.value })}
                    placeholder="Artist / BPM"
                    aria-label="Lo-Fi artist name"
                  />
                  <div className="slider-row">
                    <label htmlFor="m-scale">Card Scale</label>
                    <input
                      id="m-scale"
                      type="range"
                      min="0.65"
                      max="1.35"
                      step="0.02"
                      value={state.musicWidget.scale}
                      onChange={(e) => onUpdateMusicWidget({ scale: Number(e.target.value) })}
                    />
                    <span className="slider-val">{state.musicWidget.scale.toFixed(2)}x</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => onChangeStep('save')}
            >
              <span>Next: Save PNG or Prompt</span>
              <ArrowRight size={15} />
            </button>
          </>
        )}

        {/* STEP 3C: LIVE TEXT */}
        {activeStep === 'style' && styleSubTab === 'text' && (
          <>
            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Live Text Generator</h2>
                <Music size={14} strokeWidth={1.75} />
              </div>
              <div className="chip-row">
                {(['party', 'lofi', 'digicam', 'street'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`btn btn-pill ${copyVibe === v ? 'active' : ''}`}
                    onClick={() => triggerLiveGenerate(v)}
                  >
                    {v}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-accent btn-pill"
                  onClick={() => triggerLiveGenerate(copyVibe)}
                >
                  <Wand2 size={12} />
                  <span>Generate Line</span>
                </button>
              </div>
              <div className="scramble-line" aria-live="polite">
                {scrambleDisplay
                  ? `LIVE // ${scrambleDisplay}`
                  : `${getVibePoolCount(copyVibe).toLocaleString()} ${copyVibe.toUpperCase()} · ${getTotalUniqueTextPoolCount().toLocaleString()} UNIQUE LINES READY`}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Text Layers ({state.texts.length})</h2>
                <button type="button" className="btn btn-pill" onClick={onAddText}>
                  <Plus size={12} />
                  <span>Add Text</span>
                </button>
              </div>

              <div className="layer-list">
                {state.texts.map((t) => (
                  <div
                    key={t.id}
                    className={`layer-item ${selectedText?.id === t.id ? 'selected' : ''}`}
                  >
                    <button
                      type="button"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        textAlign: 'left',
                        flex: 1,
                        fontWeight: 600,
                        fontSize: '12px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      onClick={() => onSelect({ kind: 'text', id: t.id })}
                    >
                      {t.text || '(empty)'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() => onDeleteText(t.id)}
                      aria-label="Delete text layer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>

              {selectedText && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
                  <textarea
                    rows={2}
                    className="input-field"
                    style={{ resize: 'vertical' }}
                    value={selectedText.text}
                    onChange={(e) => onUpdateText(selectedText.id, { text: e.target.value })}
                    placeholder="Type live onto your Story (Enter for 2 lines)..."
                    aria-label="Story text content"
                  />

                  <div className="chip-row" style={{ alignItems: 'center' }}>
                    <span className="section-note">Snap:</span>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() => onUpdateText(selectedText.id, { x: 540, y: 240, align: 'center' })}
                    >
                      Top
                    </button>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() => onUpdateText(selectedText.id, { x: 540, y: 960, align: 'center' })}
                    >
                      Mid
                    </button>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() => onUpdateText(selectedText.id, { x: 540, y: 1580, align: 'center' })}
                    >
                      Low
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <select
                      className="select-field"
                      value={selectedText.fontStyle}
                      onChange={(e) =>
                        onUpdateText(selectedText.id, {
                          fontStyle: e.target.value as TextFontStyle,
                        })
                      }
                      aria-label="Font style"
                    >
                      <option value="poster">Poster Bold (Bebas)</option>
                      <option value="pixel">Y2K Pixel (Silkscreen)</option>
                      <option value="mono">Digicam Mono</option>
                      <option value="grotesk">Swiss Grotesk</option>
                      <option value="serif">Editorial Serif</option>
                    </select>

                    <select
                      className="select-field"
                      value={selectedText.align}
                      onChange={(e) =>
                        onUpdateText(selectedText.id, {
                          align: e.target.value as 'left' | 'center' | 'right',
                        })
                      }
                      aria-label="Text alignment"
                    >
                      <option value="center">Align: Center</option>
                      <option value="left">Align: Left</option>
                      <option value="right">Align: Right</option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <label htmlFor="t-size">Size</label>
                    <input
                      id="t-size"
                      type="range"
                      min="18"
                      max="170"
                      step="2"
                      value={selectedText.fontSize}
                      onChange={(e) =>
                        onUpdateText(selectedText.id, { fontSize: Number(e.target.value) })
                      }
                    />
                    <span className="slider-val">{selectedText.fontSize}px</span>
                  </div>

                  <div className="slider-row">
                    <label htmlFor="t-rot">Rotate</label>
                    <input
                      id="t-rot"
                      type="range"
                      min="-30"
                      max="30"
                      step="1"
                      value={selectedText.rotation}
                      onChange={(e) =>
                        onUpdateText(selectedText.id, { rotation: Number(e.target.value) })
                      }
                    />
                    <span className="slider-val">{selectedText.rotation}°</span>
                  </div>

                  <div className="chip-row" style={{ alignItems: 'center' }}>
                    <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="checkbox"
                        checked={selectedText.chromeGradient}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, { chromeGradient: e.target.checked })
                        }
                      />
                      Chrome Fill
                    </label>
                    <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="checkbox"
                        checked={selectedText.shadowGlow}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, { shadowGlow: e.target.checked })
                        }
                      />
                      Glow
                    </label>
                    <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="checkbox"
                        checked={selectedText.bgPill}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, { bgPill: e.target.checked })
                        }
                      />
                      Box Backing
                    </label>
                  </div>

                  {!selectedText.chromeGradient && (
                    <InAppColorPicker
                      label="Text Color"
                      value={selectedText.color}
                      disabled={selectedText.locked}
                      onChange={(hex) => hex && onUpdateText(selectedText.id, { color: hex })}
                    />
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => onChangeStep('save')}
            >
              <span>Next: Save PNG or Prompt</span>
              <ArrowRight size={15} />
            </button>
          </>
        )}

        {/* STEP 4: SAVE STORY PNG OR FULL SPEC PROMPT */}
        {activeStep === 'save' && (
          <>
            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">
                  Save {studioMode === 'ad' ? 'Ad' : state.canvasRatio === '9:16' ? 'Story' : 'Post'} ({canvasDims.width} × {canvasDims.height})
                </h2>
              </div>

              <button type="button" className="btn btn-accent btn-full" onClick={onExportPng}>
                <Download size={16} />
                <span>
                  Save {studioMode === 'ad' ? 'Ad' : state.canvasRatio === '9:16' ? 'Story' : 'Post'} as PNG
                </span>
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: canShare ? '1fr 1fr' : '1fr', gap: '8px' }}>
                <button type="button" className="btn" onClick={onExportJpg}>
                  <Download size={14} />
                  <span>Save Compact JPG</span>
                </button>
                {canShare && (
                  <button type="button" className="btn" onClick={onShareStory}>
                    <Share2 size={14} />
                    <span>Share on Phone</span>
                  </button>
                )}
              </div>
            </div>

            <div className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Full Spec AI Prompt (Gemini / Nano Banana)</h2>
              </div>

              <textarea
                className="textarea-field"
                value={customAiRequest}
                onChange={(e) => setCustomAiRequest(e.target.value)}
                placeholder="Optional custom request: e.g. add silver chrome wings behind the subject in a 2003 subway car..."
                aria-label="Custom AI prompt request"
              />

              <div className="chip-row" style={{ justifyContent: 'space-between' }}>
                <div className="chip-row">
                  <button
                    type="button"
                    className={`btn btn-pill ${promptMode === 'full' ? 'active' : ''}`}
                    onClick={() => setPromptMode('full')}
                  >
                    Full Spec Prompt
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${promptMode === 'compact' ? 'active' : ''}`}
                    onClick={() => setPromptMode('compact')}
                  >
                    Compact 1-Line
                  </button>
                </div>

                <button type="button" className="btn btn-primary" onClick={handleCopyPrompt}>
                  {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedPrompt ? 'Copied!' : 'Copy Prompt'}</span>
                </button>
              </div>

              <pre className="prompt-box">{generatedPrompt}</pre>
            </div>
          </>
        )}

        {/* DEDICATED LAYERS TAB */}
        {activeStep === 'layers' && (
          <div className="panel-section">
            <div className="section-head">
              <h2 className="section-title">Exact Layer Control</h2>
              <span className="section-note">Select, lock, hide or reorder</span>
            </div>

            <div className="layer-list">
              {[...state.texts].reverse().map((txt) => (
                <div
                  key={txt.id}
                  className={`layer-item ${selection?.id === txt.id ? 'selected' : ''}`}
                >
                  <span className="layer-badge">Text</span>
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      flex: 1,
                      fontWeight: 600,
                      fontSize: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      opacity: txt.visible ? 1 : 0.45,
                    }}
                    onClick={() => {
                      onSelect({ kind: 'text', id: txt.id });
                      onChangeStyleSubTab('text');
                    }}
                  >
                    {txt.text || '(empty text)'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onMoveTextOrder(txt.id, 1)}
                    aria-label="Bring text forward"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onMoveTextOrder(txt.id, -1)}
                    aria-label="Send text backward"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onUpdateText(txt.id, { visible: !txt.visible })}
                    aria-label={txt.visible ? 'Hide text' : 'Show text'}
                  >
                    {txt.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${txt.locked ? 'active' : ''}`}
                    onClick={() => onUpdateText(txt.id, { locked: !txt.locked })}
                    aria-label={txt.locked ? 'Unlock text' : 'Lock text'}
                  >
                    {txt.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onDeleteText(txt.id)}
                    aria-label="Delete text"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}

              {state.musicWidget.enabled && (
                <div className={`layer-item ${selection?.kind === 'music' ? 'selected' : ''}`}>
                  <span className="layer-badge">Audio</span>
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      flex: 1,
                      fontWeight: 600,
                      fontSize: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    onClick={() => {
                      onSelect({ kind: 'music', id: 'music-widget' });
                      onChangeStyleSubTab('assets');
                    }}
                  >
                    {state.musicWidget.trackTitle}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${state.musicWidget.locked ? 'active' : ''}`}
                    onClick={() => onUpdateMusicWidget({ locked: !state.musicWidget.locked })}
                    aria-label="Lock or unlock audio card"
                  >
                    {state.musicWidget.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onUpdateMusicWidget({ enabled: false })}
                    aria-label="Hide audio card"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}

              {[...state.stickers].reverse().map((st) => (
                <div
                  key={st.id}
                  className={`layer-item ${selection?.id === st.id ? 'selected' : ''}`}
                >
                  <span className="layer-badge">Asset</span>
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      flex: 1,
                      fontWeight: 600,
                      fontSize: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      opacity: st.visible ? 1 : 0.45,
                    }}
                    onClick={() => {
                      onSelect({ kind: 'sticker', id: st.id });
                      onChangeStyleSubTab('assets');
                    }}
                  >
                    {st.name}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onMoveStickerOrder(st.id, 1)}
                    aria-label={`Bring ${st.name} forward`}
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onMoveStickerOrder(st.id, -1)}
                    aria-label={`Send ${st.name} backward`}
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onUpdateSticker(st.id, { visible: !st.visible })}
                    aria-label={st.visible ? `Hide ${st.name}` : `Show ${st.name}`}
                  >
                    {st.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${st.locked ? 'active' : ''}`}
                    onClick={() => onUpdateSticker(st.id, { locked: !st.locked })}
                    aria-label={st.locked ? `Unlock ${st.name}` : `Lock ${st.name}`}
                  >
                    {st.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onDeleteSticker(st.id)}
                    aria-label={`Remove ${st.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}

              {state.photos.slice(0, activeLayoutMeta.slots).map((slot, idx) => (
                <div
                  key={slot.id}
                  className={`layer-item ${
                    selection?.kind === 'photo' && Number(selection.id) === idx ? 'selected' : ''
                  }`}
                >
                  <span className="layer-badge">Photo</span>
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      flex: 1,
                      fontWeight: 600,
                      fontSize: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      opacity: slot.visible ? 1 : 0.45,
                    }}
                    onClick={() => {
                      onSelectPhotoIndex(idx);
                      onSelect({ kind: 'photo', id: String(idx) });
                      onChangeStyleSubTab('grade');
                      onChangeStep('style');
                    }}
                  >
                    Slot 0{idx + 1} · {slot.label || 'Empty'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onUpdatePhotoSlot(idx, { visible: !slot.visible })}
                    aria-label={slot.visible ? 'Hide photo slot' : 'Show photo slot'}
                  >
                    {slot.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-pill ${slot.locked ? 'active' : ''}`}
                    onClick={() => onUpdatePhotoSlot(idx, { locked: !slot.locked })}
                    aria-label={slot.locked ? 'Unlock photo slot' : 'Lock photo slot'}
                  >
                    {slot.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onDeleteSlotPhoto(idx)}
                    aria-label={`Delete photo slot 0${idx + 1}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
