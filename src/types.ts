export type CanvasRatioId = '9:16' | '4:5' | '1:1';

export type StudioAppMode = 'home' | 'story' | 'pfp' | 'ad';

export type GridLayoutId =
  | 'single'
  | 'split-v'
  | 'split-h'
  | 'grid-2x2'
  | 'trio-plane'
  | 'collage-tilt'
  | 'digicam-frame';

export type TemplateId =
  | 'template-frames-only'
  | 'template-ad-drop'
  | 'template-ad-sale'
  | 'template-ad-event'
  | 'template-ad-brand'
  | 'template-minimal-clean'
  | 'template-minimal-split'
  | 'template-scenery-sunset'
  | 'template-scenery-alpine'
  | 'template-scenery-coast'
  | 'template-denim-pink'
  | 'template-2026-spotify'
  | 'template-mirror'
  | 'template-chain'
  | 'template-crt'
  | 'template-stamp'
  | 'template-aura'
  | 'template-blank';

export type GradePresetId =
  | 'metallic-flash'
  | 'cool-lofi'
  | 'crt-pixel'
  | 'warm-2004'
  | 'high-chrome'
  | 'peach-film'
  | 'cyber-ice'
  | 'midnight-bw'
  | 'dreamy-halation'
  | 'vintage-amber'
  | 'web-pixel-99'
  | 'raw-clean';

export type GradeMode = 'preset' | 'manual';

export type BlendModeOption = 'source-over' | 'screen' | 'multiply' | 'overlay';

export type TextFontStyle = 'poster' | 'pixel' | 'mono' | 'serif' | 'grotesk';

export type FrameOverlayId = 'none' | 'viewfinder' | 'silver-bezel' | 'film-border';

export type CropRatioId = 'slot' | '1:1' | '4:5' | '3:4' | '16:9';

export interface PhotoGradeSettings {
  pixelSize: number; // 1 = sharp, 2..28 = pixelated blocks
  metallicContrast: number; // -40 .. +60
  chromeTint: number; // -50 (warm amber) .. +60 (cool silver/steel blue)
  shadowLift: number; // 0 .. 45 (milky 2000s shadow lift)
  saturation: number; // -60 .. +40
  grain: number; // 0 .. 40
  halation: number; // 0 .. 45
  scanlines: boolean;
  vignette: number; // 0 .. 60
}

export interface PlaneSettings {
  planeBgColor: string;
  planeBgImage: string | null;
  frameOverlay: FrameOverlayId;
}

export interface PhotoSlot {
  id: string;
  src: string;
  label: string;
  zoom: number; // 0.5 .. 3.0
  offsetX: number; // -0.75 .. 0.75
  offsetY: number; // -0.75 .. 0.75
  rotation: number; // -35 .. 35 deg
  skewX: number; // -0.35 .. 0.35
  skewY: number; // -0.35 .. 0.35
  cropRatio: CropRatioId;
  gradeMode?: GradeMode;
  gradePreset: GradePresetId;
  grade: PhotoGradeSettings;
  visible: boolean;
  locked: boolean;
}

export interface StickerLayer {
  id: string;
  assetId: string;
  name: string;
  src: string;
  x: number; // 0..1080 center
  y: number; // 0..1920 center
  width: number; // px in 1080x1920 space
  rotation: number; // deg
  opacity: number; // 0..1
  blendMode: BlendModeOption;
  pixelated: boolean;
  tintColor?: string;
  tintAmount?: number; // 0..1
  visible: boolean;
  locked: boolean;
}

export interface TextLayer {
  id: string;
  text: string;
  x: number; // 0..1080
  y: number; // 0..1920
  fontSize: number; // 24..180
  fontStyle: TextFontStyle;
  color: string;
  chromeGradient: boolean;
  letterSpacing: number; // -4..16
  rotation: number; // -35..35
  align: 'left' | 'center' | 'right';
  shadowGlow: boolean;
  bgPill: boolean;
  visible: boolean;
  locked: boolean;
}

export interface MusicWidgetConfig {
  enabled: boolean;
  trackTitle: string;
  artistName: string;
  elapsed: string;
  duration: string;
  progress: number; // 0..1
  x: number;
  y: number;
  scale: number;
  locked: boolean;
}

export type AssetCategoryId =
  | 'y2k'
  | 'light'
  | 'spotify'
  | 'denim'
  | 'badges'
  | 'minimal'
  | 'poster'
  | 'sample';

export interface BuiltinAsset {
  id: string;
  name: string;
  category: AssetCategoryId;
  src: string;
  defaultBlend: BlendModeOption;
  defaultWidth: number;
  defaultY?: number;
  description: string;
}

export interface StoryTemplate {
  id: TemplateId;
  mode?: 'story' | 'ad';
  defaultRatio?: CanvasRatioId;
  name: string;
  subtitle: string;
  layout: GridLayoutId;
  gradePreset: GradePresetId;
  photoGrade: PhotoGradeSettings;
  plane: PlaneSettings;
  stickers: StickerLayer[];
  texts: TextLayer[];
  musicWidget: MusicWidgetConfig;
  defaultSampleSrc: string;
}

export interface StoryProjectState {
  activeTemplate: TemplateId;
  canvasRatio: CanvasRatioId;
  layout: GridLayoutId;
  plane: PlaneSettings;
  photos: PhotoSlot[];
  stickers: StickerLayer[];
  texts: TextLayer[];
  musicWidget: MusicWidgetConfig;
}
