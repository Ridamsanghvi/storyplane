import { STORY_HEIGHT, STORY_WIDTH } from './presets';
import {
  CropRatioId,
  FrameOverlayId,
  GridLayoutId,
  MusicWidgetConfig,
  PhotoGradeSettings,
  PhotoSlot,
  PlaneSettings,
  StickerLayer,
  TextFontStyle,
  TextLayer,
} from './types';

export interface SlotGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  borderColor?: string;
  borderWidth?: number;
  shadow?: boolean;
}

export interface HitBox {
  kind: 'sticker' | 'text' | 'music' | 'photo';
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  locked?: boolean;
}

export type ImageCache = Map<string, HTMLImageElement>;

const TINTED_STICKER_CACHE = new Map<string, HTMLCanvasElement>();

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, 'f').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function buildTintedStickerCanvas(
  img: HTMLImageElement,
  tintColor: string,
  tintAmount: number
): HTMLCanvasElement {
  const clampedAmt = Math.max(0, Math.min(1, tintAmount));
  const key = `${img.src}|${tintColor.toLowerCase()}|${clampedAmt.toFixed(2)}`;
  const cached = TINTED_STICKER_CACHE.get(key);
  if (cached) return cached;

  const maxSide = 960;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight, 1));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const buf = document.createElement('canvas');
  buf.width = w;
  buf.height = h;
  const bctx = buf.getContext('2d')!;
  bctx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = bctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const [tr, tg, tb] = parseHexRgb(tintColor);

    let minLum = 1;
    let maxLum = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 10) continue;
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
    }

    const lumRange = maxLum - minLum;
    const isFlatIcon = lumRange < 0.09 || maxLum < 0.25;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;

      const sr = data[i];
      const sg = data[i + 1];
      const sb = data[i + 2];

      let targetR: number;
      let targetG: number;
      let targetB: number;

      if (isFlatIcon) {
        targetR = tr;
        targetG = tg;
        targetB = tb;
      } else {
        const lum = (0.299 * sr + 0.587 * sg + 0.114 * sb) / 255;
        const t = Math.max(0, Math.min(1, (lum - minLum) / lumRange));
        // Preserve chrome depth & specular crests while tinting midtones vividly
        const shade = 0.28 + t * 0.92;
        const hi = t > 0.8 ? (t - 0.8) / 0.2 : 0;
        const specBoost = hi * 0.65;
        targetR = Math.min(255, tr * shade * (1 - specBoost) + 255 * specBoost);
        targetG = Math.min(255, tg * shade * (1 - specBoost) + 255 * specBoost);
        targetB = Math.min(255, tb * shade * (1 - specBoost) + 255 * specBoost);
      }

      data[i] = Math.round(sr + (targetR - sr) * clampedAmt);
      data[i + 1] = Math.round(sg + (targetG - sg) * clampedAmt);
      data[i + 2] = Math.round(sb + (targetB - sb) * clampedAmt);
    }

    bctx.putImageData(imgData, 0, 0);
  } catch {
    // Fallback if image data cannot be read
  }

  if (TINTED_STICKER_CACHE.size >= 48) {
    const firstKey = TINTED_STICKER_CACHE.keys().next().value;
    if (firstKey) TINTED_STICKER_CACHE.delete(firstKey);
  }
  TINTED_STICKER_CACHE.set(key, buf);
  return buf;
}

export function loadImageCached(src: string, cache: ImageCache): Promise<HTMLImageElement> {
  const existing = cache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      cache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function getLayoutGeometries(
  layout: GridLayoutId,
  canvasHeight = STORY_HEIGHT
): SlotGeometry[] {
  const pad = 48;
  const gap = 24;
  const sy = canvasHeight / STORY_HEIGHT;
  switch (layout) {
    case 'single':
      return [{ x: 0, y: 0, w: STORY_WIDTH, h: canvasHeight, rotation: 0 }];
    case 'digicam-frame':
      return [
        {
          x: 66,
          y: Math.round(230 * sy),
          w: STORY_WIDTH - 132,
          h: Math.round(1230 * sy),
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.28)',
          borderWidth: 3,
          shadow: true,
        },
      ];
    case 'split-v': {
      const colW = (STORY_WIDTH - pad * 2 - gap) / 2;
      return [
        {
          x: pad,
          y: Math.round(220 * sy),
          w: colW,
          h: Math.round(1260 * sy),
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.22)',
          borderWidth: 2,
        },
        {
          x: pad + colW + gap,
          y: Math.round(220 * sy),
          w: colW,
          h: Math.round(1260 * sy),
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.22)',
          borderWidth: 2,
        },
      ];
    }
    case 'split-h': {
      const rowH = (Math.round(1280 * sy) - gap) / 2;
      const topY = Math.round(210 * sy);
      return [
        {
          x: pad,
          y: topY,
          w: STORY_WIDTH - pad * 2,
          h: rowH,
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.22)',
          borderWidth: 2,
        },
        {
          x: pad,
          y: topY + rowH + gap,
          w: STORY_WIDTH - pad * 2,
          h: rowH,
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.22)',
          borderWidth: 2,
        },
      ];
    }
    case 'trio-plane': {
      const halfW = (STORY_WIDTH - pad * 2 - gap) / 2;
      const topY = Math.round(205 * sy);
      const topH = Math.round(720 * sy);
      return [
        {
          x: pad,
          y: topY,
          w: STORY_WIDTH - pad * 2,
          h: topH,
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.25)',
          borderWidth: 2,
        },
        {
          x: pad,
          y: topY + topH + gap,
          w: halfW,
          h: Math.round(510 * sy),
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.25)',
          borderWidth: 2,
        },
        {
          x: pad + halfW + gap,
          y: topY + topH + gap,
          w: halfW,
          h: Math.round(510 * sy),
          rotation: 0,
          borderColor: 'rgba(255,255,255,0.25)',
          borderWidth: 2,
        },
      ];
    }
    case 'grid-2x2': {
      const cellW = (STORY_WIDTH - pad * 2 - gap) / 2;
      const cellH = (Math.round(1220 * sy) - gap) / 2;
      const topY = Math.round(240 * sy);
      return [
        { x: pad, y: topY, w: cellW, h: cellH, rotation: 0, borderColor: 'rgba(255,255,255,0.25)', borderWidth: 2 },
        { x: pad + cellW + gap, y: topY, w: cellW, h: cellH, rotation: 0, borderColor: 'rgba(255,255,255,0.25)', borderWidth: 2 },
        { x: pad, y: topY + cellH + gap, w: cellW, h: cellH, rotation: 0, borderColor: 'rgba(255,255,255,0.25)', borderWidth: 2 },
        { x: pad + cellW + gap, y: topY + cellH + gap, w: cellW, h: cellH, rotation: 0, borderColor: 'rgba(255,255,255,0.25)', borderWidth: 2 },
      ];
    }
    case 'collage-tilt':
      return [
        {
          x: 74,
          y: Math.round(260 * sy),
          w: 620,
          h: Math.round(770 * sy),
          rotation: -3.2,
          borderColor: 'rgba(255,255,255,0.55)',
          borderWidth: 6,
          shadow: true,
        },
        {
          x: 410,
          y: Math.round(520 * sy),
          w: 590,
          h: Math.round(690 * sy),
          rotation: 4.1,
          borderColor: 'rgba(255,255,255,0.65)',
          borderWidth: 6,
          shadow: true,
        },
        {
          x: 150,
          y: Math.round(960 * sy),
          w: 540,
          h: Math.round(500 * sy),
          rotation: -1.8,
          borderColor: 'rgba(255,255,255,0.6)',
          borderWidth: 6,
          shadow: true,
        },
      ];
  }
}

function getFontFamily(style: TextFontStyle): string {
  switch (style) {
    case 'poster':
      return '"Bebas Neue", "Archivo", sans-serif';
    case 'pixel':
      return '"Silkscreen", "JetBrains Mono", monospace';
    case 'mono':
      return '"JetBrains Mono", monospace';
    case 'serif':
      return '"Cormorant Garamond", Georgia, serif';
    case 'grotesk':
    default:
      return '"Archivo", sans-serif';
  }
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function getCroppedSlotSize(boxW: number, boxH: number, ratio: CropRatioId): { w: number; h: number } {
  if (ratio === 'slot') return { w: boxW, h: boxH };
  const targetRatio =
    ratio === '1:1'
      ? 1
      : ratio === '4:5'
        ? 4 / 5
        : ratio === '3:4'
          ? 3 / 4
          : 16 / 9;

  const boxRatio = boxW / boxH;
  if (boxRatio > targetRatio) {
    return { w: boxH * targetRatio, h: boxH };
  }
  return { w: boxW, h: boxW / targetRatio };
}

/**
 * Renders and grades a single PhotoSlot inside its own tight buffer so grading & pixelation
 * only affect THAT specific photo slot and never bleed into other slots or the plane backdrop.
 */
export function buildSingleGradedSlotCanvas(
  img: HTMLImageElement,
  slot: PhotoSlot,
  slotW: number,
  slotH: number,
  renderScale: number
): HTMLCanvasElement {
  const bw = Math.max(24, Math.round(slotW * renderScale));
  const bh = Math.max(24, Math.round(slotH * renderScale));

  const buf = document.createElement('canvas');
  buf.width = bw;
  buf.height = bh;
  const ctx = buf.getContext('2d')!;

  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const coverScale = Math.max(bw / srcW, bh / srcH) * (slot.zoom || 1);
  const drawW = srcW * coverScale;
  const drawH = srcH * coverScale;
  const dx = bw / 2 - drawW / 2 + (slot.offsetX || 0) * bw;
  const dy = bh / 2 - drawH / 2 + (slot.offsetY || 0) * bh;
  ctx.drawImage(img, dx, dy, drawW, drawH);

  const g: PhotoGradeSettings = slot.grade;

  // 1. Per-photo pixelation pass
  const pxSize = Math.max(1, Math.round(g.pixelSize));
  if (pxSize > 1) {
    const pw = Math.max(10, Math.round(slotW / pxSize));
    const ph = Math.max(10, Math.round(slotH / pxSize));
    const tmp = document.createElement('canvas');
    tmp.width = pw;
    tmp.height = ph;
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(buf, 0, 0, pw, ph);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, bw, bh);
    ctx.drawImage(tmp, 0, 0, bw, bh);
    ctx.restore();
  }

  // 2. Per-photo metallic color grade & grain pass
  const needsPixelGrade =
    g.metallicContrast !== 0 ||
    g.chromeTint !== 0 ||
    g.shadowLift !== 0 ||
    g.saturation !== 0 ||
    g.grain > 0;

  if (needsPixelGrade) {
    const imgData = ctx.getImageData(0, 0, bw, bh);
    const data = imgData.data;

    const contrastFactor = 1 + g.metallicContrast / 75;
    const satFactor = 1 + g.saturation / 100;
    const lift = g.shadowLift * 1.1;
    const cool = g.chromeTint / 100;
    const grainAmt = g.grain * 1.15;

    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let gVal = data[i + 1];
      let b = data[i + 2];

      const lum = 0.299 * r + 0.587 * gVal + 0.114 * b;
      r = lum + (r - lum) * satFactor;
      gVal = lum + (gVal - lum) * satFactor;
      b = lum + (b - lum) * satFactor;

      r = (r - 128) * contrastFactor + 128;
      gVal = (gVal - 128) * contrastFactor + 128;
      b = (b - 128) * contrastFactor + 128;

      const shadowWeight = Math.max(0, 1 - lum / 170);
      r += lift * shadowWeight;
      gVal += lift * shadowWeight;
      b += lift * shadowWeight;

      const hiWeight = Math.min(1, Math.max(0.18, lum / 255));
      if (cool >= 0) {
        r -= cool * 18 * hiWeight;
        gVal += cool * 4 * hiWeight;
        b += cool * 26 * hiWeight;
      } else {
        r += -cool * 24 * hiWeight;
        gVal += -cool * 8 * hiWeight;
        b -= -cool * 22 * hiWeight;
      }

      if (grainAmt > 0) {
        seed = (seed * 1664525 + 1013904223) | 0;
        const noise = (((seed >>> 24) & 0xff) / 255 - 0.5) * grainAmt;
        r += noise;
        gVal += noise;
        b += noise;
      }

      data[i] = clampByte(r);
      data[i + 1] = clampByte(gVal);
      data[i + 2] = clampByte(b);
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // 3. Per-photo Halation / Flash Bloom
  if (g.halation > 0 && renderScale >= 0.4) {
    const bloomW = Math.max(24, Math.round(bw * 0.35));
    const bloomH = Math.max(24, Math.round(bh * 0.35));
    const bloom = document.createElement('canvas');
    bloom.width = bloomW;
    bloom.height = bloomH;
    const bctx = bloom.getContext('2d')!;
    bctx.filter = 'blur(9px) brightness(1.15)';
    bctx.drawImage(buf, 0, 0, bloomW, bloomH);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.42, g.halation / 100);
    ctx.drawImage(bloom, 0, 0, bw, bh);
    ctx.restore();
  }

  // 4. Per-photo CRT Scanlines
  if (g.scanlines) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    const step = Math.max(3, Math.round(6 * renderScale));
    const lineH = Math.max(1, Math.round(2 * renderScale));
    for (let y = 0; y < bh; y += step) {
      ctx.fillRect(0, y, bw, lineH);
    }
    ctx.restore();
  }

  // 5. Per-photo Vignette
  if (g.vignette > 0) {
    const grad = ctx.createRadialGradient(
      bw / 2,
      bh / 2,
      Math.min(bw, bh) * 0.28,
      bw / 2,
      bh / 2,
      Math.max(bw, bh) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.72, g.vignette / 85)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, bw, bh);
  }

  return buf;
}

export function buildGradedPlaneBuffer(
  layout: GridLayoutId,
  plane: PlaneSettings,
  photos: PhotoSlot[],
  cache: ImageCache,
  renderScale = 1,
  canvasHeight = STORY_HEIGHT
): { canvas: HTMLCanvasElement; photoBoxes: HitBox[] } {
  const W = Math.max(90, Math.round(STORY_WIDTH * renderScale));
  const H = Math.max(90, Math.round(canvasHeight * renderScale));

  const planeCanvas = document.createElement('canvas');
  planeCanvas.width = W;
  planeCanvas.height = H;
  const ctx = planeCanvas.getContext('2d')!;

  // Plane backdrop (solid color + optional custom uploaded backdrop card)
  ctx.fillStyle = plane.planeBgColor || '#121316';
  ctx.fillRect(0, 0, W, H);

  if (plane.planeBgImage) {
    const bgImg = cache.get(plane.planeBgImage);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const cover = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
      const bw = bgImg.naturalWidth * cover;
      const bh = bgImg.naturalHeight * cover;
      ctx.drawImage(bgImg, (W - bw) / 2, (H - bh) / 2, bw, bh);
    }
  }

  ctx.save();
  ctx.scale(renderScale, renderScale);

  // Subtle architectural grid lines on bare plane
  if (!plane.planeBgImage) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= STORY_WIDTH; gx += 72) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, canvasHeight);
      ctx.stroke();
    }
    for (let gy = 0; gy <= canvasHeight; gy += 72) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(STORY_WIDTH, gy);
      ctx.stroke();
    }
    ctx.restore();
  }

  const geometries = getLayoutGeometries(layout, canvasHeight);
  const photoBoxes: HitBox[] = [];

  geometries.forEach((geom, idx) => {
    const slot = photos[idx];
    if (slot && !slot.visible) return;

    const { w: croppedW, h: croppedH } = getCroppedSlotSize(
      geom.w,
      geom.h,
      slot?.cropRatio || 'slot'
    );

    ctx.save();
    const cx = geom.x + geom.w / 2;
    const cy = geom.y + geom.h / 2;
    const totalRot = ((geom.rotation || 0) + (slot ? slot.rotation : 0)) * (Math.PI / 180);

    ctx.translate(cx, cy);
    ctx.rotate(totalRot);
    if (slot && (slot.skewX !== 0 || slot.skewY !== 0)) {
      ctx.transform(1, slot.skewY, slot.skewX, 1, 0, 0);
    }

    if (geom.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
    }

    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(-croppedW / 2, -croppedH / 2, croppedW, croppedH);
    ctx.shadowColor = 'transparent';

    const img = slot && slot.src ? cache.get(slot.src) : undefined;
    if (img && img.complete && img.naturalWidth > 0 && slot) {
      const slotCanvas = buildSingleGradedSlotCanvas(img, slot, croppedW, croppedH, renderScale);
      ctx.drawImage(slotCanvas, -croppedW / 2, -croppedH / 2, croppedW, croppedH);
    } else {
      ctx.fillStyle = '#22242a';
      ctx.fillRect(-croppedW / 2, -croppedH / 2, croppedW, croppedH);
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`EMPTY SLOT 0${idx + 1}`, 0, 0);
    }

    if (geom.borderWidth && geom.borderColor) {
      ctx.strokeStyle = geom.borderColor;
      ctx.lineWidth = geom.borderWidth;
      ctx.strokeRect(-croppedW / 2, -croppedH / 2, croppedW, croppedH);
    }
    ctx.restore();

    photoBoxes.push({
      kind: 'photo',
      id: String(idx),
      x: cx - croppedW / 2,
      y: cy - croppedH / 2,
      w: croppedW,
      h: croppedH,
      locked: Boolean(slot?.locked),
    });
  });

  drawFrameOverlay(ctx, plane.frameOverlay || 'none', plane.planeBgColor, canvasHeight);
  ctx.restore();

  return { canvas: planeCanvas, photoBoxes };
}

function drawFrameOverlay(
  ctx: CanvasRenderingContext2D,
  overlay: FrameOverlayId,
  bgHex: string,
  canvasHeight = STORY_HEIGHT
) {
  if (overlay === 'none') return;
  const isLightBg = bgHex.toLowerCase().startsWith('#e') || bgHex.toLowerCase().startsWith('#f');
  const lineCol = isLightBg ? 'rgba(15,15,18,0.58)' : 'rgba(240,244,248,0.68)';

  ctx.save();
  if (overlay === 'viewfinder') {
    const m = 42;
    const arm = 54;
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 3;
    const corners = [
      [m, m, 1, 1],
      [STORY_WIDTH - m, m, -1, 1],
      [m, canvasHeight - m, 1, -1],
      [STORY_WIDTH - m, canvasHeight - m, -1, -1],
    ];
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * arm, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * arm);
      ctx.stroke();
    });
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(STORY_WIDTH / 2 - 18, canvasHeight / 2);
    ctx.lineTo(STORY_WIDTH / 2 + 18, canvasHeight / 2);
    ctx.moveTo(STORY_WIDTH / 2, canvasHeight / 2 - 18);
    ctx.lineTo(STORY_WIDTH / 2, canvasHeight / 2 + 18);
    ctx.stroke();
  } else if (overlay === 'silver-bezel') {
    const grad = ctx.createLinearGradient(0, 0, STORY_WIDTH, canvasHeight);
    grad.addColorStop(0, 'rgba(245,247,250,0.72)');
    grad.addColorStop(0.5, 'rgba(148,156,168,0.65)');
    grad.addColorStop(1, 'rgba(235,239,245,0.75)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, STORY_WIDTH - 48, canvasHeight - 48);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, STORY_WIDTH - 72, canvasHeight - 72);
    ctx.fillStyle = 'rgba(245,247,250,0.85)';
    [
      [48, 48],
      [STORY_WIDTH - 48, 48],
      [48, canvasHeight - 48],
      [STORY_WIDTH - 48, canvasHeight - 48],
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (overlay === 'film-border') {
    ctx.fillStyle = 'rgba(8,9,11,0.84)';
    ctx.fillRect(0, 0, 34, canvasHeight);
    ctx.fillRect(STORY_WIDTH - 34, 0, 34, canvasHeight);
    ctx.fillStyle = 'rgba(235,238,242,0.52)';
    for (let y = 32; y < canvasHeight - 30; y += 64) {
      ctx.fillRect(10, y, 14, 26);
      ctx.fillRect(STORY_WIDTH - 24, y, 14, 26);
    }
  }
  ctx.restore();
}

function drawMusicWidget(ctx: CanvasRenderingContext2D, cfg: MusicWidgetConfig): HitBox | null {
  if (!cfg.enabled) return null;
  const w = 680 * cfg.scale;
  const h = 198 * cfg.scale;
  const x = cfg.x - w / 2;
  const y = cfg.y - h / 2;

  ctx.save();
  ctx.translate(x, y);

  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, 'rgba(232,235,240,0.92)');
  bgGrad.addColorStop(0.5, 'rgba(182,190,202,0.9)');
  bgGrad.addColorStop(1, 'rgba(218,223,230,0.92)');

  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;

  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.shadowColor = 'transparent';

  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
  ctx.strokeStyle = '#18191c';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  const lcdX = 24 * cfg.scale;
  const lcdY = 22 * cfg.scale;
  const lcdW = w - 48 * cfg.scale;
  const lcdH = 106 * cfg.scale;
  ctx.fillStyle = '#111418';
  ctx.fillRect(lcdX, lcdY, lcdW, lcdH);

  const eqBars = [0.45, 0.85, 0.62, 0.95, 0.5, 0.78, 0.4, 0.9, 0.65];
  const barW = 7 * cfg.scale;
  const barGap = 4 * cfg.scale;
  eqBars.forEach((val, idx) => {
    const bh = val * 44 * cfg.scale;
    ctx.fillStyle = idx % 2 === 0 ? '#d9f99d' : '#a7f3d0';
    ctx.fillRect(
      lcdX + lcdW - (eqBars.length - idx) * (barW + barGap) - 12 * cfg.scale,
      lcdY + lcdH - 18 * cfg.scale - bh,
      barW,
      bh
    );
  });

  ctx.fillStyle = '#e5f9d6';
  ctx.font = `700 ${Math.round(25 * cfg.scale)}px "Silkscreen", "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(cfg.trackTitle.slice(0, 22), lcdX + 16 * cfg.scale, lcdY + 18 * cfg.scale);

  ctx.fillStyle = '#9ca3af';
  ctx.font = `500 ${Math.round(18 * cfg.scale)}px "JetBrains Mono", monospace`;
  ctx.fillText(cfg.artistName.slice(0, 28), lcdX + 16 * cfg.scale, lcdY + 56 * cfg.scale);

  const barY = lcdY + lcdH + 26 * cfg.scale;
  ctx.fillStyle = '#111418';
  ctx.font = `700 ${Math.round(17 * cfg.scale)}px "JetBrains Mono", monospace`;
  ctx.fillText(cfg.elapsed, lcdX, barY - 6 * cfg.scale);

  const trackBarX = lcdX + 76 * cfg.scale;
  const trackBarW = lcdW - 152 * cfg.scale;
  ctx.fillStyle = 'rgba(17,20,24,0.22)';
  ctx.fillRect(trackBarX, barY, trackBarW, 8 * cfg.scale);
  ctx.fillStyle = '#111418';
  ctx.fillRect(trackBarX, barY, trackBarW * Math.min(1, Math.max(0, cfg.progress)), 8 * cfg.scale);

  ctx.textAlign = 'right';
  ctx.fillText(cfg.duration, lcdX + lcdW, barY - 6 * cfg.scale);

  ctx.restore();
  return cfg.locked ? null : { kind: 'music', id: 'music-widget', x, y, w, h };
}

function drawTextLayer(ctx: CanvasRenderingContext2D, layer: TextLayer): HitBox | null {
  if (!layer.visible) return null;
  ctx.save();
  const fontFamily = getFontFamily(layer.fontStyle);
  const weight = layer.fontStyle === 'mono' ? '600' : '700';
  ctx.font = `${weight} ${layer.fontSize}px ${fontFamily}`;
  ctx.textAlign = layer.align;
  ctx.textBaseline = 'middle';

  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${layer.letterSpacing}px`;
  }

  const lines = (layer.text || ' ').split('\n');
  const lineH = layer.fontSize * 1.12;
  const maxLineW = Math.max(80, ...lines.map((ln) => ctx.measureText(ln || ' ').width + 24));
  const totalH = lineH * lines.length;

  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);

  if (layer.bgPill) {
    const padX = 24;
    const padY = 12;
    const pillX =
      layer.align === 'center'
        ? -maxLineW / 2 - padX / 2
        : layer.align === 'right'
          ? -maxLineW - padX
          : -padX / 2;
    ctx.fillStyle = 'rgba(10,10,12,0.74)';
    ctx.fillRect(pillX, -totalH / 2 - padY / 2, maxLineW + padX, totalH + padY);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pillX, -totalH / 2 - padY / 2, maxLineW + padX, totalH + padY);
  }

  if (layer.shadowGlow) {
    ctx.shadowColor = 'rgba(255,255,255,0.45)';
    ctx.shadowBlur = 22;
  }

  lines.forEach((lineText, lineIdx) => {
    const ly = -totalH / 2 + lineH / 2 + lineIdx * lineH;
    if (layer.chromeGradient) {
      const grad = ctx.createLinearGradient(0, ly - lineH / 2, 0, ly + lineH / 2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.42, '#cfd6df');
      grad.addColorStop(0.55, '#68717e');
      grad.addColorStop(0.75, '#f8fafc');
      grad.addColorStop(1, '#9ba4b2');
      ctx.fillStyle = grad;
      ctx.lineWidth = Math.max(2, layer.fontSize * 0.04);
      ctx.strokeStyle = 'rgba(10,10,12,0.85)';
      ctx.strokeText(lineText, 0, ly);
    } else {
      ctx.fillStyle = layer.color;
    }
    ctx.fillText(lineText, 0, ly);
  });

  ctx.restore();

  if (layer.locked) return null;
  const boxX =
    layer.align === 'center'
      ? layer.x - maxLineW / 2
      : layer.align === 'right'
        ? layer.x - maxLineW
        : layer.x;
  return {
    kind: 'text',
    id: layer.id,
    x: boxX - 12,
    y: layer.y - totalH / 2 - 12,
    w: maxLineW + 24,
    h: totalH + 24,
  };
}

export function renderFullStory(
  targetCanvas: HTMLCanvasElement,
  gradedPlane: HTMLCanvasElement,
  photoBoxes: HitBox[],
  stickers: StickerLayer[],
  texts: TextLayer[],
  musicWidget: MusicWidgetConfig,
  cache: ImageCache,
  selectedId: string | null,
  showSelectionOutline: boolean,
  renderScale = 1,
  canvasHeight = STORY_HEIGHT
): HitBox[] {
  const W = Math.max(90, Math.round(STORY_WIDTH * renderScale));
  const H = Math.max(90, Math.round(canvasHeight * renderScale));

  const ctx = targetCanvas.getContext('2d')!;
  targetCanvas.width = W;
  targetCanvas.height = H;

  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(gradedPlane, 0, 0, W, H);

  ctx.save();
  ctx.scale(renderScale, renderScale);

  const hitBoxes: HitBox[] = [...photoBoxes];

  for (const st of stickers) {
    if (!st.visible) continue;
    const img = cache.get(st.src);
    if (!img || !img.complete || img.naturalWidth === 0) continue;

    const aspect = img.naturalHeight / img.naturalWidth;
    const drawW = st.width;
    const drawH = st.width * aspect;

    ctx.save();
    ctx.globalAlpha = st.opacity;
    ctx.globalCompositeOperation = st.blendMode;
    ctx.translate(st.x, st.y);
    ctx.rotate((st.rotation * Math.PI) / 180);

    const drawSource: CanvasImageSource =
      st.tintColor && (st.tintAmount ?? 0.85) > 0
        ? buildTintedStickerCanvas(img, st.tintColor, st.tintAmount ?? 0.85)
        : img;

    if (st.pixelated) {
      const pw = Math.max(18, Math.round(drawW / 7));
      const ph = Math.max(18, Math.round(drawH / 7));
      const tmp = document.createElement('canvas');
      tmp.width = pw;
      tmp.height = ph;
      const tctx = tmp.getContext('2d')!;
      tctx.drawImage(drawSource, 0, 0, pw, ph);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();

    if (!st.locked) {
      hitBoxes.push({
        kind: 'sticker',
        id: st.id,
        x: st.x - drawW / 2,
        y: st.y - drawH / 2,
        w: drawW,
        h: drawH,
      });
    }
  }

  const musicBox = drawMusicWidget(ctx, musicWidget);
  if (musicBox) hitBoxes.push(musicBox);

  for (const txt of texts) {
    const tBox = drawTextLayer(ctx, txt);
    if (tBox) hitBoxes.push(tBox);
  }

  if (showSelectionOutline && selectedId) {
    const match = hitBoxes.find((b) => b.id === selectedId);
    if (match && !(match.kind === 'photo' && match.w >= STORY_WIDTH && match.h >= canvasHeight)) {
      ctx.save();
      ctx.strokeStyle = match.locked ? '#8E8E93' : '#E5251B';
      ctx.lineWidth = 3;
      ctx.setLineDash(match.locked ? [6, 10] : [12, 8]);
      ctx.strokeRect(match.x, match.y, match.w, match.h);
      ctx.restore();
    }
  }

  ctx.restore();
  return hitBoxes;
}

/**
 * Renders ONLY the single active photo fitted tightly to its own natural aspect ratio
 * (no letterbox wasted bars, no frame, no stickers, no text, no other slots)
 * for full-focus Solo Color Grading.
 */
export function renderSoloPhotoGradeCanvas(
  targetCanvas: HTMLCanvasElement,
  slot: PhotoSlot | undefined,
  cache: ImageCache,
  rawPreview = false
): void {
  const ctx = targetCanvas.getContext('2d')!;
  if (!slot || !slot.src) {
    targetCanvas.width = 540;
    targetCanvas.height = 720;
    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO PHOTO IN SLOT', targetCanvas.width / 2, targetCanvas.height / 2);
    return;
  }

  const img = cache.get(slot.src);
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const maxSide = 920;
  const fit = Math.min(maxSide / img.naturalWidth, maxSide / img.naturalHeight, 1);
  const w = Math.max(90, Math.round(img.naturalWidth * fit));
  const h = Math.max(90, Math.round(img.naturalHeight * fit));

  targetCanvas.width = w;
  targetCanvas.height = h;

  const soloSlot: PhotoSlot = {
    ...slot,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    skewX: 0,
    skewY: 0,
    grade: rawPreview
      ? {
          pixelSize: 1,
          metallicContrast: 0,
          chromeTint: 0,
          shadowLift: 0,
          saturation: 0,
          grain: 0,
          halation: 0,
          scanlines: false,
          vignette: 0,
        }
      : slot.grade,
  };

  const graded = buildSingleGradedSlotCanvas(img, soloSlot, w, h, 1);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(graded, 0, 0, w, h);
}
