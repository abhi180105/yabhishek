export type ExplorationStage =
  | 'Research'
  | 'Applied Exploration'
  | 'Personal Experiment'
  | 'Learning & Lab';

export interface ExplorationLink {
  label: string;
  href: string;
}

export interface ExplorationExhibit {
  id:
    | 'ai'
    | 'speech'
    | 'iot'
    | 'cybersecurity'
    | 'computer-vision'
    | 'experimental-computing';
  index: string;
  shortLabel: string;
  title: string;
  stage: ExplorationStage;
  shortIntro: string;
  explored: string[];
  technologies: string[];
  findings: string;
  /** Drop a real PNG under /public/assets/explorations/ and set path here to display visual evidence in the drawer/panel. */
  screenshotPath?: string;
  /** Add only real verified external URLs. Leave empty when none apply. */
  links?: ExplorationLink[];
  /** World-space origin of this 3D installation inside the Explorations gallery hall. */
  position: [number, number, number];
  /** Dedicated camera position when focusing this exhibit. */
  focusCamera: [number, number, number];
  /** Dedicated camera look-at target when focusing this exhibit. */
  focusTarget: [number, number, number];
  /** Mobile camera pullback multiplier (slightly further for portrait screens). */
  mobilePullback: number;
}

/**
 * Centralized editable configuration for Chapter 04 — EXPLORATIONS.
 * Categories reflect Abhishek's active curiosity, learning, experimentation,
 * and research areas without duplicating full case studies from Projects.
 */
export const EXPLORATIONS: ExplorationExhibit[] = [
  {
    id: 'ai',
    index: '01',
    shortLabel: 'AI',
    title: 'Artificial Intelligence',
    stage: 'Applied Exploration',
    shortIntro:
      'Studying how neural architectures behave under real compute constraints and how inference pipelines move from notebooks to dependable software.',
    explored: [
      'Model inference workflows and GPU execution patterns',
      'Comparing model architectures and evaluation trade-offs',
      'AI-assisted software development and review workflows',
    ],
    technologies: ['Python', 'PyTorch', 'FastAPI', 'GPU Inference'],
    findings:
      'Hands-on exposure through applied internships and personal prototypes reinforces that reliable evaluation pipelines and clear failure analysis matter as much as raw model selection.',
    position: [-2.92, 0.95, -3.1],
    focusCamera: [-1.42, 2.78, 1.85],
    focusTarget: [-2.92, 1.82, -3.1],
    mobilePullback: 2.8,
  },
  {
    id: 'speech',
    index: '02',
    shortLabel: 'SPEECH',
    title: 'Speech & Language Technology',
    stage: 'Research',
    shortIntro:
      'Evaluating multilingual Automatic Speech Recognition (ASR) workflows across Indian languages with repeatable benchmarking methodology.',
    explored: [
      'IndicConformer evaluation across Hindi, Bengali, and Tamil',
      'Benchmarking with WER, CER, and Real-Time Factor (RTF)',
      'Conceptual study of code-mixed speech challenges',
    ],
    technologies: ['IndicConformer', 'ASR Evaluation', 'Python', 'PyTorch'],
    findings:
      'Consistent preprocessing and structured WER/CER/RTF evaluation loops clarify latency versus transcription quality across regional scripts and acoustic variation.',
    position: [0.0, 1.32, -4.15],
    focusCamera: [0.0, 2.95, 1.25],
    focusTarget: [0.0, 2.02, -4.15],
    mobilePullback: 2.8,
  },
  {
    id: 'iot',
    index: '03',
    shortLabel: 'IoT',
    title: 'IoT & Intelligent Systems',
    stage: 'Learning & Lab',
    shortIntro:
      'Exploring connected sensor architectures, edge-to-cloud communication patterns, and virtual system mirroring concepts rooted in my B.Tech specialization.',
    explored: [
      'Sensor network topologies and device telemetry modeling',
      'Edge computing trade-offs for responsive systems',
      'Digital Twin concepts connecting state replicas with defense logic',
    ],
    technologies: ['IoT Fundamentals', 'Networking', 'Python', 'Digital Twin Concepts'],
    findings:
      'Treating physical devices, gateways, and mirrored state abstractions as one layered graph simplifies reasoning about reliability and latency.',
    position: [2.92, 0.95, -3.1],
    focusCamera: [1.42, 2.78, 1.85],
    focusTarget: [2.92, 1.82, -3.1],
    mobilePullback: 2.8,
  },
  {
    id: 'cybersecurity',
    index: '04',
    shortLabel: 'SECURITY',
    title: 'Cybersecurity',
    stage: 'Personal Experiment',
    shortIntro:
      'Investigating defensive networking, traffic visibility, and controlled security lab exercises in isolated Linux environments.',
    explored: [
      'Network discovery and packet analysis fundamentals',
      'Linux security tooling and controlled lab testing workflows',
      'Defensive foundations through CCNA and TryHackMe coursework',
    ],
    technologies: ['Linux', 'Kali Linux', 'Networking', 'Nmap', 'Wireshark', 'Burp Suite'],
    findings:
      'Isolated lab experimentation makes abstract TCP/IP, wireless, and access-control concepts concrete before applying defensive practices in web backends.',
    position: [-1.85, 0.56, -0.45],
    focusCamera: [-1.05, 2.24, 3.95],
    focusTarget: [-1.85, 1.24, -0.45],
    mobilePullback: 2.5,
  },
  {
    id: 'computer-vision',
    index: '05',
    shortLabel: 'VISION',
    title: 'Computer Vision',
    stage: 'Applied Exploration',
    shortIntro:
      'Experimenting with object detection, optical character recognition, and visual inference pathways suited for practical software integration.',
    explored: [
      'YOLO-based object detection model evaluation',
      'OCR exploration and text-extraction tooling (EasyOCR)',
      'Conceptual pipelines for tracking and image processing',
    ],
    technologies: ['YOLO', 'PyTorch', 'EasyOCR', 'Python'],
    findings:
      'Prototype testing shows that input frame quality and lightweight post-processing strongly shape practical detection stability and integration effort.',
    position: [0.0, 0.56, 0.25],
    focusCamera: [0.35, 2.18, 4.45],
    focusTarget: [0.0, 1.18, 0.25],
    mobilePullback: 2.5,
  },
  {
    id: 'experimental-computing',
    index: '06',
    shortLabel: 'EXPERIMENTS',
    title: 'Experimental Computing',
    stage: 'Personal Experiment',
    shortIntro:
      'Hands-on playground for creative coding, spatial 3D interfaces, procedural geometry, and unconventional ways of presenting technical work.',
    explored: [
      'Interactive Three.js spatial staging and custom spring physics',
      'Procedural canvas textures, shaders, and halftone transitions',
      'Rapid prototyping across modern web frameworks and tools',
    ],
    technologies: ['TypeScript', 'Three.js', 'GSAP', 'React', 'Vite'],
    findings:
      'Restrained motion, physical grounding, and deliberate camera framing create far clearer spatial storytelling than decorative effects alone.',
    position: [1.85, 0.56, -0.45],
    focusCamera: [1.05, 2.24, 3.95],
    focusTarget: [1.85, 1.24, -0.45],
    mobilePullback: 2.5,
  },
];
