import { resolveAssetUrl } from './assetManifest';
import { BuiltinPfpAddon } from './pfpTypes';

// 21,348+ open-license illustrated add-ons across Google Noto, Microsoft Fluent Emoji,
// OpenMoji, Twemoji, Streamline Emojis, Firefox OS Emoji & Game Icons
export const PFP_ARCHIVE_PREFIXES =
  'fluent-emoji,noto,openmoji,twemoji,streamline-emojis,fxemoji,game-icons';

export const PFP_ARCHIVE_COUNT_LABEL = '21,300+ ILLUSTRATED ADD-ONS';

export const PFP_QUICK_TOPICS = [
  { id: 'cap', label: 'Caps & Snapbacks', query: 'cap' },
  { id: 'kitten', label: 'Cute Kittens', query: 'cat' },
  { id: 'animal', label: 'Cute Animals', query: 'bear' },
  { id: 'monkey', label: 'Funny Animals', query: 'monkey' },
  { id: 'tower', label: 'Aesthetic Towers', query: 'tower' },
  { id: 'star', label: 'Stars & Sparkles', query: 'star' },
  { id: 'crown', label: 'Crowns & Royals', query: 'crown' },
  { id: 'glasses', label: 'Glasses & Shades', query: 'sunglasses' },
  { id: 'ribbon', label: 'Bows & Hearts', query: 'ribbon' },
  { id: 'headphones', label: 'Headphones', query: 'headphone' },
  { id: 'hat', label: 'Beanies & Hats', query: 'hat' },
  { id: 'butterfly', label: 'Wings & Halos', query: 'wing' },
];

export const BUILTIN_PFP_ADDONS: BuiltinPfpAddon[] = [
  // Caps & Beanies (snaps onto Circle Head top)
  {
    id: 'pfp-cap-racing',
    name: 'Racing Cap 01',
    group: 'caps',
    src: resolveAssetUrl('assets/pfp/pfp-cap-racing.png'),
    defaultX: 540,
    defaultY: 252,
    defaultWidth: 380,
  },
  {
    id: 'pfp-cap-black',
    name: 'Star Black Cap',
    group: 'caps',
    src: resolveAssetUrl('assets/pfp/pfp-cap-black.png'),
    defaultX: 540,
    defaultY: 252,
    defaultWidth: 380,
  },
  {
    id: 'pfp-cap-pink',
    name: 'Pink Star Cap',
    group: 'caps',
    src: resolveAssetUrl('assets/pfp/pfp-cap-pink.png'),
    defaultX: 540,
    defaultY: 252,
    defaultWidth: 380,
  },
  {
    id: 'pfp-cap-beanie',
    name: 'Ribbed Beanie',
    group: 'caps',
    src: resolveAssetUrl('assets/pfp/pfp-cap-beanie.png'),
    defaultX: 540,
    defaultY: 240,
    defaultWidth: 350,
  },

  // Cute Kittens & Animals
  {
    id: 'pfp-kitten-blush',
    name: 'Blush Kitten',
    group: 'animals',
    src: resolveAssetUrl('assets/pfp/pfp-kitten-blush.png'),
    defaultX: 540,
    defaultY: 500,
    defaultWidth: 370,
  },

  // Ears & Hair Accents
  {
    id: 'pfp-ears-cat',
    name: 'Cat Ears',
    group: 'ears',
    src: resolveAssetUrl('assets/pfp/pfp-ears-cat.png'),
    defaultX: 540,
    defaultY: 230,
    defaultWidth: 390,
  },
  {
    id: 'pfp-bow-pink',
    name: 'Pink Satin Bow',
    group: 'ears',
    src: resolveAssetUrl('assets/stickers/pink-satin-bow.png'),
    defaultX: 650,
    defaultY: 265,
    defaultWidth: 210,
  },

  // Glasses & Headphones
  {
    id: 'pfp-shades-pixel',
    name: 'Pixel Shades',
    group: 'eyewear',
    src: resolveAssetUrl('assets/pfp/pfp-shades-pixel.png'),
    defaultX: 540,
    defaultY: 385,
    defaultWidth: 280,
  },
  {
    id: 'pfp-headphones',
    name: 'Chrome Headphones',
    group: 'eyewear',
    src: resolveAssetUrl('assets/stickers/chrome-headphones.png'),
    defaultX: 540,
    defaultY: 330,
    defaultWidth: 420,
  },

  // Halos & Stars
  {
    id: 'pfp-halo-ring',
    name: 'Chrome Halo',
    group: 'halos',
    src: resolveAssetUrl('assets/pfp/pfp-halo-ring.png'),
    defaultX: 540,
    defaultY: 170,
    defaultWidth: 340,
  },
  {
    id: 'pfp-star-chrome',
    name: 'Y2K Chrome Star',
    group: 'stars',
    src: resolveAssetUrl('assets/stickers/chrome-star.png'),
    defaultX: 775,
    defaultY: 255,
    defaultWidth: 165,
  },
  {
    id: 'pfp-pink-sparkle',
    name: 'Pink Sparkle Trio',
    group: 'stars',
    src: resolveAssetUrl('assets/stickers/pink-sparkle-cluster.png'),
    defaultX: 285,
    defaultY: 270,
    defaultWidth: 185,
  },
  {
    id: 'pfp-2026-chrome',
    name: '2026 Chrome Badge',
    group: 'stars',
    src: resolveAssetUrl('assets/stickers/sticker-2026-chrome.png'),
    defaultX: 540,
    defaultY: 880,
    defaultWidth: 290,
  },

  // Towers & Backdrops
  {
    id: 'pfp-tower-lattice',
    name: 'Night Radio Tower',
    group: 'towers',
    src: resolveAssetUrl('assets/pfp/pfp-tower-lattice.png'),
    defaultX: 810,
    defaultY: 560,
    defaultWidth: 280,
  },
];

export function inferSnapPlacement(name: string): { x: number; y: number; width: number } {
  const n = name.toLowerCase();
  if (/(cap|hat|beanie|crown|helmet|beret)/.test(n)) {
    return { x: 540, y: 245, width: 320 };
  }
  if (/(glass|shades|monocle|goggle|eye)/.test(n)) {
    return { x: 540, y: 385, width: 250 };
  }
  if (/(headphone|earphone|halo|bow|ribbon|antenna|horn)/.test(n)) {
    return { x: 540, y: 220, width: 320 };
  }
  if (/(tower|castle|pagoda|eiffel|tokyo|building|city)/.test(n)) {
    return { x: 800, y: 560, width: 300 };
  }
  if (/(star|sparkle|moon|sun|flash)/.test(n)) {
    return { x: 760, y: 260, width: 170 };
  }
  return { x: 540, y: 480, width: 300 };
}

export interface ResolvedArchiveAddon {
  id: string;
  label: string;
  dataUrl: string;
}

const ICON_DATA_URL_CACHE = new Map<string, string>();

const SEARCH_SYNONYMS: Record<string, string> = {
  kitten: 'cat',
  kittens: 'cat',
  kitty: 'cat',
  neko: 'cat',
  puppy: 'dog',
  puppies: 'dog',
  pup: 'dog',
  bunny: 'rabbit',
  shades: 'sunglasses',
  adidas: 'cap',
  snapback: 'cap',
  baseball: 'cap',
};

function normalizeArchiveSearchTerm(raw: string): string {
  const clean = raw.trim().toLowerCase();
  return SEARCH_SYNONYMS[clean] || clean;
}

interface IconifyBatchJson {
  width?: number;
  height?: number;
  left?: number;
  top?: number;
  icons?: Record<string, { body: string; width?: number; height?: number; left?: number; top?: number }>;
  aliases?: Record<string, { parent: string }>;
}

function buildSvgDataUrlFromBatch(
  batch: IconifyBatchJson,
  prefix: string,
  name: string
): string | null {
  const direct = batch.icons?.[name];
  const aliasParent = batch.aliases?.[name]?.parent;
  const iconData = direct || (aliasParent ? batch.icons?.[aliasParent] : undefined);
  if (!iconData || !iconData.body) return null;

  const w = iconData.width ?? batch.width ?? 64;
  const h = iconData.height ?? batch.height ?? 64;
  const l = iconData.left ?? batch.left ?? 0;
  const t = iconData.top ?? batch.top ?? 0;
  const body = iconData.body.replace(/currentColor/gi, '#FFFFFF');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${l} ${t} ${w} ${h}">${body}</svg>`;
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  ICON_DATA_URL_CACHE.set(`${prefix}:${name}`, dataUrl);
  return dataUrl;
}

export async function searchIllustratedPfpAddons(query: string, limit = 36): Promise<string[]> {
  const clean = normalizeArchiveSearchTerm(query);
  if (!clean) return [];
  const url = `https://api.iconify.design/search?query=${encodeURIComponent(clean)}&prefixes=${encodeURIComponent(
    PFP_ARCHIVE_PREFIXES
  )}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { icons?: string[] };
  return Array.isArray(data.icons) ? data.icons : [];
}

export async function searchArchiveAddonsBatch(
  query: string,
  limit = 36
): Promise<ResolvedArchiveAddon[]> {
  const ids = await searchIllustratedPfpAddons(query, limit);
  if (ids.length === 0) return [];

  const grouped = new Map<string, string[]>();
  for (const id of ids) {
    if (ICON_DATA_URL_CACHE.has(id)) continue;
    const [prefix, name] = id.split(':');
    if (!prefix || !name) continue;
    const arr = grouped.get(prefix) || [];
    arr.push(name);
    grouped.set(prefix, arr);
  }

  await Promise.allSettled(
    Array.from(grouped.entries()).map(async ([prefix, names]) => {
      const jsonUrl = `https://api.iconify.design/${encodeURIComponent(
        prefix
      )}.json?icons=${encodeURIComponent(names.join(','))}`;
      const res = await fetch(jsonUrl);
      if (!res.ok) return;
      const batch = (await res.json()) as IconifyBatchJson;
      for (const n of names) {
        buildSvgDataUrlFromBatch(batch, prefix, n);
      }
    })
  );

  const out: ResolvedArchiveAddon[] = [];
  for (const id of ids) {
    const cached = ICON_DATA_URL_CACHE.get(id);
    if (!cached) continue;
    const name = id.split(':')[1] || id;
    out.push({
      id,
      label: name.replace(/[-_]+/g, ' '),
      dataUrl: cached,
    });
  }
  return out;
}

export async function fetchIllustratedAddonDataUrl(iconId: string): Promise<string> {
  const existing = ICON_DATA_URL_CACHE.get(iconId);
  if (existing) return existing;

  const [prefix, name] = iconId.split(':');
  if (!prefix || !name) throw new Error('Invalid icon id');
  const jsonUrl = `https://api.iconify.design/${encodeURIComponent(
    prefix
  )}.json?icons=${encodeURIComponent(name)}`;
  const res = await fetch(jsonUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const batch = (await res.json()) as IconifyBatchJson;
  const built = buildSvgDataUrlFromBatch(batch, prefix, name);
  if (!built) throw new Error('Missing icon SVG payload');
  return built;
}
