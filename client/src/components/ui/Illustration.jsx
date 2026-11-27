import React from 'react';

// A small, hand-drawn vocabulary for KasKos. Every SVG has an empty canvas:
// colour belongs to the object, never to a tile behind it.
const ink = '#59645e';
const rim = '#aab5b1';
const cream = '#fff3d4';
const gold = '#f4b547';
const orange = '#e88940';
const red = '#d94e3c';
const green = '#54985d';
const pale = '#d9e8d5';
const blue = '#80b6c6';

const art = {
  home: (
    <>
      <path
        d="M6 23 24 8l18 15v19H6Z"
        fill={cream}
        stroke={ink}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M4 24 24 7l20 17"
        fill="none"
        stroke={red}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 42V27h10v15" fill={orange} stroke={ink} strokeWidth="2" />
      <path d="M10 28h6v7h-6zM33 28h6v7h-6z" fill={blue} />
      <path d="M6 42h36" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  wallet: (
    <>
      <path d="M7 14c0-3 2-5 5-5h26v7H12c-3 0-5-1-5-2Z" fill={gold} stroke={ink} strokeWidth="2" />
      <rect x="7" y="14" width="35" height="27" rx="4" fill={orange} stroke={ink} strokeWidth="2" />
      <path d="M29 24h15v11H29a5.5 5.5 0 0 1 0-11Z" fill={cream} stroke={ink} strokeWidth="2" />
      <circle cx="34" cy="29.5" r="2" fill={red} />
      <path d="M12 20h12" stroke={cream} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  budget: (
    <>
      <circle cx="24" cy="24" r="18" fill={cream} stroke={ink} strokeWidth="2" />
      <circle cx="24" cy="24" r="12" fill={pale} stroke={green} strokeWidth="2" />
      <circle cx="24" cy="24" r="6" fill={gold} stroke={orange} strokeWidth="2" />
      <path
        d="m24 24 15-15m-6 1 7-1-1 7"
        fill="none"
        stroke={red}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  group: (
    <>
      <circle cx="16" cy="15" r="6" fill={gold} stroke={ink} strokeWidth="2" />
      <circle cx="32" cy="15" r="6" fill={orange} stroke={ink} strokeWidth="2" />
      <path d="M5 39v-8c0-5 5-8 11-8s11 3 11 8v8Z" fill={pale} stroke={ink} strokeWidth="2" />
      <path d="M21 39v-8c0-5 5-8 11-8s11 3 11 8v8Z" fill={blue} stroke={ink} strokeWidth="2" />
      <path d="M21 39v-8c0-3 1-5 3-6" fill="none" stroke={ink} strokeWidth="2" />
    </>
  ),
  report: (
    <>
      <path
        d="M9 6h25l5 5v31H9Z"
        fill={cream}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M34 6v6h5" fill={gold} stroke={ink} strokeWidth="2" />
      <path
        d="M15 34V24h5v10m5 0V17h5v17m5 0V27h3v7"
        fill="none"
        stroke={green}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M14 36h23M15 14h12" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  settings: (
    <>
      <rect x="8" y="10" width="32" height="7" rx="3.5" fill={pale} stroke={ink} strokeWidth="2" />
      <rect x="8" y="21" width="32" height="7" rx="3.5" fill={cream} stroke={ink} strokeWidth="2" />
      <rect x="8" y="32" width="32" height="7" rx="3.5" fill={blue} stroke={ink} strokeWidth="2" />
      <circle cx="18" cy="13.5" r="4.5" fill={gold} stroke={ink} strokeWidth="2" />
      <circle cx="31" cy="24.5" r="4.5" fill={orange} stroke={ink} strokeWidth="2" />
      <circle cx="21" cy="35.5" r="4.5" fill={green} stroke={ink} strokeWidth="2" />
    </>
  ),
  food: (
    <>
      <path d="M7 28c0 9 7 13 17 13s17-4 17-13Z" fill={cream} stroke={ink} strokeWidth="2" />
      <path d="M6 27h36" stroke={ink} strokeWidth="2" />
      <path
        d="M12 27c-2-8 4-9 6-14m3 14c-2-7 5-10 4-16m4 16c-1-7 6-8 6-14"
        fill="none"
        stroke={gold}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="16" cy="29" r="2" fill={red} />
      <circle cx="30" cy="30" r="2" fill={green} />
      <path d="M10 34c8 4 20 4 28 0" fill="none" stroke={orange} strokeWidth="2" />
    </>
  ),
  laundry: (
    <>
      <path d="M10 18h28l-3 25H13Z" fill={cream} stroke={ink} strokeWidth="2" />
      <path d="M12 19c0-6 3-9 12-9s12 3 12 9" fill="none" stroke={orange} strokeWidth="3" />
      <path
        d="M15 18c-1-5-1-9 1-12m8 12V6m8 12c1-5 1-9-1-12"
        fill="none"
        stroke={ink}
        strokeWidth="2"
      />
      <path
        d="M17 26c5 4 9 4 14 0m-12 7c4 3 7 3 11 0"
        fill="none"
        stroke={blue}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  transport: (
    <>
      <path d="M9 29h29l-4-9H16Z" fill={orange} stroke={ink} strokeWidth="2" />
      <path d="M5 29h37v8H5Z" fill={gold} stroke={ink} strokeWidth="2" />
      <circle cx="13" cy="38" r="4" fill={ink} />
      <circle cx="35" cy="38" r="4" fill={ink} />
      <path d="M19 20v9m10-9 4 9" stroke={ink} strokeWidth="2" />
      <path d="M10 32h5m22 0h4" stroke={cream} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  study: (
    <>
      <path d="M6 12 22 8l3 30-16 4Z" fill={blue} stroke={ink} strokeWidth="2" />
      <path d="m22 8 17 4-1 30-13-4Z" fill={gold} stroke={ink} strokeWidth="2" />
      <path
        d="M13 17h6m-5 5h5m10-4h6m-6 5h5"
        stroke={cream}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="m25 38-3-30" stroke={ink} strokeWidth="2" />
    </>
  ),
  phone: (
    <>
      <rect x="13" y="5" width="22" height="38" rx="4" fill={blue} stroke={ink} strokeWidth="2" />
      <rect x="16" y="10" width="16" height="25" rx="1" fill={cream} />
      <path
        d="M20 18c3-4 6-4 9 0m-11 4c4-6 10-6 14 0"
        fill="none"
        stroke={green}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="39" r="1.5" fill={ink} />
    </>
  ),
  coffee: (
    <>
      <path d="M10 16h26v19c0 5-5 8-13 8s-13-3-13-8Z" fill={cream} stroke={ink} strokeWidth="2" />
      <path d="M36 20h4c5 0 5 11-4 11" fill="none" stroke={ink} strokeWidth="2" />
      <ellipse cx="23" cy="17" rx="13" ry="4" fill="#744a31" stroke={ink} strokeWidth="2" />
      <path
        d="M17 6c-4 4 3 5 0 8m8-9c-4 4 3 5 0 8"
        fill="none"
        stroke={rim}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  gift: (
    <>
      <path d="M7 19h34v24H7Z" fill={gold} stroke={ink} strokeWidth="2" />
      <path d="M5 16h38v8H5Z" fill={orange} stroke={ink} strokeWidth="2" />
      <path d="M22 16v27h5V16" fill={red} />
      <path
        d="M24 16c-8 0-12-7-7-10s9 4 7 10Zm1 0c8 0 12-7 7-10s-9 4-7 10Z"
        fill={pale}
        stroke={ink}
        strokeWidth="2"
      />
    </>
  ),
  letter: (
    <>
      <rect x="7" y="12" width="34" height="27" rx="3" fill={cream} stroke={ink} strokeWidth="2" />
      <path d="m8 15 16 13 16-13" fill="none" stroke={ink} strokeWidth="2" />
      <path d="m9 37 12-11m18 11L27 26" fill="none" stroke={orange} strokeWidth="2" />
      <path d="M24 22c-5-6-10 1 0 7 10-6 5-13 0-7Z" fill={red} />
    </>
  ),
  work: (
    <>
      <rect x="6" y="17" width="36" height="25" rx="3" fill={orange} stroke={ink} strokeWidth="2" />
      <path d="M18 17v-6h12v6" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M6 25c9 6 27 6 36 0" fill="none" stroke={ink} strokeWidth="2" />
      <rect x="21" y="27" width="6" height="5" rx="1" fill={gold} stroke={ink} strokeWidth="1.5" />
    </>
  ),
  receipt: (
    <>
      <path
        d="M12 5h24v37l-4-3-4 3-4-3-4 3-4-3-4 3Z"
        fill={cream}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M17 14h14m-14 7h14m-14 7h8m4 0h2"
        stroke={orange}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="29" cy="34" r="2" fill={green} />
    </>
  ),
  handshake: (
    <>
      <path d="m5 20 9-9 10 3 10-3 9 9-11 15-9-5-9 5Z" fill={cream} stroke={ink} strokeWidth="2" />
      <path
        d="m14 25 8-7 6 4 5-3 6 5-7 9-9-5-9 5-6-7"
        fill={gold}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="m20 29 7 6m-3-11 9 9" stroke={orange} strokeWidth="2" />
      <path d="m5 20 6 6m32-6-6 6" stroke={red} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  bell: (
    <>
      <path
        d="M11 35c4-4 5-7 5-14a8 8 0 0 1 16 0c0 7 1 10 5 14Z"
        fill={gold}
        stroke={ink}
        strokeWidth="2"
      />
      <path d="M20 38a4 4 0 0 0 8 0" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M11 11 7 7m30 4 4-4" stroke={red} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  leaf: (
    <>
      <path
        d="M10 39C6 20 20 8 40 8c0 20-11 34-30 31Z"
        fill={pale}
        stroke={green}
        strokeWidth="2"
      />
      <path
        d="M10 39c9-13 17-17 28-24m-19 15-3-10m12 3 8 2"
        fill="none"
        stroke={green}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  cloud: (
    <>
      <path
        d="M10 35a8 8 0 0 1 0-16 14 14 0 0 1 28 3 7 7 0 0 1-2 13Z"
        fill={blue}
        stroke={ink}
        strokeWidth="2"
      />
      <path d="m19 39-2 4m13-4-2 4" stroke={blue} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  party: (
    <>
      <path d="m13 39 9-25 14 16Z" fill={gold} stroke={ink} strokeWidth="2" />
      <path d="m16 31 12 3m-9-10 12 4" stroke={red} strokeWidth="3" />
      <path
        d="M8 12h3m25-4 2-2M39 18h3M17 5v3"
        stroke={green}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="33" cy="15" r="2" fill={orange} />
    </>
  ),
  sun: (
    <>
      <circle cx="24" cy="24" r="10" fill={gold} stroke={orange} strokeWidth="2" />
      <path
        d="M24 4v6m0 28v6M4 24h6m28 0h6M10 10l5 5m18 18 5 5m0-28-5 5M15 33l-5 5"
        stroke={orange}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  moon: (
    <>
      <path d="M34 7a18 18 0 1 0 7 28C26 38 17 21 34 7Z" fill={gold} stroke={ink} strokeWidth="2" />
      <circle cx="39" cy="11" r="2" fill={orange} />
    </>
  ),
  applause: (
    <>
      <path
        d="M11 39 8 23c-1-5 4-6 6-2l4 8-2-16c0-5 5-5 6-1l3 12 2-14c1-5 6-4 6 1l-1 16 3-8c2-4 6-2 5 2l-4 13c-2 6-6 9-13 9Z"
        fill={gold}
        stroke={ink}
        strokeWidth="2"
      />
      <path d="m8 10-3-4m10 1V3m24 9 4-3" stroke={red} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  faceNone: (
    <>
      <circle cx="24" cy="24" r="17" fill={cream} stroke={rim} strokeWidth="2" />
      <circle cx="18" cy="21" r="1.8" fill={ink} />
      <circle cx="30" cy="21" r="1.8" fill={ink} />
      <path d="M19 30h10" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  compass: (
    <>
      <circle cx="24" cy="24" r="19" fill={cream} stroke={ink} strokeWidth="2" />
      <path d="m29 19-4 11-6-5 10-6Z" fill={red} stroke={ink} strokeWidth="2" />
      <path d="m19 25 10-6-4 11Z" fill={blue} stroke={ink} strokeWidth="2" />
      <circle cx="24" cy="24" r="2" fill={ink} />
    </>
  ),
  cash: (
    <>
      <rect x="5" y="12" width="38" height="25" rx="2" fill={pale} stroke={ink} strokeWidth="2" />
      <circle cx="24" cy="24.5" r="8" fill={cream} stroke={green} strokeWidth="2" />
      <path d="M21 22c2-2 7-1 7 2s-5 4-7 2" fill="none" stroke={green} strokeWidth="2" />
      <path d="M9 16h6m18 17h6" stroke={green} strokeWidth="2" />
    </>
  ),
  bank: (
    <>
      <path d="M5 18 24 7l19 11Z" fill={gold} stroke={ink} strokeWidth="2" />
      <path d="M8 20h32M8 40h32" stroke={ink} strokeWidth="3" />
      <path d="M13 22v16m11-16v16m11-16v16" stroke={blue} strokeWidth="5" />
      <path d="M6 42h36" stroke={ink} strokeWidth="2" />
    </>
  ),
  split: (
    <>
      <circle cx="24" cy="11" r="7" fill={gold} stroke={ink} strokeWidth="2" />
      <path d="M24 18v9m0 0-13 6m13-6 13 6" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="10" cy="37" r="5" fill={blue} stroke={ink} strokeWidth="2" />
      <circle cx="38" cy="37" r="5" fill={pale} stroke={ink} strokeWidth="2" />
    </>
  ),
  percent: (
    <>
      <path d="M8 14h32v25H8Z" fill={cream} stroke={ink} strokeWidth="2" />
      <circle cx="17" cy="21" r="3" fill={orange} />
      <circle cx="31" cy="32" r="3" fill={green} />
      <path d="m17 33 14-13" stroke={ink} strokeWidth="2.5" />
    </>
  ),
  pencil: (
    <>
      <path
        d="m9 35 25-25 5 5-25 25-7 2Z"
        fill={gold}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="m30 14 5 5M9 35l5 5" stroke={orange} strokeWidth="2" />
      <path d="m7 42 6-2" stroke={ink} strokeWidth="2" />
    </>
  ),
  faceSaving: (
    <>
      <circle cx="24" cy="24" r="17" fill={gold} stroke={ink} strokeWidth="2" />
      <path d="M14 19h8m4 0h8" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      <path
        d="M17 29c4 6 10 6 14 0"
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  faceSafe: (
    <>
      <circle cx="24" cy="24" r="17" fill={pale} stroke={ink} strokeWidth="2" />
      <circle cx="18" cy="21" r="1.8" fill={ink} />
      <circle cx="30" cy="21" r="1.8" fill={ink} />
      <path
        d="M17 29c4 5 10 5 14 0"
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  faceWarn: (
    <>
      <circle cx="24" cy="24" r="17" fill={cream} stroke={ink} strokeWidth="2" />
      <circle cx="18" cy="21" r="1.8" fill={ink} />
      <circle cx="30" cy="21" r="1.8" fill={ink} />
      <path d="M18 32h12l-2-5h-8Z" fill="white" stroke={ink} strokeWidth="2" />
    </>
  ),
  faceCritical: (
    <>
      <circle cx="24" cy="24" r="17" fill={blue} stroke={ink} strokeWidth="2" />
      <circle cx="18" cy="21" r="1.8" fill={ink} />
      <circle cx="30" cy="21" r="1.8" fill={ink} />
      <path
        d="M19 33c2-6 8-6 10 0"
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="m34 24 3 6" stroke="white" strokeWidth="2" />
    </>
  ),
  faceBroke: (
    <>
      <circle cx="24" cy="24" r="17" fill="#efb2a0" stroke={ink} strokeWidth="2" />
      <path d="m15 18 6 3m12-3-6 3" stroke={ink} strokeWidth="2.5" />
      <circle cx="19" cy="24" r="1.6" fill={ink} />
      <circle cx="29" cy="24" r="1.6" fill={ink} />
      <path d="M19 33c2-5 8-5 10 0" fill="none" stroke={ink} strokeWidth="2" />
    </>
  ),
};

const emojiNames = {
  '🏠': 'home',
  '🏡': 'home',
  '🍜': 'food',
  '🍃': 'leaf',
  '🌱': 'leaf',
  '🧺': 'laundry',
  '🛵': 'transport',
  '📚': 'study',
  '📱': 'phone',
  '☕': 'coffee',
  '🎲': 'gift',
  '🎁': 'gift',
  '💌': 'letter',
  '💼': 'work',
  '🧾': 'receipt',
  '🤝': 'handshake',
  '🔔': 'bell',
  '🌧️': 'cloud',
  '🧭': 'compass',
  '🎉': 'party',
  '✨': 'party',
  '👏': 'applause',
  '📉': 'report',
  '👛': 'wallet',
  '🏦': 'bank',
  '⚖️': 'split',
  '💯': 'percent',
  '✍️': 'pencil',
  '😎': 'faceSaving',
  '🙂': 'faceSafe',
  '😬': 'faceWarn',
  '😰': 'faceCritical',
  '🤬': 'faceBroke',
  '–': 'faceNone',
  '🥳': 'party',
  '☀️': 'sun',
  '🌙': 'moon',
  '💡': 'leaf',
  '📊': 'report',
  '💸': 'wallet',
  '🧃': 'food',
  '🍔': 'food',
  '🍕': 'food',
  '🍚': 'food',
  '🚌': 'transport',
  '🚕': 'transport',
  '🚗': 'transport',
  '🎓': 'study',
  '🛒': 'gift',
  '🧹': 'laundry',
  '💊': 'gift',
  '📦': 'gift',
  '💰': 'cash',
  '💵': 'cash',
  '🏧': 'bank',
  '💳': 'wallet',
};

const controls = {
  ArrowRight: <path d="M8 24h29m-11-11 11 11-11 11" />,
  ArrowLeft: <path d="M40 24H11m11-11L11 24l11 11" />,
  ArrowUpRight: <path d="M12 36 36 12M20 12h16v16" />,
  MoveUpRight: <path d="M12 36 36 12M20 12h16v16" />,
  ChevronLeft: <path d="m30 11-13 13 13 13" />,
  ChevronRight: <path d="m18 11 13 13-13 13" />,
  ChevronDown: <path d="m11 18 13 13 13-13" />,
  Plus: <path d="M24 9v30M9 24h30" />,
  X: <path d="M12 12 36 36M36 12 12 36" />,
  Check: <path d="m9 25 10 10 20-22" />,
  CheckCheck: <path d="m5 25 9 9 17-20m-8 20 17-20" />,
  Search: (
    <>
      <circle cx="21" cy="21" r="12" />
      <path d="m30 30 10 10" />
    </>
  ),
  Eye: (
    <>
      <path d="M4 24c9-13 31-13 40 0-9 13-31 13-40 0Z" />
      <circle cx="24" cy="24" r="5" />
    </>
  ),
  EyeOff: (
    <>
      <path d="M5 5 43 43M10 17C7 19 5 22 4 24c9 13 31 13 40 0-2-4-5-7-9-9" />
      <path d="M18 13c9-3 18 1 22 6M19 21a5 5 0 0 0 8 8" />
    </>
  ),
  Download: (
    <>
      <path d="M24 7v23m-9-9 9 9 9-9M8 34v7h32v-7" />
    </>
  ),
  Trash2: (
    <>
      <path d="M10 14h28M18 14V9h12v5M14 14l2 27h16l2-27M21 21v13m6-13v13" />
    </>
  ),
  Pencil: (
    <>
      <path d="m9 36 25-25 5 5-25 25-7 2Z" />
      <path d="m30 15 5 5" />
    </>
  ),
  Copy: (
    <>
      <rect x="16" y="16" width="24" height="27" rx="2" />
      <path d="M32 16V7H8v27h8" />
    </>
  ),
  Share2: (
    <>
      <circle cx="12" cy="24" r="4" />
      <circle cx="36" cy="10" r="4" />
      <circle cx="36" cy="38" r="4" />
      <path d="m16 22 16-10m-16 14 16 10" />
    </>
  ),
  UserPlus: (
    <>
      <circle cx="18" cy="16" r="7" />
      <path d="M5 39v-5c0-7 6-11 13-11s13 4 13 11v5M37 21v14m-7-7h14" />
    </>
  ),
  WifiOff: (
    <>
      <path d="M6 18c10-9 26-9 36 0M12 25c7-6 17-6 24 0m-17 7c3-3 7-3 10 0M5 5l38 38" />
    </>
  ),
  RefreshCw: (
    <>
      <path d="M40 20a17 17 0 0 0-29-8l-4 4m0-9v9h9M8 28a17 17 0 0 0 29 8l4-4m0 9v-9h-9" />
    </>
  ),
  Info: (
    <>
      <circle cx="24" cy="24" r="18" />
      <path d="M24 21v12m0-19v1" />
    </>
  ),
  Heart: <path d="M24 40 7 23C-1 13 12 4 24 16 36 4 49 13 41 23Z" />,
  Star: <path d="m24 5 6 12 13 2-9.5 9.5L36 42l-12-6-12 6 2.5-13.5L5 19l13-2Z" />,
  Archive: (
    <>
      <rect x="7" y="12" width="34" height="9" rx="1" />
      <path d="M11 21v20h26V21M19 29h10" />
    </>
  ),
  LogOut: (
    <>
      <path d="M20 8H9v32h11m8-28 12 12-12 12m12-12H19" />
    </>
  ),
  SlidersHorizontal: (
    <>
      <path d="M6 12h36M6 24h36M6 36h36" />
      <circle cx="17" cy="12" r="4" fill={gold} />
      <circle cx="31" cy="24" r="4" fill={orange} />
      <circle cx="20" cy="36" r="4" fill={green} />
    </>
  ),
  TrendingDown: <path d="m6 12 12 12 9-9 15 15m-11 0h11V19" />,
};

const featureNames = {
  Home: 'home',
  Wallet: 'wallet',
  Target: 'budget',
  Users: 'group',
  BarChart3: 'report',
  LayoutGrid: 'settings',
  Bell: 'bell',
  Smile: 'faceSafe',
  Sparkles: 'party',
};

export function Illustration({ name = 'gift', size = 24, className = '', title, ...props }) {
  const resolved = art[name] ? name : emojiNames[name] || 'gift';
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`illustration ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...props}
    >
      {art[resolved]}
    </svg>
  );
}

export function EmojiIcon({ value, size = 24, ...props }) {
  return <Illustration name={value} size={size} {...props} />;
}

function makeIcon(name) {
  function Icon({ size = 24, className = '', ...props }) {
    if (featureNames[name])
      return (
        <Illustration name={featureNames[name]} size={size} className={className} {...props} />
      );
    return (
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        className={`illustration control-icon ${className}`}
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {controls[name]}
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const ArrowRight = makeIcon('ArrowRight');
export const ArrowLeft = makeIcon('ArrowLeft');
export const ArrowUpRight = makeIcon('ArrowUpRight');
export const MoveUpRight = makeIcon('MoveUpRight');
export const ChevronLeft = makeIcon('ChevronLeft');
export const ChevronRight = makeIcon('ChevronRight');
export const ChevronDown = makeIcon('ChevronDown');
export const Plus = makeIcon('Plus');
export const X = makeIcon('X');
export const Check = makeIcon('Check');
export const CheckCheck = makeIcon('CheckCheck');
export const Search = makeIcon('Search');
export const Eye = makeIcon('Eye');
export const EyeOff = makeIcon('EyeOff');
export const Download = makeIcon('Download');
export const Trash2 = makeIcon('Trash2');
export const Pencil = makeIcon('Pencil');
export const Copy = makeIcon('Copy');
export const Share2 = makeIcon('Share2');
export const UserPlus = makeIcon('UserPlus');
export const WifiOff = makeIcon('WifiOff');
export const RefreshCw = makeIcon('RefreshCw');
export const Info = makeIcon('Info');
export const Heart = makeIcon('Heart');
export const Star = makeIcon('Star');
export const Archive = makeIcon('Archive');
export const LogOut = makeIcon('LogOut');
export const SlidersHorizontal = makeIcon('SlidersHorizontal');
export const TrendingDown = makeIcon('TrendingDown');
export const Home = makeIcon('Home');
export const Wallet = makeIcon('Wallet');
export const Target = makeIcon('Target');
export const Users = makeIcon('Users');
export const BarChart3 = makeIcon('BarChart3');
export const LayoutGrid = makeIcon('LayoutGrid');
export const Bell = makeIcon('Bell');
export const Smile = makeIcon('Smile');
export const Sparkles = makeIcon('Sparkles');
