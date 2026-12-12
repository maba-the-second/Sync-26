export interface TerminalActionCallbacks {
  scrollToTop: () => void;
  scrollToBottom: () => void;
  openCall: () => void;
  setLayout?: (mode: 'wheel' | 'grid') => void;
  toggleInvert: () => boolean;
  showToast?: (msg: string) => void;
}

export type TerminalEffectType = 'matrix' | 'reboot' | 'weather' | 'theme';

export interface TerminalCommandResult {
  lines: string[];
  clear?: boolean;
  preserveLines?: boolean;
  effect?: TerminalEffectType;
  invertAutoOffMs?: number;
  clearInvertAutoOff?: boolean;
}

export interface CommandMeta {
  key: string;
  info: string;
}

export const DEFAULT_TERMINAL_LINES: readonly [string, string, string] = [
  'NEW FILES IN DATABASE',
  'SYNC_53815.JPG',
  'AUDIO_LOG_2018116.WAV',
];

export const COMMAND_CATALOG: readonly CommandMeta[] = [
  { key: 'help', info: '5 random commands' },
  { key: 'dev', info: 'dev team' },
  { key: 'events', info: '9 competitions' },
  { key: 'rules', info: 'rules <key>' },
  { key: 'pages', info: '5 site pages' },
  { key: 'home', info: 'home overview' },
  { key: 'about', info: 'about dcicts' },
  { key: 'register', info: 'open competitions' },
  { key: 'odyssey', info: 'quiz test' },
  { key: 'aspect', info: 'esports clash' },
  { key: 'graphic', info: 'poster design' },
  { key: 'logo', info: 'brand marks' },
  { key: 'video', info: 'video editing' },
  { key: 'web', info: 'web interface' },
  { key: 'algo', info: 'algorithms' },
  { key: 'game', info: 'game design' },
  { key: 'iot', info: 'iot innovation' },
  { key: 'scoring', info: 'scoring rubrics' },
  { key: 'deliver', info: 'deliverables' },
  { key: 'social', info: 'social links' },
  { key: 'contact', info: 'phone + socials' },
  { key: 'top', info: 'scroll to top' },
  { key: 'bottom', info: 'scroll to bottom' },
  { key: 'call', info: 'open call.sync' },
  { key: 'invert', info: '5s invert flash' },
  { key: 'clear', info: 'clear screen' },
  { key: 'status', info: 'uplink status' },
  { key: 'history', info: 'past commands' },
  { key: 'whoami', info: 'clearance level' },
  { key: 'ping', info: 'latency check' },
  { key: 'date', info: 'sync today date' },
  { key: 'time', info: 'time greeting' },
  { key: 'echo', info: 'echo <text>' },
  { key: 'version', info: 'build version' },
  { key: 'venue', info: 'event location' },
  { key: 'schedule', info: 'event timings' },
  { key: 'matrix', info: 'sync matrix' },
  { key: 'reboot', info: 'reload site' },
  { key: 'weather', info: 'live kandy weather' },
  { key: 'uptime', info: 'system uptime' },
  { key: 'faq', info: 'quick answers' },
  { key: 'theme', info: 'toggle white text' },
  { key: 'credits', info: 'dcicts credits' },
  { key: 'hack', info: 'mainframe test' },
  { key: 'wheel', info: 'wheel layout' },
  { key: 'grid', info: 'grid layout' },
];

const EXTRA_KNOWN_KEYS = ['reveal', 'end', 'sudo'] as const;

const GREETING_KEYS = new Set([
  'hai',
  'hi',
  'hello',
  'hey',
  'whatupp',
  'whatsup',
  'wassup',
  'sup',
  'yo',
  'hola',
  'gm',
  'gn',
  'bro',
  'machan',
  'heya',
]);

const RANDOM_EASTER_HINTS: readonly string[] = [
  'Try to double click on red tv button',
  'next time try double click audio',
  'GTA 6 , double click red button',
];

type EventKey = 'graphic' | 'logo' | 'video' | 'game' | 'aspect' | 'odyssey' | 'web' | 'algo' | 'iot';

const EVENT_ORDER: readonly EventKey[] = [
  'graphic',
  'logo',
  'video',
  'game',
  'aspect',
  'odyssey',
  'web',
  'algo',
  'iot',
];

const EVENT_SUMMARY_LINES: Record<EventKey, [string, string, string]> = {
  odyssey: ['INTER-SCHOOL QUIZ TEST', 'MAX 4 PER TEAM', 'REGISTER NOW'],
  aspect: ['VALORANT 5V5 TOURNAMENT', 'COD4 LOCAL NETWORK', 'REGISTER NOW'],
  graphic: ['THEME 1 VILLAIN POSTER', 'THEME 2 NEO WEARABLE', 'REGISTER NOW'],
  logo: ['THEME 1 SPICE LANE', 'THEME 2 ORBITLY STARTUP', 'REGISTER NOW'],
  video: ['THEME 1 BRIGHTLOOP INTRO', 'THEME 2 PULSEBAND TEASER', 'REGISTER NOW'],
  web: ['RESPONSIVE WEB INTERFACE', 'HTML CSS JS FIGMA', 'REGISTER NOW'],
  algo: ['SOLVE ALGORITHMIC CHALLENGES', 'CPP PYTHON JAVA', 'REGISTER NOW'],
  game: ['FANTASY ROGUELIKE OR BOSS-RUSH', 'WINDOWS ZIP AND GITHUB', 'REGISTER NOW'],
  iot: ['OPEN-THEME IOT INNOVATION', 'VIDEO AND PRODUCT CV', 'REGISTER NOW'],
};

const EVENT_SCORING_LINES: Record<EventKey, [string, string, string]> = {
  graphic: ['SCORING // GRAPHIC DESIGN', 'LAYOUT 30% | TYPE 25%', 'THEME 25% | EXEC 20%'],
  logo: ['SCORING // LOGO DESIGN', 'CONCEPT 30% | VECTOR 30%', 'VERSATILE 20% | PRES 20%'],
  video: ['SCORING // VIDEO EDITING', 'PACING 30% | VISUALS 25%', 'AUDIO 20% | QUALITY 25%'],
  game: ['SCORING // GAME DESIGN', 'GAMEPLAY 30% | BOSS 25%', 'POLISH 25% | CREATIVE 20%'],
  aspect: ['SCORING // ASPECT ESPORTS', 'VALORANT 5V5 BRACKET', 'COD4 ROUND WINS & STANDINGS'],
  odyssey: ['SCORING // ODYSSEY QUIZ', 'POINTS PER CORRECT ANSWER', 'BUZZER PENALTY IN FINALS'],
  web: ['SCORING // WEB DESIGN', 'UI-UX 30% | RESPONSIVE 25%', 'CODE 25% | ORIGINAL 20%'],
  algo: ['SCORING // ALGORITHMS', 'TEST CASE ACCURACY', 'TIME & MEMORY EFFICIENCY'],
  iot: ['SCORING // IOT INNOVATION', 'INNOVATION 30% | TECH 30%', 'PRACTICAL 20% | PITCH 20%'],
};

const EVENT_DELIVER_LINES: Record<EventKey, [string, string, string]> = {
  graphic: ['DELIVER // GRAPHIC DESIGN', 'PRINT PDF + RGB JPG/PNG', 'OR 1080X1350 4:5 EXPORT'],
  logo: ['DELIVER // LOGO DESIGN', 'VECTOR .AI OR .SVG FILE', 'BRAND GUIDE PRESENTATION PDF'],
  video: ['DELIVER // VIDEO EDITING', 'MP4 H.264 1080P 30-60FPS', 'PRODUCT INTRO OR TEASER'],
  game: ['DELIVER // GAME DESIGN', 'WINDOWS .ZIP EXECUTABLE', 'SOURCE REPO + PLAY VIDEO'],
  aspect: ['DELIVER // ASPECT ESPORTS', 'REGISTERED PLAYER ACCOUNTS', 'MATCH & LAN SETUP'],
  odyssey: ['DELIVER // ODYSSEY QUIZ', 'ONLINE ROUNDS 1 & 2', 'LIVE STAGE QUIZ FINALS'],
  web: ['DELIVER // WEB DESIGN', 'HTML CSS JS SOURCE / REPO', 'LIVE URL OR FIGMA LINK'],
  algo: ['DELIVER // ALGORITHMS', 'C++ PYTHON OR JAVA CODE', 'ONLINE JUDGE SUBMISSION'],
  iot: ['DELIVER // IOT INNOVATION', 'PRODUCT DEMO VIDEO', 'TECHNICAL PRODUCT CV PDF'],
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function isEventKey(val: string): val is EventKey {
  return (EVENT_ORDER as readonly string[]).includes(val);
}

function padRight(text: string, width: number): string {
  if (text.length >= width) return `${text} `;
  return text + ' '.repeat(width - text.length);
}

function getOrdinalSuffix(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  switch (day % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
}

function getTimeQuarterLines(hour: number): [string, string, string] {
  if (hour >= 0 && hour <= 5) {
    return ['Night owls, welcome.', 'Sync never sleeps.', 'Rest, then compete.'];
  }
  if (hour >= 6 && hour <= 11) {
    return ['Good morning, Rajan.', 'Sync is awake.', 'Start your journey.'];
  }
  if (hour >= 12 && hour <= 17) {
    return ['Good afternoon, Rajan.', 'Sync is live.', 'Keep pushing forward.'];
  }
  return ['Good evening, Rajan.', 'Sync glows tonight.', 'Finish strong, champions.'];
}

function decodeWeatherCode(code: number): string {
  if (code === 0) return 'CLEAR SKY';
  if (code === 1) return 'MAINLY CLEAR';
  if (code === 2) return 'PARTLY CLOUDY';
  if (code === 3) return 'OVERCAST';
  if (code === 45 || code === 48) return 'MISTY FOG';
  if (code >= 51 && code <= 57) return 'LIGHT DRIZZLE';
  if (code >= 61 && code <= 65) return 'RAINY';
  if (code >= 66 && code <= 67) return 'FREEZING RAIN';
  if (code >= 80 && code <= 82) return 'RAIN SHOWERS';
  if (code >= 95 && code <= 99) return 'THUNDERSTORM';
  return 'TROPICAL SKY';
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function findClosestCommand(input: string, pool: readonly string[]): string | null {
  if (input.length < 3) return null;
  let best: string | null = null;
  let bestDist = Infinity;
  for (const candidate of pool) {
    if (candidate.length < 3) continue;
    const d = levenshtein(input, candidate);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  const threshold = input.length <= 4 ? 1 : 2;
  return bestDist <= threshold ? best : null;
}

function wrapLine(line: string, maxChars: number): string[] {
  const trimmed = line.replace(/\s+$/g, '');
  if (!trimmed) return [''];
  if (trimmed.length <= maxChars) return [trimmed];

  const out: string[] = [];
  const words = trimmed.split(' ');
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          out.push(word.slice(i, i + maxChars));
        }
      }
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      out.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        current = '';
        for (let i = 0; i < word.length; i += maxChars) {
          const chunk = word.slice(i, i + maxChars);
          if (i + maxChars >= word.length) current = chunk;
          else out.push(chunk);
        }
      }
    }
  }
  if (current) out.push(current);
  return out;
}

function wrapLinesForTerminal(lines: string[], maxChars: number): string[] {
  const result: string[] = [];
  for (const raw of lines) {
    const pieces = wrapLine(raw, maxChars);
    for (const p of pieces) result.push(p);
  }
  return result;
}

export class TerminalSessionCore {
  public sessionStartedAt = Date.now();
  public commandCount = 0;
  public history: string[] = [];
  public hasOpened = false;
  private lastHelpSignature = '';
  private lastEasterHintIdx = -1;

  public reset(): void {
    this.sessionStartedAt = Date.now();
    this.commandCount = 0;
    this.history = [];
    this.hasOpened = false;
    this.lastHelpSignature = '';
  }

  public getOpeningLines(): string[] {
    this.hasOpened = true;
    return ['SYNC_OS v26.0 ONLINE', 'TYPE help FOR COMMANDS'];
  }

  private pickRandomHelpLines(): string[] {
    const pool = [...COMMAND_CATALOG];
    let picked: CommandMeta[] = [];

    for (let attempt = 0; attempt < 5; attempt++) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      picked = pool.slice(0, 5);
      const sig = picked.map((p) => p.key).join(',');
      if (sig !== this.lastHelpSignature) {
        this.lastHelpSignature = sig;
        break;
      }
    }

    return picked.map((item) => `${padRight(item.key.toUpperCase(), 10)}${item.info.toUpperCase()}`);
  }

  private pickRandomEasterHint(): string {
    const count = RANDOM_EASTER_HINTS.length;
    let idx = Math.floor(Math.random() * count);
    if (count > 1 && idx === this.lastEasterHintIdx) {
      idx = (idx + 1 + Math.floor(Math.random() * (count - 1))) % count;
    }
    this.lastEasterHintIdx = idx;
    return RANDOM_EASTER_HINTS[idx];
  }

  public execute(rawInput: string, actions: TerminalActionCallbacks): TerminalCommandResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { lines: [] };
    }

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = (parts[1] || '').toLowerCase();
    const restText = trimmed.slice(parts[0].length).trim();

    const wasFirstCommand = this.history.length === 0;
    this.commandCount += 1;
    if (cmd !== 'history') {
      this.history.push(trimmed);
    }

    switch (cmd) {
      case 'help':
        return {
          lines: this.pickRandomHelpLines(),
          preserveLines: true,
        };

      case 'clear':
        return {
          lines: ['SCREEN CLEARED'],
          clear: true,
          preserveLines: true,
        };

      case 'dev':
        return {
          lines: [
            'DULAJ BANDARA NADIL KALAPANA',
            'SADEW SAYURANGA WARNA BOGAHAGEDARA',
            'AKITHA RATHNAYAKE',
          ],
          preserveLines: true,
        };

      case 'events':
        return {
          lines: [
            '9 COMPETITIONS AVAILABLE',
            'graphic logo video game',
            'aspect odyssey web algo iot',
          ],
          preserveLines: true,
        };

      case 'rules': {
        if (!arg) {
          return {
            lines: [
              'USAGE rules <key>',
              'graphic logo video game',
              'aspect odyssey web algo iot',
              'TYPE EVENT KEY',
            ],
            preserveLines: true,
          };
        }
        if (isEventKey(arg)) {
          return {
            lines: [...EVENT_SUMMARY_LINES[arg]],
            preserveLines: true,
          };
        }
        const closest = findClosestCommand(arg, EVENT_ORDER);
        if (closest) {
          return {
            lines: ['UNKNOWN COMMAND', `DID YOU MEAN rules ${closest}`, 'TYPE help'],
            preserveLines: true,
          };
        }
        return {
          lines: [
            'USAGE rules <key>',
            'graphic logo video game',
            'aspect odyssey web algo iot',
            'TYPE EVENT KEY',
          ],
          preserveLines: true,
        };
      }

      case 'pages':
        return {
          lines: ['4 SITE PAGES', 'home register', 'odyssey about'],
          preserveLines: true,
        };

      case 'home':
        return {
          lines: [
            '001 DCICTS LEGACY',
            'LEADING ICT EXPERIENCE',
            'TYPE events FOR COMPETITIONS',
          ],
          preserveLines: true,
        };

      case 'about':
        return {
          lines: ['DCICTS SINCE 1991', '15+ NATIONAL TITLES', 'CONTACT +94702645851'],
          preserveLines: true,
        };

      case 'register':
        return {
          lines: [
            'COMPETITIONS OPEN AT SYNC26',
            'graphic logo video game',
            'aspect odyssey web algo iot',
            'TYPE rules <key>',
          ],
          preserveLines: true,
        };

      case 'odyssey':
      case 'aspect':
      case 'graphic':
      case 'logo':
      case 'video':
      case 'web':
      case 'algo':
      case 'game':
      case 'iot':
        return {
          lines: [...EVENT_SUMMARY_LINES[cmd]],
          preserveLines: true,
        };

      case 'scoring': {
        if (!arg) {
          const all: string[] = [];
          for (const key of EVENT_ORDER) {
            all.push(...EVENT_SCORING_LINES[key]);
          }
          return { lines: all, preserveLines: true };
        }
        if (isEventKey(arg)) {
          return { lines: [...EVENT_SCORING_LINES[arg]], preserveLines: true };
        }
        const closest = findClosestCommand(arg, EVENT_ORDER);
        return {
          lines: closest
            ? ['UNKNOWN COMMAND', `DID YOU MEAN scoring ${closest}`, 'TYPE help']
            : ['PRINTS EVENT SCORING RUBRICS', 'ALL 9 EVENTS', 'WEIGHTED CRITERIA TABLE'],
          preserveLines: true,
        };
      }

      case 'deliver': {
        if (!arg) {
          const all: string[] = [];
          for (const key of EVENT_ORDER) {
            all.push(...EVENT_DELIVER_LINES[key]);
          }
          return { lines: all, preserveLines: true };
        }
        if (isEventKey(arg)) {
          return { lines: [...EVENT_DELIVER_LINES[arg]], preserveLines: true };
        }
        const closest = findClosestCommand(arg, EVENT_ORDER);
        return {
          lines: closest
            ? ['UNKNOWN COMMAND', `DID YOU MEAN deliver ${closest}`, 'TYPE help']
            : ['PRINTS EVENT DELIVERABLES', 'SUBMISSION FILE FORMATS', 'CHECK EVENT RULES'],
          preserveLines: true,
        };
      }

      case 'social':
        return {
          lines: ['FACEBOOK DRCICTS', 'INSTAGRAM DRCICTS', 'FOLLOW US ONLINE'],
          preserveLines: true,
        };

      case 'contact':
        return {
          lines: ['PHONE +94 70 264 5851', 'FACEBOOK DRCICTS', 'INSTAGRAM DRCICTS'],
          preserveLines: true,
        };

      case 'top':
        actions.scrollToTop();
        return { lines: ['SCROLLING TO TOP'], preserveLines: true };

      case 'bottom':
      case 'reveal':
      case 'end':
        actions.scrollToBottom();
        return { lines: ['SCROLLING TO BOTTOM'], preserveLines: true };

      case 'call':
        actions.openCall();
        return {
          lines: ['OPENING CALL.SYNC', 'LAUNCHING CALL OVERLAY'],
          preserveLines: true,
        };

      case 'wheel':
        actions.setLayout?.('wheel');
        return { lines: ['LAYOUT WHEEL'], preserveLines: true };

      case 'grid':
        actions.setLayout?.('grid');
        return { lines: ['LAYOUT GRID'], preserveLines: true };

      case 'invert': {
        const isOn = actions.toggleInvert();
        return {
          lines: [isOn ? 'INVERT ON' : 'INVERT OFF'],
          preserveLines: true,
          invertAutoOffMs: isOn ? 5000 : undefined,
          clearInvertAutoOff: !isOn,
        };
      }

      case 'status':
        return {
          lines: ['UPLINK ONLINE', 'SESSION TIME ACTIVE', '9 EVENTS LOADED'],
          preserveLines: true,
        };

      case 'history': {
        if (wasFirstCommand || this.history.length === 0) {
          return {
            lines: ['Competitor can you win', "Don't try to clear it", 'try to make it'],
            preserveLines: true,
          };
        }
        return {
          lines: this.history.map((item, idx) => `${String(idx + 1).padStart(2, '0')}  ${item}`),
          preserveLines: true,
        };
      }

      case 'whoami':
        return { lines: ['GUEST CLEARANCE PUBLIC'], preserveLines: true };

      case 'ping':
        return { lines: ['PONG 17MS'], preserveLines: true };

      case 'date': {
        const now = new Date();
        const day = now.getDate();
        const month = MONTH_NAMES[now.getMonth()];
        return {
          lines: ['Syncing the date', 'today is', `${day}${getOrdinalSuffix(day)} of ${month}`],
          preserveLines: true,
        };
      }

      case 'time': {
        const hour = new Date().getHours();
        return {
          lines: getTimeQuarterLines(hour),
          preserveLines: true,
        };
      }

      case 'echo':
        return {
          lines: [restText || 'USAGE echo <text>'],
          preserveLines: true,
        };

      case 'version':
        return { lines: ['SYNC_OS v26.0'], preserveLines: true };

      case 'sudo':
        return { lines: ['NICE TRY ACCESS DENIED'], preserveLines: true };

      case 'venue':
        return {
          lines: [
            'DHARMARAJA COLLEGE KANDY',
            'MAIN AUDITORIUM HALL',
            'Guess the day cuz lot of in Jan',
          ],
          preserveLines: true,
        };

      case 'schedule':
        return {
          lines: ['EVENT STARTS 830 AM', 'FINALS AT 300 PM', 'BE ON TIME'],
          preserveLines: true,
        };

      case 'matrix':
        return {
          lines: ['SYNC LOADING'],
          preserveLines: true,
          effect: 'matrix',
        };

      case 'reboot':
        return {
          lines: ['REBOOTING SYNC_OS...'],
          preserveLines: true,
          effect: 'reboot',
        };

      case 'weather':
        return {
          lines: ['SYNCING LIVE WEATHER...', 'KANDY SRI LANKA'],
          preserveLines: true,
          effect: 'weather',
        };

      case 'uptime':
        return {
          lines: ['SYSTEM UPTIME 14H 22M', 'ZERO CRITICAL ERRORS'],
          preserveLines: true,
        };

      case 'faq':
        return {
          lines: ['OPEN TO ALL SCHOOLS', 'REGISTRATION ONLINE', 'TYPE register NOW'],
          preserveLines: true,
        };

      case 'theme':
        return {
          lines: ['SWITCH TERMINAL COLOR', 'WHITE'],
          preserveLines: true,
          effect: 'theme',
        };

      case 'credits':
        return {
          lines: ['BUILT BY DCICTS', 'DEV TEAM', 'ALL RIGHTS RESERVED'],
          preserveLines: true,
        };

      case 'hack':
        return {
          lines: ['INITIATING MAINFRAME BREACH', 'ACCESS DENIED NICE TRY'],
          preserveLines: true,
        };

      default: {
        // Greetings always trigger one of the 3 random hints
        const normalizedFull = trimmed.toLowerCase();
        if (GREETING_KEYS.has(cmd) || normalizedFull === 'whats up' || normalizedFull === "what's up") {
          return {
            lines: [this.pickRandomEasterHint()],
            preserveLines: true,
          };
        }

        // Near-typo of a known command -> helpful suggestion
        const allKeys = [...COMMAND_CATALOG.map((c) => c.key), ...EXTRA_KNOWN_KEYS];
        const suggestion = findClosestCommand(cmd, allKeys);
        if (suggestion) {
          return {
            lines: ['UNKNOWN COMMAND', `DID YOU MEAN ${suggestion}`, 'TYPE help'],
            preserveLines: true,
          };
        }

        // Any other random unknown input -> pick one of the 3 Easter hints at random
        return {
          lines: [this.pickRandomEasterHint()],
          preserveLines: true,
        };
      }
    }
  }
}

export interface FooterTerminalBindingOptions {
  rootEl: HTMLElement;
  toggleEl: HTMLButtonElement;
  panelEl: HTMLElement;
  inputEl: HTMLInputElement;
  feedbackEl: HTMLElement;
  runwayEl: HTMLElement;
  actions: TerminalActionCallbacks;
  maxCharsPerLine?: number;
  sharedCore?: TerminalSessionCore;
}

const MORPH_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_:-';
const MATRIX_GLYPHS = '01ABCDEFGHJKLMNPQRSTUVWXYZ$#@%&*+=<>?/';

/**
 * Upgrades the existing 3-line footer terminal area (NEW FILES IN DATABASE -> SYNC_53815.JPG -> AUDIO_LOG_2018116.WAV)
 * without altering layout structure:
 * - 1-line answers morph character-by-character into slot 2 (the AUDIO_LOG line).
 * - 2-line answers morph into slots 1 & 2.
 * - 3+ line answers paginate 3 lines per page, auto-advancing every 2 seconds, with manual < > pager buttons.
 * - Automatically resets terminal state, theme, invert auto-off, and lines back to defaults when leaving the footer.
 */
export function attachFooterTerminal(opts: FooterTerminalBindingOptions): () => void {
  const {
    rootEl,
    toggleEl,
    panelEl,
    inputEl,
    feedbackEl,
    runwayEl,
    actions,
    maxCharsPerLine = 44,
    sharedCore,
  } = opts;

  const core = sharedCore || new TerminalSessionCore();
  const slotEls = [
    rootEl.querySelector<HTMLElement>('[data-term-slot="0"]'),
    rootEl.querySelector<HTMLElement>('[data-term-slot="1"]'),
    rootEl.querySelector<HTMLElement>('[data-term-slot="2"]'),
  ];

  let currentSlotTexts: [string, string, string] = [
    DEFAULT_TERMINAL_LINES[0],
    DEFAULT_TERMINAL_LINES[1],
    DEFAULT_TERMINAL_LINES[2],
  ];
  let isCustomOutput = false;
  let pages: Array<[string, string, string]> = [];
  let pageIndex = 0;
  let autoPageTimer: number | null = null;
  let morphTimers: Array<number | null> = [null, null, null];
  let matrixInterval: number | null = null;
  let rebootTimer: number | null = null;
  let invertAutoOffTimer: number | null = null;
  let weatherAbort: AbortController | null = null;
  let commandSeq = 0;
  let isWhiteTheme = false;
  let historyCursor = -1;
  let hasSeenFooterVisible = false;
  let disposed = false;

  // Build compact inline <  1/N  > pager inside feedbackEl (only visible when > 1 page)
  feedbackEl.innerHTML = '';
  const pagerWrap = document.createElement('span');
  pagerWrap.className = 'terminal-pager';
  pagerWrap.style.display = 'none';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'terminal-pager-btn';
  prevBtn.setAttribute('aria-label', 'Previous terminal lines');
  prevBtn.textContent = '<';

  const pageCounter = document.createElement('span');
  pageCounter.className = 'terminal-pager-count';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'terminal-pager-btn';
  nextBtn.setAttribute('aria-label', 'Next terminal lines');
  nextBtn.textContent = '>';

  pagerWrap.append(prevBtn, pageCounter, nextBtn);
  feedbackEl.appendChild(pagerWrap);

  const clearAutoPageTimer = () => {
    if (autoPageTimer !== null) {
      window.clearTimeout(autoPageTimer);
      autoPageTimer = null;
    }
  };

  const clearMorphTimers = () => {
    for (let i = 0; i < 3; i++) {
      if (morphTimers[i] !== null) {
        window.clearInterval(morphTimers[i]!);
        morphTimers[i] = null;
      }
    }
  };

  const clearMatrixTimer = () => {
    if (matrixInterval !== null) {
      window.clearInterval(matrixInterval);
      matrixInterval = null;
    }
  };

  const clearRebootTimer = () => {
    if (rebootTimer !== null) {
      window.clearTimeout(rebootTimer);
      rebootTimer = null;
    }
  };

  const clearInvertAutoOffTimer = () => {
    if (invertAutoOffTimer !== null) {
      window.clearTimeout(invertAutoOffTimer);
      invertAutoOffTimer = null;
    }
  };

  const cancelWeatherRequest = () => {
    if (weatherAbort) {
      weatherAbort.abort();
      weatherAbort = null;
    }
  };

  const updatePagerUI = () => {
    if (pages.length > 1) {
      pagerWrap.style.display = 'inline-flex';
      pageCounter.textContent = `${pageIndex + 1}/${pages.length}`;
    } else {
      pagerWrap.style.display = 'none';
      pageCounter.textContent = '';
    }
  };

  const morphSlot = (slotIdx: 0 | 1 | 2, targetText: string, onComplete?: () => void) => {
    const el = slotEls[slotIdx];
    if (morphTimers[slotIdx] !== null) {
      window.clearInterval(morphTimers[slotIdx]!);
      morphTimers[slotIdx] = null;
    }
    const fromText = currentSlotTexts[slotIdx];
    currentSlotTexts[slotIdx] = targetText;

    if (!el) {
      onComplete?.();
      return;
    }

    if (fromText === targetText) {
      el.textContent = targetText;
      onComplete?.();
      return;
    }

    const totalLen = Math.max(fromText.length, targetText.length);
    if (totalLen === 0) {
      el.textContent = '';
      onComplete?.();
      return;
    }

    let revealed = 0;
    const step = totalLen > 34 ? 2 : 1;
    const intervalMs = 18;

    morphTimers[slotIdx] = window.setInterval(() => {
      if (disposed) {
        if (morphTimers[slotIdx] !== null) {
          window.clearInterval(morphTimers[slotIdx]!);
          morphTimers[slotIdx] = null;
        }
        return;
      }

      revealed += step;
      if (revealed >= totalLen) {
        if (morphTimers[slotIdx] !== null) {
          window.clearInterval(morphTimers[slotIdx]!);
          morphTimers[slotIdx] = null;
        }
        el.textContent = targetText;
        onComplete?.();
        return;
      }

      let out = '';
      for (let i = 0; i < totalLen; i++) {
        if (i < revealed) {
          if (i < targetText.length) out += targetText[i];
        } else if (i === revealed && i < targetText.length) {
          const ch = targetText[i];
          out += ch === ' ' ? ' ' : MORPH_GLYPHS[Math.floor(Math.random() * MORPH_GLYPHS.length)];
        } else if (i < fromText.length) {
          out += fromText[i];
        }
      }
      el.textContent = out;
    }, intervalMs);
  };

  const renderTriple = (triple: [string, string, string], scheduleAutoNext: boolean) => {
    clearAutoPageTimer();
    let pending = 3;
    const doneOne = () => {
      pending -= 1;
      if (pending <= 0 && scheduleAutoNext && pages.length > 1 && !disposed) {
        autoPageTimer = window.setTimeout(() => {
          if (disposed || pages.length <= 1) return;
          pageIndex = (pageIndex + 1) % pages.length;
          updatePagerUI();
          renderTriple(pages[pageIndex], true);
        }, 2000);
      }
    };

    morphSlot(0, triple[0], doneOne);
    morphSlot(1, triple[1], doneOne);
    morphSlot(2, triple[2], doneOne);
  };

  const displayOutputLines = (rawLines: string[], clearAll = false, preserveLines = false) => {
    clearAutoPageTimer();
    clearMatrixTimer();

    if (clearAll) {
      isCustomOutput = true;
      const msg = rawLines[0] || '';
      const triple: [string, string, string] = ['', '', msg];
      pages = [triple];
      pageIndex = 0;
      updatePagerUI();
      renderTriple(triple, false);
      return;
    }

    const prepared = preserveLines ? rawLines : wrapLinesForTerminal(rawLines, maxCharsPerLine);
    if (prepared.length === 0) return;

    isCustomOutput = true;

    if (prepared.length === 1) {
      // 1-line answer morphs character-by-character into the 3rd line (AUDIO_LOG line)
      const triple: [string, string, string] = [
        DEFAULT_TERMINAL_LINES[0],
        DEFAULT_TERMINAL_LINES[1],
        prepared[0],
      ];
      pages = [triple];
      pageIndex = 0;
      updatePagerUI();
      renderTriple(triple, false);
      return;
    }

    if (prepared.length === 2) {
      const triple: [string, string, string] = [
        DEFAULT_TERMINAL_LINES[0],
        prepared[0],
        prepared[1],
      ];
      pages = [triple];
      pageIndex = 0;
      updatePagerUI();
      renderTriple(triple, false);
      return;
    }

    // 3+ lines -> split into pages of 3 lines, auto-passing every 2 seconds with < > navigation
    const chunked: Array<[string, string, string]> = [];
    for (let i = 0; i < prepared.length; i += 3) {
      chunked.push([prepared[i] || '', prepared[i + 1] || '', prepared[i + 2] || '']);
    }
    pages = chunked;
    pageIndex = 0;
    updatePagerUI();
    renderTriple(pages[0], pages.length > 1);
  };

  const runMatrixSequence = (seq: number) => {
    clearAutoPageTimer();
    clearMorphTimers();
    clearMatrixTimer();
    isCustomOutput = true;
    pages = [];
    pageIndex = 0;
    updatePagerUI();

    const target = 'SYNC LOADING';
    const totalFrames = 32;
    let frame = 0;

    const randomRow = (len: number) => {
      let s = '';
      for (let i = 0; i < len; i++) {
        s += i % 5 === 4 ? ' ' : MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
      }
      return s;
    };

    const setSlotRaw = (idx: 0 | 1 | 2, txt: string) => {
      currentSlotTexts[idx] = txt;
      const el = slotEls[idx];
      if (el) el.textContent = txt;
    };

    matrixInterval = window.setInterval(() => {
      if (disposed || seq !== commandSeq) {
        clearMatrixTimer();
        return;
      }

      frame += 1;
      const progress = frame / totalFrames;

      if (frame >= totalFrames) {
        clearMatrixTimer();
        setSlotRaw(0, 'SYNC LOADING');
        setSlotRaw(1, 'SYNC LOADING');
        setSlotRaw(2, 'SYNC LOADING');
        return;
      }

      // Build resolving string for SYNC LOADING
      const resolvedCount = Math.floor(Math.max(0, (progress - 0.35) / 0.65) * target.length);
      let mid = '';
      for (let i = 0; i < target.length; i++) {
        if (target[i] === ' ') {
          mid += ' ';
        } else if (i < resolvedCount) {
          mid += target[i];
        } else {
          mid += MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
        }
      }

      const rainLen = Math.max(target.length, 16);
      setSlotRaw(0, progress > 0.78 ? mid : randomRow(rainLen));
      setSlotRaw(1, mid);
      setSlotRaw(2, progress > 0.85 ? mid : randomRow(rainLen));
    }, 48);
  };

  const runLiveWeatherFetch = (seq: number) => {
    cancelWeatherRequest();
    const controller = new AbortController();
    weatherAbort = controller;

    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=7.2906&longitude=80.6337&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m';

    fetch(url, { signal: controller.signal })
      .then((resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return resp.json();
      })
      .then((data: {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      }) => {
        if (disposed || seq !== commandSeq) return;
        weatherAbort = null;
        const cur = data?.current;
        if (!cur || typeof cur.temperature_2m !== 'number') {
          displayOutputLines(['KANDY WEATHER UNAVAILABLE', 'TRY AGAIN SHORTLY'], false, true);
          return;
        }
        const temp = Math.round(cur.temperature_2m);
        const hum = typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : '--';
        const wind = typeof cur.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : '--';
        const cond = decodeWeatherCode(typeof cur.weather_code === 'number' ? cur.weather_code : -1);
        displayOutputLines(
          ['KANDY LIVE WEATHER', `${temp}C ${cond}`, `HUMIDITY ${hum}% WIND ${wind}KMH`],
          false,
          true
        );
      })
      .catch((err: unknown) => {
        if (disposed || seq !== commandSeq) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        weatherAbort = null;
        displayOutputLines(['KANDY WEATHER OFFLINE', 'CHECK UPLINK CONNECTION'], false, true);
      });
  };

  const resetToDefault = (instant = true) => {
    commandSeq += 1;
    clearAutoPageTimer();
    clearMorphTimers();
    clearMatrixTimer();
    clearRebootTimer();
    clearInvertAutoOffTimer();
    cancelWeatherRequest();
    isCustomOutput = false;
    isWhiteTheme = false;
    delete rootEl.dataset.termTheme;
    pages = [];
    pageIndex = 0;
    historyCursor = -1;
    core.reset();
    panelEl.classList.remove('is-open');
    inputEl.value = '';
    if (document.activeElement === inputEl) {
      inputEl.blur();
    }
    updatePagerUI();

    for (let i = 0; i < 3; i++) {
      const defText = DEFAULT_TERMINAL_LINES[i];
      currentSlotTexts[i] = defText;
      const el = slotEls[i];
      if (el) {
        if (instant) {
          el.textContent = defText;
        } else {
          morphSlot(i as 0 | 1 | 2, defText);
        }
      }
    }
  };

  // Prevent file-action toast clicks when slots are displaying custom terminal answers
  const onSlotClick = (e: Event) => {
    if (isCustomOutput) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  };
  slotEls.forEach((el) => {
    if (el && el.classList.contains('file-action')) {
      el.addEventListener('click', onSlotClick, true);
    }
  });

  const onToggleClick = () => {
    const willOpen = !panelEl.classList.contains('is-open');
    panelEl.classList.toggle('is-open', willOpen);
    if (willOpen) {
      hasSeenFooterVisible = true;
      inputEl.focus();
      actions.showToast?.('TERMINAL CONSOLE ACTIVATED');
      if (!core.hasOpened) {
        displayOutputLines(core.getOpeningLines(), false, true);
      }
    }
  };

  const stepPage = (delta: number) => {
    if (pages.length <= 1) return;
    clearAutoPageTimer();
    pageIndex = (pageIndex + delta + pages.length) % pages.length;
    updatePagerUI();
    renderTriple(pages[pageIndex], false);
  };

  const onPrevClick = (e: Event) => {
    e.stopPropagation();
    stepPage(-1);
  };

  const onNextClick = (e: Event) => {
    e.stopPropagation();
    stepPage(1);
  };

  const onInputKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      const raw = inputEl.value.trim();
      inputEl.value = '';
      historyCursor = -1;
      if (!raw) return;

      commandSeq += 1;
      const seq = commandSeq;
      clearMatrixTimer();
      clearRebootTimer();
      cancelWeatherRequest();

      const res = core.execute(raw, actions);

      // Invert 5-second auto-off management
      if (res.invertAutoOffMs && res.invertAutoOffMs > 0) {
        clearInvertAutoOffTimer();
        invertAutoOffTimer = window.setTimeout(() => {
          invertAutoOffTimer = null;
          if (!disposed) {
            document.documentElement.classList.remove('inverted-mode');
          }
        }, res.invertAutoOffMs);
      } else if (res.clearInvertAutoOff) {
        clearInvertAutoOffTimer();
      }

      if (res.effect === 'matrix') {
        runMatrixSequence(seq);
        return;
      }

      if (res.effect === 'theme') {
        isWhiteTheme = !isWhiteTheme;
        if (isWhiteTheme) {
          rootEl.dataset.termTheme = 'white';
          displayOutputLines(['SWITCH TERMINAL COLOR', 'WHITE'], false, true);
        } else {
          delete rootEl.dataset.termTheme;
          displayOutputLines(['SWITCH TERMINAL COLOR', 'DEFAULT'], false, true);
        }
        return;
      }

      displayOutputLines(res.lines, Boolean(res.clear), Boolean(res.preserveLines));

      if (res.effect === 'weather') {
        runLiveWeatherFetch(seq);
      } else if (res.effect === 'reboot') {
        rebootTimer = window.setTimeout(() => {
          rebootTimer = null;
          if (!disposed) {
            window.location.reload();
          }
        }, 450);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (core.history.length > 0) {
        event.preventDefault();
        if (historyCursor < 0) historyCursor = core.history.length - 1;
        else historyCursor = Math.max(0, historyCursor - 1);
        inputEl.value = core.history[historyCursor] || '';
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      if (historyCursor >= 0) {
        event.preventDefault();
        historyCursor += 1;
        if (historyCursor >= core.history.length) {
          historyCursor = -1;
          inputEl.value = '';
        } else {
          inputEl.value = core.history[historyCursor] || '';
        }
      }
      return;
    }
    if (event.key === 'ArrowLeft' && inputEl.value === '' && pages.length > 1) {
      event.preventDefault();
      stepPage(-1);
      return;
    }
    if (event.key === 'ArrowRight' && inputEl.value === '' && pages.length > 1) {
      event.preventDefault();
      stepPage(1);
    }
  };

  toggleEl.addEventListener('click', onToggleClick);
  prevBtn.addEventListener('click', onPrevClick);
  nextBtn.addEventListener('click', onNextClick);
  inputEl.addEventListener('keydown', onInputKeyDown);

  // Reset terminal & answers automatically whenever the user scrolls off the footer
  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio > 0.02) {
          hasSeenFooterVisible = true;
        } else if (hasSeenFooterVisible && !entry.isIntersecting) {
          hasSeenFooterVisible = false;
          resetToDefault(true);
        }
      },
      { threshold: [0, 0.02] }
    );
    observer.observe(runwayEl);
  }

  return () => {
    disposed = true;
    clearAutoPageTimer();
    clearMorphTimers();
    clearMatrixTimer();
    clearRebootTimer();
    clearInvertAutoOffTimer();
    cancelWeatherRequest();
    delete rootEl.dataset.termTheme;
    if (observer) observer.disconnect();
    toggleEl.removeEventListener('click', onToggleClick);
    prevBtn.removeEventListener('click', onPrevClick);
    nextBtn.removeEventListener('click', onNextClick);
    inputEl.removeEventListener('keydown', onInputKeyDown);
    slotEls.forEach((el) => {
      if (el && el.classList.contains('file-action')) {
        el.removeEventListener('click', onSlotClick, true);
      }
    });
  };
}
