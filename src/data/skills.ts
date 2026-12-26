import type { ProjectWorldId } from './projects';

export type ProficiencyLevel = 'Hands-on' | 'Working Knowledge' | 'Exposure';

export interface SkillEntry {
  id: string;
  name: string;
  level: ProficiencyLevel;
  usage: string;
  /** Verified project world IDs where this skill was genuinely used or modeled. */
  projects?: ProjectWorldId[];
  /** Optional honest context label (e.g. internship or lab coursework). */
  contextNote?: string;
}

export interface SkillCategory {
  id: string;
  index: string;
  shortLabel: string;
  name: string;
  cluster: 'CORE' | 'AI' | 'SEC_INFRA' | 'CRAFT';
  description: string;
  items: SkillEntry[];
}

export const PROFICIENCY_META: Record<
  ProficiencyLevel,
  { short: string; description: string }
> = {
  'Hands-on': {
    short: 'HANDS-ON',
    description: 'Used directly in implemented projects or internship evaluation workflows.',
  },
  'Working Knowledge': {
    short: 'WORKING',
    description: 'Configured, tested, or used in prototypes and labs without full mastery.',
  },
  Exposure: {
    short: 'EXPOSURE',
    description: 'Explored, studied conceptually, or briefly tested in experiments.',
  },
};

/**
 * Complete, honest technical skills inventory for Chapter 02 — CAPABILITIES.
 * Proficiency labels strictly reflect real builds (GrowthStack, PPF Cafe,
 * NetScythe, ANPR, Digital Twin, Secure File Transfer, GyanBooster, Nivan)
 * and internship/lab evidence without inflated ratings or duplicate entries.
 */
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'languages',
    index: '01',
    shortLabel: 'Languages',
    name: 'Programming Languages',
    cluster: 'CORE',
    description:
      'Primary languages used across full-stack web builds, Python AI/ML evaluation scripts, desktop prototypes, and relational queries.',
    items: [
      {
        id: 'python',
        name: 'Python',
        level: 'Hands-on',
        usage:
          'Used across wireless security tooling, ANPR vision pipelines, multilingual ASR evaluation scripts, and network transfer prototypes.',
        projects: ['netscythe', 'digital-twin', 'anpr', 'secure-file-transfer'],
        contextNote: 'AIonOS Internship & Projects',
      },
      {
        id: 'javascript',
        name: 'JavaScript',
        level: 'Hands-on',
        usage:
          'Core scripting language for interactive web apps, React frontends, and serverless API route handlers.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'typescript',
        name: 'TypeScript',
        level: 'Hands-on',
        usage:
          'Used for strongly typed full-stack application logic, Express API routes, React interfaces, and unit-tested modules.',
        projects: ['growthstack', 'nivan'],
      },
      {
        id: 'sql',
        name: 'SQL',
        level: 'Hands-on',
        usage:
          'Written for PostgreSQL schemas, relational queries, migrations, and Row Level Security policies.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'html5',
        name: 'HTML5',
        level: 'Hands-on',
        usage:
          'Semantic document structure and accessible markup across all web frontend projects.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster', 'nivan'],
      },
      {
        id: 'css3',
        name: 'CSS3',
        level: 'Hands-on',
        usage:
          'Modern layout systems, responsive styling, transitions, and editorial visual hierarchy.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster', 'nivan'],
      },
      {
        id: 'java',
        name: 'Java',
        level: 'Working Knowledge',
        usage:
          'Studied and practiced for object-oriented programming coursework, data structures, and foundational backend concepts.',
      },
    ],
  },
  {
    id: 'frontend',
    index: '02',
    shortLabel: 'Frontend',
    name: 'Frontend Development',
    cluster: 'CORE',
    description:
      'Modern SPA architecture, component-driven interfaces, utility styling, and responsive layouts across desktop and mobile.',
    items: [
      {
        id: 'react',
        name: 'React',
        level: 'Hands-on',
        usage:
          'Built modular component architectures, interactive dashboards, and state-driven views across multiple web builds.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster', 'nivan'],
      },
      {
        id: 'vite',
        name: 'Vite',
        level: 'Hands-on',
        usage:
          'Configured as the primary dev server and production bundler for fast TypeScript and React builds.',
        projects: ['ppf-cafe', 'nivan'],
      },
      {
        id: 'tailwind',
        name: 'Tailwind CSS',
        level: 'Hands-on',
        usage:
          'Used to compose crisp, responsive utility-styled interfaces with consistent spacing and theme tokens.',
        projects: ['ppf-cafe', 'nivan'],
      },
      {
        id: 'responsive-design',
        name: 'Responsive Web Design',
        level: 'Hands-on',
        usage:
          'Designed layouts adapting across desktop, tablet, and narrow mobile viewports with clean overflow handling.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster', 'nivan'],
      },
    ],
  },
  {
    id: 'backend',
    index: '03',
    shortLabel: 'Backend & APIs',
    name: 'Backend Development & APIs',
    cluster: 'CORE',
    description:
      'REST API design, authentication flows, schema validation, serverless handlers, and role-separated backend access.',
    items: [
      {
        id: 'nodejs',
        name: 'Node.js',
        level: 'Hands-on',
        usage:
          'Runtime environment powering REST APIs, database tooling, Express services, and serverless endpoints.',
        projects: ['growthstack', 'ppf-cafe'],
      },
      {
        id: 'express',
        name: 'Express.js',
        level: 'Hands-on',
        usage:
          'Structured 15 Express route modules and 77 REST endpoints covering authoring, analytics, and tiered admin governance.',
        projects: ['growthstack'],
      },
      {
        id: 'rest-apis',
        name: 'REST APIs',
        level: 'Hands-on',
        usage:
          'Designed, integrated, and tested structured HTTP endpoints across both Express and serverless architectures.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'prisma',
        name: 'Prisma ORM',
        level: 'Hands-on',
        usage:
          'Modeled and migrated 15 relational PostgreSQL tables and typed queries inside GrowthStack.',
        projects: ['growthstack'],
      },
      {
        id: 'rbac',
        name: 'Role-Based Access Control (RBAC)',
        level: 'Hands-on',
        usage:
          'Implemented separated permission tiers including Public/Staff/Admin cafe routers and 3 creator admin tiers.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'netlify-functions',
        name: 'Netlify Functions',
        level: 'Hands-on',
        usage:
          'Built 59 serverless endpoints grouped across 3 role-based routers for PPF Cafe operations and billing.',
        projects: ['ppf-cafe'],
      },
      {
        id: 'fastapi',
        name: 'FastAPI',
        level: 'Hands-on',
        usage:
          'Developing 219 FastAPI REST endpoints across 29 route modules for GyanBooster alongside lightweight Python API services.',
        projects: ['gyanbooster', 'digital-twin'],
      },
      {
        id: 'zod',
        name: 'Zod',
        level: 'Working Knowledge',
        usage:
          'Used for runtime schema validation of request payloads and API input contracts in TypeScript backends.',
      },
      {
        id: 'jwt-auth',
        name: 'JWT Authentication',
        level: 'Working Knowledge',
        usage:
          'Implemented token-based session verification and protected API middleware in full-stack builds.',
        projects: ['growthstack'],
      },
      {
        id: 'bcrypt',
        name: 'Bcrypt',
        level: 'Working Knowledge',
        usage:
          'Applied salted password hashing patterns when securing user account authentication flows.',
      },
      {
        id: 'api-integration',
        name: 'API Integration',
        level: 'Working Knowledge',
        usage:
          'Connected frontend and backend apps with external media and cloud services such as Bunny Stream API.',
        projects: ['growthstack'],
      },
    ],
  },
  {
    id: 'databases',
    index: '04',
    shortLabel: 'Databases',
    name: 'Databases & Data Management',
    cluster: 'CORE',
    description:
      'Relational schema design, migrations, cloud-hosted PostgreSQL, row-level security, and document/spreadsheet data stores.',
    items: [
      {
        id: 'postgresql',
        name: 'PostgreSQL',
        level: 'Hands-on',
        usage:
          'Primary relational database backing 15 tables in GrowthStack and 20 RLS-protected tables in PPF Cafe.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'supabase',
        name: 'Supabase',
        level: 'Hands-on',
        usage:
          'Configured hosted PostgreSQL with Row Level Security policies separating Public, Staff, and Admin cafe data.',
        projects: ['ppf-cafe'],
      },
      {
        id: 'database-design',
        name: 'Database Design',
        level: 'Hands-on',
        usage:
          'Designed normalized entity relationships for courses, enrollments, role hierarchies, and itemized billing.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'database-migrations',
        name: 'Database Migrations',
        level: 'Hands-on',
        usage:
          'Authored and executed versioned relational schema migrations during iterative full-stack builds.',
        projects: ['growthstack', 'ppf-cafe'],
      },
      {
        id: 'sqlalchemy',
        name: 'SQLAlchemy',
        level: 'Working Knowledge',
        usage:
          'Used to model 33 relational PostgreSQL tables alongside FastAPI in the ongoing GyanBooster backend.',
        projects: ['gyanbooster'],
      },
      {
        id: 'alembic',
        name: 'Alembic',
        level: 'Working Knowledge',
        usage:
          'Manages versioned PostgreSQL schema migrations across 33 tables inside the GyanBooster FastAPI backend.',
        projects: ['gyanbooster'],
      },
      {
        id: 'firebase',
        name: 'Firebase',
        level: 'Working Knowledge',
        usage:
          'Configured cloud app services and authentication workflows in mobile/web prototyping.',
      },
      {
        id: 'google-sheets',
        name: 'Google Sheets',
        level: 'Exposure',
        usage:
          'Used briefly for lightweight tabular tracking and structured data export workflows.',
      },
    ],
  },
  {
    id: 'ai-ml',
    index: '05',
    shortLabel: 'AI & ML',
    name: 'Artificial Intelligence & Machine Learning',
    cluster: 'AI',
    description:
      'Applied ML model integration, GPU inference workflows, model evaluation, and foundational NLP/vision frameworks.',
    items: [
      {
        id: 'pytorch',
        name: 'PyTorch',
        level: 'Hands-on',
        usage:
          'Executed GPU-based inference and model evaluation workflows during internship speech and vision work.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'model-evaluation',
        name: 'Model Evaluation',
        level: 'Hands-on',
        usage:
          'Measured speech and computer vision model behavior systematically across controlled datasets and metrics.',
        projects: ['anpr'],
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'huggingface',
        name: 'Hugging Face',
        level: 'Working Knowledge',
        usage:
          'Pulled, inspected, and tested pretrained open-weight speech and ML checkpoints via the model hub ecosystem.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'torchvision',
        name: 'Torchvision',
        level: 'Working Knowledge',
        usage:
          'Used standard image transforms and vision utility helpers alongside PyTorch experiments.',
      },
      {
        id: 'roboflow',
        name: 'Roboflow',
        level: 'Working Knowledge',
        usage:
          'Worked with dataset annotation, preprocessing, and export workflows for object detection experiments.',
      },
      {
        id: 'ai-integration',
        name: 'AI Model Integration',
        level: 'Working Knowledge',
        usage:
          'Prototyped API and pipeline integration pathways connecting ML inference outputs to application layers.',
        projects: ['digital-twin', 'anpr'],
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'nlp',
        name: 'Natural Language Processing',
        level: 'Exposure',
        usage:
          'Explored text normalization, transcript scoring, and language modeling concepts alongside ASR evaluation.',
      },
    ],
  },
  {
    id: 'speech-ai',
    index: '06',
    shortLabel: 'Speech AI',
    name: 'Speech & Audio AI',
    cluster: 'AI',
    description:
      'Hands-on evaluation of multilingual Automatic Speech Recognition models and standardized accuracy/latency metrics.',
    items: [
      {
        id: 'indicconformer',
        name: 'IndicConformer',
        level: 'Hands-on',
        usage:
          'Evaluated multilingual IndicConformer checkpoints across Hindi, Bengali, and Tamil audio sets.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'asr',
        name: 'Automatic Speech Recognition (ASR)',
        level: 'Hands-on',
        usage:
          'Ran end-to-end transcription benchmarking pipelines over multilingual and code-mixed speech clips.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'wer',
        name: 'Word Error Rate (WER)',
        level: 'Hands-on',
        usage:
          'Computed and compared word-level transcription error rates across multiple Indic language models.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'cer',
        name: 'Character Error Rate (CER)',
        level: 'Hands-on',
        usage:
          'Tracked character-level accuracy to inspect script and phonetic transcription mistakes across Indic languages.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'rtf',
        name: 'Real-Time Factor (RTF)',
        level: 'Hands-on',
        usage:
          'Benchmarked GPU inference speed relative to audio duration to compare model deployment feasibility.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'multilingual-speech',
        name: 'Multilingual Speech Processing',
        level: 'Hands-on',
        usage:
          'Compared model behavior across Hindi, Bengali, Tamil, and code-mixed spoken audio samples.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'whisper',
        name: 'Whisper',
        level: 'Working Knowledge',
        usage:
          'Evaluated and compared Whisper transcription baselines against specialized Indic ASR models.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'indicwhisper',
        name: 'IndicWhisper',
        level: 'Working Knowledge',
        usage:
          'Tested Indic-focused Whisper variants during multilingual ASR benchmarking exploration.',
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'mms',
        name: 'MMS',
        level: 'Exposure',
        usage:
          'Explored Meta Massively Multilingual Speech checkpoints as a comparison candidate for Indic coverage.',
      },
      {
        id: 'seamlessm4t',
        name: 'SeamlessM4T',
        level: 'Exposure',
        usage:
          'Reviewed SeamlessM4T multimodal speech capabilities during ASR model landscape research.',
      },
      {
        id: 'sarvam-saarika',
        name: 'Sarvam Saarika',
        level: 'Exposure',
        usage:
          'Explored commercial Indic ASR options including Sarvam Saarika for accuracy benchmarking comparisons.',
      },
      {
        id: 'wav2vec2',
        name: 'Wav2Vec2',
        level: 'Exposure',
        usage:
          'Studied self-supervised acoustic representation architectures as background for speech recognition.',
      },
    ],
  },
  {
    id: 'computer-vision',
    index: '07',
    shortLabel: 'Vision',
    name: 'Computer Vision',
    cluster: 'AI',
    description:
      'Detection, multi-object tracking, OCR extraction, and image/video frame processing pipelines.',
    items: [
      {
        id: 'yolo',
        name: 'YOLO / YOLO11',
        level: 'Hands-on',
        usage:
          'Evaluated YOLO object detection models during internship prototyping and integrated detection in the ANPR workflow.',
        projects: ['anpr'],
        contextNote: 'AIonOS Internship & ANPR',
      },
      {
        id: 'yolo11m',
        name: 'YOLO11m',
        level: 'Working Knowledge',
        usage:
          'Tested the medium-capacity YOLO11m checkpoint balancing detection accuracy and inference cost on sample footage.',
        projects: ['anpr'],
      },
      {
        id: 'deepsort',
        name: 'DeepSORT',
        level: 'Working Knowledge',
        usage:
          'Paired with YOLO detections in the ANPR demo pipeline to maintain persistent vehicle IDs across frames.',
        projects: ['anpr'],
      },
      {
        id: 'easyocr',
        name: 'EasyOCR',
        level: 'Working Knowledge',
        usage:
          'Applied to cropped plate regions in recorded demo footage for text extraction inside ANPR.',
        projects: ['anpr'],
      },
      {
        id: 'anpr-pipeline',
        name: 'Automatic Number Plate Recognition',
        level: 'Working Knowledge',
        usage:
          'Assembled the multi-stage detection → tracking → OCR workflow for controlled recorded-video demonstrations.',
        projects: ['anpr'],
      },
      {
        id: 'opencv',
        name: 'OpenCV',
        level: 'Working Knowledge',
        usage:
          'Handled frame capture, bounding-box visualization, cropping, and image preprocessing steps.',
        projects: ['anpr'],
      },
      {
        id: 'object-detection',
        name: 'Object Detection',
        level: 'Hands-on',
        usage:
          'Applied bounding-box localization pipelines to vehicle and SaaS evaluation imagery.',
        projects: ['anpr'],
        contextNote: 'AIonOS Internship',
      },
      {
        id: 'multi-object-tracking',
        name: 'Multi-Object Tracking',
        level: 'Working Knowledge',
        usage:
          'Explored cross-frame ID persistence concepts connecting detector outputs with tracking state.',
        projects: ['anpr'],
      },
      {
        id: 'image-processing',
        name: 'Image Processing',
        level: 'Working Knowledge',
        usage:
          'Used resizing, contrast adjustment, and region-of-interest cropping for both OCR and visual editing tasks.',
        projects: ['anpr'],
      },
      {
        id: 'video-processing',
        name: 'Video Processing',
        level: 'Working Knowledge',
        usage:
          'Processed recorded video frame sequences sequentially through detection, tracking, and annotation pipelines.',
        projects: ['anpr'],
      },
    ],
  },
  {
    id: 'cybersecurity',
    index: '08',
    shortLabel: 'Security',
    name: 'Cybersecurity & Networking',
    cluster: 'SEC_INFRA',
    description:
      'Defensive networking fundamentals, Kali Linux lab tooling, wireless security simulation, and application auth security.',
    items: [
      {
        id: 'kali-linux',
        name: 'Kali Linux',
        level: 'Hands-on',
        usage:
          'Primary isolated lab environment used to build and run NetScythe wireless assessment workflows.',
        projects: ['netscythe'],
      },
      {
        id: 'network-discovery',
        name: 'Network Discovery',
        level: 'Hands-on',
        usage:
          'Implemented subnet host and access-point discovery logic inside controlled lab modules.',
        projects: ['netscythe'],
      },
      {
        id: 'network-monitoring',
        name: 'Network Monitoring',
        level: 'Hands-on',
        usage:
          'Built packet monitoring and frame-status inspection views for isolated wireless lab testing.',
        projects: ['netscythe'],
      },
      {
        id: 'wireless-security',
        name: 'Wireless Network Security',
        level: 'Hands-on',
        usage:
          'Focused on lab-based wireless assessment workflows, beacons, and isolated simulation safety.',
        projects: ['netscythe'],
      },
      {
        id: 'auth-authorization',
        name: 'Authentication & Authorization',
        level: 'Hands-on',
        usage:
          'Implemented tiered route guards and Row Level Security policies across full-stack web builds.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster'],
      },
      {
        id: 'nmap',
        name: 'Nmap',
        level: 'Working Knowledge',
        usage:
          'Used in authorized lab exercises for host discovery, port scanning, and service enumeration.',
      },
      {
        id: 'aircrack-ng',
        name: 'Aircrack-ng',
        level: 'Working Knowledge',
        usage:
          'Explored wireless lab auditing mechanics inside isolated virtual/test environments.',
        projects: ['netscythe'],
      },
      {
        id: 'airgeddon',
        name: 'Airgeddon',
        level: 'Working Knowledge',
        usage:
          'Tested automated wireless security lab scripts strictly for defensive learning in controlled setups.',
        projects: ['netscythe'],
      },
      {
        id: 'scapy',
        name: 'Scapy',
        level: 'Working Knowledge',
        usage:
          'Used for Python packet inspection, custom frame handling, and lab network analysis exercises.',
        projects: ['netscythe'],
      },
      {
        id: 'burp-suite',
        name: 'Burp Suite',
        level: 'Working Knowledge',
        usage:
          'Used intercepting proxy features to inspect HTTP requests and web application security behavior in labs.',
      },
      {
        id: 'security-testing',
        name: 'Security Testing',
        level: 'Working Knowledge',
        usage:
          'Practiced structured web and network lab checks guided by Cisco CCNA and TryHackMe coursework.',
        projects: ['netscythe'],
      },
      {
        id: 'secure-transfer',
        name: 'Secure File Transfer Concepts',
        level: 'Working Knowledge',
        usage:
          'Modeled sender-to-receiver transmission states, chunk transit, and arrival verification in a prototype.',
        projects: ['secure-file-transfer'],
      },
      {
        id: 'metasploit',
        name: 'Metasploit',
        level: 'Exposure',
        usage:
          'Briefly explored framework structure and lab vulnerability verification workflows in controlled training.',
      },
      {
        id: 'pentest-concepts',
        name: 'Penetration Testing Concepts',
        level: 'Exposure',
        usage:
          'Studied reconnaissance, enumeration, and reporting methodology through guided TryHackMe labs.',
      },
    ],
  },
  {
    id: 'cloud-devops',
    index: '09',
    shortLabel: 'Cloud & Ops',
    name: 'Cloud, DevOps & Infrastructure',
    cluster: 'SEC_INFRA',
    description:
      'Version control, Linux workflows, container exposure, deployment platforms, and environment configuration.',
    items: [
      {
        id: 'git',
        name: 'Git',
        level: 'Hands-on',
        usage:
          'Daily version control for branching, commits, reviews, and managing iterative project milestones.',
      },
      {
        id: 'github',
        name: 'GitHub',
        level: 'Hands-on',
        usage:
          'Hosted repositories, issue tracking, pull requests, and source publication across portfolio projects.',
      },
      {
        id: 'linux',
        name: 'Linux',
        level: 'Hands-on',
        usage:
          'Comfortable operating CLI environments, Python tooling, networking utilities, and Kali lab setups.',
        projects: ['netscythe'],
      },
      {
        id: 'env-config',
        name: 'Environment Configuration',
        level: 'Hands-on',
        usage:
          'Managed `.env` secrets, API URLs, and separated dev/production settings across full-stack projects.',
        projects: ['growthstack', 'ppf-cafe'],
      },
      {
        id: 'azure',
        name: 'Microsoft Azure',
        level: 'Working Knowledge',
        usage:
          'Deployed and hosted the BR Public School production web application and custom administrative dashboard on Microsoft Azure.',
        projects: ['br-public-school'],
      },
      {
        id: 'vercel',
        name: 'Vercel',
        level: 'Working Knowledge',
        usage:
          'Used for straightforward frontend SPA hosting, preview builds, and environment variable setup.',
      },
      {
        id: 'docker',
        name: 'Docker',
        level: 'Working Knowledge',
        usage:
          'Used container concepts and basic Dockerfiles for reproducible local development environments.',
      },
      {
        id: 'cloud-deployment',
        name: 'Cloud Deployment',
        level: 'Working Knowledge',
        usage:
          'Deployed full-stack apps with hosted PostgreSQL, serverless functions, and static frontend builds.',
        projects: ['ppf-cafe'],
      },
      {
        id: 'aws',
        name: 'AWS',
        level: 'Exposure',
        usage:
          'Explored core cloud architecture concepts and foundational compute/storage services.',
      },
      {
        id: 'aws-amplify',
        name: 'AWS Amplify',
        level: 'Exposure',
        usage:
          'Briefly evaluated Amplify for managed web hosting and frontend deployment workflows.',
      },
      {
        id: 'google-cloud',
        name: 'Google Cloud',
        level: 'Exposure',
        usage:
          'Explored GCP console services and API credential configuration in cloud experiments.',
      },
      {
        id: 'cloudflare',
        name: 'Cloudflare',
        level: 'Exposure',
        usage:
          'Explored DNS, edge caching, and web protection basics during deployment research.',
      },
      {
        id: 'cicd-concepts',
        name: 'CI/CD Concepts',
        level: 'Exposure',
        usage:
          'Studied automated build, test, and deployment pipelines tied to Git repository pushes.',
      },
    ],
  },
  {
    id: 'mobile-desktop',
    index: '10',
    shortLabel: 'Mobile & GUI',
    name: 'Mobile & Desktop Development',
    cluster: 'CRAFT',
    description:
      'Cross-platform mobile exploration with Flutter/Dart and Python desktop GUI application development.',
    items: [
      {
        id: 'pyqt6',
        name: 'PyQt6',
        level: 'Hands-on',
        usage:
          'Built the desktop GUI interface for NetScythe wireless security testing and monitoring modules.',
        projects: ['netscythe'],
      },
      {
        id: 'desktop-gui',
        name: 'Desktop GUI Development',
        level: 'Hands-on',
        usage:
          'Designed multi-view desktop layouts, control panels, and status readouts for local lab tools.',
        projects: ['netscythe'],
      },
      {
        id: 'flutter',
        name: 'Flutter',
        level: 'Working Knowledge',
        usage:
          'Built and iterated on cross-platform UI screens and navigation concepts in mobile prototypes.',
      },
      {
        id: 'dart',
        name: 'Dart',
        level: 'Working Knowledge',
        usage:
          'Used alongside Flutter for strongly typed widget trees, state logic, and async calls.',
      },
      {
        id: 'firebase-auth',
        name: 'Firebase Authentication',
        level: 'Working Knowledge',
        usage:
          'Configured sign-in flows and user session checks in app prototyping exercises.',
      },
      {
        id: 'android-dev',
        name: 'Android Development',
        level: 'Exposure',
        usage:
          'Explored Android build targets, emulator testing, and packaging workflows via cross-platform tools.',
      },
      {
        id: 'flutterfire',
        name: 'FlutterFire',
        level: 'Exposure',
        usage:
          'Briefly tested FlutterFire CLI integration to wire Flutter prototypes with Firebase services.',
      },
      {
        id: 'kivy',
        name: 'Kivy',
        level: 'Exposure',
        usage:
          'Experimented with Python-based mobile/desktop UI layouts using Kivy.',
      },
      {
        id: 'buildozer',
        name: 'Buildozer',
        level: 'Exposure',
        usage:
          'Briefly explored packaging Python Kivy experiments into Android APK builds.',
      },
    ],
  },
  {
    id: 'testing-eng',
    index: '11',
    shortLabel: 'Testing & Eng',
    name: 'Testing & Software Engineering',
    cluster: 'CORE',
    description:
      'Automated unit testing, API verification, structured logging, input validation, and maintainable code architecture.',
    items: [
      {
        id: 'unit-testing',
        name: 'Unit Testing',
        level: 'Hands-on',
        usage:
          'Verified business logic and billing rules including 46/46 passing unit tests for PPF Cafe.',
        projects: ['ppf-cafe'],
      },
      {
        id: 'software-debugging',
        name: 'Software Debugging',
        level: 'Hands-on',
        usage:
          'Diagnosed full-stack API bugs, database migration issues, and WebGL/Three.js rendering defects.',
        projects: ['growthstack', 'ppf-cafe', 'netscythe'],
      },
      {
        id: 'input-validation',
        name: 'Input Validation',
        level: 'Hands-on',
        usage:
          'Enforced server-side payload checks and typed validation contracts across REST and serverless routes.',
        projects: ['growthstack', 'ppf-cafe'],
      },
      {
        id: 'jest',
        name: 'Jest',
        level: 'Working Knowledge',
        usage:
          'Used to organize and run automated JavaScript/TypeScript test suites and assertion checks.',
      },
      {
        id: 'api-testing',
        name: 'API Testing',
        level: 'Working Knowledge',
        usage:
          'Verified route responses, status codes, and role-based access rules across Express and serverless endpoints.',
        projects: ['growthstack', 'ppf-cafe'],
      },
      {
        id: 'winston',
        name: 'Logging with Winston',
        level: 'Working Knowledge',
        usage:
          'Configured structured server-side request and error logging in Node.js/Express backends.',
        projects: ['growthstack'],
      },
      {
        id: 'auth-security',
        name: 'Authentication Security',
        level: 'Working Knowledge',
        usage:
          'Applied least-privilege role separation, hashed credentials, and protected route checks.',
        projects: ['growthstack', 'ppf-cafe'],
      },
      {
        id: 'software-architecture',
        name: 'Software Architecture',
        level: 'Working Knowledge',
        usage:
          'Structured multi-role systems, modular route layers, and decoupled UI/engine responsibilities.',
        projects: ['growthstack', 'ppf-cafe', 'gyanbooster', 'digital-twin'],
      },
    ],
  },
  {
    id: 'iot-emerging',
    index: '12',
    shortLabel: 'IoT & Emerging',
    name: 'IoT & Emerging Technologies',
    cluster: 'SEC_INFRA',
    description:
      'Academic specialization in IoT & Cybersecurity alongside conceptual digital twin and emerging systems research.',
    items: [
      {
        id: 'iot',
        name: 'Internet of Things (IoT)',
        level: 'Working Knowledge',
        usage:
          'Core B.Tech specialization covering connected device architectures, protocols, and security considerations.',
        projects: ['digital-twin'],
      },
      {
        id: 'digital-twin-concepts',
        name: 'Digital Twin Concepts',
        level: 'Working Knowledge',
        usage:
          'Designed the conceptual mirrored-topology architecture inside the AI-Driven Digital Twin research framework.',
        projects: ['digital-twin'],
      },
      {
        id: 'predictive-defense',
        name: 'Predictive Cyber Defense',
        level: 'Working Knowledge',
        usage:
          'Researched combining virtual network replicas with ML scenario modeling for proactive defense evaluation.',
        projects: ['digital-twin'],
      },
      {
        id: 'sensor-data',
        name: 'Sensor Data Integration',
        level: 'Exposure',
        usage:
          'Studied telemetry ingestion patterns linking simulated industrial sensors to monitoring dashboards.',
        projects: ['digital-twin'],
      },
      {
        id: 'industrial-monitoring',
        name: 'Industrial Monitoring Concepts',
        level: 'Exposure',
        usage:
          'Explored conceptual visualization of facility assets, state sync indicators, and alert pathways.',
        projects: ['digital-twin'],
      },
      {
        id: 'blockchain',
        name: 'Blockchain Technology',
        level: 'Exposure',
        usage:
          'Studied foundational distributed ledger, consensus, and cryptographic integrity concepts.',
      },
    ],
  },
  {
    id: 'ai-assisted-dev',
    index: '13',
    shortLabel: 'AI Dev Tools',
    name: 'AI-Assisted Development & Productivity',
    cluster: 'CRAFT',
    description:
      'Modern AI-assisted engineering workflows used transparently to accelerate prototyping, refactoring, and exploration.',
    items: [
      {
        id: 'google-ai-studio',
        name: 'Google AI Studio',
        level: 'Hands-on',
        usage:
          'Used to prototype interactive web applications, explore model capabilities, and iterate rapidly on UI/UX.',
      },
      {
        id: 'ai-assisted-coding',
        name: 'AI-Assisted Coding',
        level: 'Hands-on',
        usage:
          'Applied transparently across scaffolding, debugging, code review, and rapid prototyping while validating outputs.',
        projects: ['netscythe', 'growthstack', 'ppf-cafe'],
      },
      {
        id: 'prompt-engineering',
        name: 'Prompt Engineering',
        level: 'Working Knowledge',
        usage:
          'Structured precise constraints, specs, and iterative refinement prompts to guide accurate engineering outputs.',
      },
      {
        id: 'google-antigravity',
        name: 'Google Antigravity',
        level: 'Working Knowledge',
        usage:
          'Explored agentic IDE workflows for multi-file engineering, testing, and refactoring tasks.',
      },
      {
        id: 'openrouter',
        name: 'OpenRouter',
        level: 'Working Knowledge',
        usage:
          'Tested unified API access to compare multiple LLM endpoints during prototype experimentation.',
      },
    ],
  },
  {
    id: 'design-creative',
    index: '14',
    shortLabel: 'Design & Media',
    name: 'Design & Creative Tools',
    cluster: 'CRAFT',
    description:
      'Interface wireframing, visual asset preparation, photo editing, and balanced color grading tools.',
    items: [
      {
        id: 'figma',
        name: 'Figma',
        level: 'Working Knowledge',
        usage:
          'Used for wireframing screen flows, planning component hierarchy, and aligning layout spacing before coding.',
        projects: ['nivan'],
      },
      {
        id: 'photoshop',
        name: 'Adobe Photoshop',
        level: 'Working Knowledge',
        usage:
          'Used for portrait cutout preparation, image compositing, and clean asset resizing.',
      },
      {
        id: 'lightroom',
        name: 'Adobe Lightroom',
        level: 'Working Knowledge',
        usage:
          'Used for exposure balancing, tonal curves, and consistent photo color grading.',
      },
      {
        id: 'photo-editing',
        name: 'Photo Editing',
        level: 'Working Knowledge',
        usage:
          'Routine retouching, background isolation, framing adjustments, and web asset optimization.',
      },
      {
        id: 'color-grading',
        name: 'Color Grading',
        level: 'Working Knowledge',
        usage:
          'Applied restrained monochromatic and balanced contrast grading for photography and visual assets.',
      },
    ],
  },
];
