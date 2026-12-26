import { clamp } from './exhibitionMath';

export interface ScrollableMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

/**
 * Normalizes WheelEvent deltaY across pixel (0), line (1, e.g. Firefox mice),
 * and page (2) delta modes into clamped CSS pixels for consistent scroll speed.
 */
export function normalizeWheelDelta(
  deltaY: number,
  deltaMode: number,
  viewportHeight = 900
): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return 0;
  let px = deltaY;
  if (deltaMode === 1) {
    px = deltaY * 36;
  } else if (deltaMode === 2) {
    px = deltaY * Math.max(320, viewportHeight * 0.85);
  }
  return clamp(px, -240, 240);
}

/**
 * Returns true if a scrollable container still has room to move in the
 * direction of `deltaY` (positive = down, negative = up).
 */
export function canScrollInDirection(
  metrics: ScrollableMetrics,
  deltaY: number,
  epsilon = 2
): boolean {
  if (deltaY === 0) return false;
  const maxScroll = metrics.scrollHeight - metrics.clientHeight;
  if (maxScroll <= epsilon) return false;
  if (deltaY > 0) {
    return metrics.scrollTop < maxScroll - epsilon;
  }
  return metrics.scrollTop > epsilon;
}

/**
 * Determines whether a global wheel event should drive the exhibition chapter
 * scroller vs. being left to native browser behavior (zoom, lightbox, project
 * world exploration, or an actively scrollable nested panel).
 */
export function shouldDriveExhibitionScroll(params: {
  ctrlOrMeta: boolean;
  lightboxOpen: boolean;
  inProjectWorld: boolean;
  nestedPanelCanScroll: boolean;
}): boolean {
  if (params.ctrlOrMeta) return false;
  if (params.lightboxOpen) return false;
  if (params.inProjectWorld) return false;
  if (params.nestedPanelCanScroll) return false;
  return true;
}

/**
 * Walks up from an event target to see if any ancestor element with
 * `overflow-y: auto | scroll` can still scroll in `deltaY`'s direction.
 */
export function hasScrollableAncestorForDelta(
  target: EventTarget | null,
  deltaY: number,
  stopAt: HTMLElement | null
): boolean {
  if (typeof window === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  let node: HTMLElement | null = target;
  while (node && node !== stopAt && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const allowsScroll = overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
    if (
      allowsScroll &&
      canScrollInDirection(
        {
          scrollTop: node.scrollTop,
          scrollHeight: node.scrollHeight,
          clientHeight: node.clientHeight,
        },
        deltaY
      )
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}
