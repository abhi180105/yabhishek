export type PhotoCollection = 'Transit & Night' | 'Architecture' | 'Still Life & Detail';

export interface PhotoMetadataItem {
  label: string;
  value: string;
}

export interface PhotoEntry {
  id: string;
  index: string;
  title: string;
  collection: PhotoCollection;
  alt: string;
  caption: string;
  thumbSrc: string;
  fullSrc: string;
  originalPath: string;
  width: number;
  height: number;
  aspect: 'portrait' | 'landscape' | 'square';
  /** Verified file properties only — never fabricate camera, date, location, or EXIF values. */
  metadata: PhotoMetadataItem[];
}

export const PHOTO_COLLECTIONS: Array<'All' | PhotoCollection> = [
  'All',
  'Transit & Night',
  'Architecture',
  'Still Life & Detail',
];

/**
 * Curated personal photography archive using Abhishek's original supplied photographs.
 * Web-optimized responsive WebP derivatives live in /public/assets/photography/ while
 * originals remain preserved untouched in /public/assets/aistudio/.
 *
 * No EXIF camera/date/location metadata was embedded in the supplied files, so only
 * verified visual descriptions and file properties are recorded here.
 */
export const PHOTOGRAPHS: PhotoEntry[] = [
  {
    id: 'temple-spire-light-rays',
    index: '01',
    title: 'Temple Spire & Light Rays',
    collection: 'Architecture',
    alt: 'Carved stone temple spire rising beneath dramatic diagonal shafts of sunlight and overcast sky',
    caption: 'Intricate carved stone geometry framed beneath sweeping shafts of natural light.',
    thumbSrc: '/assets/photography/temple-spire-w640.webp',
    fullSrc: '/assets/photography/temple-spire-full.webp',
    originalPath: '/assets/aistudio/foxy_shotsss-20250806-0003_9305f780.heic',
    width: 1080,
    height: 1350,
    aspect: 'portrait',
    metadata: [
      { label: 'Dimensions', value: '1080 × 1350 px' },
      { label: 'Aspect', value: '4:5 Portrait' },
      { label: 'Format', value: 'JPEG (original) · WebP (web)' },
    ],
  },
  {
    id: 'last-train-platform',
    index: '02',
    title: 'Last Train Platform',
    collection: 'Transit & Night',
    alt: 'Illuminated metro train parked beside a quiet platform at night with cool blue light and a sharp orange stripe',
    caption: 'Cool fluorescent reflections cutting along an empty platform against a single line of amber.',
    thumbSrc: '/assets/photography/metro-platform-w640.webp',
    fullSrc: '/assets/photography/metro-platform-full.webp',
    originalPath: '/assets/aistudio/thoughtscaughtinlens_20261226_054057130_17c0a303.jpg',
    width: 1080,
    height: 1350,
    aspect: 'portrait',
    metadata: [
      { label: 'Dimensions', value: '1080 × 1350 px' },
      { label: 'Aspect', value: '4:5 Portrait' },
      { label: 'Format', value: 'JPEG (original) · WebP (web)' },
    ],
  },
  {
    id: 'locomotive-at-dusk',
    index: '03',
    title: 'Locomotive at Dusk',
    collection: 'Transit & Night',
    alt: 'Silhouette of a railway locomotive and overhead catenary wires backlit by a glowing amber horizon beneath storm clouds',
    caption: 'Heavy steel and overhead catenary lines outlined against a low amber break in the evening clouds.',
    thumbSrc: '/assets/photography/locomotive-dusk-w640.webp',
    fullSrc: '/assets/photography/locomotive-dusk-full.webp',
    originalPath: '/assets/aistudio/foxy_shotsss-20250806-0004_d3eea939.heic',
    width: 1080,
    height: 1080,
    aspect: 'square',
    metadata: [
      { label: 'Dimensions', value: '1080 × 1080 px' },
      { label: 'Aspect', value: '1:1 Square' },
      { label: 'Format', value: 'JPEG (original) · WebP (web)' },
    ],
  },
  {
    id: 'kodak-kb10-detail',
    index: '04',
    title: 'Kodak KB10 Detail',
    collection: 'Still Life & Detail',
    alt: 'Close-up study of a black Kodak KB10 film camera showing its open lens cover and glass aspheric lens reflection',
    caption: 'Warm light catching textured matte plastic, gold lettering, and a glass aspheric element.',
    thumbSrc: '/assets/photography/kodak-kb10-w640.webp',
    fullSrc: '/assets/photography/kodak-kb10-full.webp',
    originalPath: '/assets/aistudio/thoughtscaughtinlens_20261226_054103837_5c05db43.jpg',
    width: 1080,
    height: 810,
    aspect: 'landscape',
    metadata: [
      { label: 'Dimensions', value: '1080 × 810 px' },
      { label: 'Aspect', value: '4:3 Landscape' },
      { label: 'Format', value: 'JPEG (original) · WebP (web)' },
    ],
  },
];
