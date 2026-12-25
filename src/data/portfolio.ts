export type ProjectCategory =
  | 'all'
  | 'full-stack'
  | 'tools'
  | '3d'
  | 'mobile'
  | 'embedded';
export type ProjectKind =
  | Exclude<ProjectCategory, 'all'>
  | 'react'
  | 'laravel'
  | 'web';

export interface ProjectItem {
  id: string;
  title: string;
  category: ProjectKind;
  categoryLabel: string;
  year: string;
  role: string;
  summary: string;
  description: string;
  highlights: string[];
  stack: string[];
  imageUrl?: string;
  accentTheme: 'amber' | 'teal' | 'coral' | 'sage';
  status: string;
  linkLabel: string;
  repoUrl?: string;
  liveUrl?: string;
  liveLabel?: string;
}

export interface SkillGroup {
  number: string;
  title: string;
  description: string;
  items: string[];
}

export interface StorySpot {
  id: string;
  label: string;
  beats: string[];
  reaction: 'wave' | 'cheer' | 'spin';
  anchor: [number, number, number];
  externalUrl?: string;
  externalLabel?: string;
  liveUrl?: string;
  liveLabel?: string;
}

export interface JourneyChapter {
  id: string;
  index: number;
  years: string;
  stageLabel: string;
  activityLabel: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  story: string;
  favoriteMemory: string;
  lesson: string;
  color: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  sunColor: string;
  groundTint: string;
  greetings: string[];
  storySpots: StorySpot[];
  pos: [number, number]; // x, z kept for reference
}

export interface SparkDef {
  id: string;
  x: number;
  z: number;
  chapterIndex: number;
}

export interface EducationItem {
  id: string;
  order: string;
  level: string;
  school: string;
  detail: string;
}

export const PROFILE = {
  name: 'Ahmad Ramadhan',
  shortName: 'Ahmad',
  email: 'ahmadramadannesia@gmail.com',
  birthDate: 'December 3, 2000',
  birthPlace: 'Tangerang Selatan, Indonesia',
  greeting: 'Curious builder from Bintaro, lifelong student, and tech enthusiast.',
  tagline: 'Exploring how technology works, helps people, and expands what we can accomplish.',
  location: 'Bintaro, Tangerang Selatan, Indonesia',
  availability: 'Computer Science Student · Always Learning',
  aboutParagraphs: [
    'I was born on December 3, 2000, in Tangerang Selatan, Indonesia, and grew up in Bintaro. Since childhood, I have loved knowing how things work — trying to make things a little better (even if it sometimes ended up messy!), playing games, and trying to solve problems for myself and my friends.',
    'My first introduction to a computer happened when I was 6 years old, sparking a fascination with how technology helps people and expands what we can accomplish. I have enjoyed every stage of being a student, because for me there is no finish line for learning — not even close.',
  ],
  highlights: [
    { label: 'Born', value: 'Dec 3, 2000' },
    { label: 'Hometown', value: 'Bintaro, Tangsel' },
    { label: 'First Computer', value: 'Age 6' },
    { label: 'Mindset', value: 'Always Learning' },
  ],
};

export const EDUCATION_HISTORY: EducationItem[] = [
  {
    id: 'elementary',
    order: '01',
    level: 'Elementary School',
    school: 'SDN Jurang Mangu Timur 4',
    detail: 'Early school years filled with curiosity, games, and solving everyday puzzles with friends.',
  },
  {
    id: 'junior-high',
    order: '02',
    level: 'Junior High School',
    school: 'SMP PGRI 336 Pondok Betung',
    detail: 'Growing curiosity about how things work and how to make ideas a little better together.',
  },
  {
    id: 'high-school',
    order: '03',
    level: 'High School',
    school: 'SMK Informatika Ciputat',
    detail: 'Diving deeper into informatics and how technology helps people accomplish more.',
  },
  {
    id: 'university',
    order: '04',
    level: 'University',
    school: 'University of Pamulang',
    detail: 'Studying Computer Science and enjoying every step of the lifelong learning journey.',
  },
];

export const LANDING_BG_URL =
  './src/assets/images/landing_warm_world_1797735123654.jpg';

export const ABOUT_IMAGE_URL =
  './src/assets/images/project_sunlit_notes_1797735124964.jpg';

export const PROJECT_FILTERS: { id: ProjectCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'full-stack', label: 'Full-Stack' },
  { id: 'tools', label: 'Tools' },
  { id: '3d', label: '3D' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'embedded', label: 'Embedded' },
];

export function matchesProjectCategory(
  project: ProjectItem,
  filter: ProjectCategory
): boolean {
  if (filter === 'all') return true;
  if (filter === 'full-stack') {
    return (
      project.category === 'full-stack' ||
      project.category === 'web' ||
      project.category === 'laravel'
    );
  }
  if (filter === '3d') {
    return project.category === '3d' || project.category === 'react';
  }
  return project.category === filter;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'bisa-katering',
    title: 'Bisa Katering',
    category: 'web',
    categoryLabel: 'Web App',
    year: '2026',
    role: 'Creator & Learner',
    status: 'On GitHub',
    summary:
      'A catering web app built out of curiosity to see how catering workflows work behind the scenes.',
    description:
      'My first featured real-world project here. I built Bisa Katering simply because I was curious about how a catering application works in practice — turning everyday food ordering ideas into a hands-on learning project. Explore the repository on GitHub to follow along as I keep improving it.',
    highlights: [
      'Started from genuine curiosity about how a catering application works',
      'Hands-on exploration of catering workflows, menus, and real-world app structure',
      'Published on GitHub as a living project — always room to refine and learn more',
    ],
    stack: ['Web App', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_bisa_katering_1797803023211.jpg',
    accentTheme: 'amber',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/bisa-katering',
  },
  {
    id: 'lara-ticket',
    title: 'Lara Ticket',
    category: 'laravel',
    categoryLabel: 'Web App',
    year: '2026',
    role: 'Creator & Learner',
    status: 'Live & on GitHub',
    summary:
      'A bus ticketing web app built to explore routes, schedules, and passenger booking flows.',
    description:
      'Lara Ticket is a bus ticket application added here as my next real project showcase. I built it to practice how bus routes, ticket booking, and everyday passenger flows come together in a web app. Try the live app or visit the repository on GitHub to follow along and see the code.',
    highlights: [
      'Focused on practical bus ticketing and passenger booking workflows',
      'Built as a hands-on learning project exploring how real transit apps work',
      'Shared openly on GitHub as part of my ongoing journey',
    ],
    stack: ['Web App', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_lara_ticket_1797814531991.jpg',
    accentTheme: 'teal',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/lara-ticket',
    liveUrl: 'https://lara-ticket.up.railway.app/',
    liveLabel: 'Live View',
  },
  {
    id: 'together-move-lazy',
    title: 'Together Move Lazy',
    category: 'tools',
    categoryLabel: 'Utility Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A handy tool built for when you feel too lazy to keep selecting the same files and moving them somewhere.',
    description:
      'I created Together Move Lazy out of a very real everyday laziness: repeatedly selecting the same files one by one just to move them into another folder. This tool makes that exact scenario way quicker and easier. Check out the repository on GitHub to see how it works.',
    highlights: [
      'Born from a real everyday annoyance: moving the same files repeatedly',
      'Built to save repetitive clicks and make organizing files simpler',
      'Published on GitHub as another practical step in my learning journey',
    ],
    stack: ['Utility Tool', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_together_move_1797836158369.jpg',
    accentTheme: 'amber',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/together-move-lazy',
  },
  {
    id: 'mudah-titip',
    title: 'Mudah Titip',
    category: 'tools',
    categoryLabel: 'Utility Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A practical tool built to help small Indonesian shops manage entrusted ("titipan") items from neighbors and fellow shops.',
    description:
      'Across Indonesia, countless small shops regularly entrust ("menitip") items to another small shop — and everyday people do the same with their local warung over and over again. Seeing how common that habit is inspired me to build Mudah Titip, a tool created to make handling entrusted items simpler for small shops and beyond.',
    highlights: [
      'Inspired by the everyday Indonesian "menitip" habit between small shops and neighbors',
      'Built to turn a repetitive, real-world consignment flow into a simpler tool',
      'Shared openly on GitHub as a practical project that keeps growing',
    ],
    stack: ['Utility Tool', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_mudah_titip_1797842571560.jpg',
    accentTheme: 'coral',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/mudah-titip',
  },
  {
    id: 'poti',
    title: 'Poti',
    category: 'tools',
    categoryLabel: 'Developer Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A developer tool created while working with JavaScript meta frameworks to make checking API routes easier.',
    description:
      'When working with JavaScript meta frameworks, I kept feeling like something helpful was missing for quickly checking API routes. That gap inspired me to create Poti — a focused tool built to inspect and verify API routes with less friction. Visit the repository on GitHub to check it out.',
    highlights: [
      'Born from a missing piece I noticed while working with JavaScript meta frameworks',
      'Built specifically to make checking API routes faster and clearer',
      'Shared openly on GitHub as part of my growing collection of practical tools',
    ],
    stack: ['JavaScript', 'API Routes', 'GitHub'],
    imageUrl: './src/assets/images/project_poti_1797875391018.jpg',
    accentTheme: 'sage',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/poti',
  },
  {
    id: 'fimo',
    title: 'Fimo',
    category: 'tools',
    categoryLabel: 'CLI Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A CLI tool for searching and finding local projects based on their build system and setup.',
    description:
      'With more and more experiments living on my machine, finding one specific project got surprisingly frustrating. I built Fimo as a practical CLI tool to search and locate projects quickly by their build system and metadata. Check out the repository on GitHub to see how it works.',
    highlights: [
      'Built to solve my own struggle of finding specific projects on my machine',
      'Searches and filters local project folders based on their build system',
      'Shared openly on GitHub alongside my other everyday developer tools',
    ],
    stack: ['CLI Tool', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_fimo_1797876801433.jpg',
    accentTheme: 'amber',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/fimo',
  },
  {
    id: 'task-clearer',
    title: 'Task Clearer',
    category: 'tools',
    categoryLabel: 'Utility Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A practical tool built for cleaning up after borrowing a computer — removing downloaded files, signing out, and leaving things spotless.',
    description:
      'Whenever I borrowed someone else’s laptop or computer, I always had to manually clean everything up before giving it back — deleting downloaded files, logging out of accounts, and making sure nothing was left behind. I built Task Clearer to make that routine cleanup quicker and easier. Visit the repository on GitHub to explore it.',
    highlights: [
      'Born from the routine chore of tidying up after using a borrowed computer',
      'Helps clear downloaded files and sign out of accounts with less manual effort',
      'Shared openly on GitHub as part of my growing set of everyday tools',
    ],
    stack: ['Utility Tool', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_task_clearer_1797882648191.jpg',
    accentTheme: 'teal',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/task-clearer',
  },
  {
    id: 'claim-trace',
    title: 'ClaimTrace',
    category: 'tools',
    categoryLabel: 'Utility Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A tool for properly referencing and tracing sources behind stories and posts shared on social media.',
    description:
      'I often post stories and thoughts on social media, and the usual quick way of citing a source never felt good enough to me. That pushed me to build ClaimTrace — a practical tool focused on keeping claims clearly tied back to their real sources. Check out the repository on GitHub to explore it.',
    highlights: [
      'Born from posting stories on social media and wanting stronger source references',
      'Built to make tracing claims back to clear origins simpler and more reliable',
      'Published openly on GitHub as another real-world everyday tool',
    ],
    stack: ['Utility Tool', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_claim_trace_1797899540342.jpg',
    accentTheme: 'coral',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/claim-trace',
  },
  {
    id: 'tsgoast',
    title: 'tsgoast',
    category: 'tools',
    categoryLabel: 'Library',
    year: '2026',
    role: 'Creator & Learner',
    status: 'On GitHub',
    summary:
      'A small Abstract Syntax Tree library in TypeScript and Go built to learn how parsers, tokens, and nodes work under the hood.',
    description:
      'I built tsgoast out of pure curiosity to understand what actually happens inside a parser — how source code becomes an abstract syntax tree made of nodes and relationships across TypeScript and Go. Visit the repository on GitHub to follow along.',
    highlights: [
      'Built to learn how parsers, AST nodes, and syntax trees actually work',
      'Explores Abstract Syntax Tree concepts in TypeScript and Go',
      'Shared openly on GitHub as a hands-on computer science learning build',
    ],
    stack: ['TypeScript', 'Go', 'AST', 'GitHub'],
    imageUrl: './src/assets/images/project_tsgoast_1797903601048.jpg',
    accentTheme: 'sage',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/tsgoast',
  },
  {
    id: 'tacttita',
    title: 'Tacttita',
    category: 'tools',
    categoryLabel: 'Workspace Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'An experiment exploring a single board-style tool that can hold different fields and workflows in one place.',
    description:
      'In the real world, we usually keep separate boards for separate fields — which is genuinely great for staying focused. Tacttita started from a simple curious question: what if one tool could bring different fields together to use side by side? Explore the repository on GitHub to see how it takes shape.',
    highlights: [
      'Started from wondering what a single tool holding different fields could feel like',
      'Respects focused separate boards while experimenting with a flexible shared setup',
      'Shared openly on GitHub as a curiosity-driven build',
    ],
    stack: ['Workspace Tool', 'GitHub', 'Learning Build'],
    imageUrl: './src/assets/images/project_tacttita_card_1797906946436.jpg',
    accentTheme: 'amber',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/tacttita',
  },
  {
    id: 'game-together',
    title: 'Game Together',
    category: 'web',
    categoryLabel: 'Browser Game',
    year: '2026',
    role: 'Creator & Builder',
    status: 'Live & on GitHub',
    summary:
      'A warm, playful multiplayer semi-3D browser game built so my girlfriend and I could play together.',
    description:
      'One of my favorite personal projects here — it started when my girlfriend wanted to play a game and asked me to join. I told her, "Let\'s build it and play together!" Everything about the game leans into warmth, fun, and happiness right inside the browser. Try the live game or visit the repository on GitHub to explore it.',
    highlights: [
      'Born from a simple moment: building a game so we could play together',
      'Designed as a multiplayer semi-3D experience playable right in the browser',
      'Built around a warm, fun, and happy atmosphere',
    ],
    stack: ['Multiplayer', 'Semi-3D', 'GitHub'],
    imageUrl: './src/assets/images/project_game_together_card_1797907880254.jpg',
    accentTheme: 'coral',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/game-together',
    liveUrl: 'https://togetherland.ahmadramadannesia.workers.dev/',
    liveLabel: 'Live View',
  },
  {
    id: 'indonesia-national-library-multimedia',
    title: 'National Library Multimedia',
    category: 'tools',
    categoryLabel: 'Session Tool',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A computer session time-limit tool inspired by borrowing a free multimedia PC at the Indonesian National Library.',
    description:
      'Earlier this year I visited the Indonesian National Library and borrowed one of their free computers. At the time, I was surprised there was no time limit or session system in place, so I built this project to explore solving that challenge. I think since around October they finally introduced a similar system of their own — I am glad to see it, and this remains a really memorable problem I tackled.',
    highlights: [
      'Inspired by borrowing a free public multimedia computer at the Indonesian National Library',
      'Explores fair session time limits for shared library computers',
      'Glad to see the library later adopting a similar idea — still a rewarding challenge to build',
    ],
    stack: ['Time Management', 'Library System', 'GitHub'],
    imageUrl: './src/assets/images/project_perpusnas_multimedia_1797921082597.jpg',
    accentTheme: 'sage',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/indonesia-national-library-multimedia',
  },
  {
    id: 'sambung',
    title: 'Sambung',
    category: 'web',
    categoryLabel: 'Transit Game',
    year: '2026',
    role: 'Creator & Builder',
    status: 'On GitHub',
    summary:
      'A game imagining decent public transport connecting two cities in one Indonesian province.',
    description:
      'Many cities in Indonesia lack decent public transport — or do not have any at all — leaving daily life heavily dependent on cars and motorcycles. Sambung started from a hopeful question: what would good public transport look like, and could cities in one province rely less on private vehicles by choosing transit instead? So I built a game where two cities in one province are connected by decent public transport.',
    highlights: [
      'Inspired by car- and motorcycle-dependent cities across Indonesia needing better transit',
      'Explores what decent public transport connecting two cities in one province can look like',
      'Shared openly on GitHub as one of the most fascinating projects I have built',
    ],
    stack: ['Transit Game', 'Two Cities', 'GitHub'],
    imageUrl: './src/assets/images/project_sambung_card_1797947958286.jpg',
    accentTheme: 'teal',
    linkLabel: 'View on GitHub',
    repoUrl: 'https://github.com/ahmadramadhannn/sambung',
  },
  {
    id: 'journey-island',
    title: 'Sunlit Journey Island',
    category: 'react',
    categoryLabel: '3D Experience',
    year: '2026',
    role: 'Creator & Builder',
    status: 'Interactive',
    summary:
      'This interactive semi-3D storybook walking through my life chapters and education.',
    description:
      'Designed as a warm, playable storybook right inside the browser. Visitors explore handcrafted miniature dioramas from childhood in Bintaro through elementary, junior high, high school, university, and the Moonlit Project Plaza.',
    highlights: [
      'Custom procedural Three.js dioramas, lighting moods, and character animations',
      'Drag-to-orbit camera, clickable memory beacons, and multi-beat dialogue',
      'Textures and soft Web Audio chimes generated directly in code',
    ],
    stack: ['Three.js', 'React', 'TypeScript'],
    imageUrl: './src/assets/images/project_3d_island_1797735124297.jpg',
    accentTheme: 'teal',
    linkLabel: 'Open 3D Journey',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    number: '01',
    title: 'Web Engineering',
    description:
      'Building fast, readable, and dependable web interfaces that feel natural on every screen.',
    items: ['React & TypeScript', 'Tailwind CSS', 'Vite & Modern Tooling', 'Responsive Layouts'],
  },
  {
    number: '02',
    title: 'Interactive 3D & Play',
    description:
      'Turning stories and ideas into tactile miniature worlds right inside the browser.',
    items: ['Three.js & WebGL', 'Procedural Geometry', 'Lighting & Atmosphere', 'Web Audio Synthesis'],
  },
  {
    number: '03',
    title: 'Design & Storytelling',
    description:
      'Bringing warmth, clear hierarchy, and human joy to every interaction and detail.',
    items: ['Warm Visual Systems', 'Editorial Typography', 'Micro-Interactions', 'Narrative UX'],
  },
];

// Six distinct interactive chapters flowing from Childhood -> Today.
// Each chapter holds 4 clickable 3D story spots with multi-beat dialogue!
export const JOURNEY_CHAPTERS: JourneyChapter[] = [
  {
    id: 'childhood',
    index: 1,
    years: '2000 – 2006 · Bintaro',
    stageLabel: 'Little Child',
    activityLabel: 'Bintaro · Curiosity & First PC',
    title: 'Curiosity & My First Computer',
    shortLabel: 'Childhood',
    subtitle: 'Born December 3, 2000 in Tangerang Selatan — always asking how things work.',
    story:
      'I grew up in Bintaro, Tangerang Selatan, loving to figure out how things work. I tried to make things better — sometimes ending up pretty messy! And at age 6, I met my very first computer.',
    favoriteMemory:
      'Meeting my very first computer at age 6 and wondering how it worked.',
    lesson: 'Making a bit of a mess is just part of discovering how things work.',
    color: '#e85d3f',
    skyTop: '#73bdf2',
    skyBottom: '#fff0be',
    fogColor: '#faeec8',
    sunColor: '#fff5d1',
    groundTint: '#80be50',
    greetings: [
      'Welcome! Tap the 4 glowing memories around my childhood home!',
      'Drag left or right to look behind the cottage and toys.',
      'I met my very first computer when I was 6!',
    ],
    storySpots: [
      {
        id: 'crt-age-6',
        label: 'First PC',
        reaction: 'cheer',
        anchor: [0.25, 1.48, 0.55],
        beats: [
          'This right here is the biggest moment of my early life — meeting a computer at age 6!',
          'I remember just staring at that glowing screen, amazed that pressing buttons could make things happen right away.',
          'Even before knowing anything about code, something clicked: technology can open up whole worlds.',
        ],
      },
      {
        id: 'blocks-messy',
        label: 'Toy Blocks',
        reaction: 'spin',
        anchor: [-2.95, 1.38, -0.35],
        beats: [
          'Since I was really little, I always wanted to know how things actually work underneath.',
          'I kept trying to tweak things and make them a bit better — honestly, it sometimes ended up super messy!',
          'Looking back, that messy curiosity was the exact habit that carried me all the way into tech.',
        ],
      },
      {
        id: 'toy-car',
        label: 'Play & Games',
        reaction: 'cheer',
        anchor: [2.35, 1.05, 1.9],
        beats: [
          'Just like other kids, I loved playing games, racing toys around, and having fun!',
          'Games taught me something sneaky too: every challenge feels lighter when you stay playful and curious.',
        ],
      },
      {
        id: 'bintaro-sign',
        label: 'Bintaro',
        reaction: 'wave',
        anchor: [-2.65, 1.82, 1.85],
        beats: [
          'My full name is Ahmad Ramadhan — born on December 3, 2000 in Tangerang Selatan, Indonesia.',
          'I grew up right in Bintaro, where so many early memories, friendships, and questions started.',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'elementary',
    index: 2,
    years: 'Elementary School',
    stageLabel: 'SDN JMT 4',
    activityLabel: 'SDN Jurang Mangu Timur 4',
    title: 'Early School & Helping Friends',
    shortLabel: 'SDN 04',
    subtitle: 'Where curiosity met classmates, games, and everyday problem solving.',
    story:
      'I studied at SDN Jurang Mangu Timur 4 for elementary school. I genuinely loved being a student, playing games, and trying to solve problems for myself and my friends.',
    favoriteMemory:
      'Helping friends figure out tricky problems and enjoying every day at school.',
    lesson: 'Solving problems together makes learning way more fun.',
    color: '#e25c3e',
    skyTop: '#64aee6',
    skyBottom: '#ffe0a3',
    fogColor: '#f7e1b5',
    sunColor: '#ffefc2',
    groundTint: '#95b953',
    greetings: [
      'Now we are at elementary school — SDN Jurang Mangu Timur 4!',
      'Tap all 4 glowing spots to hear what school life was like.',
      'Solving problems with friends was always my favorite part.',
    ],
    storySpots: [
      {
        id: 'sdn-board',
        label: 'Chalkboard',
        reaction: 'wave',
        anchor: [1.85, 2.75, -0.95],
        beats: [
          'SDN Jurang Mangu Timur 4 is where my real student journey began.',
          'I genuinely enjoyed all my time as a student — every new lesson felt like adding another puzzle piece.',
          'Even back then, I wanted to understand *why* something worked, not just memorize the answer.',
        ],
      },
      {
        id: 'sdn-books',
        label: 'Globe & Books',
        reaction: 'cheer',
        anchor: [-2.85, 2.25, -0.95],
        beats: [
          'Whenever I or my friends ran into a problem, I loved jumping in to figure out a better way.',
          'Sometimes my fixes were a little messy, sure — but trying together made every school day brighter!',
        ],
      },
      {
        id: 'sdn-ball',
        label: 'Play Time',
        reaction: 'spin',
        anchor: [1.2, 1.05, 2.05],
        beats: [
          'Between classes, life was all about playing games, laughing, and exploring just like every other kid.',
          'Balancing fun and curiosity kept school feeling exciting instead of a chore.',
        ],
      },
      {
        id: 'sdn-sign',
        label: 'SDN JMT 4',
        reaction: 'wave',
        anchor: [-2.6, 1.72, 2.0],
        beats: [
          'Every time I think back to SDN Jurang Mangu Timur 4, I remember how simple joy feels.',
          'Step forward to the next chapter to visit my junior high school!',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'junior-high',
    index: 3,
    years: 'Junior High School',
    stageLabel: 'SMP 336',
    activityLabel: 'SMP PGRI 336 Pondok Betung',
    title: 'Growing Together in Pondok Betung',
    shortLabel: 'SMP 336',
    subtitle: 'Confidence, friendships, and bigger questions about how things work.',
    story:
      'Next came SMP PGRI 336 Pondok Betung. School became a space to keep solving problems with friends, staying playful, and getting even more curious about technology.',
    favoriteMemory:
      'Courtyard conversations, games, and realizing learning never really stops.',
    lesson: 'Good friends and curiosity turn ordinary school days into lasting stories.',
    color: '#1f9d68',
    skyTop: '#6ab8d6',
    skyBottom: '#ffecb8',
    fogColor: '#e7f0d2',
    sunColor: '#fff4c8',
    groundTint: '#78b572',
    greetings: [
      'Welcome to junior high — SMP PGRI 336 Pondok Betung!',
      'This brand-new courtyard has 4 memories to explore.',
      'Drag the scene around to check out the basketball hoop!',
    ],
    storySpots: [
      {
        id: 'smp-sign',
        label: 'SMP PGRI 336',
        reaction: 'wave',
        anchor: [-2.55, 1.75, 2.0],
        beats: [
          'After elementary school, I moved on to SMP PGRI 336 Pondok Betung.',
          'Each new school felt like opening a bigger room — more friends, more ideas, and more ways to grow.',
        ],
      },
      {
        id: 'smp-table',
        label: 'Study Table',
        reaction: 'cheer',
        anchor: [1.55, 1.75, -0.55],
        beats: [
          'I kept enjoying being a student here — taking notes, asking questions, and trying to understand how things connect.',
          'My fascination with how technology helps people kept growing quietly in the background.',
          'You do not have to know everything yet to enjoy figuring it out step by step.',
        ],
      },
      {
        id: 'smp-bball',
        label: 'Courtyard Play',
        reaction: 'spin',
        anchor: [1.55, 1.25, 1.85],
        beats: [
          'Break times and after-school hangouts kept energy high — games, sports, and laughing with classmates.',
          'Trying to solve little everyday problems with friends taught me teamwork naturally.',
        ],
      },
      {
        id: 'smp-pergola',
        label: 'Looking Ahead',
        reaction: 'wave',
        anchor: [1.55, 2.75, -1.55],
        beats: [
          'By the end of junior high, I knew I wanted to get closer to the world of computers and informatics.',
          'That curiosity led me straight into high school at SMK Informatika Ciputat!',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'high-school',
    index: 4,
    years: 'High School',
    stageLabel: 'SMK Ciputat',
    activityLabel: 'SMK Informatika Ciputat',
    title: 'Diving Into Technology',
    shortLabel: 'SMK',
    subtitle: 'Learning how technology works and helps people at SMK Informatika Ciputat.',
    story:
      'At SMK Informatika Ciputat, my curiosity about technology found a real home. I became fascinated by how tech works, helps people, and expands what we can accomplish.',
    favoriteMemory:
      'Realizing technology can actually solve real problems and expand what people can do.',
    lesson: 'Technology shines brightest when it helps people accomplish more.',
    color: '#0f8b7c',
    skyTop: '#4e6eb5',
    skyBottom: '#f7b074',
    fogColor: '#e4b388',
    sunColor: '#ffcb8c',
    groundTint: '#558774',
    greetings: [
      'High school era — SMK Informatika Ciputat!',
      'Tap the glowing room props to explore what sparked my tech focus.',
      'Drag the twilight room left or right to peek around!',
    ],
    storySpots: [
      {
        id: 'smk-banner',
        label: 'SMK Ciputat',
        reaction: 'wave',
        anchor: [2.05, 3.35, -2.05],
        beats: [
          'For high school, I chose SMK Informatika Ciputat — diving straight into the world of informatics!',
          'After years of wondering how things worked since age 6, I finally got to study technology up close.',
          'Every lesson felt exciting because I could see how useful it was in real life.',
        ],
      },
      {
        id: 'code-monitor',
        label: 'How Tech Works',
        reaction: 'cheer',
        anchor: [1.65, 2.48, -0.68],
        beats: [
          'I have always been fascinated by how technology works behind the screen.',
          'More importantly, I love how tech expands what ordinary people can accomplish every single day.',
          'Good technology turns complicated problems into simple, helpful tools.',
        ],
      },
      {
        id: 'coffee-lamp',
        label: 'Helping People',
        reaction: 'spin',
        anchor: [2.7, 2.02, -0.15],
        beats: [
          'Whenever I built or fixed something, my goal stayed the same as when I was a kid:',
          'Try to make things a bit better — and help out the people around me.',
        ],
      },
      {
        id: 'sunset-poster',
        label: 'Keep Exploring',
        reaction: 'wave',
        anchor: [-0.15, 2.65, -2.2],
        beats: [
          'Every late afternoon studying felt like stepping closer to the next big chapter.',
          'Next stop: Computer Science at University of Pamulang!',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'university',
    index: 5,
    years: 'University',
    stageLabel: 'UNPAM · CS',
    activityLabel: 'University of Pamulang',
    title: 'Computer Science & Lifelong Learning',
    shortLabel: 'UNPAM',
    subtitle: 'Studying Computer Science at University of Pamulang.',
    story:
      'Next came University of Pamulang, studying Computer Science. I have truly enjoyed being a student — honestly, there is no finish line for learning, not even close.',
    favoriteMemory:
      'Connecting everything I learned since childhood into real Computer Science projects.',
    lesson: 'There is no finish line for learning — not even close.',
    color: '#2563eb',
    skyTop: '#5ea1b8',
    skyBottom: '#ffd59c',
    fogColor: '#f0cfa8',
    sunColor: '#ffe0a8',
    groundTint: '#6fa663',
    greetings: [
      'University chapter — Computer Science at University of Pamulang!',
      'There is no finish line for learning — not even close!',
      'Tap all 4 studio memories to hear more.',
    ],
    storySpots: [
      {
        id: 'unpam-sign',
        label: 'UNPAM',
        reaction: 'wave',
        anchor: [-2.5, 1.78, 2.05],
        beats: [
          'Studying Computer Science at University of Pamulang brought everything together.',
          'All those years from age 6, SDN, SMP, and SMK connected into one bigger picture.',
        ],
      },
      {
        id: 'studio-arch',
        label: 'Always Student',
        reaction: 'cheer',
        anchor: [1.85, 2.95, -0.8],
        beats: [
          'I genuinely enjoy every time I get to be a student.',
          'Honestly, I feel like I am *always* a student.',
          'For me, there is no finish line for learning — not even close!',
        ],
      },
      {
        id: 'easel-art',
        label: 'Connecting It',
        reaction: 'spin',
        anchor: [3.45, 2.15, 1.15],
        beats: [
          'I love turning what I learn into things people can actually see, touch, and interact with.',
          'This very portfolio and 3D world is part of that ongoing experiment!',
        ],
      },
      {
        id: 'sky-lantern',
        label: 'Warm Tech',
        reaction: 'cheer',
        anchor: [-1.0, 3.5, -2.0],
        beats: [
          'Software does not have to feel cold or complicated.',
          'I want the things I build to feel warm, clear, enjoyable, and genuinely helpful.',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'right-now',
    index: 6,
    years: 'Right Now',
    stageLabel: 'Today',
    activityLabel: 'Bintaro · Lifelong Student',
    title: 'Always Learning, Always Building',
    shortLabel: 'Today',
    subtitle: 'Still piecing together the story, still curious, still growing.',
    story:
      'Today I live in Bintaro, Tangerang Selatan, continuing to learn, build, and connect the pieces of my journey. Thank you for stopping by my world!',
    favoriteMemory:
      'Sharing my story here as it continues to grow, one curious step at a time.',
    lesson: 'Stay a student forever — the best chapters are still ahead.',
    color: '#d97706',
    skyTop: '#6c9cd4',
    skyBottom: '#ffc86e',
    fogColor: '#f7d196',
    sunColor: '#ffd485',
    groundTint: '#b4a351',
    greetings: [
      'Here we are today — living in Bintaro & still building!',
      'Tap the final 4 glowing spots, then check out my Projects!',
      'Still so much more to remember, learn, and create!',
    ],
    storySpots: [
      {
        id: 'compass-star',
        label: 'Right Now',
        reaction: 'cheer',
        anchor: [1.85, 3.25, -0.85],
        beats: [
          'Today I live in Bintaro, Tangerang Selatan — right where this whole story began!',
          'This story is not finished yet — I am still remembering old moments and connecting them together.',
          'Thank you for walking through every stage with me!',
        ],
      },
      {
        id: 'campfire',
        label: 'Still Curious',
        reaction: 'wave',
        anchor: [0.6, 1.25, 1.9],
        beats: [
          'The core of who I am has not changed since I was a kid:',
          'I still love figuring out how things work, helping people out, and making things a little better.',
        ],
      },
      {
        id: 'telescope',
        label: 'Looking Ahead',
        reaction: 'cheer',
        anchor: [3.2, 1.95, 0.8],
        beats: [
          'I am excited to keep building warm web apps, playful 3D ideas, and helpful tools.',
          'Whenever you want to see what I am working on, tap Projects at the bottom!',
        ],
      },
      {
        id: 'always-sign',
        label: 'No Finish Line',
        reaction: 'spin',
        anchor: [-2.55, 1.82, 2.15],
        beats: [
          'If there is one thing I hope you remember from visiting my world, it is this:',
          'Stay curious, enjoy being a student, and remember there is no finish line for learning — not even close!',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'projects-showcase',
    index: 7,
    years: 'Night Exhibition',
    stageLabel: 'Projects',
    activityLabel: 'Night Maker Plaza · 14 Exhibits',
    title: 'Moonlit Project Plaza',
    shortLabel: 'Projects',
    subtitle: 'A glowing night gallery showcasing what I build out of curiosity.',
    story:
      'Welcome to the Moonlit Project Plaza — a simple showcase for the real things I build! Visit Together Move Lazy, Bisa Katering, Fimo, Game Together, Sambung, the mini 3D Journey island, ClaimTrace, National Library Multimedia, Tacttita, tsgoast, Poti, Mudah Titip, Task Clearer, and Lara Ticket.',
    favoriteMemory:
      'Turning curious "how does this work?" questions into real interactive builds.',
    lesson: 'Every project starts with a single curious question.',
    color: '#f59e0b',
    skyTop: '#0d1a33',
    skyBottom: '#23406b',
    fogColor: '#162847',
    sunColor: '#e8f1ff',
    groundTint: '#1d2738',
    greetings: [
      'Welcome to the Night Maker Plaza — explore all 14 exhibits!',
      'Check out Sambung right in the front center — two cities connected by transit!',
      'Every project here started from a real everyday curiosity!',
    ],
    storySpots: [
      {
        id: 'proj-together-move',
        label: 'Together Move',
        reaction: 'spin',
        anchor: [-7.45, 2.15, 2.05],
        externalUrl: 'https://github.com/ahmadramadhannn/together-move-lazy',
        externalLabel: 'GitHub',
        beats: [
          'This little folder-mover plinth is Together Move Lazy!',
          'Honestly, I built it because I felt a bit lazy selecting the same files over and over just to move them somewhere.',
          'Now that scenario is way easier — tap GitHub here to explore the tool!',
        ],
      },
      {
        id: 'proj-bisa-katering',
        label: 'Bisa Katering',
        reaction: 'cheer',
        anchor: [-7.55, 2.85, -1.35],
        externalUrl: 'https://github.com/ahmadramadhannn/bisa-katering',
        externalLabel: 'GitHub',
        beats: [
          'This illuminated booth is Bisa Katering — my first featured real project here!',
          'I built it simply because I was curious about how a real catering app works behind the scenes.',
          'Tap the GitHub button right here to open the repository and explore the project!',
        ],
      },
      {
        id: 'proj-fimo',
        label: 'Fimo',
        reaction: 'spin',
        anchor: [-5.05, 2.15, 1.15],
        externalUrl: 'https://github.com/ahmadramadhannn/fimo',
        externalLabel: 'GitHub',
        beats: [
          'Here is Fimo — my CLI tool for hunting down projects by their build system!',
          'I built it because I kept struggling to find specific projects buried somewhere on my own machine.',
          'Tap GitHub right here to check out the repository!',
        ],
      },
      {
        id: 'proj-game-together',
        label: 'Game Together',
        reaction: 'cheer',
        anchor: [-2.55, 2.18, 0.5],
        externalUrl: 'https://github.com/ahmadramadhannn/game-together',
        externalLabel: 'GitHub',
        liveUrl: 'https://togetherland.ahmadramadannesia.workers.dev/',
        liveLabel: 'Live',
        beats: [
          'This cozy duo island is Game Together — a multiplayer semi-3D browser game!',
          'My girlfriend asked if we could play a game together, so I told her, "Let\'s build it and play together!"',
          'It is all about warmth, fun, and happiness — tap Live to play or GitHub to explore the code!',
        ],
      },
      {
        id: 'proj-sambung',
        label: 'Sambung',
        reaction: 'cheer',
        anchor: [0.0, 2.28, 0.25],
        externalUrl: 'https://github.com/ahmadramadhannn/sambung',
        externalLabel: 'GitHub',
        beats: [
          'Right here is Sambung — one of the most fascinating projects I have ever built!',
          'So many cities in Indonesia lack decent public transport and depend heavily on cars and motorcycles.',
          'I built a game where two cities in one province actually share decent public transport — tap GitHub to explore it!',
        ],
      },
      {
        id: 'proj-3d-world',
        label: '3D Journey',
        reaction: 'spin',
        anchor: [-5.15, 3.05, -3.05],
        beats: [
          'Look inside the brass gimbal — a miniature island representing the very 3D journey you are playing right now!',
          'Built with Three.js, React, procedural textures, and soft Web Audio chimes right inside the browser.',
        ],
      },
      {
        id: 'proj-claim-trace',
        label: 'ClaimTrace',
        reaction: 'cheer',
        anchor: [-2.6, 2.55, -4.15],
        externalUrl: 'https://github.com/ahmadramadhannn/claim-trace',
        externalLabel: 'GitHub',
        beats: [
          'Right here is ClaimTrace — my source-tracing board!',
          'I post a lot of stories on social media, and the usual way of citing a source never felt enough for me.',
          'So I built ClaimTrace to tie claims back to their real sources clearly — tap GitHub right here to check it out!',
        ],
      },
      {
        id: 'proj-national-library',
        label: 'National Library',
        reaction: 'cheer',
        anchor: [0.0, 2.9, -4.55],
        externalUrl:
          'https://github.com/ahmadramadhannn/indonesia-national-library-multimedia',
        externalLabel: 'GitHub',
        beats: [
          'Right in the center is my Indonesian National Library Multimedia timer concept!',
          'Earlier this year I borrowed their free computer and was surprised there was no time limit, so I built a session-limit tool for it.',
          'I think around October they finally added a similar system — I am really glad, and it was still a super fun challenge! Tap GitHub to explore it.',
        ],
      },
      {
        id: 'proj-tacttita',
        label: 'Tacttita',
        reaction: 'cheer',
        anchor: [2.6, 2.85, -4.15],
        externalUrl: 'https://github.com/ahmadramadhannn/tacttita',
        externalLabel: 'GitHub',
        beats: [
          'Right here is Tacttita — my multi-field board experiment!',
          'Separate boards for different fields are actually great for staying focused, yet I got curious: what if one tool could hold different fields to use?',
          'That curiosity sparked Tacttita — tap GitHub right here to explore the repository!',
        ],
      },
      {
        id: 'proj-tsgoast',
        label: 'tsgoast',
        reaction: 'spin',
        anchor: [5.15, 2.45, -3.05],
        externalUrl: 'https://github.com/ahmadramadhannn/tsgoast',
        externalLabel: 'GitHub',
        beats: [
          'Look at this little brass-and-node tree — that is tsgoast!',
          'It is a small Abstract Syntax Tree library in TypeScript and Go that I built simply to learn how parsers and AST nodes work.',
          'Tap GitHub right here to explore the repository!',
        ],
      },
      {
        id: 'proj-poti',
        label: 'Poti',
        reaction: 'cheer',
        anchor: [7.55, 2.25, -1.35],
        externalUrl: 'https://github.com/ahmadramadhannn/poti',
        externalLabel: 'GitHub',
        beats: [
          'Meet Poti — my API route checker built with a brass magnifying loupe vibe!',
          'When I was working with JavaScript meta frameworks, it felt like something handy for checking API routes was missing.',
          'So I built Poti to fill that gap — tap GitHub right here to explore the repo!',
        ],
      },
      {
        id: 'proj-mudah-titip',
        label: 'Mudah Titip',
        reaction: 'cheer',
        anchor: [2.55, 2.15, 0.5],
        externalUrl: 'https://github.com/ahmadramadhannn/mudah-titip',
        externalLabel: 'GitHub',
        beats: [
          'This cozy parcel counter is Mudah Titip — inspired by something you see all over Indonesia!',
          'So many small shops regularly entrust ("menitip") items to another small shop, or people drop items off at a neighbor warung over and over.',
          'I thought it was totally worth building a practical tool to help with that — tap GitHub right here to check it out!',
        ],
      },
      {
        id: 'proj-task-clearer',
        label: 'Task Clearer',
        reaction: 'spin',
        anchor: [5.05, 2.25, 1.15],
        externalUrl: 'https://github.com/ahmadramadhannn/task-clearer',
        externalLabel: 'GitHub',
        beats: [
          'This spotless mini laptop plinth is Task Clearer!',
          'Whenever I borrowed someone else’s laptop, I always had to delete downloaded files and log out of everything manually before handing it back.',
          'So I built this tool to make cleaning up effortless — tap GitHub right here to check it out!',
        ],
      },
      {
        id: 'proj-lara-ticket',
        label: 'Lara Ticket',
        reaction: 'cheer',
        anchor: [7.45, 2.18, 2.05],
        externalUrl: 'https://github.com/ahmadramadhannn/lara-ticket',
        externalLabel: 'GitHub',
        liveUrl: 'https://lara-ticket.up.railway.app/',
        liveLabel: 'Live',
        beats: [
          'Here is Lara Ticket — my bus ticketing web application!',
          'I built it to explore how bus routes, schedules, and ticket booking flows work in practice.',
          'Tap Live to try the app, or GitHub to check out the repository!',
        ],
      },
    ],
    pos: [0, 0],
  },
  {
    id: 'conclusion',
    index: 8,
    years: 'Sunrise Terrace',
    stageLabel: 'Thank You',
    activityLabel: 'A Warm Note & Invitation',
    title: 'Thank You for Walking With Me',
    shortLabel: 'Farewell',
    subtitle: 'A quiet thank-you, a small conclusion, and an open invitation.',
    story:
      'Thank you for taking a little time to walk through my story — from a messy little kid meeting a computer at age 6 in Bintaro, all the way to the Moonlit Project Plaza. Every chapter here is still unfolding, and there is always room for one more curious question, one more helpful tool, and a friendly conversation.',
    favoriteMemory:
      'Sharing what I am still learning with anyone curious enough to stop by.',
    lesson: 'Good technology starts with warmth, curiosity, and wanting to help.',
    color: '#e68a00',
    skyTop: '#6b8fd6',
    skyBottom: '#ffd1a3',
    fogColor: '#f8d8b8',
    sunColor: '#fff0cc',
    groundTint: '#8cb86a',
    greetings: [
      'Thank you for walking through my story all the way to the sunrise terrace!',
      'Tap the 4 glowing spots for a warm thank-you, conclusion, and invitation.',
      'Door is always open — feel free to say hello anytime!',
    ],
    storySpots: [
      {
        id: 'thank-you-lantern',
        label: 'Thank You',
        reaction: 'wave',
        anchor: [1.35, 2.75, -0.7],
        beats: [
          'First of all — truly, thank you for visiting my little corner of the internet!',
          'Walking from my first computer at age 6 all the way through school and into those 14 projects means a lot to share.',
          'Whether you just smiled at one detail or explored every single beacon, I am genuinely glad you stopped by.',
        ],
      },
      {
        id: 'keep-curious-bench',
        label: 'Stay Curious',
        reaction: 'cheer',
        anchor: [-0.25, 1.55, -1.65],
        beats: [
          'If there is a conclusion to all of this, it is a simple one: I still feel like a beginner in the best way.',
          'Every project started with a messy question, a tiny everyday annoyance, or wanting to make life a bit lighter for someone.',
          'There is no finish line for learning — not even close. Keep asking how things work.',
        ],
      },
      {
        id: 'open-invitation',
        label: 'Say Hello',
        reaction: 'cheer',
        anchor: [1.9, 1.68, 1.4],
        externalUrl: 'mailto:ahmadramadannesia@gmail.com',
        externalLabel: 'Email Me',
        beats: [
          'If a project sparked an idea, if you want to chat about tech, games, or public transport, or if you just want to say hi — you are warmly invited!',
          'You do not need a formal pitch. A simple hello is always more than enough.',
          'Tap Email Me right here, or head back to the portfolio to use the contact form anytime.',
        ],
      },
      {
        id: 'next-chapter-sign',
        label: 'Still Growing',
        reaction: 'spin',
        anchor: [-2.5, 1.78, 1.85],
        beats: [
          'This terrace is not an ending — just a warm pause before the next chapter.',
          'New experiments, better habits, and more stories are already on the way.',
          'Take care out there, stay curious, and I hope our paths cross again soon!',
        ],
      },
    ],
    pos: [0, 0],
  },
];

// 12 collectible golden sparks scattered gently down the vertical path.
export const JOURNEY_SPARKS: SparkDef[] = [
  { id: 'sp-1', x: -0.6, z: -27, chapterIndex: 1 },
  { id: 'sp-2', x: 1.8, z: -22.5, chapterIndex: 1 },
  { id: 'sp-3', x: -2.0, z: -18.5, chapterIndex: 2 },
  { id: 'sp-4', x: 1.1, z: -11.5, chapterIndex: 2 },
  { id: 'sp-5', x: -1.6, z: -7.5, chapterIndex: 2 },
  { id: 'sp-6', x: 1.4, z: -3.2, chapterIndex: 3 },
  { id: 'sp-7', x: -1.2, z: 4.5, chapterIndex: 3 },
  { id: 'sp-8', x: 1.8, z: 8.8, chapterIndex: 3 },
  { id: 'sp-9', x: -1.5, z: 12.8, chapterIndex: 4 },
  { id: 'sp-10', x: 1.2, z: 20.5, chapterIndex: 4 },
  { id: 'sp-11', x: -1.4, z: 24.5, chapterIndex: 5 },
  { id: 'sp-12', x: 0.2, z: 28.5, chapterIndex: 5 },
];
