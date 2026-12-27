import { useEffect, useRef, useState } from 'react';
import {
  buildGradedPlaneBuffer,
  ImageCache,
  renderFullStory,
} from './canvasRenderer';
import { ControlPanel, StyleSubTab } from './components/ControlPanel';
import { Header } from './components/Header';
import { HelpModal } from './components/HelpModal';
import { HomePage } from './components/HomePage';
import { PfpStudio } from './components/PfpStudio';
import { SoloGradeOverlay } from './components/SoloGradeOverlay';
import { SelectionTarget, StoryCanvas } from './components/StoryCanvas';
import { TopStepNav, WorkbenchStep } from './components/TopStepNav';
import {
  BUILTIN_ASSETS,
  BUILTIN_CARDS,
  getCanvasDimensions,
  GRID_LAYOUTS,
  SAMPLE_PHOTOS,
  STORY_WIDTH,
} from './presets';
import {
  fetchRemoteAssetCatalog,
  isUserUploadedUrl,
  ResolvedAssetCatalog,
} from './assetManifest';
import { BUILTIN_PFP_ADDONS } from './pfpAddonCatalog';
import { getTemplateById, GRADE_PRESETS } from './templates';
import { CopyVibeId, generateUniqueStoryCopy } from './textGenerator';
import {
  BuiltinAsset,
  CanvasRatioId,
  CropRatioId,
  GradePresetId,
  GridLayoutId,
  MusicWidgetConfig,
  PhotoGradeSettings,
  PhotoSlot,
  PlaneSettings,
  StickerLayer,
  StoryProjectState,
  StudioAppMode,
  TemplateId,
  TextLayer,
} from './types';

const CROP_SEQUENCE: CropRatioId[] = ['slot', '1:1', '4:5', '3:4', '16:9'];

function makeSlot(
  src: string,
  label: string,
  gradePreset: GradePresetId = 'raw-clean',
  grade?: PhotoGradeSettings
): PhotoSlot {
  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    src,
    label,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    skewX: 0,
    skewY: 0,
    cropRatio: 'slot',
    gradeMode: 'preset',
    gradePreset,
    grade: grade ? { ...grade } : { ...GRADE_PRESETS[gradePreset].values },
    visible: true,
    locked: false,
  };
}

function buildStateFromTemplate(
  templateId: TemplateId,
  existingPhotos?: PhotoSlot[],
  preservePhotos = false,
  samplePool = SAMPLE_PHOTOS
): StoryProjectState {
  const tpl = getTemplateById(templateId);
  const meta = GRID_LAYOUTS.find((g) => g.id === tpl.layout);
  const needed = meta ? meta.slots : 1;

  const reusable =
    preservePhotos && existingPhotos
      ? existingPhotos.filter((p) => p && Boolean(p.src))
      : [];

  const photos: PhotoSlot[] = [];
  if (reusable.length > 0) {
    for (let i = 0; i < needed; i++) {
      const base = reusable[i];
      if (base) {
        photos.push({
          ...base,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
          cropRatio: 'slot',
          gradeMode: 'preset',
          gradePreset: tpl.gradePreset,
          grade: { ...tpl.photoGrade },
          visible: true,
          locked: false,
        });
      } else {
        const fallback = samplePool[i % samplePool.length];
        photos.push(
          makeSlot(
            fallback?.src || tpl.defaultSampleSrc,
            fallback?.label || `Photo 0${i + 1}`,
            tpl.gradePreset,
            tpl.photoGrade
          )
        );
      }
    }
  } else {
    for (let i = 0; i < needed; i++) {
      const fallback =
        i === 0
          ? { src: tpl.defaultSampleSrc, label: 'Sample Photo' }
          : samplePool[i % samplePool.length];
      photos.push(
        makeSlot(
          fallback?.src || tpl.defaultSampleSrc,
          fallback?.label || `Sample 0${i + 1}`,
          tpl.gradePreset,
          tpl.photoGrade
        )
      );
    }
  }

  return {
    activeTemplate: tpl.id,
    canvasRatio: tpl.defaultRatio || '9:16',
    layout: tpl.layout,
    plane: { ...tpl.plane },
    photos,
    stickers: tpl.stickers.map((s) => ({ ...s })),
    texts: tpl.texts.map((t) => ({ ...t })),
    musicWidget: { ...tpl.musicWidget },
  };
}

export function App() {
  const [studioMode, setStudioMode] = useState<StudioAppMode>('home');
  const [doc, setDoc] = useState<{ present: StoryProjectState; past: StoryProjectState[] }>(() => ({
    present: buildStateFromTemplate('template-mirror'),
    past: [],
  }));
  const state = doc.present;
  const canUndo = doc.past.length > 0;

  const [activeStep, setActiveStep] = useState<WorkbenchStep>('template');
  const [styleSubTab, setStyleSubTab] = useState<StyleSubTab>('grade');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [soloGradeIndex, setSoloGradeIndex] = useState<number | null>(null);
  const [selection, setSelection] = useState<SelectionTarget | null>(null);
  const [hasCustomPhotos, setHasCustomPhotos] = useState(false);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<TemplateId | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [catalog, setCatalog] = useState<ResolvedAssetCatalog>(() => ({
    cards: BUILTIN_CARDS,
    samples: SAMPLE_PHOTOS,
    assets: BUILTIN_ASSETS,
    pfpAddons: BUILTIN_PFP_ADDONS,
  }));
  const [lineCursor, setLineCursor] = useState(0);
  const seenLinesRef = useRef<Set<string>>(new Set());

  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<ImageCache>(new Map());

  useEffect(() => {
    let cancelled = false;
    fetchRemoteAssetCatalog({
      cards: BUILTIN_CARDS,
      samples: SAMPLE_PHOTOS,
      assets: BUILTIN_ASSETS,
      pfpAddons: BUILTIN_PFP_ADDONS,
    }).then((remote) => {
      if (!cancelled && remote) {
        setCatalog(remote);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const modalOpen = soloGradeIndex !== null || showHelp || pendingTemplateId !== null;
    document.body.style.overflow = modalOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [soloGradeIndex, showHelp, pendingTemplateId]);

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  function setState(updater: (prev: StoryProjectState) => StoryProjectState) {
    setDoc((d) => {
      const next = updater(d.present);
      if (next === d.present) return d;
      return { present: next, past: d.past };
    });
    setHasUnsavedEdits(true);
  }

  function commitState(updater: (prev: StoryProjectState) => StoryProjectState) {
    setDoc((d) => {
      const next = updater(d.present);
      if (next === d.present) return d;
      return {
        present: next,
        past: [...d.past.slice(-29), d.present],
      };
    });
    setHasUnsavedEdits(true);
  }

  function flashStatus(msg: string) {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 2400);
  }

  function handleUndo() {
    if (doc.past.length === 0) return;
    const willBeClean = doc.past.length <= 1;
    setDoc((d) => {
      if (d.past.length === 0) return d;
      const last = d.past[d.past.length - 1];
      return { present: last, past: d.past.slice(0, -1) };
    });
    setHasUnsavedEdits(!willBeClean);
    flashStatus('UNDID LAST CHANGE');
  }

  function applyTemplateConfirmed(templateId: TemplateId) {
    setSoloGradeIndex(null);
    setPendingTemplateId(null);
    setSelection(null);
    setActivePhotoIndex(0);
    commitState((prev) =>
      buildStateFromTemplate(
        templateId,
        prev.photos,
        hasCustomPhotos || prev.photos.some((p) => isUserUploadedUrl(p.src)),
        catalog.samples
      )
    );
    setHasUnsavedEdits(false);
    flashStatus(`LOADED ${getTemplateById(templateId).name.toUpperCase()}`);
  }

  function handleApplyTemplate(templateId: TemplateId) {
    if (templateId === state.activeTemplate) {
      flashStatus('ALREADY ON THIS TEMPLATE');
      return;
    }
    if (hasUnsavedEdits) {
      setPendingTemplateId(templateId);
      return;
    }
    applyTemplateConfirmed(templateId);
  }

  function handleReset() {
    setSoloGradeIndex(null);
    setPendingTemplateId(null);
    setSelection(null);
    setActivePhotoIndex(0);
    commitState((prev) =>
      buildStateFromTemplate(
        prev.activeTemplate,
        prev.photos,
        hasCustomPhotos || prev.photos.some((p) => isUserUploadedUrl(p.src)),
        catalog.samples
      )
    );
    setHasUnsavedEdits(false);
    flashStatus('RESET TEMPLATE');
  }

  function handleUploadPhotos(files: FileList | null) {
    if (!files || files.length === 0) return;
    const tpl = getTemplateById(state.activeTemplate);
    const incoming = Array.from(files)
      .slice(0, 4)
      .map((file) => makeSlot(URL.createObjectURL(file), file.name, tpl.gradePreset, tpl.photoGrade));

    commitState((prev) => {
      const nextPhotos = [...incoming];
      while (nextPhotos.length < prev.photos.length && nextPhotos.length < 4) {
        nextPhotos.push(prev.photos[nextPhotos.length]);
      }
      return { ...prev, photos: nextPhotos };
    });
    setHasCustomPhotos(true);
    setActivePhotoIndex(0);
    setSelection({ kind: 'photo', id: '0' });
    flashStatus(`ADDED ${incoming.length} PHOTO${incoming.length > 1 ? 'S' : ''}`);
  }

  function handleReplaceSlotPhoto(index: number, files: FileList | null) {
    if (!files || files.length === 0) return;
    if (state.photos[index]?.locked) {
      flashStatus('LOCKED — HOLD TO UNLOCK');
      return;
    }
    const file = files[0];
    const url = URL.createObjectURL(file);
    commitState((prev) => {
      const nextPhotos = [...prev.photos];
      const existing = nextPhotos[index];
      if (existing) {
        nextPhotos[index] = {
          ...existing,
          src: url,
          label: file.name,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          visible: true,
        };
      } else {
        nextPhotos[index] = makeSlot(url, file.name);
      }
      return { ...prev, photos: nextPhotos };
    });
    setHasCustomPhotos(true);
    flashStatus(`REPLACED SLOT 0${index + 1}`);
  }

  function handleDeleteSlotPhoto(index: number) {
    if (state.photos[index]?.locked) {
      flashStatus('LOCKED — HOLD TO UNLOCK');
      return;
    }
    commitState((prev) => {
      const nextPhotos = [...prev.photos];
      const existing = nextPhotos[index];
      if (!existing) return prev;
      nextPhotos[index] = { ...existing, src: '', label: 'Empty' };
      return { ...prev, photos: nextPhotos };
    });
    flashStatus(`CLEARED SLOT 0${index + 1}`);
  }

  function handleCyclePhotoCrop(index: number) {
    const slot = state.photos[index];
    if (!slot) return;
    if (slot.locked) {
      flashStatus('LOCKED — HOLD TO UNLOCK');
      return;
    }
    const currIdx = CROP_SEQUENCE.indexOf(slot.cropRatio);
    const nextRatio = CROP_SEQUENCE[(currIdx + 1) % CROP_SEQUENCE.length];
    commitState((prev) => {
      const nextPhotos = [...prev.photos];
      const existing = nextPhotos[index];
      if (!existing) return prev;
      nextPhotos[index] = { ...existing, cropRatio: nextRatio };
      return { ...prev, photos: nextPhotos };
    });
    flashStatus(`CROP: ${nextRatio === 'slot' ? 'AUTO' : nextRatio}`);
  }

  function handleToggleLockTarget(kind: 'sticker' | 'text' | 'music' | 'photo', id: string) {
    if (kind === 'photo') {
      const idx = Number(id) || 0;
      const lockedNext = !state.photos[idx]?.locked;
      handleUpdatePhotoSlot(idx, { locked: lockedNext });
      flashStatus(lockedNext ? `SLOT 0${idx + 1} LOCKED` : `SLOT 0${idx + 1} UNLOCKED`);
    } else if (kind === 'sticker') {
      const s = state.stickers.find((x) => x.id === id);
      if (s) {
        handleUpdateSticker(id, { locked: !s.locked });
        flashStatus(!s.locked ? 'ASSET LOCKED' : 'ASSET UNLOCKED');
      }
    } else if (kind === 'text') {
      const t = state.texts.find((x) => x.id === id);
      if (t) {
        handleUpdateText(id, { locked: !t.locked });
        flashStatus(!t.locked ? 'TEXT LOCKED' : 'TEXT UNLOCKED');
      }
    } else if (kind === 'music') {
      const lockedNext = !state.musicWidget.locked;
      handleUpdateMusicWidget({ locked: lockedNext });
      flashStatus(lockedNext ? 'AUDIO LOCKED' : 'AUDIO UNLOCKED');
    }
  }

  function handleDeleteTarget(kind: 'sticker' | 'text' | 'music' | 'photo', id: string) {
    if (kind === 'sticker') handleDeleteSticker(id);
    if (kind === 'text') handleDeleteText(id);
    if (kind === 'music') {
      if (state.musicWidget.locked) {
        flashStatus('LOCKED — UNLOCK IN LAYERS');
        return;
      }
      handleUpdateMusicWidget({ enabled: false });
      setSelection(null);
    }
    if (kind === 'photo') handleDeleteSlotPhoto(Number(id) || 0);
  }

  function handleEnterSoloGrade(photoIdx: number) {
    setActivePhotoIndex(photoIdx);
    setSelection({ kind: 'photo', id: String(photoIdx) });
    setStyleSubTab('grade');
    setActiveStep('style');
    setSoloGradeIndex(photoIdx);
  }

  function handleExitSoloGrade() {
    setSoloGradeIndex(null);
  }

  function handleApplySamplePhoto(sampleSrc: string, label: string) {
    if (state.photos[activePhotoIndex]?.locked) {
      flashStatus('LOCKED — HOLD TO UNLOCK');
      return;
    }
    commitState((prev) => {
      const slots = [...prev.photos];
      const existing = slots[activePhotoIndex];
      slots[activePhotoIndex] = existing
        ? { ...existing, src: sampleSrc, label, zoom: 1, offsetX: 0, offsetY: 0, visible: true }
        : makeSlot(sampleSrc, label);
      return { ...prev, photos: slots };
    });
    setHasCustomPhotos(true);
    flashStatus(`LOADED ${label.toUpperCase()}`);
  }

  function handleSelectLayout(layout: GridLayoutId) {
    const meta = GRID_LAYOUTS.find((g) => g.id === layout);
    const needed = meta ? meta.slots : 1;
    const pool = catalog.samples.length ? catalog.samples : SAMPLE_PHOTOS;
    commitState((prev) => {
      const nextPhotos = [...prev.photos];
      let sampleIdx = 0;
      while (nextPhotos.length < needed) {
        const s = pool[sampleIdx % pool.length];
        nextPhotos.push(makeSlot(s.src, s.label, prev.photos[0]?.gradePreset || 'raw-clean', prev.photos[0]?.grade));
        sampleIdx++;
      }
      return { ...prev, layout, photos: nextPhotos };
    });
    setActivePhotoIndex((idx) => Math.min(idx, needed - 1));
  }

  function handleUpdatePhotoSlot(index: number, patch: Partial<PhotoSlot>) {
    setState((prev) => {
      const nextPhotos = [...prev.photos];
      const existing = nextPhotos[index] || prev.photos[0];
      if (!existing) return prev;
      if (existing.locked && patch.locked === undefined) {
        const sanitized: Partial<PhotoSlot> = {};
        if (patch.visible !== undefined) sanitized.visible = patch.visible;
        if (patch.gradeMode !== undefined) sanitized.gradeMode = patch.gradeMode;
        if (Object.keys(sanitized).length === 0) return prev;
        nextPhotos[index] = { ...existing, ...sanitized };
        return { ...prev, photos: nextPhotos };
      }
      nextPhotos[index] = { ...existing, ...patch };
      return { ...prev, photos: nextPhotos };
    });
  }

  // Per-photo Grade Preset: ONLY updates that specific photo slot!
  function handleApplyPhotoGradePreset(index: number, presetId: GradePresetId) {
    const preset = GRADE_PRESETS[presetId];
    commitState((prev) => {
      const nextPhotos = [...prev.photos];
      const existing = nextPhotos[index];
      if (!existing) return prev;
      nextPhotos[index] = {
        ...existing,
        gradeMode: 'preset',
        gradePreset: presetId,
        grade: { ...preset.values },
      };
      return { ...prev, photos: nextPhotos };
    });
    flashStatus(`SLOT 0${index + 1}: ${preset.name.toUpperCase()}`);
  }

  function handleUpdatePhotoGrade(index: number, patch: Partial<PhotoGradeSettings>) {
    setState((prev) => {
      const nextPhotos = [...prev.photos];
      const existing = nextPhotos[index];
      if (!existing) return prev;
      nextPhotos[index] = {
        ...existing,
        gradeMode: 'manual',
        grade: { ...existing.grade, ...patch },
      };
      return { ...prev, photos: nextPhotos };
    });
  }

  function handleApplyGradeToAllSlots(sourceIndex: number) {
    const source = state.photos[sourceIndex];
    if (!source) return;
    commitState((prev) => ({
      ...prev,
      photos: prev.photos.map((slot) => ({
        ...slot,
        gradeMode: source.gradeMode,
        gradePreset: source.gradePreset,
        grade: { ...source.grade },
      })),
    }));
    flashStatus('APPLIED GRADE TO ALL SLOTS');
  }

  function handleUpdatePlane(patch: Partial<PlaneSettings>) {
    setState((prev) => ({ ...prev, plane: { ...prev.plane, ...patch } }));
  }

  function handleUploadCustomBgCard(files: FileList | null) {
    if (!files || files.length === 0) return;
    const url = URL.createObjectURL(files[0]);
    commitState((prev) => ({ ...prev, plane: { ...prev.plane, planeBgImage: url } }));
    flashStatus('APPLIED CUSTOM BACKDROP CARD');
  }

  function handleAddSticker(asset: BuiltinAsset) {
    const newSticker: StickerLayer = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      assetId: asset.id,
      name: asset.name,
      src: asset.src,
      x: 540,
      y: asset.defaultY ?? (asset.id === 'spotlight-top' ? 500 : 880),
      width: asset.defaultWidth,
      rotation: 0,
      opacity: asset.defaultBlend === 'screen' ? 0.88 : 0.96,
      blendMode: asset.defaultBlend,
      pixelated: false,
      visible: true,
      locked: false,
    };
    commitState((prev) => ({ ...prev, stickers: [...prev.stickers, newSticker] }));
    setSelection({ kind: 'sticker', id: newSticker.id });
    flashStatus(`ADDED ${asset.name.toUpperCase()}`);
  }

  function handleAddRemoteSticker(name: string, src: string, width = 320) {
    const newSticker: StickerLayer = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      assetId: 'keyboard-sticker',
      name: name.slice(0, 22),
      src,
      x: 540,
      y: 780,
      width,
      rotation: 0,
      opacity: 0.98,
      blendMode: 'source-over',
      pixelated: false,
      visible: true,
      locked: false,
    };
    commitState((prev) => ({ ...prev, stickers: [...prev.stickers, newSticker] }));
    setSelection({ kind: 'sticker', id: newSticker.id });
    flashStatus(`ADDED ${newSticker.name.toUpperCase()}`);
  }

  function handleUploadCustomSticker(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0];
    const url = URL.createObjectURL(file);
    const newSticker: StickerLayer = {
      id: `st-${Date.now()}`,
      assetId: 'custom',
      name: file.name.slice(0, 22),
      src: url,
      x: 540,
      y: 960,
      width: 420,
      rotation: 0,
      opacity: 1,
      blendMode: 'source-over',
      pixelated: false,
      visible: true,
      locked: false,
    };
    commitState((prev) => ({ ...prev, stickers: [...prev.stickers, newSticker] }));
    setSelection({ kind: 'sticker', id: newSticker.id });
    flashStatus('ADDED CUSTOM CARD');
  }

  function handleUpdateSticker(id: string, patch: Partial<StickerLayer>) {
    setState((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }

  function handleMoveStickerOrder(id: string, dir: -1 | 1) {
    commitState((prev) => {
      const idx = prev.stickers.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.stickers.length) return prev;
      const next = [...prev.stickers];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return { ...prev, stickers: next };
    });
  }

  function handleDeleteSticker(id: string) {
    const existing = state.stickers.find((s) => s.id === id);
    if (existing?.locked) {
      flashStatus('LOCKED — UNLOCK IN LAYERS');
      return;
    }
    commitState((prev) => ({ ...prev, stickers: prev.stickers.filter((s) => s.id !== id) }));
    if (selection?.id === id) setSelection(null);
  }

  function handleAddText() {
    const newText: TextLayer = {
      id: `txt-${Date.now()}`,
      text: '2026 // EDITION',
      x: 540,
      y: 1420,
      fontSize: 64,
      fontStyle: 'poster',
      color: '#F4F4F2',
      chromeGradient: true,
      letterSpacing: 4,
      rotation: 0,
      align: 'center',
      shadowGlow: true,
      bgPill: false,
      visible: true,
      locked: false,
    };
    commitState((prev) => ({ ...prev, texts: [...prev.texts, newText] }));
    setSelection({ kind: 'text', id: newText.id });
  }

  function handleUpdateText(id: string, patch: Partial<TextLayer>) {
    setState((prev) => ({
      ...prev,
      texts: prev.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }

  function handleMoveTextOrder(id: string, dir: -1 | 1) {
    commitState((prev) => {
      const idx = prev.texts.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.texts.length) return prev;
      const next = [...prev.texts];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return { ...prev, texts: next };
    });
  }

  function handleDeleteText(id: string) {
    const existing = state.texts.find((t) => t.id === id);
    if (existing?.locked) {
      flashStatus('LOCKED — UNLOCK IN LAYERS');
      return;
    }
    commitState((prev) => ({
      ...prev,
      texts: prev.texts.filter((t) => t.id !== id),
    }));
    if (selection?.id === id) setSelection(null);
  }

  function handleUpdateMusicWidget(patch: Partial<MusicWidgetConfig>) {
    setState((prev) => ({
      ...prev,
      musicWidget: { ...prev.musicWidget, ...patch },
    }));
  }

  function handleApplyGeneratedLine(vibe: CopyVibeId): string {
    const picked = generateUniqueStoryCopy(vibe, seenLinesRef.current, lineCursor);
    setLineCursor((n) => n + 1);

    commitState((prev) => {
      const nextTexts = [...prev.texts];
      if (nextTexts.length === 0) {
        nextTexts.push({
          id: `txt-${Date.now()}`,
          text: picked.headline,
          x: 540,
          y: 1580,
          fontSize: 96,
          fontStyle: vibe === 'lofi' ? 'pixel' : vibe === 'digicam' ? 'mono' : 'poster',
          color: '#F4F4F2',
          chromeGradient: vibe !== 'digicam',
          letterSpacing: 4,
          rotation: 0,
          align: 'center',
          shadowGlow: true,
          bgPill: false,
          visible: true,
          locked: false,
        });
      } else {
        nextTexts[0] = { ...nextTexts[0], text: picked.headline };
        if (nextTexts[1]) {
          nextTexts[1] = { ...nextTexts[1], text: picked.sub };
        }
      }

      const nextMusic =
        picked.track && picked.artist
          ? { ...prev.musicWidget, enabled: true, trackTitle: picked.track, artistName: picked.artist }
          : prev.musicWidget;

      return { ...prev, texts: nextTexts, musicWidget: nextMusic };
    });

    return picked.headline;
  }

  function handleDeleteSelected() {
    if (!selection) return;
    if (selection.kind === 'sticker') handleDeleteSticker(selection.id);
    if (selection.kind === 'text') handleDeleteText(selection.id);
    if (selection.kind === 'music') {
      if (state.musicWidget.locked) {
        flashStatus('LOCKED — UNLOCK IN LAYERS');
        return;
      }
      handleUpdateMusicWidget({ enabled: false });
      setSelection(null);
    }
    if (selection.kind === 'photo') {
      handleDeleteSlotPhoto(Number(selection.id) || 0);
    }
  }

  function handleScaleSelected(delta: number) {
    if (!selection) return;
    if (selection.kind === 'sticker') {
      const st = state.stickers.find((s) => s.id === selection.id);
      if (st) {
        if (st.locked) {
          flashStatus('LOCKED — UNLOCK IN LAYERS');
          return;
        }
        handleUpdateSticker(st.id, {
          width: Math.max(80, Math.min(1300, st.width + delta * 36)),
        });
      }
    } else if (selection.kind === 'text') {
      const t = state.texts.find((x) => x.id === selection.id);
      if (t) {
        if (t.locked) {
          flashStatus('LOCKED — UNLOCK IN LAYERS');
          return;
        }
        handleUpdateText(t.id, {
          fontSize: Math.max(18, Math.min(180, t.fontSize + delta * 8)),
        });
      }
    } else if (selection.kind === 'music') {
      if (state.musicWidget.locked) {
        flashStatus('LOCKED — UNLOCK IN LAYERS');
        return;
      }
      handleUpdateMusicWidget({
        scale: Math.max(0.65, Math.min(1.4, Number((state.musicWidget.scale + delta * 0.06).toFixed(2)))),
      });
    } else if (selection.kind === 'photo') {
      const idx = Number(selection.id) || 0;
      const slot = state.photos[idx];
      if (slot) {
        if (slot.locked) {
          flashStatus('LOCKED — HOLD TO UNLOCK');
          return;
        }
        handleUpdatePhotoSlot(idx, {
          zoom: Math.max(0.5, Math.min(2.8, Number((slot.zoom + delta * 0.08).toFixed(2)))),
        });
      }
    }
  }

  function handleChangeCanvasRatio(newRatio: CanvasRatioId) {
    commitState((prev) => {
      const oldRatio = prev.canvasRatio || '9:16';
      if (oldRatio === newRatio) return prev;
      const oldH = getCanvasDimensions(oldRatio).height;
      const newH = getCanvasDimensions(newRatio).height;
      const scaleY = newH / oldH;
      return {
        ...prev,
        canvasRatio: newRatio,
        stickers: prev.stickers.map((s) => ({ ...s, y: Math.round(s.y * scaleY) })),
        texts: prev.texts.map((t) => ({ ...t, y: Math.round(t.y * scaleY) })),
        musicWidget: {
          ...prev.musicWidget,
          y: Math.round(prev.musicWidget.y * scaleY),
        },
      };
    });
    flashStatus(`FORMAT ${newRatio}`);
  }

  function handleSelectMode(mode: Exclude<StudioAppMode, 'home'>) {
    if (mode === 'pfp') {
      setStudioMode('pfp');
      return;
    }
    const activeTplMeta = getTemplateById(state.activeTemplate);
    if (mode === 'ad') {
      setStudioMode('ad');
      if (activeTplMeta.mode !== 'ad') {
        handleApplyTemplate('template-ad-drop');
      }
      return;
    }
    setStudioMode('story');
    if (activeTplMeta.mode === 'ad') {
      handleApplyTemplate('template-mirror');
    }
  }

  function renderCleanExportCanvas(): HTMLCanvasElement {
    const dims = getCanvasDimensions(state.canvasRatio || '9:16');
    const outCanvas = document.createElement('canvas');
    outCanvas.width = STORY_WIDTH;
    outCanvas.height = dims.height;
    const { canvas: plane, photoBoxes } = buildGradedPlaneBuffer(
      state.layout,
      state.plane,
      state.photos,
      imageCacheRef.current,
      1,
      dims.height
    );
    renderFullStory(
      outCanvas,
      plane,
      photoBoxes,
      state.stickers,
      state.texts,
      state.musicWidget,
      imageCacheRef.current,
      null,
      false,
      1,
      dims.height
    );
    return outCanvas;
  }

  function handleExportImage(mime: 'image/png' | 'image/jpeg') {
    const dims = getCanvasDimensions(state.canvasRatio || '9:16');
    const clean = renderCleanExportCanvas();
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    const dataUrl = clean.toDataURL(mime, 0.94);
    const link = document.createElement('a');
    link.download = `storyplane-${state.activeTemplate}-${Date.now()}.${ext}`;
    link.href = dataUrl;
    link.click();
    setHasUnsavedEdits(false);
    flashStatus(`SAVED ${dims.width}×${dims.height} ${ext.toUpperCase()}`);
  }

  async function handleShareStory() {
    if (!canShare) return;
    const clean = renderCleanExportCanvas();
    clean.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `storyplane-${state.activeTemplate}.png`, { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'STORYPLANE 9:16 Export',
          });
          setHasUnsavedEdits(false);
        } else {
          handleExportImage('image/png');
        }
      } catch {
        // User cancelled share sheet
      }
    }, 'image/png');
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          handleUndo();
          return;
        }
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!selection) return;

      const step = e.shiftKey ? 20 : 4;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      if (selection.kind === 'sticker') {
        const st = state.stickers.find((s) => s.id === selection.id);
        if (st && !st.locked) handleUpdateSticker(st.id, { x: st.x + dx, y: st.y + dy });
      } else if (selection.kind === 'text') {
        const txt = state.texts.find((t) => t.id === selection.id);
        if (txt && !txt.locked) handleUpdateText(txt.id, { x: txt.x + dx, y: txt.y + dy });
      } else if (selection.kind === 'music') {
        if (!state.musicWidget.locked) {
          handleUpdateMusicWidget({
            x: state.musicWidget.x + dx,
            y: state.musicWidget.y + dy,
          });
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const dims = getCanvasDimensions(state.canvasRatio || '9:16');
  const activeModeForPanel: 'story' | 'ad' = studioMode === 'ad' ? 'ad' : 'story';

  if (studioMode === 'home') {
    return (
      <>
        <HomePage
          onSelectMode={handleSelectMode}
          onOpenHelp={() => setShowHelp(true)}
          hasActiveWork={hasUnsavedEdits || hasCustomPhotos}
        />
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      </>
    );
  }

  if (studioMode === 'pfp') {
    return (
      <>
        <PfpStudio
          catalog={catalog}
          imageCacheRef={imageCacheRef}
          onGoHome={() => setStudioMode('home')}
          onOpenHelp={() => setShowHelp(true)}
        />
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Header
        onGoHome={() => setStudioMode('home')}
        modeLabel={`${studioMode === 'ad' ? 'AD ' : ''}${dims.label}`}
        onUndo={handleUndo}
        canUndo={canUndo}
        onReset={handleReset}
        onOpenHelp={() => setShowHelp(true)}
        onGoToSave={() => setActiveStep('save')}
        onShareStory={handleShareStory}
        canShare={canShare}
      />

      <TopStepNav
        activeStep={activeStep}
        onChangeStep={(step) => {
          if (step !== 'style') setSoloGradeIndex(null);
          setActiveStep(step);
        }}
      />

      <main className="studio-vertical">
        <StoryCanvas
          state={state}
          activePhotoIndex={activePhotoIndex}
          selection={selection}
          onEnterSoloGrade={handleEnterSoloGrade}
          onSelect={(sel) => {
            setSelection(sel);
            if (!sel) return;
            if (sel.kind === 'photo') {
              setActivePhotoIndex(Number(sel.id) || 0);
              if (activeStep !== 'layers' && (sel.isTap || activeStep !== 'photos')) {
                setStyleSubTab('grade');
                setActiveStep('style');
              }
            } else if (sel.kind === 'sticker' || sel.kind === 'music') {
              if (activeStep !== 'layers') {
                setStyleSubTab('assets');
                setActiveStep('style');
              }
            } else if (sel.kind === 'text') {
              if (activeStep !== 'layers') {
                setStyleSubTab('text');
                setActiveStep('style');
              }
            }
          }}
          onMoveSticker={(id, x, y) => {
            if (state.stickers.find((s) => s.id === id)?.locked) return;
            handleUpdateSticker(id, { x, y });
          }}
          onMoveText={(id, x, y) => {
            if (state.texts.find((t) => t.id === id)?.locked) return;
            handleUpdateText(id, { x, y });
          }}
          onMoveMusic={(x, y) => {
            if (state.musicWidget.locked) return;
            handleUpdateMusicWidget({ x, y });
          }}
          onPanPhoto={(idx, offsetX, offsetY) => {
            if (state.photos[idx]?.locked) return;
            handleUpdatePhotoSlot(idx, { offsetX, offsetY });
          }}
          onCyclePhotoCrop={handleCyclePhotoCrop}
          onToggleLockTarget={handleToggleLockTarget}
          onDeleteTarget={handleDeleteTarget}
          onDeleteSelected={handleDeleteSelected}
          onScaleSelected={handleScaleSelected}
          exportCanvasRef={exportCanvasRef}
          imageCacheRef={imageCacheRef}
          statusMessage={statusMessage}
        />

        <ControlPanel
          studioMode={activeModeForPanel}
          activeStep={activeStep}
          onChangeStep={(step) => {
            if (step !== 'style') setSoloGradeIndex(null);
            setActiveStep(step);
          }}
          styleSubTab={styleSubTab}
          onChangeStyleSubTab={(sub) => {
            if (sub !== 'grade') setSoloGradeIndex(null);
            setStyleSubTab(sub);
          }}
          state={state}
          activePhotoIndex={activePhotoIndex}
          soloGradeIndex={soloGradeIndex}
          onEnterSoloGrade={handleEnterSoloGrade}
          onExitSoloGrade={handleExitSoloGrade}
          onSelectPhotoIndex={setActivePhotoIndex}
          selection={selection}
          onSelect={setSelection}
          onApplyTemplate={handleApplyTemplate}
          onChangeCanvasRatio={handleChangeCanvasRatio}
          onUploadPhotos={handleUploadPhotos}
          onReplaceSlotPhoto={handleReplaceSlotPhoto}
          onDeleteSlotPhoto={handleDeleteSlotPhoto}
          onApplySamplePhoto={handleApplySamplePhoto}
          onSelectLayout={handleSelectLayout}
          onUpdatePhotoSlot={handleUpdatePhotoSlot}
          onApplyPhotoGradePreset={handleApplyPhotoGradePreset}
          onUpdatePhotoGrade={handleUpdatePhotoGrade}
          onApplyGradeToAllSlots={handleApplyGradeToAllSlots}
          onUpdatePlane={handleUpdatePlane}
          onUploadCustomBgCard={handleUploadCustomBgCard}
          onAddSticker={handleAddSticker}
          onAddRemoteSticker={handleAddRemoteSticker}
          onUploadCustomSticker={handleUploadCustomSticker}
          onUpdateSticker={handleUpdateSticker}
          onMoveStickerOrder={handleMoveStickerOrder}
          onDeleteSticker={handleDeleteSticker}
          onAddText={handleAddText}
          onUpdateText={handleUpdateText}
          onMoveTextOrder={handleMoveTextOrder}
          onDeleteText={handleDeleteText}
          onUpdateMusicWidget={handleUpdateMusicWidget}
          onApplyGeneratedLine={handleApplyGeneratedLine}
          onExportPng={() => handleExportImage('image/png')}
          onExportJpg={() => handleExportImage('image/jpeg')}
          onShareStory={handleShareStory}
          canShare={canShare}
          catalog={catalog}
          imageCacheRef={imageCacheRef}
        />
      </main>

      {soloGradeIndex !== null && (
        <SoloGradeOverlay
          slotIndex={soloGradeIndex}
          slot={state.photos[soloGradeIndex] || state.photos[0]}
          totalSlots={GRID_LAYOUTS.find((g) => g.id === state.layout)?.slots || 1}
          imageCacheRef={imageCacheRef}
          onSelectSlot={(idx) => {
            setSoloGradeIndex(idx);
            setActivePhotoIndex(idx);
            setSelection({ kind: 'photo', id: String(idx) });
          }}
          onChangeGradeMode={(mode) => handleUpdatePhotoSlot(soloGradeIndex, { gradeMode: mode })}
          onApplyPreset={(presetId) => handleApplyPhotoGradePreset(soloGradeIndex, presetId)}
          onUpdateGrade={(patch) => handleUpdatePhotoGrade(soloGradeIndex, patch)}
          onApplyToAll={() => handleApplyGradeToAllSlots(soloGradeIndex)}
          onDone={handleExitSoloGrade}
        />
      )}

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      {pendingTemplateId && (
        <div className="confirm-backdrop" role="dialog" aria-modal="true" aria-label="Discard unsaved changes">
          <div className="confirm-modal">
            <h2 className="section-title" style={{ fontSize: '15px' }}>
              Discard unsaved changes?
            </h2>
            <p className="section-note" style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--ink)' }}>
              There is no auto-save for templates yet. Switching to{' '}
              <strong>{getTemplateById(pendingTemplateId).name}</strong> replaces your current
              stickers, text, and grade adjustments while keeping your active photos.
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => {
                  setPendingTemplateId(null);
                  setActiveStep('save');
                }}
              >
                Save Story First
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => applyTemplateConfirmed(pendingTemplateId)}
              >
                Keep Photos & Discard Edits
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setPendingTemplateId(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
