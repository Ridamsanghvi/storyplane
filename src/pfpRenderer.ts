import { buildTintedStickerCanvas, ImageCache } from './canvasRenderer';
import { PfpAddonLayer, PfpProjectState } from './pfpTypes';

export const PFP_SIZE = 1080;

export interface PfpHitBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  locked: boolean;
}

function drawCircleSilhouette(
  ctx: CanvasRenderingContext2D,
  headScale: number,
  color: string
) {
  ctx.fillStyle = color;
  // Circle Head
  const headR = 148 * headScale;
  const headY = 416;
  ctx.beginPath();
  ctx.arc(540, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  // Semicircle Shoulders (sits directly inside lower arc of PFP circle)
  const shoulderR = 335 * headScale;
  const shoulderCenterY = 935;
  ctx.beginPath();
  ctx.arc(540, shoulderCenterY, shoulderR, Math.PI * 0.92, Math.PI * 2.08);
  ctx.closePath();
  ctx.fill();
}

export function renderPfpCanvas(
  targetCanvas: HTMLCanvasElement,
  state: PfpProjectState,
  cache: ImageCache,
  selectedId: string | null,
  showSelectionOutline: boolean,
  renderScale = 1,
  transparentCutout = false
): PfpHitBox[] {
  const S = Math.max(120, Math.round(PFP_SIZE * renderScale));
  targetCanvas.width = S;
  targetCanvas.height = S;

  const ctx = targetCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, S, S);

  if (!transparentCutout) {
    ctx.fillStyle = '#0c0c0f';
    ctx.fillRect(0, 0, S, S);
  }

  ctx.save();
  ctx.scale(renderScale, renderScale);

  const cx = 540;
  const cy = 540;
  const outerR = 492;

  // Clip avatar interior inside clean circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.clip();

  // 1. Circle Interior Backdrop Color
  ctx.fillStyle = state.bgColor || '#4E677A';
  ctx.fillRect(0, 0, PFP_SIZE, PFP_SIZE);

  // 2. Variant Layers inside circle
  if (state.variant === 'double-arch') {
    // Upper contrasting semicircle sky vs bottom semicircle arch
    ctx.fillStyle = state.archColor || '#263442';
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  }

  if (
    (state.variant === 'photo-circle' || state.variant === 'photo-behind-avatar') &&
    state.bgPhotoSrc
  ) {
    const bgImg = cache.get(state.bgPhotoSrc);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const boxS = outerR * 2;
      const cover = Math.max(boxS / bgImg.naturalWidth, boxS / bgImg.naturalHeight) * (state.bgPhotoZoom || 1);
      const dw = bgImg.naturalWidth * cover;
      const dh = bgImg.naturalHeight * cover;
      const dx = cx - dw / 2 + (state.bgPhotoOffsetX || 0) * boxS;
      const dy = cy - dh / 2 + (state.bgPhotoOffsetY || 0) * boxS;
      ctx.drawImage(bgImg, dx, dy, dw, dh);
    }
  }

  // Subtle ambient radial sheen on plain classic / arch modes
  if (state.variant === 'classic-avatar' || state.variant === 'double-arch') {
    const sheen = ctx.createRadialGradient(380, 310, 40, cx, cy, outerR);
    sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, PFP_SIZE, PFP_SIZE);
  }

  // 3. Classic Circle Head + Semicircle Shoulders (Among Us dress-up base)
  if (state.variant !== 'photo-circle') {
    drawCircleSilhouette(ctx, state.headScale || 1, state.silhouetteColor || '#E5E7EB');
  }

  ctx.restore(); // end inner circle clip

  // 4. Outer Circular Border Ring
  if (state.ringWidth > 0) {
    ctx.save();
    ctx.strokeStyle = state.ringColor || '#FFFFFF';
    ctx.lineWidth = state.ringWidth;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - state.ringWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Layered Add-Ons (Caps, Ears, Glasses, Halos, Kittens, Towers, Stars)
  const hitBoxes: PfpHitBox[] = [];

  for (const addon of state.addons) {
    if (!addon.visible) continue;
    const img = cache.get(addon.src);
    if (!img || !img.complete || img.naturalWidth === 0) continue;

    const aspect = img.naturalHeight / img.naturalWidth;
    const drawW = addon.width;
    const drawH = addon.width * aspect;

    ctx.save();
    ctx.globalAlpha = addon.opacity;
    ctx.translate(addon.x, addon.y);
    ctx.rotate((addon.rotation * Math.PI) / 180);
    if (addon.flipX) ctx.scale(-1, 1);

    const drawSource: CanvasImageSource =
      addon.tintColor && (addon.tintAmount ?? 0.88) > 0
        ? buildTintedStickerCanvas(img, addon.tintColor, addon.tintAmount ?? 0.88)
        : img;

    ctx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    hitBoxes.push({
      id: addon.id,
      x: addon.x - drawW / 2,
      y: addon.y - drawH / 2,
      w: drawW,
      h: drawH,
      locked: addon.locked,
    });
  }

  if (showSelectionOutline && selectedId) {
    const match = hitBoxes.find((b) => b.id === selectedId);
    if (match) {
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

export function createAddonFromTemplate(
  addonId: string,
  name: string,
  src: string,
  x: number,
  y: number,
  width: number
): PfpAddonLayer {
  return {
    id: `pfp-addon-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    addonId,
    name,
    src,
    x,
    y,
    width,
    rotation: 0,
    opacity: 1,
    flipX: false,
    visible: true,
    locked: false,
  };
}
