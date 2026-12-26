import {
  PHOTO_COLLECTIONS,
  PHOTOGRAPHS,
  type PhotoCollection,
  type PhotoEntry,
} from './photography';

export type InterestId = 'photography' | 'technology' | 'cybersecurity' | 'creative-exploration';

export interface InterestSection {
  id: InterestId;
  index: string;
  label: string;
  shortLabel: string;
  summary: string;
  /** Keep unpopulated future interests disabled so no empty placeholder sections appear. */
  enabled: boolean;
}

/**
 * Extensible registry for Chapter 06 — Interests.
 * Photography is currently the primary active exhibition; future interest domains
 * (technology, cybersecurity, creative exploration) can be enabled here once real
 * content is supplied — without inventing placeholder stories.
 */
export const INTEREST_SECTIONS: InterestSection[] = [
  {
    id: 'photography',
    index: '01',
    label: 'Photography',
    shortLabel: 'PHOTOGRAPHY',
    summary: 'Photography from personal visual studies.',
    enabled: true,
  },
];

export { PHOTO_COLLECTIONS, PHOTOGRAPHS };
export type { PhotoCollection, PhotoEntry };
