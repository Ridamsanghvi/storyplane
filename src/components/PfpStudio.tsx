import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FlipHorizontal2,
  HelpCircle,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { ResolvedAssetCatalog } from '../assetManifest';
import { ImageCache, loadImageCached } from '../canvasRenderer';
import {
  BUILTIN_PFP_ADDONS,
  fetchIllustratedAddonDataUrl,
  inferSnapPlacement,
  PFP_ARCHIVE_COUNT_LABEL,
  PFP_QUICK_TOPICS,
  ResolvedArchiveAddon,
  searchArchiveAddonsBatch,
} from '../pfpAddonCatalog';
import { createAddonFromTemplate, PFP_SIZE, PfpHitBox, renderPfpCanvas } from '../pfpRenderer';
import { BuiltinPfpAddon, PfpAddonLayer, PfpProjectState, PfpShapeVariant } from '../pfpTypes';
import { InAppColorPicker } from './InAppColorPicker';
import { KeyboardStickerBox } from './KeyboardStickerBox';

const PREVIEW_SCALE = 0.5;
const TOUCH_HALO = 56;

interface PfpStudioProps {
  catalog: ResolvedAssetCatalog;
  imageCacheRef: React.MutableRefObject<ImageCache>;
  onGoHome: () => void;
  onOpenHelp: () => void;
}

function makeDefaultPfpState(): PfpProjectState {
  const cap = BUILTIN_PFP_ADDONS[0];
  return {
    variant: 'classic-avatar',
    bgColor: '#4E677A',
    archColor: '#253545',
    silhouetteColor: '#F4F4F2',
    ringColor: '#FFFFFF',
    ringWidth: 10,
    headScale: 1,
    bgPhotoSrc: null,
    bgPhotoZoom: 1,
    bgPhotoOffsetX: 0,
    bgPhotoOffsetY: 0,
    circleCutoutExport: true,
    addons: cap
      ? [
          createAddonFromTemplate(
            cap.id,
            cap.name,
            cap.src,
            cap.defaultX,
            cap.defaultY,
            cap.defaultWidth
          ),
        ]
      : [],
  };
}

export function PfpStudio({ catalog, imageCacheRef, onGoHome, onOpenHelp }: PfpStudioProps) {
  const [state, setState] = useState<PfpProjectState>(makeDefaultPfpState);
  const [history, setHistory] = useState<PfpProjectState[]>([]);
  const [activeTab, setActiveTab] = useState<'base' | 'addons' | 'save'>('addons');
  const [addonSubTab, setAddonSubTab] = useState<'curated' | 'archive' | 'keyboard'>('curated');
  const [selectedId, setSelectedId] = useState<string | null>(() => state.addons[0]?.id ?? null);
  const [statusMsg, setStatusMsg] = useState('');
  const [holdMenuId, setHoldMenuId] = useState<string | null>(null);
  const [assetsTick, setAssetsTick] = useState(0);

  // 21,000+ Archive Search State
  const [searchQuery, setSearchQuery] = useState('cat');
  const [searchResults, setSearchResults] = useState<ResolvedArchiveAddon[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingIconId, setAddingIconId] = useState<string | null>(null);
  const [searchError, setSearchError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<PfpHitBox[]>([]);
  const uploadPhotoRef = useRef<HTMLInputElement | null>(null);
  const uploadAddonRef = useRef<HTMLInputElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    active: boolean;
    addonId: string | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
    locked: boolean;
  } | null>(null);

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  const curatedAddons: BuiltinPfpAddon[] = useMemo(() => {
    const remote = catalog.pfpAddons;
    return remote && remote.length ? remote : BUILTIN_PFP_ADDONS;
  }, [catalog.pfpAddons]);

  function commitPfp(updater: (prev: PfpProjectState) => PfpProjectState) {
    setState((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setHistory((h) => [...h.slice(-24), prev]);
      return next;
    });
  }

  function flashStatus(msg: string) {
    setStatusMsg(msg);
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr === msg ? '' : curr));
    }, 2200);
  }

  function handleUndo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setState(prev);
    flashStatus('UNDID');
  }

  // Load 21,000+ illustrated archive results on demand (batched JSON -> cached SVG Data URLs)
  async function runArchiveSearch(term: string) {
    const q = term.trim();
    if (!q) return;
    setSearching(true);
    setSearchError('');
    try {
      const found = await searchArchiveAddonsBatch(q, 36);
      setSearchResults(found);
      if (found.length === 0) {
        setSearchError(`No illustrated add-ons matched "${q}". Try cap, cat, star, or tower.`);
      }
    } catch {
      setSearchError('Search offline — built-in PFP caps, kittens & towers still work below.');
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    runArchiveSearch('cat');
  }, []);

  // Preload active PFP images
  const requiredUrls = useMemo(() => {
    const urls = new Set<string>();
    if (state.bgPhotoSrc) urls.add(state.bgPhotoSrc);
    state.addons.forEach((a) => a.src && urls.add(a.src));
    return Array.from(urls);
  }, [state.bgPhotoSrc, state.addons]);

  useEffect(() => {
    let cancelled = false;
    const missing = requiredUrls.filter((u) => {
      const c = imageCacheRef.current.get(u);
      return !c || !c.complete || c.naturalWidth === 0;
    });
    if (missing.length === 0) return;
    Promise.allSettled(missing.map((u) => loadImageCached(u, imageCacheRef.current))).then(() => {
      if (!cancelled) setAssetsTick((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [requiredUrls, imageCacheRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    hitBoxesRef.current = renderPfpCanvas(
      canvas,
      state,
      imageCacheRef.current,
      selectedId,
      true,
      PREVIEW_SCALE,
      false
    );
  }, [state, selectedId, assetsTick, imageCacheRef]);

  function clientToPfpCoords(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 540, y: 540 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * PFP_SIZE,
      y: ((clientY - rect.top) / rect.height) * PFP_SIZE,
    };
  }

  function findHit(pt: { x: number; y: number }): PfpHitBox | null {
    const boxes = hitBoxesRef.current;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (!b.locked && pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        return b;
      }
    }
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (
        !b.locked &&
        pt.x >= b.x - TOUCH_HALO &&
        pt.x <= b.x + b.w + TOUCH_HALO &&
        pt.y >= b.y - TOUCH_HALO &&
        pt.y <= b.y + b.h + TOUCH_HALO
      ) {
        return b;
      }
    }
    return null;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    setHoldMenuId(null);
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    try {
      canvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    const pt = clientToPfpCoords(e.clientX, e.clientY);
    const hit = findHit(pt);

    if (hit) {
      const addon = state.addons.find((a) => a.id === hit.id);
      if (addon) {
        setSelectedId(addon.id);
        setActiveTab('addons');
        holdTimerRef.current = window.setTimeout(() => {
          holdTimerRef.current = null;
          if (dragRef.current) dragRef.current.active = false;
          setHoldMenuId(addon.id);
        }, 450);

        dragRef.current = {
          active: true,
          addonId: addon.id,
          startX: pt.x,
          startY: pt.y,
          origX: addon.x,
          origY: addon.y,
          moved: false,
          locked: addon.locked,
        };
        return;
      }
    }

    // Drag backdrop photo inside circle
    dragRef.current = {
      active: true,
      addonId: null,
      startX: pt.x,
      startY: pt.y,
      origX: state.bgPhotoOffsetX,
      origY: state.bgPhotoOffsetY,
      moved: false,
      locked: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag || !drag.active) return;
    const pt = clientToPfpCoords(e.clientX, e.clientY);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      drag.moved = true;
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    }
    if (drag.locked) return;

    if (drag.addonId) {
      const id = drag.addonId;
      setState((prev) => ({
        ...prev,
        addons: prev.addons.map((a) =>
          a.id === id ? { ...a, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) } : a
        ),
      }));
    } else if (state.bgPhotoSrc) {
      setState((prev) => ({
        ...prev,
        bgPhotoOffsetX: Math.max(-0.75, Math.min(0.75, drag.origX + dx / PFP_SIZE)),
        bgPhotoOffsetY: Math.max(-0.75, Math.min(0.75, drag.origY + dy / PFP_SIZE)),
      }));
    }
  }

  function handlePointerUp() {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    dragRef.current = null;
  }

  function addAddonLayer(addon: PfpAddonLayer) {
    commitPfp((prev) => ({ ...prev, addons: [...prev.addons, addon] }));
    setSelectedId(addon.id);
    flashStatus(`ADDED ${addon.name.toUpperCase()}`);
  }

  async function handlePickArchiveIcon(item: ResolvedArchiveAddon) {
    if (addingIconId) return;
    setAddingIconId(item.id);
    try {
      const dataUrl = item.dataUrl || (await fetchIllustratedAddonDataUrl(item.id));
      const cleanName = item.label.slice(0, 22);
      const snap = inferSnapPlacement(cleanName);
      addAddonLayer(createAddonFromTemplate(item.id, cleanName, dataUrl, snap.x, snap.y, snap.width));
    } catch {
      flashStatus('COULD NOT LOAD ADD-ON');
    } finally {
      setAddingIconId(null);
    }
  }

  function handleUploadPfpPhoto(files: FileList | null) {
    if (!files || files.length === 0) return;
    const url = URL.createObjectURL(files[0]);
    commitPfp((prev) => ({
      ...prev,
      variant: prev.variant === 'classic-avatar' || prev.variant === 'double-arch' ? 'photo-behind-avatar' : prev.variant,
      bgPhotoSrc: url,
      bgPhotoZoom: 1,
      bgPhotoOffsetX: 0,
      bgPhotoOffsetY: 0,
    }));
    flashStatus('LOADED CUSTOM PFP PHOTO');
  }

  function handleUploadCustomAddon(files: FileList | null) {
    if (!files || files.length === 0) return;
    const url = URL.createObjectURL(files[0]);
    const name = files[0].name.slice(0, 20);
    addAddonLayer(createAddonFromTemplate('custom-addon', name, url, 540, 320, 340));
  }

  function renderCleanPfpExport(transparentCircle: boolean): HTMLCanvasElement {
    const out = document.createElement('canvas');
    renderPfpCanvas(
      out,
      state,
      imageCacheRef.current,
      null,
      false,
      1,
      transparentCircle
    );
    return out;
  }

  function handleExportPfp(mime: 'image/png' | 'image/jpeg', transparentCircle: boolean) {
    const clean = renderCleanPfpExport(mime === 'image/png' && transparentCircle);
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    const link = document.createElement('a');
    link.download = `storyplane-pfp-${Date.now()}.${ext}`;
    link.href = clean.toDataURL(mime, 0.94);
    link.click();
    flashStatus(`SAVED 1080×1080 ${ext.toUpperCase()}`);
  }

  async function handleSharePfp() {
    if (!canShare) return;
    const clean = renderCleanPfpExport(state.circleCutoutExport);
    clean.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `storyplane-pfp.png`, { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'STORYPLANE PFP' });
        } else {
          handleExportPfp('image/png', state.circleCutoutExport);
        }
      } catch {
        // cancelled
      }
    }, 'image/png');
  }

  const selectedAddon = state.addons.find((a) => a.id === selectedId) || state.addons[state.addons.length - 1] || null;
  const heldAddon = state.addons.find((a) => a.id === holdMenuId) || null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <button type="button" className="btn" onClick={onGoHome} aria-label="Back to Home">
            <ArrowLeft size={15} />
            <span className="btn-hide-xs">Home</span>
          </button>
          <div>
            <h1 className="brand-title">PFP MAKER</h1>
          </div>
          <span className="brand-sub">CIRCLE // 1080×1080</span>
        </div>

        <div className="topbar-actions">
          <button type="button" className="btn" onClick={onOpenHelp} aria-label="Help">
            <HelpCircle size={15} />
            <span className="btn-hide-xs">Help</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="Undo"
          >
            <RotateCcw size={15} />
          </button>
          {canShare && (
            <button type="button" className="btn" onClick={handleSharePfp} aria-label="Share PFP">
              <Share2 size={15} />
            </button>
          )}
          <button type="button" className="btn btn-accent" onClick={() => setActiveTab('save')}>
            <Download size={15} />
            <span>Save</span>
          </button>
        </div>
      </header>

      <nav className="top-step-nav" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }} aria-label="PFP Steps">
        <button
          type="button"
          className={`step-btn ${activeTab === 'base' ? 'active' : ''}`}
          onClick={() => setActiveTab('base')}
        >
          Circle &amp; Photo
        </button>
        <button
          type="button"
          className={`step-btn ${activeTab === 'addons' ? 'active' : ''}`}
          onClick={() => setActiveTab('addons')}
        >
          Add-Ons ({state.addons.length})
        </button>
        <button
          type="button"
          className={`step-btn ${activeTab === 'save' ? 'active' : ''}`}
          onClick={() => setActiveTab('save')}
        >
          Save PFP
        </button>
      </nav>

      <main className="studio-vertical">
        <section className="stage-pane" aria-label="Live PFP Canvas">
          <div className="canvas-frame-wrap">
            <canvas
              ref={canvasRef}
              className="pfp-canvas"
              width={540}
              height={540}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            />

            {heldAddon && (
              <div className="hold-menu" role="dialog" aria-label="PFP Add-On Quick Actions">
                <button
                  type="button"
                  className={`btn ${heldAddon.locked ? 'btn-accent' : 'btn-primary'}`}
                  onClick={() => {
                    commitPfp((prev) => ({
                      ...prev,
                      addons: prev.addons.map((a) =>
                        a.id === heldAddon.id ? { ...a, locked: !a.locked } : a
                      ),
                    }));
                    setHoldMenuId(null);
                  }}
                >
                  {heldAddon.locked ? <Unlock size={13} /> : <Lock size={13} />}
                  <span>{heldAddon.locked ? 'Unlock' : 'Lock'}</span>
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    if (!heldAddon.locked) {
                      commitPfp((prev) => ({
                        ...prev,
                        addons: prev.addons.filter((a) => a.id !== heldAddon.id),
                      }));
                    }
                    setHoldMenuId(null);
                  }}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>

          <div className="stage-footer">
            <span className="stage-badge">
              {statusMsg || (selectedAddon ? selectedAddon.name.toUpperCase() : 'CIRCLE + SEMICIRCLE')}
            </span>
            {selectedAddon && (
              <div className="stage-actions">
                <button
                  type="button"
                  className={`btn btn-pill ${selectedAddon.locked ? 'active' : ''}`}
                  onClick={() =>
                    commitPfp((prev) => ({
                      ...prev,
                      addons: prev.addons.map((a) =>
                        a.id === selectedAddon.id ? { ...a, locked: !a.locked } : a
                      ),
                    }))
                  }
                  aria-label="Lock add-on"
                >
                  {selectedAddon.locked ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
                {!selectedAddon.locked && (
                  <>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          addons: prev.addons.map((a) =>
                            a.id === selectedAddon.id ? { ...a, flipX: !a.flipX } : a
                          ),
                        }))
                      }
                      aria-label="Mirror add-on"
                      title="Flip left/right"
                    >
                      <FlipHorizontal2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-pill"
                      onClick={() =>
                        commitPfp((prev) => ({
                          ...prev,
                          addons: prev.addons.filter((a) => a.id !== selectedAddon.id),
                        }))
                      }
                      aria-label="Delete add-on"
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="below-canvas-pane">
          <div className="workbench-body">
            {activeTab === 'base' && (
              <>
                <div className="panel-section">
                  <div className="section-head">
                    <h2 className="section-title">Circle &amp; Semicircle Base</h2>
                  </div>
                  <div className="chip-row">
                    {(
                      [
                        ['classic-avatar', 'Circle + Semicircle'],
                        ['photo-behind-avatar', 'Photo Behind Avatar'],
                        ['double-arch', 'Two-Tone Arch'],
                        ['photo-circle', 'Photo Only Circle'],
                      ] as [PfpShapeVariant, string][]
                    ).map(([v, label]) => (
                      <button
                        key={v}
                        type="button"
                        className={`btn btn-pill ${state.variant === v ? 'active' : ''}`}
                        onClick={() => commitPfp((prev) => ({ ...prev, variant: v }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="section-head" style={{ marginTop: '6px' }}>
                    <span className="section-note">Upload personal PFP photo (phone or Google Drive)</span>
                    <div className="chip-row">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => uploadPhotoRef.current?.click()}
                      >
                        <Upload size={14} />
                        <span>Upload Photo</span>
                      </button>
                      {state.bgPhotoSrc && (
                        <button
                          type="button"
                          className="btn btn-pill"
                          onClick={() => commitPfp((prev) => ({ ...prev, bgPhotoSrc: null }))}
                        >
                          Clear Photo
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={uploadPhotoRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      handleUploadPfpPhoto(e.target.files);
                      e.target.value = '';
                    }}
                  />

                  <div className="bg-strip">
                    {catalog.cards.slice(0, 6).map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        className={`bg-chip-card ${state.bgPhotoSrc === card.src ? 'active' : ''}`}
                        onClick={() =>
                          commitPfp((prev) => ({
                            ...prev,
                            variant:
                              prev.variant === 'classic-avatar' || prev.variant === 'double-arch'
                                ? 'photo-behind-avatar'
                                : prev.variant,
                            bgPhotoSrc: card.src,
                          }))
                        }
                      >
                        <img src={card.src} alt={card.name} crossOrigin="anonymous" loading="lazy" />
                        <span>{card.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="slider-row">
                    <label htmlFor="pfp-head">Avatar Scale</label>
                    <input
                      id="pfp-head"
                      type="range"
                      min="0.72"
                      max="1.35"
                      step="0.02"
                      value={state.headScale}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, headScale: Number(e.target.value) }))
                      }
                    />
                    <span className="slider-val">{state.headScale.toFixed(2)}x</span>
                  </div>

                  {state.bgPhotoSrc && (
                    <div className="slider-row">
                      <label htmlFor="pfp-pzoom">Photo Zoom</label>
                      <input
                        id="pfp-pzoom"
                        type="range"
                        min="0.6"
                        max="2.5"
                        step="0.05"
                        value={state.bgPhotoZoom}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, bgPhotoZoom: Number(e.target.value) }))
                        }
                      />
                      <span className="slider-val">{state.bgPhotoZoom.toFixed(2)}x</span>
                    </div>
                  )}

                  <div className="slider-row">
                    <label htmlFor="pfp-ring">Ring Border</label>
                    <input
                      id="pfp-ring"
                      type="range"
                      min="0"
                      max="36"
                      step="2"
                      value={state.ringWidth}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, ringWidth: Number(e.target.value) }))
                      }
                    />
                    <span className="slider-val">{state.ringWidth}px</span>
                  </div>
                </div>

                <div className="panel-section">
                  <InAppColorPicker
                    label="Circle Interior BG"
                    value={state.bgColor}
                    onChange={(hex) => hex && setState((prev) => ({ ...prev, bgColor: hex }))}
                  />
                  {state.variant !== 'photo-circle' && (
                    <InAppColorPicker
                      label="Circle + Semicircle Silhouette"
                      value={state.silhouetteColor}
                      onChange={(hex) =>
                        hex && setState((prev) => ({ ...prev, silhouetteColor: hex }))
                      }
                    />
                  )}
                  <InAppColorPicker
                    label="Ring Color"
                    value={state.ringColor}
                    onChange={(hex) => hex && setState((prev) => ({ ...prev, ringColor: hex }))}
                  />
                </div>
              </>
            )}

            {activeTab === 'addons' && (
              <>
                <div className="panel-section">
                  <div className="section-head">
                    <h2 className="section-title">Among-Us Style Dress-Up Add-Ons</h2>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => uploadAddonRef.current?.click()}
                    >
                      <Plus size={14} />
                      <span>Upload Add-On</span>
                    </button>
                    <input
                      ref={uploadAddonRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        handleUploadCustomAddon(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <div className="chip-row">
                    <button
                      type="button"
                      className={`btn btn-pill ${addonSubTab === 'curated' ? 'active' : ''}`}
                      onClick={() => setAddonSubTab('curated')}
                    >
                      Caps, Kittens &amp; Custom
                    </button>
                    <button
                      type="button"
                      className={`btn btn-pill ${addonSubTab === 'archive' ? 'active' : ''}`}
                      onClick={() => setAddonSubTab('archive')}
                    >
                      Search Archive ({PFP_ARCHIVE_COUNT_LABEL})
                    </button>
                    <button
                      type="button"
                      className={`btn btn-pill ${addonSubTab === 'keyboard' ? 'active' : ''}`}
                      onClick={() => setAddonSubTab('keyboard')}
                    >
                      Keyboard Stickers
                    </button>
                  </div>

                  {addonSubTab === 'curated' && (
                    <div className="sticker-catalog">
                      {curatedAddons.map((item) => (
                        <div key={item.id} className="sticker-tile">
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
                            onClick={() =>
                              addAddonLayer(
                                createAddonFromTemplate(
                                  item.id,
                                  item.name,
                                  item.src,
                                  item.defaultX,
                                  item.defaultY,
                                  item.defaultWidth
                                )
                              )
                            }
                          >
                            <div className="sticker-thumb">
                              <img src={item.src} alt={item.name} crossOrigin="anonymous" loading="lazy" />
                            </div>
                            <span>+ {item.name}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {addonSubTab === 'archive' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <form
                        className="search-row"
                        onSubmit={(e) => {
                          e.preventDefault();
                          runArchiveSearch(searchQuery);
                        }}
                      >
                        <input
                          type="search"
                          className="input-field"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search 21,300+ caps, kittens, towers, stars, sunglasses..."
                          aria-label="Search PFP add-ons archive"
                        />
                        <button type="submit" className="btn btn-primary" disabled={searching}>
                          {searching ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
                          <span>Search</span>
                        </button>
                      </form>

                      <div className="chip-row">
                        {PFP_QUICK_TOPICS.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            className={`btn btn-pill ${searchQuery.toLowerCase() === t.query ? 'active' : ''}`}
                            onClick={() => {
                              setSearchQuery(t.query);
                              runArchiveSearch(t.query);
                            }}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {searchError && (
                        <span className="section-note" style={{ color: 'var(--accent)' }}>
                          {searchError}
                        </span>
                      )}

                      <div className="iconify-grid">
                        {searchResults.map((item) => {
                          const busy = addingIconId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className="iconify-tile"
                              disabled={busy}
                              onClick={() => handlePickArchiveIcon(item)}
                              title={item.id}
                            >
                              <img src={item.dataUrl} alt={item.label} loading="lazy" />
                              <span>{busy ? 'Adding...' : item.label}</span>
                              <Plus
                                size={11}
                                style={{ position: 'absolute', top: '4px', right: '4px', opacity: 0.5 }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {addonSubTab === 'keyboard' && (
                    <KeyboardStickerBox
                      onAddStickerSrc={(name, src, width) =>
                        addAddonLayer(createAddonFromTemplate('kbd', name, src, 540, 380, width || 300))
                      }
                    />
                  )}
                </div>

                {selectedAddon && (
                  <div className="panel-section">
                    <div className="section-head">
                      <h2 className="section-title">Selected: {selectedAddon.name}</h2>
                      <button
                        type="button"
                        className="btn btn-pill"
                        disabled={selectedAddon.locked}
                        onClick={() =>
                          commitPfp((prev) => ({
                            ...prev,
                            addons: prev.addons.filter((a) => a.id !== selectedAddon.id),
                          }))
                        }
                      >
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </button>
                    </div>

                    <InAppColorPicker
                      label="Add-On Color"
                      value={selectedAddon.tintColor}
                      allowReset
                      disabled={selectedAddon.locked}
                      onChange={(hex) =>
                        setState((prev) => ({
                          ...prev,
                          addons: prev.addons.map((a) =>
                            a.id === selectedAddon.id
                              ? { ...a, tintColor: hex, tintAmount: hex ? a.tintAmount ?? 0.88 : undefined }
                              : a
                          ),
                        }))
                      }
                    />

                    <div className="slider-row">
                      <label htmlFor="pfp-aw">Size</label>
                      <input
                        id="pfp-aw"
                        type="range"
                        min="80"
                        max="900"
                        step="10"
                        disabled={selectedAddon.locked}
                        value={selectedAddon.width}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            addons: prev.addons.map((a) =>
                              a.id === selectedAddon.id ? { ...a, width: Number(e.target.value) } : a
                            ),
                          }))
                        }
                      />
                      <span className="slider-val">{selectedAddon.width}px</span>
                    </div>

                    <div className="slider-row">
                      <label htmlFor="pfp-arot">Rotate</label>
                      <input
                        id="pfp-arot"
                        type="range"
                        min="-180"
                        max="180"
                        step="1"
                        disabled={selectedAddon.locked}
                        value={selectedAddon.rotation}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            addons: prev.addons.map((a) =>
                              a.id === selectedAddon.id
                                ? { ...a, rotation: Number(e.target.value) }
                                : a
                            ),
                          }))
                        }
                      />
                      <span className="slider-val">{selectedAddon.rotation}°</span>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'save' && (
              <div className="panel-section">
                <div className="section-head">
                  <h2 className="section-title">Save PFP (1080 × 1080)</h2>
                </div>

                <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={state.circleCutoutExport}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, circleCutoutExport: e.target.checked }))
                    }
                  />
                  Transparent outside Circle (clean Discord / IG / WhatsApp circle PNG)
                </label>

                <button
                  type="button"
                  className="btn btn-accent btn-full"
                  onClick={() => handleExportPfp('image/png', state.circleCutoutExport)}
                >
                  <Check size={15} />
                  <span>Save PFP as PNG</span>
                </button>
                <button
                  type="button"
                  className="btn btn-full"
                  onClick={() => handleExportPfp('image/jpeg', false)}
                >
                  <Download size={15} />
                  <span>Save Square JPG</span>
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
