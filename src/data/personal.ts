export interface ContactLink {
  id: 'email' | 'github' | 'linkedin' | 'resume';
  label: string;
  value: string;
  href: string;
  note?: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export type ExperienceId = 'cv-2025' | 'speech-2026';

export interface ExperienceEntry {
  id: ExperienceId;
  index: '01' | '02';
  year: '2025' | '2026';
  shortLabel: string;
  navDomainLabel: string;
  company: string;
  role: string;
  duration: string;
  domain: string;
  intro: string;
  responsibilities: string[];
  technologies: string[];
}

export const RESUME_URL = '/assets/aistudio/Abhishek_Yadav_-_Resume_5bf84f65.pdf';
export const GITHUB_URL = 'https://github.com/abhi180105';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/abhishek-yadav-207789292/';
export const EMAIL_ADDRESS = 'yabhi1662@gmail.com';

export const PERSONAL = {
  fullName: 'Abhishek Yadav',
  displayName: 'ABHISHEK YADAV',
  shortRole: 'Software Developer · Applied AI · Cybersecurity',
  tagline:
    'I build software products and explore applied AI, intelligent systems and cybersecurity through hands-on projects and research.',
  closingMessage: "Have a project in mind or an opportunity to discuss? Let's connect.",
  portraitPath: '/assets/aistudio/Young_Indian_Man_in_Formal_Attire_c5b6163d.png',
  resumePath: RESUME_URL,
  location: 'India',
  institution: 'Amity University, Noida',
  degree: 'B.Tech Computer Science & Engineering',
  specialization: 'IoT & Cybersecurity',
  expectedGraduation: '2023–2027',
  introFacts: [
    'INDIA',
    'B.TECH COMPUTER SCIENCE & ENGINEERING',
    'IoT & CYBERSECURITY SPECIALIZATION',
    'FULL-STACK · APPLIED AI · SECURITY',
  ],
  interests: [
    'Full-stack product engineering',
    'Multilingual speech recognition (ASR)',
    'Network security & wireless simulation',
    'Linux systems & backend architecture',
  ],
  achievements: [
    'First Runner-up — Samsung EnnovateX 2025',
    'Finalist — Mumbai Hacks 2025',
    'CCNA: Introduction to Networks — Cisco',
    'Cyber Security 101 & Pre Security — TryHackMe',
  ],
  skillGroups: [
    {
      category: 'PROGRAMMING',
      items: ['Python', 'JavaScript', 'TypeScript', 'Java'],
    },
    {
      category: 'FRONTEND',
      items: ['React', 'HTML', 'CSS', 'Vite'],
    },
    {
      category: 'BACKEND',
      items: ['Node.js', 'Express.js', 'FastAPI', 'REST APIs'],
    },
    {
      category: 'DATABASE',
      items: ['PostgreSQL', 'Supabase', 'Prisma', 'SQLAlchemy'],
    },
    {
      category: 'AI / ML',
      items: ['IndicConformer', 'ASR Evaluation', 'PyTorch', 'YOLO'],
    },
    {
      category: 'SYSTEMS',
      items: ['Linux', 'Kali Linux', 'Git', 'Microsoft Azure'],
    },
  ] as SkillGroup[],
  experienceOverview: {
    company: 'AIonOS',
    countLabel: '02 Separate Internships',
    headline: 'Two Distinct Internships at AIonOS',
    summary:
      'Completed two separate summer IT internships at AIonOS across distinct terms and technical domains — Computer Vision in 2025, followed by multilingual Speech AI in 2026.',
    clarification:
      'These were two separate summer terms, not a single continuous 2025–2026 internship.',
  },
  experiences: [
    {
      id: 'cv-2025',
      index: '01',
      year: '2025',
      shortLabel: '2025 — Computer Vision',
      navDomainLabel: 'Computer Vision',
      company: 'AIonOS',
      role: 'IT Intern',
      duration: 'May 2025 – July 2025',
      domain: 'Artificial Intelligence & Computer Vision',
      intro:
        'Focused on evaluating YOLO-based computer vision models, testing inference workflows, and prototyping SaaS deployment integration pathways.',
      responsibilities: [
        'Evaluated YOLO-based computer vision models.',
        'Prototyped integration pathways for SaaS product deployment.',
        'Supported AI product development lifecycles.',
        'Built and tested computer vision inference workflows.',
      ],
      technologies: [
        'Python',
        'YOLO',
        'Computer Vision',
        'Model Evaluation',
        'AI Inference Workflows',
        'SaaS Integration',
      ],
    },
    {
      id: 'speech-2026',
      index: '02',
      year: '2026',
      shortLabel: '2026 — Speech AI',
      navDomainLabel: 'Speech AI',
      company: 'AIonOS',
      role: 'IT Intern',
      duration: 'May 2026 – July 2026',
      domain: 'Artificial Intelligence & Speech Recognition',
      intro:
        'Focused on evaluating Automatic Speech Recognition models across Indian languages, benchmarking IndicConformer, and executing GPU-based inference pipelines.',
      responsibilities: [
        'Evaluated Automatic Speech Recognition (ASR) models across Hindi, Bengali, and Tamil.',
        'Benchmarked IndicConformer using Word Error Rate (WER), Character Error Rate (CER), and Real-Time Factor (RTF).',
        'Executed GPU-based model inference pipelines.',
        'Streamlined end-to-end multilingual speech processing workflows.',
      ],
      technologies: [
        'Python',
        'PyTorch',
        'IndicConformer',
        'Automatic Speech Recognition',
        'GPU Inference',
        'WER, CER, RTF',
        'Multilingual Speech Processing',
      ],
    },
  ] as ExperienceEntry[],
  contactLinks: [
    {
      id: 'email',
      label: 'Email',
      value: EMAIL_ADDRESS,
      href: `mailto:${EMAIL_ADDRESS}`,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      value: 'in/abhishek-yadav',
      href: LINKEDIN_URL,
    },
    {
      id: 'github',
      label: 'GitHub',
      value: 'abhi180105',
      href: GITHUB_URL,
    },
    {
      id: 'resume',
      label: 'Resume',
      value: 'Download PDF',
      href: RESUME_URL,
      note: '2-page PDF',
    },
  ] as ContactLink[],
};
