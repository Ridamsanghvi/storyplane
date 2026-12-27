import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Maximize2,
  Minimize2,
  Sliders,
  Trash2,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildGradedPlaneBuffer,
  HitBox,
  ImageCache,
  loadImageCached,
  renderFullStory,
  renderSoloPhotoGradeCanvas,
} from '../canvasRenderer';
import { STORY_HEIGHT, STORY_WIDTH } from '../presets';
import { StoryProjectState } from '../types';

const PREVIEW_SCALE = 0.5;
const TOUCH_HALO = 56; // Story-space padding (~18px on mobile) so moving assets never grabs photo behind

export interface SelectionTarget {
  kind: 'sticker' | 'text' | 'music' | 'photo';
  id: string;
  isTap?: boolean;
}

interface HoldTarget {
  kind: 'sticker' | 'text' | 'music' | 'photo';
  id: string;
  label: string;
  locked: boolean;
}

interface StoryCanvasProps {
  state: StoryProjectState;
  activePhotoIndex: number;
  selection: SelectionTarget | null;
  soloGradeIndex: number | null;
  onEnterSoloGrade: (photoIdx: number) => void;
  onExitSoloGrade: () => void;
  onSelect: (sel: SelectionTarget | null) => void;
  onMoveSticker: (id: string, x: number, y: number) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  onMoveMusic: (x: number, y: number) => void;
  onPanPhoto: (index: number, offsetX: number, offsetY: number) => void;
  onCyclePhotoCrop: (index: number) => void;
  onToggleLockTarget: (kind: 'sticker' | 'text' | 'music' | 'photo', id: string) => void;
  onDeleteTarget: (kind: 'sticker' | 'text' | 'music' | 'photo', id: string) => void;
  onDeleteSelected: () => void;
  onScaleSelected: (delta: number) => void;
  exportCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  imageCacheRef: React.MutableRefObject<ImageCache>;
  statusMessage: string;
}

export function StoryCanvas({
  state,
  activePhotoIndex,
  selection,
  soloGradeIndex,
  onEnterSoloGrade,
  onExitSoloGrade,
  onSelect,
  onMoveSticker,
  onMoveText,
  onMoveMusic,
  onPanPhoto,
  onCyclePhotoCrop,
  onToggleLockTarget,
  onDeleteTarget,
  onDeleteSelected,
  onScaleSelected,
  exportCanvasRef,
  imageCacheRef,
  statusMessage,
}: StoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<HitBox[]>([]);
  const [assetsLoadedTick, setAssetsLoadedTick] = useState(0);
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [holdMenu, setHoldMenu] = useState<HoldTarget | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number; photoIdx: number }>({
    time: 0,
    x: 0,
    y: 0,
    photoIdx: -1,
  });

  const dragRef = useRef<{
    active: boolean;
    target: SelectionTarget;
    photoIdx: number;
    startCanvasX: number;
    startCanvasY: number;
    origX: number;
    origY: number;
    moved: boolean;
    locked: boolean;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const requiredUrls = useMemo(() => {
    const urls = new Set<string>();
    state.photos.forEach((p) => p.src && urls.add(p.src));
    state.stickers.forEach((s) => s.src && urls.add(s.src));
    if (state.plane.planeBgImage) urls.add(state.plane.planeBgImage);
    return Array.from(urls);
  }, [state.photos, state.stickers, state.plane.planeBgImage]);

  useEffect(() => {
    let cancelled = false;
    const missing = requiredUrls.filter((u) => {
      const cached = imageCacheRef.current.get(u);
      return !cached || !cached.complete || cached.naturalWidth === 0;
    });
    if (missing.length === 0) return;

    setIsLoadingAssets(true);
    Promise.allSettled(missing.map((u) => loadImageCached(u, imageCacheRef.current))).then(() => {
      if (!cancelled) {
        setIsLoadingAssets(false);
        setAssetsLoadedTick((n) => n + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [requiredUrls, imageCacheRef]);

  useEffect(() => {
    if ('fonts' in document) {
      document.fonts.ready.then(() => setAssetsLoadedTick((n) => n + 1));
    }
  }, []);

  const { canvas: gradedBuffer, photoBoxes } = useMemo(() => {
    return buildGradedPlaneBuffer(
      state.layout,
      state.plane,
      state.photos,
      imageCacheRef.current,
      PREVIEW_SCALE
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.layout, state.plane, state.photos, assetsLoadedTick, imageCacheRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    exportCanvasRef.current = canvas;

    if (soloGradeIndex !== null) {
      renderSoloPhotoGradeCanvas(
        canvas,
        state.photos[soloGradeIndex],
        imageCacheRef.current,
        PREVIEW_SCALE
      );
      return;
    }

    hitBoxesRef.current = renderFullStory(
      canvas,
      gradedBuffer,
      photoBoxes,
      state.stickers,
      state.texts,
      state.musicWidget,
      imageCacheRef.current,
      selection ? selection.id : null,
      true,
      PREVIEW_SCALE
    );
  }, [
    soloGradeIndex,
    gradedBuffer,
    photoBoxes,
    state.photos,
    state.stickers,
    state.texts,
    state.musicWidget,
    selection,
    assetsLoadedTick,
    exportCanvasRef,
    imageCacheRef,
  ]);

  function clearHoldTimer() {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  function clientToStoryCoords(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * STORY_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * STORY_HEIGHT;
    return { x, y };
  }

  function findHitWithHalo(pt: { x: number; y: number }): HitBox | null {
    const boxes = hitBoxesRef.current;
    // Pass 1: exact hit on topmost unlocked overlays (text, music, sticker)
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (b.kind === 'photo') continue;
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        return b;
      }
    }
    // Pass 2: padded touch halo around overlays so moving assets never slips onto background photo
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (b.kind === 'photo') continue;
      if (
        pt.x >= b.x - TOUCH_HALO &&
        pt.x <= b.x + b.w + TOUCH_HALO &&
        pt.y >= b.y - TOUCH_HALO &&
        pt.y <= b.y + b.h + TOUCH_HALO
      ) {
        return b;
      }
    }
    // Pass 3: photo slot
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (b.kind !== 'photo') continue;
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  function resolveHoldTarget(hit: HitBox | null): HoldTarget {
    if (hit && hit.kind === 'text') {
      const t = state.texts.find((x) => x.id === hit.id);
      if (t) return { kind: 'text', id: t.id, label: 'Text', locked: t.locked };
    }
    if (hit && hit.kind === 'music') {
      return {
        kind: 'music',
        id: 'music-widget',
        label: 'Audio Card',
        locked: state.musicWidget.locked,
      };
    }
    if (hit && hit.kind === 'sticker') {
      const s = state.stickers.find((x) => x.id === hit.id);
      if (s) return { kind: 'sticker', id: s.id, label: s.name, locked: s.locked };
    }
    // Check if there is a locked photo slot under this point
    const slotIdx = hit && hit.kind === 'photo' ? Number(hit.id) : activePhotoIndex;
    const slot = state.photos[slotIdx] || state.photos[0];
    return {
      kind: 'photo',
      id: String(slotIdx),
      label: `Photo Slot 0${slotIdx + 1}`,
      locked: slot ? slot.locked : false,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (soloGradeIndex !== null) return;
    setHoldMenu(null);
    clearHoldTimer();

    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }

    const pt = clientToStoryCoords(e.clientX, e.clientY);
    const hit = findHitWithHalo(pt);
    const holdCandidate = resolveHoldTarget(hit);

    // Start 450ms tap-and-hold timer (opens Lock / Solo Grade action bar)
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      if (dragRef.current) {
        dragRef.current.active = false;
      }
      setDragging(false);
      onSelect({ kind: holdCandidate.kind, id: holdCandidate.id });
      setHoldMenu(holdCandidate);
    }, 450);

    if (hit && hit.kind === 'text') {
      const layer = state.texts.find((t) => t.id === hit.id);
      if (layer) {
        const target: SelectionTarget = { kind: 'text', id: layer.id };
        onSelect(target);
        dragRef.current = {
          active: true,
          target,
          photoIdx: activePhotoIndex,
          startCanvasX: pt.x,
          startCanvasY: pt.y,
          origX: layer.x,
          origY: layer.y,
          moved: false,
          locked: layer.locked,
        };
        setDragging(!layer.locked);
        return;
      }
    }

    if (hit && hit.kind === 'music') {
      const target: SelectionTarget = { kind: 'music', id: 'music-widget' };
      onSelect(target);
      dragRef.current = {
        active: true,
        target,
        photoIdx: activePhotoIndex,
        startCanvasX: pt.x,
        startCanvasY: pt.y,
        origX: state.musicWidget.x,
        origY: state.musicWidget.y,
        moved: false,
        locked: state.musicWidget.locked,
      };
      setDragging(!state.musicWidget.locked);
      return;
    }

    if (hit && hit.kind === 'sticker') {
      const layer = state.stickers.find((s) => s.id === hit.id);
      if (layer) {
        const target: SelectionTarget = { kind: 'sticker', id: layer.id };
        onSelect(target);
        dragRef.current = {
          active: true,
          target,
          photoIdx: activePhotoIndex,
          startCanvasX: pt.x,
          startCanvasY: pt.y,
          origX: layer.x,
          origY: layer.y,
          moved: false,
          locked: layer.locked,
        };
        setDragging(!layer.locked);
        return;
      }
    }

    const tappedIdx = hit && hit.kind === 'photo' ? Number(hit.id) : activePhotoIndex;
    const slot = state.photos[tappedIdx] || state.photos[0];
    if (slot) {
      const target: SelectionTarget = { kind: 'photo', id: String(tappedIdx) };
      onSelect(target);
      dragRef.current = {
        active: true,
        target,
        photoIdx: tappedIdx,
        startCanvasX: pt.x,
        startCanvasY: pt.y,
        origX: slot.offsetX,
        origY: slot.offsetY,
        moved: false,
        locked: slot.locked,
      };
      setDragging(!slot.locked);
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag || !drag.active) return;

    const pt = clientToStoryCoords(e.clientX, e.clientY);
    const dx = pt.x - drag.startCanvasX;
    const dy = pt.y - drag.startCanvasY;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      drag.moved = true;
      clearHoldTimer();
    }

    if (drag.locked) return;

    if (drag.target.kind === 'sticker') {
      onMoveSticker(drag.target.id, Math.round(drag.origX + dx), Math.round(drag.origY + dy));
    } else if (drag.target.kind === 'text') {
      onMoveText(drag.target.id, Math.round(drag.origX + dx), Math.round(drag.origY + dy));
    } else if (drag.target.kind === 'music') {
      onMoveMusic(Math.round(drag.origX + dx), Math.round(drag.origY + dy));
    } else if (drag.target.kind === 'photo') {
      onPanPhoto(
        drag.photoIdx,
        Math.max(-0.75, Math.min(0.75, drag.origX + dx / STORY_WIDTH)),
        Math.max(-0.75, Math.min(0.75, drag.origY + dy / STORY_HEIGHT))
      );
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    clearHoldTimer();
    const canvas = canvasRef.current;
    try {
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe fallback
    }

    const drag = dragRef.current;
    if (drag && drag.active && !drag.moved && drag.target.kind === 'photo') {
      const now = Date.now();
      const pt = clientToStoryCoords(e.clientX, e.clientY);
      const prev = lastTapRef.current;
      const isDoubleTap =
        prev.photoIdx === drag.photoIdx &&
        now - prev.time < 340 &&
        Math.hypot(pt.x - prev.x, pt.y - prev.y) < 48;

      if (isDoubleTap) {
        lastTapRef.current = { time: 0, x: 0, y: 0, photoIdx: -1 };
        onCyclePhotoCrop(drag.photoIdx);
      } else {
        lastTapRef.current = { time: now, x: pt.x, y: pt.y, photoIdx: drag.photoIdx };
        onSelect({ kind: 'photo', id: drag.target.id, isTap: true });
      }
    }

    dragRef.current = null;
    setDragging(false);
  }

  const activePhotoSlot = state.photos[activePhotoIndex];
  const selectedPhotoSlot =
    selection?.kind === 'photo' ? state.photos[Number(selection.id) || 0] : activePhotoSlot;

  const isSelectedLocked =
    selection?.kind === 'photo'
      ? Boolean(selectedPhotoSlot?.locked)
      : selection?.kind === 'sticker'
        ? Boolean(state.stickers.find((s) => s.id === selection.id)?.locked)
        : selection?.kind === 'text'
          ? Boolean(state.texts.find((t) => t.id === selection.id)?.locked)
          : selection?.kind === 'music'
            ? state.musicWidget.locked
            : false;

  const leftLabel =
    soloGradeIndex !== null
      ? `SOLO GRADE // SLOT 0${soloGradeIndex + 1}`
      : statusMessage
        ? statusMessage
        : selection?.kind === 'photo'
          ? `PHOTO SLOT 0${Number(selection.id) + 1}${selectedPhotoSlot?.locked ? ' [LOCKED]' : ''}`
          : selection?.kind === 'sticker'
            ? `ASSET: ${state.stickers.find((s) => s.id === selection.id)?.name ?? 'STICKER'}`
            : selection?.kind === 'text'
              ? `TEXT LAYER`
              : selection?.kind === 'music'
                ? `AUDIO CARD`
                : `PHOTO SLOT 0${activePhotoIndex + 1}`;

  const canModify =
    soloGradeIndex === null &&
    selection &&
    (selection.kind === 'sticker' ||
      selection.kind === 'text' ||
      selection.kind === 'music' ||
      selection.kind === 'photo');

  return (
    <section
      className={`stage-pane ${expanded || soloGradeIndex !== null ? 'expanded' : ''}`}
      aria-label="Live Story Canvas"
    >
      <div className={`canvas-frame-wrap ${isLoadingAssets ? 'skeleton-pulse' : ''}`}>
        {soloGradeIndex !== null && (
          <div className="solo-banner">
            <span>SOLO GRADE // SLOT 0{soloGradeIndex + 1}</span>
            <button
              type="button"
              className="btn btn-accent"
              style={{ minHeight: '30px', padding: '0 12px', fontSize: '11px' }}
              onClick={onExitSoloGrade}
            >
              <Check size={13} />
              <span>Done</span>
            </button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className={`story-canvas ${dragging ? 'dragging' : ''}`}
          width={Math.round(STORY_WIDTH * PREVIEW_SCALE)}
          height={Math.round(STORY_HEIGHT * PREVIEW_SCALE)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        {holdMenu && soloGradeIndex === null && (
          <div className="hold-menu" role="dialog" aria-label="Layer quick actions">
            <button
              type="button"
              className={`btn ${holdMenu.locked ? 'btn-accent' : 'btn-primary'}`}
              onClick={() => {
                onToggleLockTarget(holdMenu.kind, holdMenu.id);
                setHoldMenu(null);
              }}
            >
              {holdMenu.locked ? <Unlock size={13} /> : <Lock size={13} />}
              <span>{holdMenu.locked ? 'Unlock' : 'Lock Layer'}</span>
            </button>

            {holdMenu.kind === 'photo' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onEnterSoloGrade(Number(holdMenu.id) || 0);
                  setHoldMenu(null);
                }}
              >
                <Sliders size={13} />
                <span>Solo Color Grade</span>
              </button>
            )}

            {holdMenu.kind !== 'photo' && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onDeleteTarget(holdMenu.kind, holdMenu.id);
                  setHoldMenu(null);
                }}
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            )}

            <button
              type="button"
              className="btn"
              onClick={() => setHoldMenu(null)}
              aria-label="Close quick actions"
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      <div className="stage-footer">
        <span className="stage-badge">{isLoadingAssets ? 'LOADING...' : leftLabel}</span>

        <div className="stage-actions">
          {soloGradeIndex !== null ? (
            <button type="button" className="btn btn-accent btn-pill" onClick={onExitSoloGrade}>
              <Check size={13} />
              <span>Done</span>
            </button>
          ) : (
            <>
              {selection && (
                <button
                  type="button"
                  className={`btn btn-pill ${isSelectedLocked ? 'active' : ''}`}
                  onClick={() => onToggleLockTarget(selection.kind, selection.id)}
                  title={isSelectedLocked ? 'Unlock layer' : 'Lock layer in place'}
                  aria-label={isSelectedLocked ? 'Unlock layer' : 'Lock layer'}
                >
                  {isSelectedLocked ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
              )}

              {(selection?.kind === 'photo' || !selection) && (
                <button
                  type="button"
                  className="btn btn-pill"
                  onClick={() => onEnterSoloGrade(activePhotoIndex)}
                  title="Enlarge only this photo for Color Grading"
                >
                  <Sliders size={13} />
                  <span>Solo Grade</span>
                </button>
              )}

              {canModify && !isSelectedLocked && (
                <>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onScaleSelected(-1)}
                    aria-label="Smaller"
                    title="Resize smaller"
                  >
                    <ZoomOut size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={() => onScaleSelected(1)}
                    aria-label="Larger"
                    title="Resize larger"
                  >
                    <ZoomIn size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-pill"
                    onClick={onDeleteSelected}
                    aria-label="Delete selected"
                    title="Delete selected item"
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              )}

              <button
                type="button"
                className="btn btn-pill"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? 'Compact canvas' : 'Expand canvas'}
                title={expanded ? 'Compact view' : 'Larger canvas'}
              >
                {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
