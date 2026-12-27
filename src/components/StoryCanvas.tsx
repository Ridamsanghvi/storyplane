import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  buildGradedPlaneBuffer,
  HitBox,
  ImageCache,
  loadImageCached,
  renderFullStory,
} from '../canvasRenderer';
import { STORY_HEIGHT, STORY_WIDTH } from '../presets';
import { StoryProjectState } from '../types';

const PREVIEW_SCALE = 0.5;

export interface SelectionTarget {
  kind: 'sticker' | 'text' | 'music' | 'photo';
  id: string;
  isTap?: boolean;
}

interface StoryCanvasProps {
  state: StoryProjectState;
  activePhotoIndex: number;
  selection: SelectionTarget | null;
  onSelect: (sel: SelectionTarget | null) => void;
  onMoveSticker: (id: string, x: number, y: number) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  onMoveMusic: (x: number, y: number) => void;
  onPanPhoto: (index: number, offsetX: number, offsetY: number) => void;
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
  onSelect,
  onMoveSticker,
  onMoveText,
  onMoveMusic,
  onPanPhoto,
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

  const dragRef = useRef<{
    active: boolean;
    target: SelectionTarget;
    photoIdx: number;
    startCanvasX: number;
    startCanvasY: number;
    origX: number;
    origY: number;
    moved: boolean;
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
    gradedBuffer,
    photoBoxes,
    state.stickers,
    state.texts,
    state.musicWidget,
    selection,
    assetsLoadedTick,
    exportCanvasRef,
    imageCacheRef,
  ]);

  function clientToStoryCoords(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * STORY_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * STORY_HEIGHT;
    return { x, y };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }

    const pt = clientToStoryCoords(e.clientX, e.clientY);
    const boxes = hitBoxesRef.current;
    let hit: HitBox | null = null;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        hit = b;
        break;
      }
    }

    if (hit && hit.kind === 'text') {
      const layer = state.texts.find((t) => t.id === hit!.id);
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
        };
        setDragging(true);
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
      };
      setDragging(true);
      return;
    }

    if (hit && hit.kind === 'sticker') {
      const layer = state.stickers.find((s) => s.id === hit!.id);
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
        };
        setDragging(true);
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
      };
      setDragging(true);
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag || !drag.active) return;
    const pt = clientToStoryCoords(e.clientX, e.clientY);
    const dx = pt.x - drag.startCanvasX;
    const dy = pt.y - drag.startCanvasY;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      drag.moved = true;
    }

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
    const canvas = canvasRef.current;
    try {
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe fallback
    }
    const drag = dragRef.current;
    if (drag && !drag.moved && drag.target.kind === 'photo') {
      onSelect({ kind: 'photo', id: drag.target.id, isTap: true });
    }
    dragRef.current = null;
    setDragging(false);
  }

  // Bottom-left readout directly under canvas
  const leftLabel = statusMessage
    ? statusMessage
    : selection?.kind === 'photo'
      ? `PHOTO SLOT 0${Number(selection.id) + 1}`
      : selection?.kind === 'sticker'
        ? `ASSET: ${state.stickers.find((s) => s.id === selection.id)?.name ?? 'STICKER'}`
        : selection?.kind === 'text'
          ? `TEXT LAYER`
          : selection?.kind === 'music'
            ? `AUDIO CARD`
            : `PHOTO SLOT 0${activePhotoIndex + 1}`;

  const canModify =
    selection &&
    (selection.kind === 'sticker' ||
      selection.kind === 'text' ||
      selection.kind === 'music' ||
      selection.kind === 'photo');

  return (
    <section
      className={`stage-pane ${expanded ? 'expanded' : ''}`}
      aria-label="Live Story Canvas"
    >
      <div className={`canvas-frame-wrap ${isLoadingAssets ? 'skeleton-pulse' : ''}`}>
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
      </div>

      <div className="stage-footer">
        <span className="stage-badge">{isLoadingAssets ? 'LOADING...' : leftLabel}</span>

        <div className="stage-actions">
          {canModify && (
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
        </div>
      </div>
    </section>
  );
}
