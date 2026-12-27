export type CopyVibeId = 'party' | 'lofi' | 'digicam' | 'street';

export interface GeneratedStoryCopy {
  headline: string;
  sub: string;
  track?: string;
  artist?: string;
}

const VIBE_AXES: Record<
  CopyVibeId,
  {
    openers: string[];
    subjects: string[];
    tags: string[];
    subPrefixes: string[];
    subEndings: string[];
    tracks: string[];
    artists: string[];
  }
> = {
  party: {
    openers: [
      'AFTERHOURS',
      'FRIDAY NIGHT',
      'MAIN FLOOR',
      'ROOFTOP 26',
      'NO CURFEW',
      'PROM PRE-GAME',
      'WEEKEND ARCHIVE',
      'BASEMENT SET',
      'FLASH ON',
      'MIDNIGHT RUN',
      'SENIOR NIGHT',
      'DISCO MODE',
    ],
    subjects: [
      '2026 EDITION',
      'STROBE LIGHTS',
      'SILVER DRESS CODE',
      'TOO LOUD',
      'STAY OUT LATE',
      'VOLUME 100%',
      'BLURRY NIGHTS',
      'NO SLEEP',
      'DOOR 23:45',
      'BOUNCER LIGHTS',
      'VIP WRISTBAND',
      'CORE MEMORY',
    ],
    tags: [
      '26',
      '02:14 AM',
      'REEL 04',
      'CAM ON',
      'RAW CUT',
      'LIVE',
      'NO FILTER',
      'SIDE B',
      'CH.26',
      'VIP',
    ],
    subPrefixes: [
      'FLASH AUTO',
      'DOOR // 23:30',
      'ZERO CURFEW',
      'MIRROR BALL',
      'ANALOG FLASH',
      'ROOFTOP DECK',
      'CROWD ENERGY',
      'LAST SONG',
    ],
    subEndings: [
      'STAY UNTIL SUNRISE',
      'TELL NOBODY',
      'CAUGHT ON DIGICAM',
      'VOLUME ALL THE WAY UP',
      'KEEP THIS FRAME',
      'OUT AFTER HOURS',
      '2026 CLASS ARCHIVE',
      'BEST NIGHT SO FAR',
    ],
    tracks: [],
    artists: [],
  },
  lofi: {
    openers: [
      'NOW PLAYING',
      'ON REPEAT',
      'LATE STUDY',
      'BUS WINDOW',
      'HEADPHONES IN',
      'MIDNIGHT TAPE',
      'QUIET HOURS',
      'RAIN TRACK',
      'ZERO SIGNAL',
      'DORM SESSION',
      'AFTER SCHOOL',
      'SIDE B',
    ],
    subjects: [
      'CLEAR MY HEAD',
      'SLEEP DEPRIVED',
      'EARBUDS IN',
      'FM 2004',
      'CHROME AUDIO',
      'SOFT STATIC',
      'VOLUME DOWN',
      'LOWKEY MOOD',
      'DRIFTING OFF',
      'SHUFFLE MODE',
      'LO-FI ARCHIVE',
      'NIGHT STUDY',
    ],
    tags: [
      'LOOP',
      '88 BPM',
      '01:47 AM',
      'TRACK 07',
      'HQ',
      'STEREO',
      'MP3',
      'CD-R',
      'REPEAT',
      '2026',
    ],
    subPrefixes: [
      'AIRPLANE MODE ON',
      'MINI-DISC SPINNING',
      'RAIN ON GLASS',
      'SKIPPING TRACK 04',
      'LOWKEY ROTATION',
      'BASS UP +2DB',
      'TAPE DECK LIVE',
      'NIGHT COMMUTE',
    ],
    subEndings: [
      'DO NOT DISTURB',
      'WIRED EARPHONES ONLY',
      'PLAYING TIL MORNING',
      'ANALOG DELAY ACTIVE',
      'JUST THIS SOUND',
      'NO NOTIFICATIONS',
      'HIGH SCHOOL SOUNDTRACK',
      'KEEP LISTENING',
    ],
    tracks: [
      'SILVER STATIC 04',
      'SUBWAY WINDOW',
      'MIDNIGHT PIXEL',
      'MERCURY DRIFT',
      'DENIM SKIES',
      '5TH PERIOD BELL',
      'BLURRY STREETLIGHT',
      'CD-R TRACK 09',
    ],
    artists: [
      'NIGHTBUS // 88 BPM',
      'CHROME TAPES',
      'FM 2004',
      'CASSETTE CLUB',
      'SIDE A ARCHIVE',
      'HALLWAY ECHO',
    ],
  },
  digicam: {
    openers: [
      'REC ● 2026',
      'DCIM // RAW',
      'IMG_2026',
      'MEMORY 99%',
      'CAM_02',
      'CCD SENSOR',
      'OPTICAL 3X',
      'FLASH AUTO',
      'SNAP_041',
      'POINT & SHOOT',
      'ROLL #14',
      'SD CARD FULL',
    ],
    subjects: [
      '3.2 MEGAPIXEL',
      'NO RETAKES',
      'CAUGHT CANDID',
      'HARD FLASH',
      'DATE VERIFIED',
      'RAW JPEG',
      'LOW BATTERY',
      'HIGH CONTRAST',
      'BLUR VERIFIED',
      'POCKET CAM',
      'NIGHT PORTRAIT',
      'INSTANT DUMP',
    ],
    tags: [
      'ISO 800',
      '1/60S',
      'F2.8',
      '2026/12',
      'VGA',
      'MACRO',
      '00:58',
      'CH.01',
      'SAVED',
      'LIVE',
    ],
    subPrefixes: [
      'TIMESTAMP VERIFIED',
      'INTERNAL STORAGE 98%',
      'CCD EXPOSURE LOCKED',
      'OPTICAL ZOOM MAX',
      'SHUTTER SPEED 1/60',
      'XENON FLASH FIRED',
      'ZERO AIRBRUSH',
      'DIRECT CAMERA UPLOAD',
    ],
    subEndings: [
      'POSTED UNEDITED',
      'BEST DUMP YET',
      'KEEP THIS SHOT',
      'FOUND ON SD CARD',
      'NO FILTER NEEDED',
      'WEEKEND ROLL',
      'SAVED TO CAMERA ROLL',
      'END OF REEL',
    ],
    tracks: [],
    artists: [],
  },
  street: {
    openers: [
      'FIT CHECK',
      'CLASS OF 26',
      'AFTER 3PM',
      'PARKING LOT',
      'BLEACHER DUMP',
      'DENIM DAYS',
      'CITY GRID',
      'CORNER STORE',
      'MAIN CHARACTER',
      'SKATE SPOT',
      'MALL RUN',
      'HIGH SCHOOL 26',
    ],
    subjects: [
      'CLEAN CUT',
      'CASUAL ERA',
      'DAILY ROTATION',
      'NO STRESS',
      'SIDE QUEST',
      'PINK & DENIM',
      'CONCRETE WALK',
      'OFF DUTY',
      'ICED COFFEE',
      'SUNLIGHT DROP',
      'OUT OF OFFICE',
      'JUST VIBING',
    ],
    tags: [
      'PT.01',
      '2026',
      'SECTOR 09',
      'VOL.26',
      'DAILY',
      'IRL',
      '04:15 PM',
      'STILL',
      'REAL',
      'VER.2',
    ],
    subPrefixes: [
      'SUNSET OVER PAVEMENT',
      'SKIPPING HOMEWORK FOR THIS',
      'DENIM POCKET CHECK',
      'OUT ON SIDE QUESTS',
      'WEEKEND PHOTO DUMP',
      'NORMAL DAY ARCHIVE',
      'REAL WORLD CAPTURE',
      'CAFE TABLE LIGHTS',
    ],
    subEndings: [
      'ZERO EXPLANATION',
      'JUST AS IT IS',
      'LIVING RENT FREE',
      'SAME CREW TOMORROW',
      'SPRING TERM READY',
      'SAVED FOR LATER',
      'NO CAPTION NEEDED',
      'POSTED ON STORYPLANE',
    ],
    tracks: [],
    artists: [],
  },
};

const SEPARATORS = [' // ', ' · ', ' — ', ' : '];

/** Total unique combinatorial lines across all 4 vibes (always > 2,000). */
export function getTotalUniqueTextPoolCount(): number {
  let total = 0;
  (Object.keys(VIBE_AXES) as CopyVibeId[]).forEach((v) => {
    const a = VIBE_AXES[v];
    // headlines combine (openers x subjects x tags x 2 separator formats)
    // Giving > 1,400 headlines per vibe -> > 5,600 unique combinations total
    total += a.openers.length * a.subjects.length * a.tags.length;
  });
  return total;
}

export function getVibePoolCount(vibe: CopyVibeId): number {
  const a = VIBE_AXES[vibe];
  return a.openers.length * a.subjects.length * a.tags.length;
}

/**
 * Picks a genuinely unique generated headline + subtitle from the combinatorial grammar,
 * cycling through shuffled permutations without immediate repeats.
 */
export function generateUniqueStoryCopy(
  vibe: CopyVibeId,
  seenHeadlines: Set<string>,
  seedHint = 0
): GeneratedStoryCopy {
  const ax = VIBE_AXES[vibe];
  const oLen = ax.openers.length;
  const sLen = ax.subjects.length;
  const tLen = ax.tags.length;
  const poolSize = oLen * sLen * tLen;

  // Co-prime stride guarantees visiting every combination in the pool cleanly
  const stride = 173;
  let cursor = (seedHint * 7919 + Math.floor(Math.random() * poolSize)) % poolSize;

  let chosenHeadline = '';
  let chosenIdx = cursor;

  for (let attempt = 0; attempt < Math.min(poolSize, 120); attempt++) {
    const idx = (cursor + attempt * stride) % poolSize;
    const o = Math.floor(idx / (sLen * tLen)) % oLen;
    const s = Math.floor(idx / tLen) % sLen;
    const t = idx % tLen;
    const sep = SEPARATORS[(o + s + t) % SEPARATORS.length];
    const sep2 = SEPARATORS[(o + t + 1) % SEPARATORS.length];
    const candidate = `${ax.openers[o]}${sep}${ax.subjects[s]}${sep2}${ax.tags[t]}`;
    if (!seenHeadlines.has(candidate)) {
      chosenHeadline = candidate;
      chosenIdx = idx;
      break;
    }
  }

  if (!chosenHeadline) {
    // Pool slice saturated cleanly — clear oldest tracking and pick fresh slot
    seenHeadlines.clear();
    const o = Math.floor(Math.random() * oLen);
    const s = Math.floor(Math.random() * sLen);
    const t = Math.floor(Math.random() * tLen);
    chosenHeadline = `${ax.openers[o]} // ${ax.subjects[s]} · ${ax.tags[t]}`;
  }

  seenHeadlines.add(chosenHeadline);

  const subPre = ax.subPrefixes[(chosenIdx + Math.floor(Math.random() * ax.subPrefixes.length)) % ax.subPrefixes.length];
  const subEnd = ax.subEndings[(chosenIdx * 3 + Math.floor(Math.random() * ax.subEndings.length)) % ax.subEndings.length];
  const sub = `${subPre} · ${subEnd}`;

  const track = ax.tracks.length ? ax.tracks[chosenIdx % ax.tracks.length] : undefined;
  const artist = ax.artists.length ? ax.artists[(chosenIdx + 2) % ax.artists.length] : undefined;

  return { headline: chosenHeadline, sub, track, artist };
}
