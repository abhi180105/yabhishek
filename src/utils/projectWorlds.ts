export type WorldViewMode = 'experience' | 'details';
export type ProjectInfoMode = 'overview' | 'component';

export interface WorldCameraSpec {
  position: [number, number, number];
  target: [number, number, number];
  orbitAmplitude: number;
  orbitSpeed: number;
  mobilePullbackZ: number;
  mobileLiftY: number;
}

export interface WorldHotspotCamera {
  cameraOffset: [number, number, number];
  target: [number, number, number];
}

export interface WorldCameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface ComponentSelectionResult<T> {
  mode: ProjectInfoMode;
  index: number | null;
  component: T | null;
}

export function normalizeProjectIndex(
  index: number | null | undefined,
  total: number
): number | null {
  if (index === null || index === undefined || total <= 0) return null;
  if (!Number.isFinite(index)) return null;
  const rounded = Math.round(index);
  return Math.max(0, Math.min(total - 1, rounded));
}

export function clampWorldMode(
  mode: string | null | undefined,
  fallback: WorldViewMode = 'experience'
): WorldViewMode {
  if (mode === 'details') return 'details';
  if (mode === 'experience') return 'experience';
  return fallback;
}

export function cycleProjectWorld(
  current: number,
  delta: number,
  total: number
): number {
  if (total <= 0) return 0;
  return (((current + delta) % total) + total) % total;
}

export function findComponentIndexById<T extends { id: string }>(
  components: readonly T[],
  componentId: string | null | undefined
): number | null {
  if (!componentId) return null;
  const idx = components.findIndex((c) => c.id === componentId);
  return idx >= 0 ? idx : null;
}

/**
 * Safely resolves the active Details panel mode and component. Out-of-range,
 * null, or stale indices automatically fall back to `PROJECT OVERVIEW`.
 */
export function resolveComponentSelection<T>(
  components: readonly T[],
  activeIndex: number | null | undefined
): ComponentSelectionResult<T> {
  if (
    activeIndex === null ||
    activeIndex === undefined ||
    !Number.isInteger(activeIndex) ||
    activeIndex < 0 ||
    activeIndex >= components.length
  ) {
    return { mode: 'overview', index: null, component: null };
  }
  return {
    mode: 'component',
    index: activeIndex,
    component: components[activeIndex],
  };
}

export function cycleComponentIndex(
  current: number | null,
  delta: number,
  total: number
): number | null {
  if (total <= 0) return null;
  if (current === null) return delta >= 0 ? 0 : total - 1;
  return (((current + delta) % total) + total) % total;
}

/**
 * Smooth cubic ease-in-out curve for cinematic world entry/exit transitions.
 */
export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Computes eased world entry blend from normalized progress 0..1.
 */
export function computeWorldTransitionBlend(
  rawBlend: number
): {
  exhibitionOpacity: number;
  worldPresence: number;
  worldScale: number;
  worldLiftY: number;
  uiReveal: number;
} {
  const b = easeInOutCubic(rawBlend);
  return {
    exhibitionOpacity: Math.max(0, 1 - Math.min(1, b * 1.45)),
    worldPresence: Math.max(0, Math.min(1, (b - 0.15) / 0.85)),
    worldScale: 0.82 + 0.18 * b,
    worldLiftY: (1 - b) * -0.45 || 0,
    uiReveal: Math.max(0, Math.min(1, (b - 0.5) / 0.5)),
  };
}

/**
 * Computes the camera pose inside an entered project world, blending gentle
 * cinematic orbit, pointer parallax, mobile pullback, and optional hotspot framing.
 */
export function computeWorldCameraPose(
  spec: WorldCameraSpec,
  elapsed: number,
  isCompact: boolean,
  isNarrowPortrait: boolean,
  pointerX: number,
  pointerY: number,
  reducedMotion: boolean,
  hotspot?: WorldHotspotCamera | null
): WorldCameraPose {
  const px = isCompact || reducedMotion ? 0 : pointerX;
  const py = isCompact || reducedMotion ? 0 : pointerY;
  const pullZ = isNarrowPortrait ? spec.mobilePullbackZ : isCompact ? spec.mobilePullbackZ * 0.55 : 0;
  const liftY = isNarrowPortrait ? spec.mobileLiftY : isCompact ? spec.mobileLiftY * 0.5 : 0;

  if (hotspot) {
    return {
      position: [
        hotspot.target[0] + hotspot.cameraOffset[0] + px * 0.18,
        hotspot.target[1] + hotspot.cameraOffset[1] + liftY * 0.65 + py * 0.1,
        hotspot.target[2] + hotspot.cameraOffset[2] + pullZ * 0.55,
      ],
      target: [hotspot.target[0], hotspot.target[1], hotspot.target[2]],
    };
  }

  const baseX = spec.position[0];
  const baseY = spec.position[1];
  const baseZ = spec.position[2];
  const radius = Math.hypot(baseX - spec.target[0], baseZ - spec.target[2]);
  const baseAngle = Math.atan2(baseX - spec.target[0], baseZ - spec.target[2]);
  const orbit =
    reducedMotion || isCompact ? 0 : Math.sin(elapsed * spec.orbitSpeed) * spec.orbitAmplitude;
  const angle = baseAngle + orbit;

  return {
    position: [
      spec.target[0] + Math.sin(angle) * (radius + pullZ * 0.25) + px * 0.34,
      baseY + liftY + py * 0.16,
      spec.target[2] + Math.cos(angle) * (radius + pullZ * 0.85),
    ],
    target: [spec.target[0], spec.target[1], spec.target[2]],
  };
}
