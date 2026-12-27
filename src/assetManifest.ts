import { BuiltinAsset } from './types';

const DEFAULT_CDN_BASE = 'https://cdn.jsdelivr.net/gh/Ridamsanghvi/storyplane-assets@main';

const envBase = import.meta.env?.VITE_ASSET_CDN_BASE;

export const ASSET_CDN_BASE = (envBase?.trim() || DEFAULT_CDN_BASE).replace(/\/+$/, '');
export const ASSET_MANIFEST_URL = `${ASSET_CDN_BASE}/manifest.json`;

export interface CardAsset {
  id: string;
  name: string;
  src: string;
}

export interface SamplePhotoAsset {
  id: string;
  label: string;
  src: string;
}

export interface ResolvedAssetCatalog {
  cards: CardAsset[];
  samples: SamplePhotoAsset[];
  assets: BuiltinAsset[];
  version?: string;
}

export function resolveAssetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return pathOrUrl;
  if (
    pathOrUrl.startsWith('http://') ||
    pathOrUrl.startsWith('https://') ||
    pathOrUrl.startsWith('blob:') ||
    pathOrUrl.startsWith('data:')
  ) {
    return pathOrUrl;
  }
  const clean = pathOrUrl.replace(/^\.?\/+/, '');
  return `${ASSET_CDN_BASE}/${clean}`;
}

export function isUserUploadedUrl(src: string): boolean {
  return Boolean(src && (src.startsWith('blob:') || src.startsWith('data:')));
}

interface RawManifestItem {
  id: string;
  name?: string;
  label?: string;
  category?: BuiltinAsset['category'];
  path?: string;
  src?: string;
  defaultBlend?: BuiltinAsset['defaultBlend'];
  defaultWidth?: number;
  defaultY?: number;
  description?: string;
}

interface RawManifestJson {
  version?: string;
  cards?: RawManifestItem[];
  samples?: RawManifestItem[];
  assets?: RawManifestItem[];
}

export async function fetchRemoteAssetCatalog(
  fallback: ResolvedAssetCatalog
): Promise<ResolvedAssetCatalog | null> {
  try {
    const res = await fetch(ASSET_MANIFEST_URL, { cache: 'default' });
    if (!res.ok) return null;
    const raw = (await res.json()) as RawManifestJson;

    const remoteCards: CardAsset[] = (raw.cards || [])
      .filter((c) => c.id && (c.path || c.src))
      .map((c) => ({
        id: c.id,
        name: c.name || c.id,
        src: resolveAssetUrl(c.path || c.src || ''),
      }));

    const remoteSamples: SamplePhotoAsset[] = (raw.samples || [])
      .filter((s) => s.id && (s.path || s.src))
      .map((s) => ({
        id: s.id,
        label: s.label || s.name || s.id,
        src: resolveAssetUrl(s.path || s.src || ''),
      }));

    const remoteAssets: BuiltinAsset[] = (raw.assets || [])
      .filter((a) => a.id && (a.path || a.src))
      .map((a) => ({
        id: a.id,
        name: a.name || a.id,
        category: a.category || 'y2k',
        src: resolveAssetUrl(a.path || a.src || ''),
        defaultBlend: a.defaultBlend || 'source-over',
        defaultWidth: a.defaultWidth || 300,
        ...(a.defaultY !== undefined ? { defaultY: a.defaultY } : {}),
        description: a.description || '',
      }));

    return {
      version: raw.version,
      cards: remoteCards.length ? remoteCards : fallback.cards,
      samples: remoteSamples.length ? remoteSamples : fallback.samples,
      assets: remoteAssets.length ? remoteAssets : fallback.assets,
    };
  } catch {
    return null;
  }
}

export async function downloadAssetUrl(url: string, filename: string): Promise<void> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
