import type { ExperienceEntry, ExperienceId } from '../data/personal';

export interface ExperienceStageBlend {
  cvTargetX: number;
  cvTargetZ: number;
  cvTargetScale: number;
  cvTargetRotY: number;
  speechTargetX: number;
  speechTargetZ: number;
  speechTargetScale: number;
  speechTargetRotY: number;
  dividerVisible: boolean;
}

/**
 * Safely parses URL query params or UI identifiers into a valid ExperienceId or null (overview).
 */
export function normalizeExperienceId(
  value: string | null | undefined
): ExperienceId | null {
  if (!value) return null;
  const cleaned = value.trim().toLowerCase();
  if (cleaned === 'cv-2025' || cleaned === '2025' || cleaned === '01' || cleaned === '0' || cleaned === 'cv') {
    return 'cv-2025';
  }
  if (
    cleaned === 'speech-2026' ||
    cleaned === '2026' ||
    cleaned === '02' ||
    cleaned === '1' ||
    cleaned === 'speech' ||
    cleaned === 'asr'
  ) {
    return 'speech-2026';
  }
  return null;
}

/**
 * Resolves the active internship entry or returns null for the dual-internship overview.
 */
export function resolveExperienceSelection(
  experiences: readonly ExperienceEntry[],
  selectedId: ExperienceId | null
): ExperienceEntry | null {
  if (!selectedId) return null;
  return experiences.find((entry) => entry.id === selectedId) ?? null;
}

/**
 * Cycles through overview -> cv-2025 -> speech-2026 -> overview (or reverse).
 */
export function cycleExperienceSelection(
  currentId: ExperienceId | null,
  direction: 1 | -1
): ExperienceId | null {
  const order: Array<ExperienceId | null> = [null, 'cv-2025', 'speech-2026'];
  const currentIdx = order.indexOf(currentId);
  const safeIdx = currentIdx === -1 ? 0 : currentIdx;
  const nextIdx = (safeIdx + direction + order.length) % order.length;
  return order[nextIdx];
}

/**
 * Computes pure spatial placement targets for the two distinct AIonOS 3D installations.
 */
export function computeExperienceStageBlend(
  selectedId: ExperienceId | null
): ExperienceStageBlend {
  if (selectedId === 'cv-2025') {
    return {
      cvTargetX: 0,
      cvTargetZ: 0.14,
      cvTargetScale: 1.0,
      cvTargetRotY: 0,
      speechTargetX: 3.1,
      speechTargetZ: -1.65,
      speechTargetScale: 0.001,
      speechTargetRotY: -0.35,
      dividerVisible: false,
    };
  }
  if (selectedId === 'speech-2026') {
    return {
      cvTargetX: -3.1,
      cvTargetZ: -1.65,
      cvTargetScale: 0.001,
      cvTargetRotY: 0.35,
      speechTargetX: 0,
      speechTargetZ: 0.14,
      speechTargetScale: 1.0,
      speechTargetRotY: 0,
      dividerVisible: false,
    };
  }
  // Dual-exhibit overview showing both separate internships clearly side by side
  return {
    cvTargetX: -1.48,
    cvTargetZ: 0.06,
    cvTargetScale: 0.62,
    cvTargetRotY: 0.14,
    speechTargetX: 1.48,
    speechTargetZ: 0.06,
    speechTargetScale: 0.62,
    speechTargetRotY: -0.14,
    dividerVisible: true,
  };
}
