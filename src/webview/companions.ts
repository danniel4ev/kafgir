import { AIProvider, CompanionId } from '../types';

export interface CompanionMeta {
  id: CompanionId;
  name: string;
  group: 'animal' | 'retro' | 'familiar';
  provider?: AIProvider;
  tagline: string;
  accent: string;
  pitchOffset: number;
  /** Text version, for menus. */
  face: string;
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
  'hydrate?',
  'stretch shoulders!',
  'eyes off screen 20s',
  'coffee refill?',
  'posture check!',
  'quick sip of water'
];

export const LATE_NIGHT_QUIPS = [
  'night owl mode',
  'coffee keeps us alive',
  'commit before sleep!',
  'quiet hours, sharp code',
  'midnight refactor vibes'
];

export const CELEBRATE_QUIPS = [
  'switched!',
  'fresh account ready!',
  'gg, swap complete!',
  'power-up loaded!'
];

export const COMPANION_ROSTER: Record<CompanionId, CompanionMeta> = {
  cat: {
    id: 'cat',
    name: 'Pixel Cat',
    group: 'animal',
    tagline: 'Naps on warm keyboards and paws at stray semicolons.',
    accent: '#00ff88',
    pitchOffset: 1.15,
    face: '(=^･ω･^=)',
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
    face: '^•ﻌ•^',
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
    face: '<(o )__',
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
    tagline: 'Loyal, and likes a treat after every deploy.',
    accent: '#fbbf24',
    pitchOffset: 1.0,
    face: 'ʕ•ᴥ•ʔ',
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
    face: '(=•ᴗ•=)',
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
    accent: '#2dd4bf',
    pitchOffset: 1.1,
    face: '[▀■_■]',
    quips: ['boing! next line', 'jumped that bug', 'springs loaded', 'level cleared!', 'speedrun PR'],
    palette: {
      K: '#111827',
      R: '#14b8a6',
      B: '#5b5470',
      Y: '#f2a93b',
      S: '#dbe4ee',
      E: '#0f172a',
      M: '#0f5f5a'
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
    tagline: 'Squishy. Absorbs bugs.',
    accent: '#22d3ee',
    pitchOffset: 1.3,
    face: '( •‿• )',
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
    face: 'ᗣ(o.o)',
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
    face: '/-_-\\',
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
    face: '[=•_•]†',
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
    tagline: 'Codex’s familiar. Calm and silver.',
    accent: '#e2e8f0',
    pitchOffset: 1.05,
    face: '[•_•]',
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
    tagline: 'AntiGravity’s familiar. Never lands for long.',
    accent: '#4285f4',
    pitchOffset: 1.45,
    face: '(^>^)',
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
    tagline: 'Claude Code’s familiar. Snips edge cases.',
    accent: '#d97757',
    pitchOffset: 1.2,
    face: '(V)•ᴗ•(V)',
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
