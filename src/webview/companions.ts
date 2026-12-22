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

export const COMPANION_STYLES = `
    /* ─── Minified Roaming Companions along each Provider Card Top Ledge ─── */
    .provider-column {
      position: relative;
      overflow: visible;
    }

    .companion-perch {
      position: absolute;
      top: -22px;
      left: 16px;
      right: 16px;
      height: 24px;
      pointer-events: none;
      z-index: 6;
      overflow: visible;
    }

    .companion-actor {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: auto;
      cursor: pointer;
      user-select: none;
      will-change: transform;
      transform-origin: center bottom;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.6));
      transition: filter 160ms ease;
    }

    .companion-actor:hover {
      filter: drop-shadow(0 0 7px var(--c-accent, #00ff88)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.6));
      z-index: 20;
    }

    .companion-sprite {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      transform-origin: center bottom;
    }

    .companion-sprite svg {
      display: none;
      image-rendering: pixelated;
      /* Facing lives here, not in the keyframes: easing between flipped transforms passes through zero width. */
      transform: scaleX(var(--dir, 1));
    }

    .companion-sprite svg.is-shown {
      display: block;
    }

    .companion-actor.anim-bob .companion-sprite {
      animation: companionBob 1.4s ease-in-out infinite;
    }

    .companion-actor.anim-walk .companion-sprite {
      animation: companionWalk 0.6s ease-in-out infinite;
    }

    .companion-actor.anim-typing .companion-sprite {
      animation: companionType 0.52s ease-in-out infinite;
    }

    .companion-actor.anim-sleep .companion-sprite {
      animation: companionSleep 2.8s ease-in-out infinite;
    }

    .companion-actor.anim-jump .companion-sprite {
      animation: companionJump 0.48s cubic-bezier(0.22, 1, 0.36, 1) 1;
    }

    .companion-actor.is-frozen .companion-sprite {
      animation: none !important;
      opacity: 0.72;
    }

    @keyframes companionBob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-2px); }
    }

    @keyframes companionWalk {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50% { transform: translateY(-3px) rotate(2deg); }
    }

    @keyframes companionType {
      0%, 100% { transform: translateY(0) scaleY(1); }
      50% { transform: translateY(-3px) scaleY(0.92); }
    }

    @keyframes companionSleep {
      0%, 100% { transform: scaleY(1) scaleX(1); }
      50% { transform: scaleY(0.9) scaleX(1.05); }
    }

    @keyframes companionJump {
      0% { transform: translateY(0) scaleY(0.86); }
      40% { transform: translateY(-13px) scaleY(1.08); }
      75% { transform: translateY(-2px) scaleY(0.94); }
      100% { transform: translateY(0) scaleY(1); }
    }

    .companion-bubble {
      position: absolute;
      bottom: calc(100% + 2px);
      left: 50%;
      transform: translateX(-50%) translateY(3px);
      white-space: nowrap;
      background: rgba(8, 12, 22, 0.94);
      border: 1px solid var(--c-accent, rgba(0, 255, 136, 0.48));
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 9px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 6px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
      opacity: 0;
      pointer-events: none;
      transition: opacity 160ms ease, transform 160ms ease;
      z-index: 30;
    }

    .companion-bubble::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border: 3px solid transparent;
      border-top-color: var(--c-accent, rgba(0, 255, 136, 0.48));
    }

    .companion-bubble.is-visible {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    .companion-particle {
      position: absolute;
      bottom: 20px;
      left: 50%;
      font-family: var(--font-mono);
      font-size: 9px;
      font-weight: 700;
      color: var(--c-accent, #00ff88);
      pointer-events: none;
      z-index: 25;
      animation: companionMiniFloat 0.9s ease-out forwards;
      text-shadow: 0 0 6px rgba(0, 0, 0, 0.8);
    }

    @keyframes companionMiniFloat {
      0% { opacity: 1; transform: translate(calc(-50% + var(--dx, 0px)), 0) scale(0.85); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--dx, 0px)), -18px) scale(1.1); }
    }

    @media (max-width: 560px) {
      .companion-perch {
        top: -21px;
        left: 14px;
        right: 14px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .companion-sprite,
      .companion-particle {
        animation: none !important;
      }
    }
`;

export function buildCompanionClientPayload(): string {
  const compact: Record<
    string,
    {
      id: string;
      name: string;
      group: string;
      provider?: string;
      accent: string;
      pitchOffset: number;
      quips: string[];
      palette: Record<string, string>;
      frames: CompanionMeta['frames'];
    }
  > = {};
  for (const id of COMPANION_IDS) {
    const m = COMPANION_ROSTER[id];
    compact[id] = {
      id: m.id,
      name: m.name,
      group: m.group,
      provider: m.provider,
      accent: m.accent,
      pitchOffset: m.pitchOffset,
      quips: m.quips,
      palette: m.palette,
      frames: m.frames
    };
  }
  return JSON.stringify({
    ids: COMPANION_IDS,
    roster: compact,
    providerFamiliar: COMPANION_PROVIDER_FAMILIAR,
    wellnessQuips: WELLNESS_QUIPS,
    lateNightQuips: LATE_NIGHT_QUIPS,
    celebrateQuips: CELEBRATE_QUIPS
  });
}

export const COMPANION_SCRIPT = `
    // ─── Minified Roaming Companions on Codex / AntiGravity / Claude Cards ───
    const COMPANION_DATA = ${buildCompanionClientPayload()};
    const MINI_WONDER_GLYPHS = ['?', '...', '{}', '0x1', ';', '♪', '✦', '[]'];
    const MINI_BUSY_GLYPHS = ['⚡', '</>', '++', '0xF', '★'];
    const MINI_CARD_BUDDIES = {
      openai: ['cat', 'knight', 'jumper'],
      gemini: ['axolotl', 'slime', 'duck'],
      claude: ['fox', 'shiba', 'ghostie', 'invader']
    };

    function renderPixelSvg(id, frameName, size) {
      const meta = COMPANION_DATA.roster[id] || COMPANION_DATA.roster.cat;
      const rows = meta.frames[frameName] || meta.frames.idle0;
      const h = rows.length;
      const w = (rows[0] || '').length || 12;
      let out = '';
      for (let y = 0; y < h; y++) {
        const row = rows[y];
        let x = 0;
        while (x < row.length) {
          const ch = row[x];
          const color = meta.palette[ch];
          if (ch === '.' || !color) { x++; continue; }
          let span = 1;
          while (x + span < row.length && row[x + span] === ch) span++;
          out += '<rect x="' + x + '" y="' + y + '" width="' + span + '" height="1" fill="' + color + '"/>';
          x += span;
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + size + '" height="' + size + '" shape-rendering="crispEdges" aria-hidden="true">' + out + '</svg>';
    }

    function pickMini(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    const SPRITE_POSES = ['idle0', 'idle1', 'walk0', 'walk1', 'sleep', 'happy'];

    class CompanionEngine {
      constructor() {
        this.tracks = {
          openai: document.getElementById('perch-openai'),
          gemini: document.getElementById('perch-gemini'),
          claude: document.getElementById('perch-claude')
        };
        this.groups = { openai: [], gemini: [], claude: [] };
        this.busy = { openai: false, gemini: false, claude: false };
        this.compState = null;
        this.frameToggle = 0;
        this.loopId = null;
        this.lastStepAt = 0;
        this.pointerX = 0;
        this.built = false;

        window.addEventListener('pointermove', (e) => { this.pointerX = e.clientX; }, { passive: true });
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) this.stopLoop();
          else this.syncLoop();
        });
        reduceMotion.addEventListener?.('change', () => {
          this.refreshAll();
          this.syncLoop();
        });
      }

      isPerchesEnabled() {
        const mode = this.compState?.settings?.mode || 'all';
        return mode === 'all' || mode === 'perches';
      }

      setBusy(provider, busy) {
        if (this.busy[provider] === busy) return;
        this.busy[provider] = busy;
        this.groups[provider].forEach((a) => this.refreshActor(a));
      }

      setFrame(actor, pose) {
        if (actor.pose === pose) return;
        actor.pose = pose;
        actor.poses.forEach((svg, i) => svg.classList.toggle('is-shown', SPRITE_POSES[i] === pose));
      }

      setAnim(actor, name) {
        ['anim-bob', 'anim-walk', 'anim-typing', 'anim-sleep'].forEach((c) => actor.el.classList.toggle(c, c === name));
      }

      update(nextState) {
        this.compState = nextState?.companions || {
          settings: { mode: 'all', speechBubbles: true },
          mood: 'active'
        };

        if (!this.isPerchesEnabled()) {
          ['openai', 'gemini', 'claude'].forEach((p) => {
            if (this.tracks[p]) this.tracks[p].innerHTML = '';
            this.groups[p] = [];
          });
          this.built = false;
          this.stopLoop();
          return;
        }

        if (!this.built) {
          this.buildTracks();
          this.built = true;
        }

        this.refreshAll();
        this.syncLoop();
      }

      buildTracks() {
        const now = Date.now();
        ['openai', 'gemini', 'claude'].forEach((p, pi) => {
          const track = this.tracks[p];
          if (!track) return;
          track.innerHTML = '';
          const famId = COMPANION_DATA.providerFamiliar[p];
          const buddyPool = MINI_CARD_BUDDIES[p] || ['cat'];
          const cast = [famId, buddyPool[0]];
          const trackW = Math.max(120, track.clientWidth || 260);

          this.groups[p] = cast.map((id, i) => {
            const meta = COMPANION_DATA.roster[id] || COMPANION_DATA.roster.cat;
            const size = i === 0 ? 22 : 19;
            const el = document.createElement('div');
            el.className = 'companion-actor anim-walk';
            el.style.width = (size + 2) + 'px';
            el.style.height = (size + 2) + 'px';
            el.style.setProperty('--c-accent', meta.accent);
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('aria-label', meta.name);

            const bubble = document.createElement('div');
            bubble.className = 'companion-bubble';
            const sprite = document.createElement('div');
            sprite.className = 'companion-sprite';
            // Every pose is drawn once and stacked; animating only changes which one shows.
            sprite.innerHTML = SPRITE_POSES.map((f) => renderPixelSvg(id, f, size)).join('');

            el.appendChild(bubble);
            el.appendChild(sprite);
            track.appendChild(el);

            const startX = i === 0 ? Math.min(trackW - 28, Math.round(trackW * 0.65)) : Math.max(6, Math.round(trackW * 0.18));
            const actor = {
              id,
              provider: p,
              meta,
              size,
              isPrimary: i === 0,
              track,
              el,
              sprite,
              poses: [...sprite.children],
              pose: '',
              bubble,
              x: startX,
              dir: i === 0 ? -1 : 1,
              speed: i === 0 ? 15 : 11,
              state: 'walk', // walk | wonder | sleep
              stateUntil: now + 3500 + (pi * 1200) + (i * 1800),
              nextGlyphAt: now + 3500 + Math.random() * 5000 + (pi * 900),
              bubbleTimer: null,
              jumpTimer: null
            };

            el.style.transform = 'translate3d(' + actor.x + 'px, 0, 0)';
            this.setFrame(actor, 'idle0');
            el.style.setProperty('--dir', String(actor.dir));

            const interact = (e) => {
              e?.stopPropagation();
              synth.playCompanionChirp?.(meta.pitchOffset || 1.15);
              this.jump(actor);
              this.spawnGlyph(actor, pickMini(['♥', '✦', '♪']));
              if (this.compState?.settings?.speechBubbles !== false) {
                const msg = this.busy[p]
                  ? (p === 'openai' ? 'Codex working!' : p === 'gemini' ? 'AGY working!' : 'Claude working!')
                  : pickMini(meta.quips);
                this.showBubble(actor, msg, 2200);
              }
              vscode.postMessage({ type: 'companionInteract', payload: { id } });
            };

            el.addEventListener('click', interact);
            el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); interact(); } });
            el.addEventListener('pointerenter', () => {
              const rect = el.getBoundingClientRect();
              actor.el.style.setProperty('--dir', this.pointerX < rect.left + rect.width / 2 ? '-1' : '1');
              const txt = this.busy[p]
                ? meta.name + ' · working!'
                : actor.state === 'wonder'
                ? meta.name + ' · wondering…'
                : actor.state === 'sleep' || this.compState?.mood === 'sleepy'
                ? meta.name + ' · napping zZ'
                : meta.name;
              this.showBubble(actor, txt, 0, true);
            });
            el.addEventListener('pointerleave', () => {
              actor.el.style.setProperty('--dir', String(actor.dir));
              if (!actor.bubbleTimer) actor.bubble.classList.remove('is-visible');
            });

            return actor;
          });
        });
      }

      handleEvent(payload) {
        if (!payload || !this.isPerchesEnabled()) return;
        if (payload.kind === 'celebrate' || payload.kind === 'cycle') {
          ['openai', 'gemini', 'claude'].forEach((p) => {
            this.groups[p].forEach((a) => {
              this.jump(a);
              this.spawnGlyph(a, '✦');
            });
          });
        }
      }

      showBubble(actor, text, durationMs = 2000, hoverOnly = false) {
        actor.bubble.textContent = text;
        actor.bubble.classList.add('is-visible');
        if (hoverOnly) return;
        clearTimeout(actor.bubbleTimer);
        actor.bubbleTimer = setTimeout(() => {
          actor.bubble.classList.remove('is-visible');
          actor.bubbleTimer = null;
        }, durationMs);
      }

      spawnGlyph(actor, sym) {
        if (reduceMotion.matches) return;
        const p = document.createElement('span');
        p.className = 'companion-particle';
        p.textContent = sym;
        p.style.setProperty('--dx', ((Math.random() - 0.5) * 14).toFixed(0) + 'px');
        actor.el.appendChild(p);
        setTimeout(() => p.remove(), 940);
      }

      jump(actor) {
        if (reduceMotion.matches) return;
        actor.el.classList.remove('anim-jump');
        void actor.el.offsetWidth;
        actor.el.classList.add('anim-jump');
        this.setFrame(actor, 'happy');
        clearTimeout(actor.jumpTimer);
        actor.jumpTimer = setTimeout(() => {
          actor.el.classList.remove('anim-jump');
          actor.jumpTimer = null;
          this.refreshActor(actor);
        }, 500);
      }

      refreshActor(actor) {
        const mood = this.compState?.mood || 'active';
        const isBusy = this.busy[actor.provider];
        const frozen = !isBusy && (mood === 'frozen' || reduceMotion.matches);
        actor.el.classList.toggle('is-frozen', frozen);
        if (actor.jumpTimer) return;

        if (isBusy) {
          this.setAnim(actor, 'anim-typing');
          this.setFrame(actor, this.frameToggle ? 'walk1' : 'walk0');
        } else if (mood === 'sleepy' || mood === 'frozen' || actor.state === 'sleep') {
          this.setAnim(actor, 'anim-sleep');
          this.setFrame(actor, 'sleep');
        } else if (actor.state === 'wonder') {
          this.setAnim(actor, 'anim-bob');
          this.setFrame(actor, this.frameToggle ? 'idle1' : 'idle0');
        } else {
          this.setAnim(actor, 'anim-walk');
          this.setFrame(actor, this.frameToggle ? 'walk1' : 'walk0');
        }
      }

      refreshAll() {
        ['openai', 'gemini', 'claude'].forEach((p) => {
          this.groups[p].forEach((a) => this.refreshActor(a));
        });
      }

      syncLoop() {
        const shouldRun = this.isPerchesEnabled() && !document.hidden && !reduceMotion.matches;
        if (!shouldRun) {
          this.stopLoop();
          return;
        }
        if (this.loopId) return;
        this.lastStepAt = performance.now();
        const tick = (now) => {
          const dt = Math.min(0.1, (now - this.lastStepAt) / 1000);
          this.lastStepAt = now;
          this.step(now, dt);
          this.loopId = requestAnimationFrame(tick);
        };
        this.loopId = requestAnimationFrame(tick);
      }

      stopLoop() {
        if (this.loopId) {
          cancelAnimationFrame(this.loopId);
          this.loopId = null;
        }
      }

      step(now, dt) {
        const wall = Date.now();
        const mood = this.compState?.mood || 'active';
        const hasBusy = this.busy.openai || this.busy.gemini || this.busy.claude;
        const frameMs = hasBusy ? 260 : 480;
        const nextToggle = Math.floor(now / frameMs) % 2;
        if (nextToggle !== this.frameToggle) {
          this.frameToggle = nextToggle;
          this.refreshAll();
        }

        ['openai', 'gemini', 'claude'].forEach((p) => {
          const track = this.tracks[p];
          if (!track || track.offsetParent === null) return;
          const trackW = track.clientWidth;
          if (trackW < 60) return;
          const isBusy = this.busy[p];
          const maxX = Math.max(8, trackW - 26);

          this.groups[p].forEach((a) => {
            if (!isBusy && (mood === 'frozen' || mood === 'sleepy')) {
              return;
            }

            // Pick a fresh mini behavior when timer ends
            if (wall >= a.stateUntil) {
              if (isBusy) {
                a.state = 'walk';
                a.stateUntil = wall + 2200 + Math.random() * 2000;
              } else {
                const roll = Math.random();
                if (roll < 0.34) {
                  a.state = 'wonder';
                  a.stateUntil = wall + 2200 + Math.random() * 2600;
                  if (Math.random() < 0.65) this.spawnGlyph(a, pickMini(['?', '...', '👀']));
                } else if (roll < 0.44 && !a.isPrimary) {
                  a.state = 'sleep';
                  a.stateUntil = wall + 4500 + Math.random() * 4000;
                } else {
                  a.state = 'walk';
                  if (Math.random() < 0.4) a.dir = -a.dir;
                  a.el.style.setProperty('--dir', String(a.dir));
                  a.stateUntil = wall + 3200 + Math.random() * 4200;
                }
              }
              this.refreshActor(a);
            }

            // Patrol along the card top border
            if (a.state === 'walk' || isBusy) {
              const speedMult = isBusy ? 1.85 : mood === 'typing' ? 1.35 : 1.0;
              a.x += a.dir * a.speed * speedMult * dt;
              if (a.x <= 2) {
                a.x = 2; a.dir = 1; a.el.style.setProperty('--dir', '1');
              } else if (a.x >= maxX) {
                a.x = maxX; a.dir = -1; a.el.style.setProperty('--dir', '-1');
              }
              a.el.style.transform = 'translate3d(' + a.x.toFixed(1) + 'px, 0, 0)';
            }

            // Occasional wandering / working mini glyphs
            if (wall >= a.nextGlyphAt) {
              a.nextGlyphAt = wall + (isBusy ? 2200 + Math.random() * 1800 : 7000 + Math.random() * 6000);
              const pool = isBusy ? MINI_BUSY_GLYPHS : MINI_WONDER_GLYPHS;
              if (a.state !== 'sleep') this.spawnGlyph(a, pickMini(pool));
            }
          });
        });
      }
    }

    let companionEngine = null;
`;
