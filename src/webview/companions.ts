import { AIProvider, CompanionFrequency, CompanionId, CompanionMood, CompanionState } from '../types';

export interface CompanionAsciiFrames {
  active: string[];
  typing: string[];
  sleepy: string[];
  celebrate: string[];
  warning: string[];
  critical: string[];
}

export interface CompanionMeta {
  id: CompanionId;
  name: string;
  group: 'animal' | 'retro' | 'familiar';
  provider?: AIProvider;
  tagline: string;
  accent: string;
  pitchOffset: number;
  ascii: CompanionAsciiFrames;
  quips: string[];
  /** Palette mapping single-char keys in the 12x12 pixel grids to hex colors. */
  palette: Record<string, string>;
  /** Crisp 12-wide pixel art frames ('.' = transparent). */
  frames: {
    idle0: string[];
    idle1: string[];
    walk0: string[];
    walk1: string[];
    sleep: string[];
    happy: string[];
  };
}

export const COMPANION_IDS: CompanionId[] = [
  'cat',
  'fox',
  'duck',
  'shiba',
  'axolotl',
  'jumper',
  'slime',
  'ghostie',
  'invader',
  'knight',
  'codex-bot',
  'agy-bird',
  'claude-crab'
];

export const COMPANION_PROVIDER_FAMILIAR: Record<AIProvider, CompanionId> = {
  openai: 'codex-bot',
  gemini: 'agy-bird',
  claude: 'claude-crab'
};

export const WELLNESS_QUIPS = [
  'hydrate? 💧',
  'stretch shoulders!',
  'eyes off screen 20s',
  'coffee refill? ☕',
  'posture check!',
  'quick sip of water'
];

export const LATE_NIGHT_QUIPS = [
  'night owl mode 🌙',
  'coffee keeps us alive',
  'commit before sleep!',
  'quiet hours, sharp code',
  'midnight refactor vibes'
];

export const CELEBRATE_QUIPS = [
  'switched! ✨',
  'fresh account ready!',
  'gg, swap complete!',
  'power-up loaded!'
];

export const COMPANION_ROSTER: Record<CompanionId, CompanionMeta> = {
  cat: {
    id: 'cat',
    name: 'Pixel Cat',
    group: 'animal',
    tagline: 'Naps on warm keyboards & paws at stray semicolons.',
    accent: '#00ff88',
    pitchOffset: 1.15,
    ascii: {
      active: ['(=^･ω･^=)', '(=^･ω･^=)ﾉ', '(=^･-･^=)', '(=^･ω･^=)♪'],
      typing: ['(=`ω´=)⌨', '(=^･ω･^=)»', '(=✧ω✧=)⌨'],
      sleepy: ['(=^-ω-^=)z', '(=^-ω-^=) zZ'],
      celebrate: ['\\(=^･ω･^=)/', '(=^✧ω✧^=)✦'],
      warning: ['(=^•ㅅ•^=)!', '(=^･_･^=)?'],
      critical: ['(=;ω;=)!', '(=°Д°=)!']
    },
    quips: ['purr... 0 errors', 'pawed a bug', 'git commit -m "meow"', 'nap then ship', 'keyboard is warm'],
    palette: {
      K: '#1e293b',
      G: '#94a3b8',
      L: '#e2e8f0',
      P: '#f472b6',
      C: '#00ff88',
      E: '#0f172a',
      W: '#ffffff'
    },
    frames: {
      idle0: [
        '.K........K.',
        'KGK......KGK',
        'KGLKKKKKKLGK',
        '.KGGGGGGGGK.',
        '.KGEGGGGGEK.',
        '.KGGGGPGGGK.',
        '..KCCCCCCK..',
        '.KGGLLLLGGK.',
        '.KGGLLLLGGKK',
        '.KGGGGGGGGK.',
        '..KGG..GGK..',
        '..KKK..KKK..'
      ],
      idle1: [
        '.K........K.',
        'KGK......KGK',
        'KGLKKKKKKLGK',
        '.KGGGGGGGGK.',
        '.KGGKGGKGGK.',
        '.KGGGGPGGGK.',
        '..KCCCCCCK..',
        '.KGGLLLLGGKK',
        '.KGGLLLLGGK.',
        '.KGGGGGGGGK.',
        '..KGG..GGK..',
        '..KKK..KKK..'
      ],
      walk0: [
        '.K........K.',
        'KGK......KGK',
        'KGLKKKKKKLGK',
        '.KGGGGGGGGK.',
        '.KGEGGGGGEK.',
        '.KGGGGPGGGK.',
        '..KCCCCCCK..',
        '.KGGLLLLGGKK',
        '.KGGLLLLGGK.',
        '.KGGGGGGGGK.',
        '.KGG...GGK..',
        '.KKK...KKK..'
      ],
      walk1: [
        '.K........K.',
        'KGK......KGK',
        'KGLKKKKKKLGK',
        '.KGGGGGGGGK.',
        '.KGEGGGGGEK.',
        '.KGGGGPGGGK.',
        '..KCCCCCCK..',
        '.KGGLLLLGGK.',
        '.KGGLLLLGGKK',
        '.KGGGGGGGGK.',
        '..KGG...GGK.',
        '..KKK...KKK.'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        '..K......K..',
        '.KGK.KK.KGK.',
        '.KGGGGGGGGK.',
        'KGGKGGGGKGGK',
        'KGGGGPPGGGGK',
        'KGGGLLLLGGGK',
        '.KCCCCCCCCK.',
        '..KKKKKKKK..'
      ],
      happy: [
        '.K...CC...K.',
        'KGK..CC..KGK',
        'KGLKKKKKKLGK',
        '.KGGGGGGGGK.',
        '.KGWKGGKWGK.',
        '.KGGGGPGGGK.',
        'K.KCCCCCCK.K',
        '.KGGLLLLGGK.',
        '.KGGLLLLGGKK',
        '..KGGGGGGK..',
        '..KGG..GGK..',
        '..KKK..KKK..'
      ]
    }
  },
  fox: {
    id: 'fox',
    name: 'Cyber Fox',
    group: 'animal',
    tagline: 'Sharp ears, cyan visor, fast refactors.',
    accent: '#ff8a1f',
    pitchOffset: 1.25,
    ascii: {
      active: ['^•ﻌ•^', '^•ﻌ•^ﾉ', '^•-•^', '^•ﻌ•^✦'],
      typing: ['^ò_ó^⌨', '^•ﻌ•^»', '^✧ﻌ✧^⌨'],
      sleepy: ['^-ﻌ-^z', '^-ﻌ-^ zZ'],
      celebrate: ['\\^✧ﻌ✧^/', '^•ﻌ•^✦'],
      warning: ['^•_•^!', '^o_o^?'],
      critical: ['^;_;^!', '^>_<^!']
    },
    quips: ['zero-latency vibe', 'shipped cleanly', 'visor locked on', 'tail-call optimized', 'clean diff!'],
    palette: {
      K: '#1f2937',
      O: '#ff7b29',
      D: '#c2410c',
      W: '#fff7ed',
      C: '#00f0ff',
      E: '#0f172a'
    },
    frames: {
      idle0: [
        'OK........KO',
        'ODK......KDO',
        'ODWKKKKKKWDO',
        '.KOOOOOOOOO.',
        '.KCCCCCCCCK.',
        '.KWWWOOWWWK.',
        '..KWWEEWWK..',
        '.KOOOOOOOO..',
        'WKODWWWDOK..',
        'WWKOOWWOK...',
        '..KOO..OOK..',
        '..DDD..DDD..'
      ],
      idle1: [
        'OK........KO',
        'ODK......KDO',
        'ODWKKKKKKWDO',
        '.KOOOOOOOOO.',
        '.KCECCCCECK.',
        '.KWWWOOWWWK.',
        '..KWWEEWWK..',
        '.KOOOOOOOO..',
        'WKKODWWDOK..',
        '.WWKOWWOK...',
        '..KOO..OOK..',
        '..DDD..DDD..'
      ],
      walk0: [
        'OK........KO',
        'ODK......KDO',
        'ODWKKKKKKWDO',
        '.KOOOOOOOOO.',
        '.KCCCCCCCCK.',
        '.KWWWOOWWWK.',
        '..KWWEEWWK..',
        '.KOOOOOOOO..',
        'WWKODWWDOK..',
        '.WKOOWWOK...',
        '.KOO...OOK..',
        '.DDD...DDD..'
      ],
      walk1: [
        'OK........KO',
        'ODK......KDO',
        'ODWKKKKKKWDO',
        '.KOOOOOOOOO.',
        '.KCCCCCCCCK.',
        '.KWWWOOWWWK.',
        '..KWWEEWWK..',
        '.KOOOOOOOO..',
        'WKODWWWDOK..',
        'WWKOOWWOK...',
        '..KOO...OOK.',
        '..DDD...DDD.'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        '.OK......KO.',
        '.ODKKKKKKDO.',
        '.KOOOOOOOOO.',
        '.KCCCOOCCCK.',
        'KWWWOOWWWWWK',
        'WWKOOOOOOWWK',
        '.WWDDDDDDWW.',
        '..KKKKKKKK..'
      ],
      happy: [
        'OK..CCCC..KO',
        'ODK......KDO',
        'ODWKKKKKKWDO',
        '.KOOOOOOOOO.',
        '.KWCWWWWCWK.',
        '.KWWWOOWWWK.',
        '..KWWEEWWK..',
        'K.KOOOOOOK.K',
        'WKODWWWDOK..',
        'WWKOOWWOK...',
        '..KOO..OOK..',
        '..DDD..DDD..'
      ]
    }
  },
  duck: {
    id: 'duck',
    name: 'Coding Duck',
    group: 'animal',
    tagline: 'Explain the bug to me out loud. Quack.',
    accent: '#fbbc04',
    pitchOffset: 1.4,
    ascii: {
      active: ['<(o )__', '<(• )~', '<(o )>', '<(-)__'],
      typing: ['<(o )⌨', '<(• )»', '<(✧ )⌨'],
      sleepy: ['<(- )z', '<(- ) zZ'],
      celebrate: ['\\<(o )/', '<(✧ )✦'],
      warning: ['<(o )!', '<(O )?'],
      critical: ['<(X )!', '<(; )!']
    },
    quips: ['quack! check line 1', 'tried restarting?', 'explain it slowly', 'rubber duck approved', 'classic off-by-one'],
    palette: {
      K: '#1e293b',
      Y: '#facc15',
      D: '#eab308',
      O: '#f97316',
      W: '#fef9c3',
      C: '#38bdf8'
    },
    frames: {
      idle0: [
        '............',
        '....KKKK....',
        '...KYYYYK...',
        '..KYWYYYYK..',
        '..KYYYYKYKK.',
        '..KYYYYYYOOK',
        '...KYYYYOOOK',
        '..KYYYYYYYY.',
        '.KYYDDDDYYYK',
        '.KYYYYYYYYK.',
        '...KO..OK...',
        '..OOO..OOO..'
      ],
      idle1: [
        '............',
        '....KKKK....',
        '...KYYYYK...',
        '..KYWYYYYK..',
        '..KYYYYYYKK.',
        '..KYYYYYYOOK',
        '...KYYYYOOOK',
        '.KYYYYYYYYY.',
        '.KYYDDDDYYYK',
        '.KYYYYYYYYK.',
        '...KO..OK...',
        '..OOO..OOO..'
      ],
      walk0: [
        '............',
        '....KKKK....',
        '...KYYYYK...',
        '..KYWYYYYK..',
        '..KYYYYKYKK.',
        '..KYYYYYYOOK',
        '...KYYYYOOOK',
        '..KYYYYYYYY.',
        '.KYYDDDDYYYK',
        '.KYYYYYYYYK.',
        '..KO...OK...',
        '.OOO...OOO..'
      ],
      walk1: [
        '............',
        '....KKKK....',
        '...KYYYYK...',
        '..KYWYYYYK..',
        '..KYYYYKYKK.',
        '..KYYYYYYOOK',
        '...KYYYYOOOK',
        '..KYYYYYYYY.',
        '.KYYDDDDYYYK',
        '.KYYYYYYYYK.',
        '...KO...OK..',
        '...OOO..OOO.'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        '....KKKK....',
        '...KYYYYK...',
        '..KYWYYYYK..',
        '..KYYYKKYYK.',
        '..KYYYYYOOOK',
        '.KYYDDDDYYYK',
        '.KYYYYYYYYK.',
        '..KKKKKKKK..'
      ],
      happy: [
        '...CC..CC...',
        '....KKKK....',
        '...KYYYYK...',
        '..KYWYYYYK..',
        '..KYYWCWYKK.',
        '..KYYYYYYOOK',
        '.KKYYYYYOOOK',
        'K.KYYYYYYYY.',
        '.KYYDDDDYYYK',
        '..KYYYYYYK..',
        '...KO..OK...',
        '..OOO..OOO..'
      ]
    }
  },
  shiba: {
    id: 'shiba',
    name: 'Sleepy Shiba',
    group: 'animal',
    tagline: 'Cozy vibes, warm cheeks, loyal co-pilot.',
    accent: '#fbbf24',
    pitchOffset: 1.0,
    ascii: {
      active: ['ʕ•ᴥ•ʔ', 'ʕ•ᴥ•ʔﾉ', 'ʕ-ᴥ-ʔ', 'ʕ•ᴥ•ʔ♡'],
      typing: ['ʕ•ᴥ•ʔ⌨', 'ʕ`ᴥ´ʔ»', 'ʕ✧ᴥ✧ʔ⌨'],
      sleepy: ['ʕ-ᴥ-ʔz', 'ʕ-ᴥ-ʔ zZ'],
      celebrate: ['\\ʕ✧ᴥ✧ʔ/', 'ʕ•ᴥ•ʔ✦'],
      warning: ['ʕ•_•ʔ!', 'ʕ°ᴥ°ʔ?'],
      critical: ['ʕ;ᴥ;ʔ!', 'ʕ>_<ʔ!']
    },
    quips: ['much code, very wow', 'good boy compiled!', 'treat after deploy?', 'boop the snoot', 'cozy debugging'],
    palette: {
      K: '#292524',
      G: '#d97706',
      Y: '#f59e0b',
      C: '#fef3c7',
      P: '#fb7185',
      E: '#1c1917'
    },
    frames: {
      idle0: [
        '.KK......KK.',
        'KGYK.KK.KYGK',
        'KYYYYYYYYYYK',
        'KYYCYYYYCYYK',
        'KYCEYYYYECYK',
        'KYCPCCECPCYK',
        '.KCCCCCCCCK.',
        '.KYYYYYYYYK.',
        '.KYYCCCCYYKK',
        '.KYYYYYYYYK.',
        '..KCC..CCK..',
        '..KKK..KKK..'
      ],
      idle1: [
        '.KK......KK.',
        'KGYK.KK.KYGK',
        'KYYYYYYYYYYK',
        'KYYCYYYYCYYK',
        'KYCCYYYYCCYK',
        'KYCPCCECPCYK',
        '.KCCCCCCCCK.',
        '.KYYYYYYYYKK',
        '.KYYCCCCYYK.',
        '.KYYYYYYYYK.',
        '..KCC..CCK..',
        '..KKK..KKK..'
      ],
      walk0: [
        '.KK......KK.',
        'KGYK.KK.KYGK',
        'KYYYYYYYYYYK',
        'KYYCYYYYCYYK',
        'KYCEYYYYECYK',
        'KYCPCCECPCYK',
        '.KCCCCCCCCK.',
        '.KYYYYYYYYKK',
        '.KYYCCCCYYK.',
        '.KYYYYYYYYK.',
        '.KCC...CCK..',
        '.KKK...KKK..'
      ],
      walk1: [
        '.KK......KK.',
        'KGYK.KK.KYGK',
        'KYYYYYYYYYYK',
        'KYYCYYYYCYYK',
        'KYCEYYYYECYK',
        'KYCPCCECPCYK',
        '.KCCCCCCCCK.',
        '.KYYYYYYYYK.',
        '.KYYCCCCYYKK',
        '.KYYYYYYYYK.',
        '..KCC...CCK.',
        '..KKK...KKK.'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        '.KK......KK.',
        'KGYKKKKKKYGK',
        'KYYYYYYYYYYK',
        'KYCKYYYYKCYK',
        'KYCPCCECPCYK',
        'KYYYCCCCYYYK',
        '.KGGGGGGGGK.',
        '..KKKKKKKK..'
      ],
      happy: [
        '.KK..PP..KK.',
        'KGYK.KK.KYGK',
        'KYYYYYYYYYYK',
        'KYYCYYYYCYYK',
        'KYCEYYYYECYK',
        'KYCPCCECPCYK',
        '.KCCCCCCCCK.',
        'K.KYYYYYYK.K',
        '.KYYCCCCYYKK',
        '..KYYYYYYK..',
        '..KCC..CCK..',
        '..KKK..KKK..'
      ]
    }
  },
  axolotl: {
    id: 'axolotl',
    name: 'Tiny Axolotl',
    group: 'animal',
    tagline: 'Smile through the stack trace.',
    accent: '#f472b6',
    pitchOffset: 1.35,
    ascii: {
      active: ['(=•ᴗ•=)', '(=•ᴗ•=)ﾉ', '(=•-•=)', '(=•ᴗ•=)♡'],
      typing: ['(=•ᴗ•=)⌨', '(=•ᴗ•=)»', '(=✧ᴗ✧=)⌨'],
      sleepy: ['(=-ᴗ-=)z', '(=-ᴗ-=) zZ'],
      celebrate: ['\\(=✧ᴗ✧=)/', '(=•ᴗ•=)✦'],
      warning: ['(=•o•=)!', '(=°_°=)?'],
      critical: ['(=;o;=)!', '(=>_<=)!']
    },
    quips: ['bloop! tests green', 'no thoughts, just code', 'frills at full glow', 'keep swimming!', 'calm vibes only'],
    palette: {
      K: '#3f1d2e',
      P: '#f9a8d4',
      L: '#fce7f3',
      M: '#ec4899',
      E: '#1e1b4b',
      W: '#ffffff'
    },
    frames: {
      idle0: [
        'M..PPPPPP..M',
        'MM.PPLLLP.MM',
        '.MPPPLLLPPM.',
        'M.PPPLLLPP.M',
        '..PPEPPPEPP.',
        '..PPPLLLPPP.',
        '...PPLLLPP..',
        '..PPLLLLLPP.',
        '..PPLLLLLPPM',
        '...PPPPPPPM.',
        '..PP...PP...',
        '..KK...KK...'
      ],
      idle1: [
        'M..PPPPPP..M',
        '.M.PPLLLP.M.',
        'MM.PPLLLP.MM',
        '.MPPPLLLPPM.',
        '..PPEPPPEPP.',
        '..PPPLLLPPP.',
        '...PPLLLPP..',
        '..PPLLLLLPP.',
        '..PPLLLLLPP.',
        '..MPPPPPPP..',
        '..PP...PP...',
        '..KK...KK...'
      ],
      walk0: [
        'M..PPPPPP..M',
        'MM.PPLLLP.MM',
        '.MPPPLLLPPM.',
        'M.PPPLLLPP.M',
        '..PPEPPPEPP.',
        '..PPPLLLPPP.',
        '...PPLLLPP..',
        '..PPLLLLLPPM',
        '..PPLLLLLPP.',
        '...PPPPPPP..',
        '.PP....PP...',
        '.KK....KK...'
      ],
      walk1: [
        'M..PPPPPP..M',
        'MM.PPLLLP.MM',
        '.MPPPLLLPPM.',
        'M.PPPLLLPP.M',
        '..PPEPPPEPP.',
        '..PPPLLLPPP.',
        '...PPLLLPP..',
        '..PPLLLLLPP.',
        '..PPLLLLLPPM',
        '...PPPPPPP..',
        '...PP...PP..',
        '...KK...KK..'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        'M..PPPPPP..M',
        'MM.PPLLLP.MM',
        '.MPPKPPPKPM.',
        '..PPPLLLPPP.',
        '..PPLLLLLPPM',
        '..MPPPPPPP..',
        '...KKKKKK...',
        '............'
      ],
      happy: [
        'M..MM..MM..M',
        'MM.PPLLLP.MM',
        '.MPPPLLLPPM.',
        'M.PPWLWPPW.M',
        '..PPPLLLPPP.',
        '...PPLLLPP..',
        '.MPPLLLLLPM.',
        '..PPLLLLLPP.',
        '..PPLLLLLPPM',
        '...PPPPPPP..',
        '..PP...PP...',
        '..KK...KK...'
      ]
    }
  },
  jumper: {
    id: 'jumper',
    name: 'Jumper Bot',
    group: 'retro',
    tagline: 'Retro platformer bot hopping over blockers.',
    accent: '#ef4444',
    pitchOffset: 1.1,
    ascii: {
      active: ['[▀■_■]', '[▀■_■]^', '[▀-_-]', '[▀■_■]!'],
      typing: ['[▀■_■]⌨', '[▀^_ ^]»', '[▀✧_✧]⌨'],
      sleepy: ['[▀-_-]z', '[▀-_-] zZ'],
      celebrate: ['\\[▀✧_✧]/', '[▀■_■]★'],
      warning: ['[▀o_o]!', '[▀•_•]?'],
      critical: ['[▀X_X]!', '[▀;_;]!']
    },
    quips: ['boing! 1-UP', 'jumped that bug', 'star power ready', 'level cleared!', 'speedrun PR'],
    palette: {
      K: '#111827',
      R: '#ef4444',
      B: '#2563eb',
      Y: '#facc15',
      S: '#fde68a',
      E: '#0f172a',
      M: '#78350f'
    },
    frames: {
      idle0: [
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..RRSSSSSSK.',
        '..KSEESSSK..',
        '..KSSSMSSK..',
        '..KSSSSSSK..',
        '..RRBBBBBR..',
        '.RBYBBBBYBR.',
        '..BBBBBBBB..',
        '..BBB..BBB..',
        '..MMM..MMM..',
        '..KKK..KKK..'
      ],
      idle1: [
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..RRSSSSSSK.',
        '..KSSESSSK..',
        '..KSSSMSSK..',
        '..KSSSSSSK..',
        '..RRBBBBBR..',
        '.RBYBBBBYBR.',
        '..BBBBBBBB..',
        '..BBB..BBB..',
        '..MMM..MMM..',
        '..KKK..KKK..'
      ],
      walk0: [
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..RRSSSSSSK.',
        '..KSEESSSK..',
        '..KSSSMSSK..',
        '..KSSSSSSK..',
        '.RRBBBBBRR..',
        '..BYBBBBYB..',
        '..BBBBBBBB..',
        '.BBB...BBB..',
        '.MMM...MMM..',
        '.KKK...KKK..'
      ],
      walk1: [
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..RRSSSSSSK.',
        '..KSEESSSK..',
        '..KSSSMSSK..',
        '..KSSSSSSK..',
        '..RRBBBBBRR.',
        '..BYBBBBYB..',
        '..BBBBBBBB..',
        '...BBB..BBB.',
        '...MMM..MMM.',
        '...KKK..KKK.'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..KSSKKSSK..',
        '..KSSSMSSK..',
        '.RBYBBBBYBR.',
        '..BBBBBBBB..',
        '..MMM..MMM..',
        '..KKKKKKKK..'
      ],
      happy: [
        '..YY.RR.YY..',
        '..RRRRRRRR..',
        '..RRSSSSSSK.',
        '..KSEESSSK..',
        '..KSSSMSSK..',
        '.KKSSSSSSKK.',
        'R.RRBBBBBR.R',
        '..BYBBBBYB..',
        '..BBBBBBBB..',
        '..BBB..BBB..',
        '..MMM..MMM..',
        '..KKK..KKK..'
      ]
    }
  },
  slime: {
    id: 'slime',
    name: 'Slime Blob',
    group: 'retro',
    tagline: 'Squishy RPG buddy glowing in your IDE.',
    accent: '#22d3ee',
    pitchOffset: 1.3,
    ascii: {
      active: ['( •‿• )', '( ◠‿◠ )', '( •-• )', '( •‿• )~'],
      typing: ['( •‿• )⌨', '( >‿< )»', '( ✧‿✧ )⌨'],
      sleepy: ['( -‿- )z', '( -‿- ) zZ'],
      celebrate: ['\\( ✧‿✧ )/', '( ◠‿◠ )✦'],
      warning: ['( •_• )!', '( °o° )?'],
      critical: ['( ;_; )!', '( >_< )!']
    },
    quips: ['blorb! +5 XP', 'squishy but fast', 'no bugs absorbed', 'level up!', 'jiggle physics on'],
    palette: {
      K: '#0f172a',
      C: '#22d3ee',
      G: '#00ff88',
      D: '#0891b2',
      W: '#ecfeff',
      E: '#0f172a'
    },
    frames: {
      idle0: [
        '.....KK.....',
        '....KGGK....',
        '...KCCCCK...',
        '..KCWCCCCK..',
        '..KCCCCGGK..',
        '.KCCCECECCK.',
        '.KCCCCCCCCK.',
        'KCCCGCCCGCCK',
        'KCCDDDDDDCCK',
        'KDDDDDDDDDDK',
        '.KDDDDDDDDK.',
        '..KKKKKKKK..'
      ],
      idle1: [
        '............',
        '.....KK.....',
        '....KGGK....',
        '...KCCCCK...',
        '..KCWCCCCK..',
        '.KCCCKCKCCK.',
        '.KCCCCCCCCK.',
        'KCCCGCCCGCCK',
        'KCCDDDDDDCCK',
        'KDDDDDDDDDDK',
        '.KDDDDDDDDK.',
        '..KKKKKKKK..'
      ],
      walk0: [
        '.....KK.....',
        '....KGGK....',
        '...KCCCCK...',
        '..KCWCCCCK..',
        '..KCCCCGGK..',
        '.KCCCECECCK.',
        '.KCCCCCCCCK.',
        'KCCCGCCCGCCK',
        'KDDDDDDDDDDK',
        '.KDDDDDDDDK.',
        '..KKKKKKKK..',
        '............'
      ],
      walk1: [
        '............',
        '............',
        '....KKKK....',
        '..KKCCCCKK..',
        '.KCWCCCCGGK.',
        'KCCCECECCCCK',
        'KCCCCCCCCCCK',
        'KCCCGCCCGCCK',
        'KDDDDDDDDDDK',
        'KDDDDDDDDDDK',
        '.KKKKKKKKKK.',
        '............'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '............',
        '............',
        '...KKKKKK...',
        '..KCWCCCCK..',
        '.KCCCKCKCCK.',
        'KCCCCCCCCCCK',
        'KDDDDDDDDDDK',
        '.KDDDDDDDDK.',
        '..KKKKKKKK..'
      ],
      happy: [
        '..GG.KK.GG..',
        '....KGGK....',
        '...KCCCCK...',
        '..KCWCCCCK..',
        '.KCCWCCWCCK.',
        '.KCCCCCCCCK.',
        'KCCCGCCCGCCK',
        'KCCDDDDDDCCK',
        '.KDDDDDDDDK.',
        '..KKKKKKKK..',
        '............',
        '............'
      ]
    }
  },
  ghostie: {
    id: 'ghostie',
    name: 'Ghostie',
    group: 'retro',
    tagline: 'Floating silently through late-night diffs.',
    accent: '#a78bfa',
    pitchOffset: 1.5,
    ascii: {
      active: ['ᗣ(o.o)', 'ᗣ(o.o)~', 'ᗣ(-.-)', 'ᗣ(•.•)'],
      typing: ['ᗣ(o.o)⌨', 'ᗣ(>.<)»', 'ᗣ(✧.✧)⌨'],
      sleepy: ['ᗣ(-.-)z', 'ᗣ(-.-) zZ'],
      celebrate: ['\\ᗣ(✧.✧)/', 'ᗣ(o.o)✦'],
      warning: ['ᗣ(O.O)!', 'ᗣ(•_•)?'],
      critical: ['ᗣ(X.X)!', 'ᗣ(;.;)!']
    },
    quips: ['boo! unused var', 'haunting old TODOs', 'spooky fast build', 'no ghost code here', 'floating past bugs'],
    palette: {
      K: '#1e1b4b',
      W: '#f5f3ff',
      L: '#ddd6fe',
      P: '#8b5cf6',
      E: '#312e81',
      C: '#38bdf8'
    },
    frames: {
      idle0: [
        '...PPPPPP...',
        '..PWWWWWWP..',
        '.PWWWWWWWWP.',
        '.PWWCEEWECP.',
        '.PWWCEEWECP.',
        '.PWWWWWWWWP.',
        '.PWWWWWWWWP.',
        '.PWWLLLLWWP.',
        '.PWWWWWWWWP.',
        '.PW.PWWP.WP.',
        '.P..PPPP..P.',
        '............'
      ],
      idle1: [
        '............',
        '...PPPPPP...',
        '..PWWWWWWP..',
        '.PWWWWWWWWP.',
        '.PWWCEEWECP.',
        '.PWWCEEWECP.',
        '.PWWWWWWWWP.',
        '.PWWWWWWWWP.',
        '.PWWLLLLWWP.',
        '.PWWWWWWWWP.',
        '..P.PWWP.P..',
        '...PP..PP...'
      ],
      walk0: [
        '...PPPPPP...',
        '..PWWWWWWP..',
        '.PWWWWWWWWP.',
        '.PWWECWWECP.',
        '.PWWECWWECP.',
        '.PWWWWWWWWP.',
        '.PWWWWWWWWP.',
        '.PWWLLLLWWP.',
        '.PWWWWWWWWP.',
        '.PWP.WW.PWP.',
        '............',
        '............'
      ],
      walk1: [
        '............',
        '...PPPPPP...',
        '..PWWWWWWP..',
        '.PWWWWWWWWP.',
        '.PWWCEWWCEP.',
        '.PWWCEWWCEP.',
        '.PWWWWWWWWP.',
        '.PWWWWWWWWP.',
        '.PWWLLLLWWP.',
        '.PWWWWWWWWP.',
        '.PW.PPPP.WP.',
        '............'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '...PPPPPP...',
        '..PWWWWWWP..',
        '.PWWWWWWWWP.',
        '.PWWKWWKWWP.',
        '.PWWWWWWWWP.',
        '.PWWLLLLWWP.',
        '.PWWWWWWWWP.',
        '..P.PPPP.P..',
        '............'
      ],
      happy: [
        '.CC.PPPP.CC.',
        '..PWWWWWWP..',
        '.PWWWWWWWWP.',
        '.PWWCWWCWWP.',
        '.PWWWWWWWWP.',
        'PPWWWWWWWWPP',
        '.PWWLLLLWWP.',
        '.PWWWWWWWWP.',
        '.PWWWWWWWWP.',
        '.PW.PWWP.WP.',
        '............',
        '............'
      ]
    }
  },
  invader: {
    id: 'invader',
    name: 'Neon Invader',
    group: 'retro',
    tagline: '8-bit pixel classic guarding your rate limits.',
    accent: '#9d4edd',
    pitchOffset: 0.9,
    ascii: {
      active: ['/-_-\\', '\\-_-/', '/o_o\\', '👾'],
      typing: ['/o_o\\⌨', '\\✧_✧/»', '/■_■\\⌨'],
      sleepy: ['/-_-\\z', '/-_-\\ zZ'],
      celebrate: ['\\✧_✧/✦', '/^_ ^\\★'],
      warning: ['/O_O\\!', '\\!_!/'],
      critical: ['/X_X\\!', '\\;_;/!']
    },
    quips: ['pew pew! linted', 'wave 0x0A cleared', 'high score mindset', 'arcade mode on', 'pixels aligned'],
    palette: {
      K: '#09090b',
      M: '#c084fc',
      C: '#00f0ff',
      G: '#00ff88',
      E: '#0f172a'
    },
    frames: {
      idle0: [
        '..M......M..',
        '...M....M...',
        '..MMMMMMMM..',
        '.MMCMMMCMMM.',
        'MMMMMMMMMMMM',
        'M.MMMMMMMM.M',
        'M.M......M.M',
        '...MM..MM...',
        '............',
        '............',
        '............',
        '............'
      ],
      idle1: [
        '..M......M..',
        'M..M....M..M',
        'M.MMMMMMMM.M',
        'MMMCMMMCMMMM',
        'MMMMMMMMMMMM',
        '.MMMMMMMMMM.',
        '..M......M..',
        '.M........M.',
        '............',
        '............',
        '............',
        '............'
      ],
      walk0: [
        '..G......G..',
        '...G....G...',
        '..GGGGGGGG..',
        '.GGCEGGCEGG.',
        'GGGGGGGGGGGG',
        'G.GGGGGGGG.G',
        'G.G......G.G',
        '...GG..GG...',
        '............',
        '............',
        '............',
        '............'
      ],
      walk1: [
        '..G......G..',
        'G..G....G..G',
        'G.GGGGGGGG.G',
        'GGGCEGGCEGGG',
        'GGGGGGGGGGGG',
        '.GGGGGGGGGG.',
        '..G......G..',
        '.G........G.',
        '............',
        '............',
        '............',
        '............'
      ],
      sleep: [
        '............',
        '............',
        '..MMMMMMMM..',
        '.MMKMMMMKMM.',
        'MMMMMMMMMMMM',
        '.MMMMMMMMMM.',
        '..M......M..',
        '............',
        '............',
        '............',
        '............',
        '............'
      ],
      happy: [
        'C.M..CC..M.C',
        '..MMMMMMMM..',
        '.MMCMMMCMMM.',
        'MMMMMMMMMMMM',
        'M.MMMMMMMM.M',
        'M..M....M..M',
        '...GG..GG...',
        '............',
        '............',
        '............',
        '............',
        '............'
      ]
    }
  },
  knight: {
    id: 'knight',
    name: 'Pixel Knight',
    group: 'retro',
    tagline: 'Shields prod from regressions.',
    accent: '#e2e8f0',
    pitchOffset: 0.85,
    ascii: {
      active: ['[=•_•]†', '[=•_•]⚔', '[=-_-]†', '[=•_•]🛡'],
      typing: ['[=•_•]⌨', '[=ò_ó]⚔', '[=✧_✧]⌨'],
      sleepy: ['[=-_-]z', '[=-_-] zZ'],
      celebrate: ['\\[=✧_✧]⚔', '[=•_•]★'],
      warning: ['[=O_O]!', '[=•_•]🛡!'],
      critical: ['[=X_X]!', '[=;_;]⚔!']
    },
    quips: ['prod is defended', 'for clean commits!', 'shield wall: tests', 'bug vanquished', 'onward, dev!'],
    palette: {
      K: '#0f172a',
      S: '#cbd5e1',
      W: '#f8fafc',
      D: '#64748b',
      R: '#ef4444',
      B: '#3b82f6',
      G: '#facc15',
      C: '#38bdf8'
    },
    frames: {
      idle0: [
        '....RRR.....',
        '...RRRRR...C',
        '...SSSSSS..C',
        '..SWWWWWSS.C',
        '..SKKKKKSS.C',
        '..SKCKCKSS.G',
        '..BBBBBBBB.K',
        '.GGSBSSBSGG.',
        '.GBBSSSSBB..',
        '..DDSSSSDD..',
        '..SS....SS..',
        '..KK....KK..'
      ],
      idle1: [
        '...RRRRR....',
        '....RRR....C',
        '...SSSSSS..C',
        '..SWWWWWSS.C',
        '..SKKKKKSS.C',
        '..SKCKCKSS.G',
        '..BBBBBBBB.K',
        '.GGSBSSBSGG.',
        '.GBBSSSSBB..',
        '..DDSSSSDD..',
        '..SS....SS..',
        '..KK....KK..'
      ],
      walk0: [
        '....RRR.....',
        '...RRRRR...C',
        '...SSSSSS..C',
        '..SWWWWWSS.C',
        '..SKKKKKSS.C',
        '..SKCKCKSS.G',
        '..BBBBBBBB.K',
        '.GGSBSSBSGG.',
        '.GBBSSSSBB..',
        '..DDSSSSDD..',
        '.SS.....SS..',
        '.KK.....KK..'
      ],
      walk1: [
        '....RRR.....',
        '...RRRRR...C',
        '...SSSSSS..C',
        '..SWWWWWSS.C',
        '..SKKKKKSS.C',
        '..SKCKCKSS.G',
        '..BBBBBBBB.K',
        '.GGSBSSBSGG.',
        '.GBBSSSSBB..',
        '..DDSSSSDD..',
        '...SS...SS..',
        '...KK...KK..'
      ],
      sleep: [
        '............',
        '............',
        '............',
        '....RRR.....',
        '...SSSSSS...',
        '..SWWWWWSS..',
        '..SKKKKKSS..',
        '..SKKSSKSS..',
        '.GGSBSSBSGG.',
        '..DDSSSSDD..',
        '..KKKKKKKK..',
        '............'
      ],
      happy: [
        'G...RRR...GC',
        '...RRRRR...C',
        '...SSSSSS..C',
        '..SWWWWWSS.C',
        '..SKCKCKSS.G',
        '.KBBBBBBBBK.',
        '.GGSBSSBSGG.',
        '..BBSSSSBB..',
        '..DDSSSSDD..',
        '..SS....SS..',
        '..KK....KK..',
        '............'
      ]
    }
  },
  'codex-bot': {
    id: 'codex-bot',
    name: 'Silver Codex Bot',
    group: 'familiar',
    provider: 'openai',
    tagline: 'GPT Codex familiar. Calm, crisp, silver glow.',
    accent: '#e2e8f0',
    pitchOffset: 1.05,
    ascii: {
      active: ['[•_•]', '[•_•]o', '[-_-]', '[•_•]~'],
      typing: ['[▪_▪]⌨', '[°_°]»', '[✧_✧]⌨'],
      sleepy: ['[-_-]z', '[-_-] zZ'],
      celebrate: ['\\[✧_✧]/', '[•_•]✦'],
      warning: ['[o_o]!', '[!_!]'],
      critical: ['[x_x]!', '[;_ ;]!']
    },
    quips: ['Codex standing by', 'AST parsed cleanly', 'context synced', 'silver pulse steady', 'ready to patch!'],
    palette: {
      K: '#0f172a',
      S: '#cbd5e1',
      W: '#f8fafc',
      D: '#64748b',
      C: '#38bdf8',
      G: '#00ff88'
    },
    frames: {
      idle0: [
        '.....C......',
        '.....D......',
        '..SSSSSSSS..',
        '.SWWWWWWWWS.',
        '.SKKKKKKKKS.',
        '.SKCWWWWCKS.',
        '.SKKKKKKKKS.',
        '..SSSSSSSS..',
        '.DDSSGGSSDD.',
        '..SSSSSSSS..',
        '..DD....DD..',
        '..KK....KK..'
      ],
      idle1: [
        '.....G......',
        '.....D......',
        '..SSSSSSSS..',
        '.SWWWWWWWWS.',
        '.SKKKKKKKKS.',
        '.SKKWWWWKKS.',
        '.SKKKKKKKKS.',
        '..SSSSSSSS..',
        '.DDSSCCSSDD.',
        '..SSSSSSSS..',
        '..DD....DD..',
        '..KK....KK..'
      ],
      walk0: [
        '.....C......',
        '.....D......',
        '..SSSSSSSS..',
        '.SWWWWWWWWS.',
        '.SKKKKKKKKS.',
        '.SKCWWWWCKS.',
        '.SKKKKKKKKS.',
        '..SSSSSSSS..',
        '.DDSSGGSSDD.',
        '..SSSSSSSS..',
        '.DD.....DD..',
        '.KK.....KK..'
      ],
      walk1: [
        '.....C......',
        '.....D......',
        '..SSSSSSSS..',
        '.SWWWWWWWWS.',
        '.SKKKKKKKKS.',
        '.SKCWWWWCKS.',
        '.SKKKKKKKKS.',
        '..SSSSSSSS..',
        '.DDSSGGSSDD.',
        '..SSSSSSSS..',
        '...DD...DD..',
        '...KK...KK..'
      ],
      sleep: [
        '............',
        '............',
        '.....D......',
        '..SSSSSSSS..',
        '.SWWWWWWWWS.',
        '.SKKKKKKKKS.',
        '.SKDDKKDDKS.',
        '..SSSSSSSS..',
        '.DDSSDDSSDD.',
        '..KKKKKKKK..',
        '............',
        '............'
      ],
      happy: [
        '.C...G...C..',
        '.....D......',
        '..SSSSSSSS..',
        '.SWWWWWWWWS.',
        '.SKGWWWWGKS.',
        '.SKKKKKKKKS.',
        'K.SSSSSSSS.K',
        '.DDSSCCSSDD.',
        '..SSSSSSSS..',
        '..DD....DD..',
        '..KK....KK..',
        '............'
      ]
    }
  },
  'agy-bird': {
    id: 'agy-bird',
    name: 'Rainbow AGY Bird',
    group: 'familiar',
    provider: 'gemini',
    tagline: 'AntiGravity familiar soaring across workspaces.',
    accent: '#4285f4',
    pitchOffset: 1.45,
    ascii: {
      active: ['(^>^)', '(~>^)', '(- > -)', '(^>^)♪'],
      typing: ['(^>^)⌨', '(✧>^)»', '(•>•)⌨'],
      sleepy: ['(->-)z', '(->-) zZ'],
      celebrate: ['\\(✧>✧)/', '(^>^)✦'],
      warning: ['(o>o)!', '(•>?)'],
      critical: ['(x>x)!', '(;>;)!']
    },
    quips: ['AntiGravity lifted!', 'zero-G context', 'flying smooth', 'blue/gold/green go!', 'birdseye diff view'],
    palette: {
      K: '#0f172a',
      B: '#4285f4',
      O: '#ff8a1f',
      Y: '#fbbc04',
      G: '#34a853',
      W: '#ffffff',
      E: '#0f172a'
    },
    frames: {
      idle0: [
        '.....BB.....',
        '....BBBB....',
        '...BWBWWB...',
        '..BBBEBBBBY.',
        '..BBBBBBBYY.',
        '.GGOOBBBOOG.',
        '.GGGBBBGGGG.',
        '..GGGGGGGG..',
        '...YYYYYY...',
        '...O...O....',
        '..OO...OO...',
        '............'
      ],
      idle1: [
        '.....BB.....',
        '....BBBB....',
        '...BWBWWB...',
        '..BBBEBBBBY.',
        '.GGBBBBBBYY.',
        'GGGOOBBBOOG.',
        '..GGBBBGGGG.',
        '..GGGGGGGG..',
        '...YYYYYY...',
        '...O...O....',
        '..OO...OO...',
        '............'
      ],
      walk0: [
        '.....BB.....',
        '....BBBB....',
        '...BWBWWB...',
        '..BBBEBBBBY.',
        '..BBBBBBBYY.',
        '.GGOOBBBOOG.',
        '.GGGBBBGGGG.',
        '..GGGGGGGG..',
        '...YYYYYY...',
        '..O....O....',
        '.OO....OO...',
        '............'
      ],
      walk1: [
        '.....BB.....',
        '....BBBB....',
        '...BWBWWB...',
        '..BBBEBBBBY.',
        '..BBBBBBBYY.',
        '.GGOOBBBOOG.',
        '.GGGBBBGGGG.',
        '..GGGGGGGG..',
        '...YYYYYY...',
        '....O...O...',
        '....OO..OO..',
        '............'
      ],
      sleep: [
        '............',
        '............',
        '.....BB.....',
        '....BBBB....',
        '...BBKKBB...',
        '..BBBBBBBBY.',
        '.GGOOBBBOOG.',
        '..GGGGGGGG..',
        '...YYYYYY...',
        '...OOOOOO...',
        '............',
        '............'
      ],
      happy: [
        '.Y...BB...G.',
        'G...BBBB...Y',
        '...BWBWWB...',
        '..BBBEBBBBY.',
        'GGGBBBBBBYY.',
        '.GGOOBBBOOG.',
        '..GGGGGGGG..',
        '...YYYYYY...',
        '...O...O....',
        '..OO...OO...',
        '............',
        '............'
      ]
    }
  },
  'claude-crab': {
    id: 'claude-crab',
    name: 'Coral Claude Crab',
    group: 'familiar',
    provider: 'claude',
    tagline: 'Claude Code familiar snipping edge cases.',
    accent: '#d97757',
    pitchOffset: 1.2,
    ascii: {
      active: ['(V)•ᴗ•(V)', '(v)•ᴗ•(v)', '(V)-ᴗ-(V)', '(V)•ᴗ•(V)♪'],
      typing: ['(V)•ᴗ•(V)⌨', '(V)`ᴗ´(V)»', '(V)✧ᴗ✧(V)⌨'],
      sleepy: ['(v)-ᴗ-(v)z', '(v)-ᴗ-(v) zZ'],
      celebrate: ['\\(V)✧ᴗ✧(V)/', '(V)•ᴗ•(V)✦'],
      warning: ['(V)•_•(V)!', '(V)o_o(V)?'],
      critical: ['(V);_;(V)!', '(V)X_X(V)!']
    },
    quips: ['snip snip, fixed!', 'Claude is humming', 'clean reasoning', 'coral power steady', 'crab walk deploy'],
    palette: {
      K: '#271410',
      C: '#d97757',
      L: '#f5a524',
      Y: '#fcd581',
      D: '#9a3412',
      E: '#0f172a',
      W: '#fff7ed'
    },
    frames: {
      idle0: [
        'LL........LL',
        'CL........LC',
        '.CC.CCCC.CC.',
        '..CCCCCCCC..',
        '.CCECCCCECC.',
        '.CCWCCCCWCC.',
        '.CCLLLLLLCC.',
        '..CDDDDDDC..',
        '.C.C.CC.C.C.',
        'C..C.CC.C..C',
        'K..K.KK.K..K',
        '............'
      ],
      idle1: [
        '............',
        'LL........LL',
        'CL.CCCCCC.LC',
        '..CCCCCCCC..',
        '.CCECCCCECC.',
        '.CCWCCCCWCC.',
        '.CCLLLLLLCC.',
        '..CDDDDDDC..',
        '.C.C.CC.C.C.',
        'C..C.CC.C..C',
        'K..K.KK.K..K',
        '............'
      ],
      walk0: [
        'LL........LL',
        'CL........LC',
        '.CC.CCCC.CC.',
        '..CCCCCCCC..',
        '.CCECCCCECC.',
        '.CCWCCCCWCC.',
        '.CCLLLLLLCC.',
        '..CDDDDDDC..',
        'C..C.CC.C..C',
        '.C.C.CC.C.C.',
        '.K.K.KK.K.K.',
        '............'
      ],
      walk1: [
        'LL........LL',
        'CL........LC',
        '.CC.CCCC.CC.',
        '..CCCCCCCC..',
        '.CCECCCCECC.',
        '.CCWCCCCWCC.',
        '.CCLLLLLLCC.',
        '..CDDDDDDC..',
        '.C.C.CC.C.C.',
        'C..C.CC.C..C',
        'K..K.KK.K..K',
        '............'
      ],
      sleep: [
        '............',
        '............',
        '............',
        'LL..CCCC..LL',
        '.CCKCCCCKCC.',
        '.CCLLLLLLCC.',
        '..CDDDDDDC..',
        '.C.C.CC.C.C.',
        '.K.K.KK.K.K.',
        '............',
        '............',
        '............'
      ],
      happy: [
        'YY..LL..LL.Y',
        'LL.CCCCCC.LL',
        '.CCWCCCCWCC.',
        '.CCWCCCCWCC.',
        '..CCCCCCCC..',
        '.CCLLLLLLCC.',
        '..CDDDDDDC..',
        '.C.C.CC.C.C.',
        'C..C.CC.C..C',
        'K..K.KK.K..K',
        '............',
        '............'
      ]
    }
  }
};

export function isCompanionId(value: unknown): value is CompanionId {
  return typeof value === 'string' && COMPANION_IDS.includes(value as CompanionId);
}

export function nextCompanionId(current: CompanionId): CompanionId {
  const idx = COMPANION_IDS.indexOf(current);
  return COMPANION_IDS[(idx + 1) % COMPANION_IDS.length];
}

export function pickCharacterForContext(
  setting: 'auto' | CompanionId,
  rotationIndex: number,
  busyProviders: AIProvider[] = []
): CompanionId {
  if (setting !== 'auto' && isCompanionId(setting)) return setting;
  if (busyProviders.length > 0 && rotationIndex % 3 === 0) {
    return COMPANION_PROVIDER_FAMILIAR[busyProviders[rotationIndex % busyProviders.length]];
  }
  return COMPANION_IDS[Math.abs(rotationIndex) % COMPANION_IDS.length];
}

export function getStatusBarFrames(id: CompanionId, mood: CompanionMood): string[] {
  const meta = COMPANION_ROSTER[id] ?? COMPANION_ROSTER.cat;
  if (mood === 'frozen') return [meta.ascii.sleepy[0] ?? meta.ascii.active[0]];
  return meta.ascii[mood] ?? meta.ascii.active;
}

export function formatStatusBarText(state: Pick<CompanionState, 'activeCharacter' | 'mood' | 'isLateNight'>, frameIndex: number): string {
  const frames = getStatusBarFrames(state.activeCharacter, state.mood);
  const frame = frames[Math.abs(frameIndex) % frames.length] ?? '(=^･ω･^=)';
  const suffix = state.isLateNight && state.mood !== 'critical' && state.mood !== 'warning' ? ' ☕' : '';
  return `${frame}${suffix}`;
}

export function getTickIntervalMs(frequency: CompanionFrequency, mood: CompanionMood): number {
  if (mood === 'typing' || mood === 'celebrate') return 1200;
  if (frequency === 'lively') return 1800;
  if (frequency === 'calm') return 3600;
  return 2600;
}

/** Builds a crisp merged-rect SVG for a 12x12 pixel frame. */
export function buildPixelSpriteSvg(
  id: CompanionId,
  frame: keyof CompanionMeta['frames'] = 'idle0',
  size = 28
): string {
  const meta = COMPANION_ROSTER[id] ?? COMPANION_ROSTER.cat;
  const rows = meta.frames[frame] ?? meta.frames.idle0;
  const height = rows.length;
  const width = rows[0]?.length ?? 12;
  const rects: string[] = [];

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !meta.palette[ch]) {
        x++;
        continue;
      }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      rects.push(`<rect x="${x}" y="${y}" width="${span}" height="1" fill="${meta.palette[ch]}"/>`);
      x += span;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}
