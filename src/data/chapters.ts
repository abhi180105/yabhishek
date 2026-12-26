export type ChapterTheme = 'dark' | 'light';

export type ChapterId =
  | 'intro'
  | 'about'
  | 'skills'
  | 'experience'
  | 'explorations'
  | 'projects'
  | 'interests'
  | 'contact';

export interface ChapterConfig {
  id: ChapterId;
  index: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  pedestalText: string;
  theme: ChapterTheme;
  backgroundHex: string;
  gridColor: string;
  /** Distinct spatial camera framing per exhibition room */
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  /** Gentle ambient orbit amplitude (radians) so rooms feel alive without dizziness */
  orbitAmplitude: number;
  pedestalRotationY: number;
  pedestalScale?: number;
  titleHeightScale?: number;
  artworkHeightOffset: number;
}

/**
 * Interests chapter (Chapter 06) active with Abhishek's supplied photography archive.
 */
export const SHOW_INTERESTS_CHAPTER = true;

export const CHAPTERS: ChapterConfig[] = [
  {
    id: 'intro',
    index: '00',
    shortLabel: 'INTRO',
    title: 'ABHISHEK YADAV',
    subtitle: 'Software Developer · Applied AI · Cybersecurity',
    pedestalText: 'ABHISHEK YADAV',
    theme: 'dark',
    backgroundHex: '#080808',
    gridColor: 'rgba(255,255,255,0.14)',
    cameraPosition: [0, 2.34, 8.15],
    cameraTarget: [0, 1.84, 0],
    orbitAmplitude: 0.02,
    pedestalRotationY: 0,
    titleHeightScale: 0.78,
    artworkHeightOffset: 0,
  },
  {
    id: 'about',
    index: '01',
    shortLabel: 'ABOUT',
    title: 'ABOUT & EDUCATION',
    subtitle: 'Foundation & Academic Direction',
    pedestalText: 'ABOUT',
    theme: 'light',
    backgroundHex: '#F1F1EF',
    gridColor: 'rgba(0,0,0,0.13)',
    cameraPosition: [2.85, 2.75, 7.85],
    cameraTarget: [-0.12, 1.58, 0],
    orbitAmplitude: 0.11,
    pedestalRotationY: -0.18,
    titleHeightScale: 0.86,
    artworkHeightOffset: 0.05,
  },
  {
    id: 'skills',
    index: '02',
    shortLabel: 'SKILLS',
    title: 'CAPABILITIES',
    subtitle: 'Full-Stack, AI/ML & Systems',
    pedestalText: 'SKILLS',
    theme: 'dark',
    backgroundHex: '#080808',
    gridColor: 'rgba(255,255,255,0.14)',
    cameraPosition: [-2.65, 2.08, 7.15],
    cameraTarget: [0.04, 1.5, -0.1],
    orbitAmplitude: 0.05,
    pedestalRotationY: 0.16,
    titleHeightScale: 0.84,
    artworkHeightOffset: 0,
  },
  {
    id: 'experience',
    index: '03',
    shortLabel: 'EXPERIENCE',
    title: 'EXPERIENCE & RESEARCH',
    subtitle: 'Two Internships at AIonOS · 2025 & 2026',
    pedestalText: 'EXPERIENCE',
    theme: 'light',
    backgroundHex: '#F1F1EF',
    gridColor: 'rgba(0,0,0,0.13)',
    cameraPosition: [0.55, 2.55, 11.45],
    cameraTarget: [0.68, 1.66, -0.05],
    orbitAmplitude: 0.024,
    pedestalRotationY: 0,
    titleHeightScale: 0.5,
    artworkHeightOffset: 0.06,
  },
  {
    id: 'explorations',
    index: '04',
    shortLabel: 'EXPLORATIONS',
    title: 'EXPLORATIONS',
    subtitle: 'Beyond what I build.',
    pedestalText: 'EXPLORATIONS',
    theme: 'dark',
    backgroundHex: '#080808',
    gridColor: 'rgba(255,255,255,0.14)',
    cameraPosition: [0, 3.68, 12.25],
    cameraTarget: [0, 1.72, -1.6],
    orbitAmplitude: 0.028,
    pedestalRotationY: 0,
    titleHeightScale: 0.56,
    artworkHeightOffset: 0,
  },
  {
    id: 'projects',
    index: '05',
    shortLabel: 'PROJECTS',
    title: 'FEATURED PROJECTS',
    subtitle: 'Interactive Technical Archive',
    pedestalText: 'NETSCYTHE',
    theme: 'light',
    backgroundHex: '#F1F1EF',
    gridColor: 'rgba(0,0,0,0.13)',
    cameraPosition: [0, 2.28, 9.55],
    cameraTarget: [0, 1.62, -0.2],
    orbitAmplitude: 0.018,
    pedestalRotationY: 0,
    titleHeightScale: 0.6,
    artworkHeightOffset: 0.04,
  },
  {
    id: 'interests',
    index: '06',
    shortLabel: 'INTERESTS',
    title: 'INTERESTS',
    subtitle: 'Photography & Personal Studies',
    pedestalText: 'INTERESTS',
    theme: 'dark',
    backgroundHex: '#080808',
    gridColor: 'rgba(255,255,255,0.12)',
    cameraPosition: [0, 2.38, 12.65],
    cameraTarget: [0, 1.72, -0.78],
    orbitAmplitude: 0.024,
    pedestalRotationY: 0,
    titleHeightScale: 0.66,
    artworkHeightOffset: 0,
  },
  {
    id: 'contact',
    index: '07',
    shortLabel: 'CONTACT',
    title: "LET'S CONNECT",
    subtitle: 'Opportunities, Projects & Research',
    pedestalText: 'GET IN TOUCH',
    theme: 'dark',
    backgroundHex: '#080808',
    gridColor: 'rgba(255,255,255,0.14)',
    cameraPosition: [0, 2.34, 8.7],
    cameraTarget: [0, 1.78, 0],
    orbitAmplitude: 0.02,
    pedestalRotationY: 0,
    titleHeightScale: 0.76,
    artworkHeightOffset: 0,
  },
];
