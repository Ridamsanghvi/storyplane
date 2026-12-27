export type PfpShapeVariant =
  | 'classic-avatar'
  | 'photo-behind-avatar'
  | 'double-arch'
  | 'photo-circle';

export type PfpAddonGroup =
  | 'caps'
  | 'animals'
  | 'ears'
  | 'eyewear'
  | 'halos'
  | 'towers'
  | 'stars'
  | 'search';

export interface PfpAddonLayer {
  id: string;
  addonId: string;
  name: string;
  src: string;
  x: number; // 0..1080
  y: number; // 0..1080
  width: number;
  rotation: number;
  opacity: number;
  flipX: boolean;
  tintColor?: string;
  tintAmount?: number;
  visible: boolean;
  locked: boolean;
}

export interface PfpProjectState {
  variant: PfpShapeVariant;
  bgColor: string;
  archColor: string;
  silhouetteColor: string;
  ringColor: string;
  ringWidth: number;
  headScale: number; // 0.72 .. 1.35
  bgPhotoSrc: string | null;
  bgPhotoZoom: number;
  bgPhotoOffsetX: number;
  bgPhotoOffsetY: number;
  circleCutoutExport: boolean;
  addons: PfpAddonLayer[];
}

export interface BuiltinPfpAddon {
  id: string;
  name: string;
  group: Exclude<PfpAddonGroup, 'search'>;
  src: string;
  defaultX: number;
  defaultY: number;
  defaultWidth: number;
}
