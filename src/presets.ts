import { BuiltinAsset, GridLayoutId } from './types';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export const BUILTIN_ASSETS: BuiltinAsset[] = [
  {
    id: 'disco-ball',
    name: 'Mirror Disco Ball',
    category: 'sticker',
    src: './assets/stickers/disco-ball.png',
    defaultBlend: 'source-over',
    defaultWidth: 340,
    description: '2000s mirrored club disco ball',
  },
  {
    id: 'spotlight-top',
    name: 'Bouncer Top Lights',
    category: 'light',
    src: './assets/stickers/spotlight-top.png',
    defaultBlend: 'screen',
    defaultWidth: 1080,
    description: 'Overhead bouncer spotlight cones',
  },
  {
    id: 'chrome-chain',
    name: 'Lo-Fi Chrome Chain',
    category: 'sticker',
    src: './assets/stickers/chrome-chain.png',
    defaultBlend: 'source-over',
    defaultWidth: 960,
    description: 'Heavy 2000s silver metallic chain',
  },
  {
    id: 'chrome-star',
    name: 'Y2K Chrome Star',
    category: 'sticker',
    src: './assets/stickers/chrome-star.png',
    defaultBlend: 'source-over',
    defaultWidth: 210,
    description: 'Liquid-metal 4-point cyber star',
  },
  {
    id: 'lofi-player',
    name: 'Lo-Fi Audio Deck',
    category: 'sticker',
    src: './assets/stickers/lofi-player.png',
    defaultBlend: 'source-over',
    defaultWidth: 560,
    description: 'Retro brushed-metal audio player',
  },
  {
    id: 'chrome-cd',
    name: 'Holographic CD-R',
    category: 'sticker',
    src: './assets/stickers/chrome-cd.png',
    defaultBlend: 'source-over',
    defaultWidth: 340,
    description: '2000s iridescent blank optical disc',
  },
  {
    id: 'chrome-headphones',
    name: 'Chrome Headphones',
    category: 'sticker',
    src: './assets/stickers/chrome-headphones.png',
    defaultBlend: 'source-over',
    defaultWidth: 360,
    description: 'Liquid-metal wired studio headphones',
  },
  {
    id: 'anime-poster-1',
    name: 'Rain Train Poster',
    category: 'poster',
    src: './assets/posters/anime-poster-1.jpg',
    defaultBlend: 'source-over',
    defaultWidth: 420,
    description: 'Retro 2000s lo-fi commuter anime print',
  },
  {
    id: 'anime-poster-2',
    name: 'Cyber Wing Poster',
    category: 'poster',
    src: './assets/posters/anime-poster-2.jpg',
    defaultBlend: 'source-over',
    defaultWidth: 420,
    description: 'Y2K silver cyber-angel CRT poster',
  },
  {
    id: 'anime-poster-3',
    name: 'Vending Alley Poster',
    category: 'poster',
    src: './assets/posters/anime-poster-3.jpg',
    defaultBlend: 'source-over',
    defaultWidth: 420,
    description: 'Midnight vending machines anime print',
  },
];

export const SAMPLE_PHOTOS = [
  {
    id: 'sample-party',
    label: 'Flash Room',
    src: './assets/samples/sample-party.jpg',
  },
  {
    id: 'sample-street',
    label: 'Wet Street',
    src: './assets/samples/sample-street.jpg',
  },
  {
    id: 'sample-poster',
    label: 'Anime Train',
    src: './assets/posters/anime-poster-1.jpg',
  },
  {
    id: 'sample-cyber',
    label: 'Cyber CRT',
    src: './assets/posters/anime-poster-2.jpg',
  },
  {
    id: 'sample-vending',
    label: 'Alley Night',
    src: './assets/posters/anime-poster-3.jpg',
  },
];

export const GRID_LAYOUTS: { id: GridLayoutId; name: string; slots: number; hint: string }[] = [
  { id: 'single', name: 'Full Plane', slots: 1, hint: 'Edge-to-edge 9:16 photo' },
  { id: 'digicam-frame', name: 'Matte Frame', slots: 1, hint: 'Inset border + breathing room' },
  { id: 'split-v', name: 'Split Vertical', slots: 2, hint: 'Left / right two-plane cut' },
  { id: 'split-h', name: 'Split Stack', slots: 2, hint: 'Top / bottom stacked frames' },
  { id: 'trio-plane', name: 'Trio Plane', slots: 3, hint: 'Hero tile + two bottom frames' },
  { id: 'grid-2x2', name: '2x2 Contact Sheet', slots: 4, hint: 'Four-panel editorial grid' },
  { id: 'collage-tilt', name: 'Tilted Scrapbook', slots: 3, hint: 'Angled layered prints on plane' },
];

export const LIVE_TEXT_BANKS: Record<
  'party' | 'lofi' | 'digicam' | 'street',
  { headline: string; sub: string; track?: string; artist?: string }[]
> = {
  party: [
    { headline: '2026 PARTY', sub: 'DOOR // 23:45 — FLASH ON // NO SLEEP' },
    { headline: 'AFTERHOURS // 26', sub: 'MIRROR BALL · STROBE · BASEMENT B' },
    { headline: 'LAST ENTRY 02:00', sub: 'SILVER DRESS CODE · LIST ONLY' },
    { headline: 'CLUB METALLIC', sub: 'BOUNCER LIGHTS ON · VOLUME 100%' },
    { headline: 'NYE WARMUP 2026', sub: 'ANALOG FLASH · ROOFTOP LEVEL 04' },
  ],
  lofi: [
    {
      headline: 'LATE NIGHT ROTATION',
      sub: 'PLAYING FROM MINI-DISC // LOOP ON',
      track: 'SILVER STATIC 04',
      artist: 'NIGHTBUS // 88 BPM',
    },
    {
      headline: 'SIDE A // 02:14 AM',
      sub: 'RAIN ON CONCRETE · HEADPHONES ONLY',
      track: 'SUBWAY WINDOW',
      artist: 'CHROME TAPES',
    },
    {
      headline: 'ZERO SIGNAL',
      sub: 'AIRPLANE MODE · LO-FI ARCHIVE',
      track: 'MIDNIGHT PIXEL',
      artist: 'FM 2003',
    },
    {
      headline: 'TRACK 07 // REPEAT',
      sub: 'ANALOG DELAY · STEREO WIDE',
      track: 'MERCURY DRIFT',
      artist: 'CASSETTE CLUB',
    },
  ],
  digicam: [
    { headline: 'REC ● 2004 / 12 / 27', sub: 'ISO 800 · FLASH AUTO · NO FILTER' },
    { headline: 'DCIM // IMG_0084.JPG', sub: 'CCD SENSOR · 3.2MP · SHUTTER 1/60' },
    { headline: 'MEMORY FULL (99%)', sub: 'LOW BATTERY · KEEP FLASH ON' },
    { headline: 'CAM_02 // NIGHT MODE', sub: 'DATE STAMP VERIFIED · RAW JPEG' },
  ],
  street: [
    { headline: 'CONCRETE & CHROME', sub: 'CITY GRID // SECTOR 09' },
    { headline: '2000s ARCHIVE', sub: 'FOUND FOOTAGE · REARRANGED PLANE' },
    { headline: 'SILVER EDITION', sub: 'NO AI GENERATION · PURE COMPOSITE' },
    { headline: 'POST-MIDNIGHT', sub: 'SODIUM LAMPS · WET ASPHALT' },
  ],
};
