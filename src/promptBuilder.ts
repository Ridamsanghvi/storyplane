import { getCanvasDimensions, GRID_LAYOUTS } from './presets';
import { getTemplateById, GRADE_PRESETS } from './templates';
import { StoryProjectState } from './types';

export function buildGeminiNanoBananaPrompt(
  state: StoryProjectState,
  customRequest: string,
  mode: 'full' | 'compact'
): string {
  const tpl = getTemplateById(state.activeTemplate);
  const layout = GRID_LAYOUTS.find((g) => g.id === state.layout);
  const ratio = state.canvasRatio || '9:16';
  const dims = getCanvasDimensions(ratio);
  const formatKind = tpl.mode === 'ad'
    ? `promotional ${ratio === '9:16' ? 'Instagram Ad Story' : 'Instagram Ad Post'}`
    : ratio === '9:16'
      ? 'vertical Instagram Story'
      : 'Instagram Post';

  const stickerNames = state.stickers.filter((s) => s.visible).map((s) => s.name);
  const textLines = state.texts.filter((t) => t.visible).map((t) => `"${t.text}" (${t.fontStyle})`);
  const primaryPhoto = state.photos[0];
  const primaryGrade = primaryPhoto?.grade;
  const gradePreset = primaryPhoto ? GRADE_PRESETS[primaryPhoto.gradePreset] : GRADE_PRESETS['raw-clean'];

  const gradeDescriptors: string[] = [];
  if (primaryGrade) {
    if (primaryGrade.pixelSize >= 4) {
      gradeDescriptors.push(`visible ${primaryGrade.pixelSize}px retro pixelation texture`);
    }
    if (primaryGrade.chromeTint >= 15) {
      gradeDescriptors.push('cool early-2000s silver metallic highlight tint');
    } else if (primaryGrade.chromeTint <= -5) {
      gradeDescriptors.push('warm vintage flash point-and-shoot tint');
    }
    if (primaryGrade.shadowLift >= 12) {
      gradeDescriptors.push('lifted milky analog blacks');
    }
    if (primaryGrade.metallicContrast >= 15) {
      gradeDescriptors.push('punchy metallic flash contrast');
    }
    if (primaryGrade.grain >= 10) {
      gradeDescriptors.push('subtle early-2000s CCD digital camera noise');
    }
    if (primaryGrade.scanlines) {
      gradeDescriptors.push('CRT scanlines');
    }
  }

  const extra = customRequest.trim();

  if (mode === 'compact') {
    const parts = [
      `Create a ${ratio} ${formatKind} (${dims.width}x${dims.height}) rearranging the attached photo(s) onto a ${layout?.name ?? state.layout} plane`,
      `inspired by ${tpl.name} with ${gradePreset.name} grading`,
      gradeDescriptors.length ? `(${gradeDescriptors.join(', ')})` : '',
      stickerNames.length ? `featuring ${stickerNames.join(', ')}` : '',
      state.musicWidget.enabled
        ? `and a brushed-silver lo-fi audio card showing "${state.musicWidget.trackTitle}"`
        : '',
      textLines.length ? `and typography reading ${textLines.join(' + ')}` : '',
      extra ? `. Custom edit: ${extra}` : '.',
      'Keep the original subjects recognizable; no plastic AI airbrushing.',
    ];
    return parts.filter(Boolean).join(' ');
  }

  const lines: string[] = [
    `ROLE / TASK: Edit and composite the attached user photo(s) into a ${ratio} (${dims.width}x${dims.height}) ${formatKind} poster without altering the core people or inventing unrelated faces.`,
    '',
    `LAYOUT & PLANE: "${layout?.name ?? state.layout}" plane (${state.photos.length} photo slot${state.photos.length > 1 ? 's' : ''}, plane backdrop ${state.plane.planeBgColor}, frame overlay ${state.plane.frameOverlay}).`,
    `COLOR GRADE (${gradePreset.name}): ${gradeDescriptors.length ? gradeDescriptors.join(', ') : 'clean early-2000s metallic editorial grade'}.`,
  ];

  if (stickerNames.length > 0) {
    lines.push(`OVERLAY ASSETS: Composite ${stickerNames.join(', ')} cleanly onto the plane.`);
  }
  if (state.musicWidget.enabled) {
    lines.push(
      `AUDIO CARD: Include a minimal brushed-metal 2000s mini-disc player card reading "${state.musicWidget.trackTitle}" by "${state.musicWidget.artistName}".`
    );
  }
  if (textLines.length > 0) {
    lines.push(`TYPOGRAPHY: Render crisp metallic/pixel Story text: ${textLines.join(' | ')}.`);
  }
  if (extra) {
    lines.push(`CUSTOM USER ADDITION: ${extra}`);
  }

  lines.push(
    '',
    'CONSTRAINTS: Preserve authentic 2000s lo-fi digicam realism, sharp edges on pixel/chrome graphics, clean composition with safe top/bottom Story margins, no watermarks.'
  );

  return lines.join('\n');
}
