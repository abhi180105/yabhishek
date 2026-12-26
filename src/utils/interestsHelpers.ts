import type { PhotoCollection, PhotoEntry } from '../data/photography';

export interface PhotoFrameLayout {
  photoId: string;
  position: [number, number, number];
  rotationY: number;
  maxWidth: number;
  maxHeight: number;
}

export interface ComputedFrameSize {
  width: number;
  height: number;
  aspectRatio: number;
}

/**
 * Preserves the exact natural aspect ratio of a photograph while bounding it
 * inside the target exhibition frame dimensions (never crops or stretches).
 */
export function computePhotoFrameSize(
  naturalWidth: number,
  naturalHeight: number,
  maxWidth: number,
  maxHeight: number
): ComputedFrameSize {
  const safeW = Math.max(1, naturalWidth);
  const safeH = Math.max(1, naturalHeight);
  const aspectRatio = safeW / safeH;

  let width = maxWidth;
  let height = width / aspectRatio;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }

  return { width, height, aspectRatio };
}

/**
 * Curated asymmetric curved architectural salon layout for the 4 verified photographs.
 * Outer portrait frames anchor the wings while square & landscape studies step subtly
 * inward to frame a balanced central exhibition aisle visible in a single sweep.
 */
export const PHOTO_GALLERY_LAYOUTS: Record<string, PhotoFrameLayout> = {
  'temple-spire-light-rays': {
    photoId: 'temple-spire-light-rays',
    position: [-2.44, 2.02, -0.62],
    rotationY: 0.24,
    maxWidth: 1.28,
    maxHeight: 1.62,
  },
  'locomotive-at-dusk': {
    photoId: 'locomotive-at-dusk',
    position: [-0.84, 1.76, -1.38],
    rotationY: 0.08,
    maxWidth: 1.2,
    maxHeight: 1.2,
  },
  'kodak-kb10-detail': {
    photoId: 'kodak-kb10-detail',
    position: [0.88, 1.72, -1.32],
    rotationY: -0.08,
    maxWidth: 1.42,
    maxHeight: 1.08,
  },
  'last-train-platform': {
    photoId: 'last-train-platform',
    position: [2.48, 2.02, -0.58],
    rotationY: -0.24,
    maxWidth: 1.28,
    maxHeight: 1.62,
  },
};

export function getPhotoGalleryLayout(photoId: string, fallbackIndex: number): PhotoFrameLayout {
  const existing = PHOTO_GALLERY_LAYOUTS[photoId];
  if (existing) return existing;
  // Deterministic arc placement for future photographs added to the archive
  const angle = -0.6 + (fallbackIndex % 5) * 0.3;
  return {
    photoId,
    position: [Math.sin(angle) * 2.8, 1.82, -Math.cos(angle) * 1.4],
    rotationY: -angle * 0.45,
    maxWidth: 1.32,
    maxHeight: 1.45,
  };
}

export function isPhotoMatchingCollection(
  photo: PhotoEntry,
  collection: 'All' | PhotoCollection
): boolean {
  if (collection === 'All') return true;
  return photo.collection === collection;
}

export function filterPhotosByCollection(
  photos: PhotoEntry[],
  collection: 'All' | PhotoCollection
): PhotoEntry[] {
  if (collection === 'All') return photos;
  return photos.filter((p) => p.collection === collection);
}

export function stepLightboxIndex(
  currentIndex: number,
  delta: 1 | -1,
  count: number
): number {
  if (count <= 0) return -1;
  const safe = currentIndex < 0 ? 0 : currentIndex;
  return (safe + delta + count) % count;
}

export interface PhotoFocusCameraPose {
  position: [number, number, number];
  target: [number, number, number];
  distance: number;
}

/**
 * Computes a head-on camera position and target along a framed photograph's outward
 * normal so the entire physical frame and plaque fit comfortably in view on both
 * desktop and mobile viewports without skew, cropping, or clipping.
 */
export function computePhotoFocusCameraPose(params: {
  layout: PhotoFrameLayout;
  photoWidth: number;
  photoHeight: number;
  fovDeg: number;
  aspect: number;
  isCompact: boolean;
}): PhotoFocusCameraPose {
  const { layout, photoWidth, photoHeight, fovDeg, aspect, isCompact } = params;
  const frame = computePhotoFrameSize(photoWidth, photoHeight, layout.maxWidth, layout.maxHeight);

  // Match InterestsArtwork physical frame Housing + plaque beneath + focused scale (1.02)
  const focusScale = 1.02;
  const outerW = frame.width + 0.16;
  const outerH = frame.height + 0.16;
  const plaqueAllowance = 0.34;
  const fitW = outerW * focusScale;
  const fitH = (outerH + plaqueAllowance) * focusScale;

  const safeAspect = Math.max(0.3, aspect);
  const vFovRad = (fovDeg * Math.PI) / 180;
  const tanHalfV = Math.tan(vFovRad / 2);
  const tanHalfH = tanHalfV * safeAspect;

  const fillV = isCompact ? 0.68 : 0.68;
  const fillH = isCompact ? 0.86 : 0.72;

  const distV = fitH / 2 / (fillV * tanHalfV);
  const distH = fitW / 2 / (fillH * tanHalfH);
  const distance = Math.max(distV, distH, 1.55);

  const nx = Math.sin(layout.rotationY);
  const nz = Math.cos(layout.rotationY);
  const surfaceLocalZ = 0.057 + 0.14;
  const surfaceX = layout.position[0] + nx * surfaceLocalZ;
  const surfaceZ = layout.position[2] + nz * surfaceLocalZ;
  const centerY = layout.position[1] - 0.16;

  return {
    position: [surfaceX + nx * distance, centerY + 0.02, surfaceZ + nz * distance],
    target: [surfaceX, centerY, surfaceZ],
    distance,
  };
}

export function computeInterestFrameEmphasis(
  isMatch: boolean,
  isHovered: boolean,
  hasActiveFilter: boolean,
  isFocused = false,
  hasAnyFocused = false
): { opacity: number; zOffset: number; accentStrength: number; scale: number } {
  if (isFocused) {
    return { opacity: 1.0, zOffset: 0.14, accentStrength: 0.92, scale: 1.02 };
  }
  if (hasAnyFocused) {
    return { opacity: 0.28, zOffset: -0.08, accentStrength: 0.1, scale: 0.97 };
  }
  if (isHovered) {
    return { opacity: 1.0, zOffset: 0.14, accentStrength: 1.0, scale: 1.035 };
  }
  if (hasActiveFilter && !isMatch) {
    return { opacity: 0.22, zOffset: -0.14, accentStrength: 0.08, scale: 0.96 };
  }
  if (hasActiveFilter && isMatch) {
    return { opacity: 1.0, zOffset: 0.08, accentStrength: 0.9, scale: 1.02 };
  }
  return { opacity: 0.96, zOffset: 0.0, accentStrength: 0.48, scale: 1.0 };
}
