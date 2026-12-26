export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampChapterIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return clamp(Math.round(index), 0, total - 1);
}

export function chapterToProgress(index: number, total: number): number {
  if (total <= 1) return 0;
  return clamp(index / (total - 1), 0, 1);
}

export function progressToChapter(progress: number, total: number): number {
  if (total <= 1) return 0;
  return clampChapterIndex(progress * (total - 1), total);
}

export function cycleIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return ((current + delta) % total + total) % total;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export interface PortraitSample {
  /** Normalized opacity/presence 0..1 */
  presence: number;
  /** Perceived display brightness 0..1 for scanline dot sizing on black canvas */
  brightness: number;
  /** Subtle z-relief depth offset -0.5..0.5 */
  relief: number;
}

/**
 * Converts an RGBA portrait pixel into scanline point-cloud density and brightness.
 * Designed for cutout PNG portraits (transparent or near-white background) of dark-haired
 * subjects in dark formalwear so facial contours, hair curls, and suit lapels remain crisp.
 */
export function samplePortraitPixel(
  r: number,
  g: number,
  b: number,
  a: number
): PortraitSample {
  const alpha = clamp(a / 255, 0, 1);
  if (alpha < 0.18) {
    return { presence: 0, brightness: 0, relief: 0 };
  }

  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Treat ultra-bright opaque pixels as cutout background fallback
  if (alpha > 0.9 && luma > 0.965 && Math.abs(r - g) < 8 && Math.abs(g - b) < 8) {
    return { presence: 0, brightness: 0, relief: 0 };
  }

  // Lift midtones gently while keeping dark suit/hair sculpted and legible on #080808
  const contrasted = clamp(Math.pow(luma, 0.78) * 1.12, 0.08, 1);

  // Dark hair & suit edge detection gets slight presence boost so silhouette never dissolves
  const isVeryDark = luma < 0.18;
  const presence = isVeryDark ? 0.42 * alpha : clamp((0.28 + contrasted * 0.72) * alpha, 0, 1);

  // Subtle luminance-driven z relief brings cheekbones/nose forward
  const relief = (luma - 0.35) * 0.95;

  return {
    presence,
    brightness: isVeryDark ? 0.32 : contrasted,
    relief,
  };
}

/**
 * Computes halftone dot transition intensity (0 = fully clear, 1 = peak wipe cover)
 * from a normalized 0..1 transition phase.
 */
export function computeHalftonePeak(phase: number): number {
  const t = clamp(phase, 0, 1);
  return Math.sin(t * Math.PI);
}

/**
 * Computes eased chapter arrival blend (0..1) using cubic ease-out.
 */
export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export interface SpringState {
  value: number;
  velocity: number;
}

/**
 * Unconditionally stable substepped 2nd-order spring integrator.
 * Uses small fixed substeps (<= 1/60s) so physical 3D letter motion stays
 * smooth at high refresh rates and never explodes on slow software WebGL frames.
 */
export function stepSpring(
  value: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): SpringState {
  const clampedDt = clamp(dt, 0, 0.05);
  if (clampedDt <= 0) {
    return { value, velocity };
  }
  const maxStep = 1 / 90;
  const steps = Math.max(1, Math.min(8, Math.ceil(clampedDt / maxStep)));
  const h = clampedDt / steps;

  let x = value;
  let v = velocity;
  for (let i = 0; i < steps; i++) {
    const accel = (target - x) * stiffness - v * damping;
    v += accel * h;
    x += v * h;
  }
  return { value: x, velocity: v };
}

/**
 * Computes normalized halftone dot radius (0..1.18) across a sweeping
 * slightly-diagonal wave front for alternating dark/light room transitions.
 * - progress = 0: fully clear (0 everywhere)
 * - progress ~ 0.45..0.55: solid overlapping cover wave sweeps across viewport
 * - progress = 1: fully clear (0 everywhere), revealing the incoming room
 */
export function computeHalftoneDotRadius(
  nx: number,
  ny: number,
  progress: number,
  direction: 1 | -1 = 1
): number {
  const p = clamp(progress, 0, 1);
  if (p <= 0 || p >= 1) return 0;

  const u = direction === 1 ? nx : 1 - nx;
  // Gentle diagonal tilt matching the exhibition's architectural grid perspective
  const coord = u * 0.88 + ny * 0.12;

  if (p <= 0.5) {
    // Incoming sweep wave: grows dots across [0..1] from leading edge
    const t = p / 0.5;
    const front = t * 1.6 - 0.1;
    const dist = front - coord;
    return clamp(dist * 1.85, 0, 1.08);
  }

  // Outgoing dissolve wave: shrinks dots swiftly from leading edge to reveal incoming room
  const t = (p - 0.5) / 0.5;
  const front = t * 1.7 - 0.05;
  const dist = coord - front;
  return clamp((dist + 0.18) * 1.7, 0, 1.08);
}

function smoothstep01(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function gaussian2D(
  u: number,
  v: number,
  cu: number,
  cv: number,
  su: number,
  sv: number
): number {
  const du = (u - cu) / Math.max(1e-4, su);
  const dv = (v - cv) / Math.max(1e-4, sv);
  return Math.exp(-0.5 * (du * du + dv * dv));
}

export interface BustDepthResult {
  /** Front sculptural relief offset (+Z outward from center plane) */
  frontZ: number;
  /** Back shell depth offset (-Z magnitude from center plane) */
  backZ: number;
  /** 0..1 head vs torso blend used for subtle material/hair shaping */
  headMask: number;
}

/**
 * Computes physically believable anatomical 3D bust depth for Abhishek Yadav's
 * front-facing cutout portrait (1365x1152, u: 0..1 left->right, v: 0..1 bottom->top).
 * Combines broad rounded shoulders, recessed neck, cranial ellipsoid, hair volume,
 * brow/cheek/chin planes, recessed eye sockets, and a projecting nose ridge — all
 * smoothly beveled down at the silhouette edge using the alpha edge-distance factor.
 */
export function computeBustAnatomicalDepth(
  u: number,
  v: number,
  edgeFactor: number,
  luma = 0.5
): BustDepthResult {
  const edge = clamp(edgeFactor, 0, 1);
  if (edge <= 0.001) {
    return { frontZ: 0, backZ: 0, headMask: 0 };
  }

  // Smooth rounded bevel profile (graceful cast-sculpture curvature, zero harsh steps)
  const bevel = Math.pow(edge, 0.48);
  const inner = smoothstep01(edge * 1.4);

  // 1. Smooth C-infinity cranial + face dome (eliminates any hard normal crease across forehead/hair!)
  const headSphere = gaussian2D(u, v, 0.502, 0.575, 0.185, 0.265);
  const headMask = smoothstep01(headSphere * 1.45);

  const chinVolume = gaussian2D(u, v, 0.502, 0.32, 0.115, 0.085) * 0.1;
  const forehead = gaussian2D(u, v, 0.502, 0.675, 0.155, 0.095) * 0.06;
  // Soft continuous hair crown volume blending seamlessly into the skull dome
  const hairCrown = gaussian2D(u, v, 0.505, 0.76, 0.25, 0.19) * 0.14;
  const hairSideL = gaussian2D(u, v, 0.325, 0.65, 0.115, 0.145) * 0.09;
  const hairSideR = gaussian2D(u, v, 0.695, 0.65, 0.115, 0.145) * 0.09;

  // Subtle refined facial planes (strictly gentle so zero rubber-mask distortion at 3/4 angles!)
  const browRidge = gaussian2D(u, v, 0.502, 0.59, 0.12, 0.036) * 0.045;
  const eyeSocketL = gaussian2D(u, v, 0.415, 0.555, 0.052, 0.032) * -0.035;
  const eyeSocketR = gaussian2D(u, v, 0.59, 0.55, 0.052, 0.032) * -0.035;
  const noseBridge = gaussian2D(u, v, 0.504, 0.525, 0.036, 0.068) * 0.095;
  const noseTip = gaussian2D(u, v, 0.505, 0.468, 0.042, 0.036) * 0.085;
  const cheekL = gaussian2D(u, v, 0.4, 0.455, 0.075, 0.06) * 0.055;
  const cheekR = gaussian2D(u, v, 0.608, 0.452, 0.075, 0.06) * 0.055;
  const mouthBarrel = gaussian2D(u, v, 0.504, 0.378, 0.095, 0.055) * 0.048;

  const faceSculpt =
    headSphere * 0.36 +
    forehead +
    chinVolume +
    hairCrown +
    hairSideL +
    hairSideR +
    browRidge +
    eyeSocketL +
    eyeSocketR +
    noseBridge +
    noseTip +
    cheekL +
    cheekR +
    mouthBarrel;

  // 2. Smooth cylindrical neck joining chin and collar
  const neckMask = smoothstep01(1.0 - Math.abs(u - 0.502) / 0.155) *
    smoothstep01((v - 0.14) / 0.09) *
    smoothstep01((0.35 - v) / 0.09);
  const neckCurve = Math.sqrt(clamp(1.0 - Math.pow((u - 0.502) / 0.155, 2), 0, 1));
  const neckVolume = neckMask * neckCurve * 0.24;

  // 3. Broad, smooth sculptural shoulders & chest
  const shoulderWindow = smoothstep01((0.36 - v) / 0.2);
  const torsoCurve = Math.sqrt(clamp(1.0 - Math.pow((u - 0.5) / 0.58, 2), 0, 1));
  const chestCore = gaussian2D(u, v, 0.5, 0.08, 0.32, 0.2) * 0.22;
  const lapelSlope = shoulderWindow * (0.1 + torsoCurve * 0.28);
  const tieRidge = gaussian2D(u, v, 0.5, 0.08, 0.038, 0.12) * 0.03 * shoulderWindow;
  const torsoSculpt = lapelSlope + chestCore + tieRidge;

  const combinedFront =
    Math.max(faceSculpt, neckVolume, torsoSculpt) +
    Math.min(faceSculpt, torsoSculpt) * 0.08;

  const microRelief = (luma - 0.45) * 0.01 * inner;
  const frontZ = clamp((combinedFront + microRelief) * bevel, 0, 0.72);

  // Full rounded sculptural back shell giving rich solid museum thickness
  const backHead = (headSphere * 0.48 + hairCrown * 0.65 + hairSideL * 0.45 + hairSideR * 0.45);
  const backTorso = shoulderWindow * (0.2 + torsoCurve * 0.3) + chestCore * 0.36;
  const backNeck = neckMask * neckCurve * 0.26;
  const backZ = clamp(Math.max(backHead, backTorso, backNeck) * bevel, 0, 0.78);

  return { frontZ, backZ, headMask };
}

export interface PixelImpulseResult {
  fx: number;
  fy: number;
  fz: number;
  tiltX: number;
  tiltY: number;
  falloff: number;
  hit: boolean;
}

/**
 * Computes a smooth C1 cursor repulsion, Z-extrusion, swipe wake, and tilt target
 * for an individual 3D bust pixel block in bust-local space.
 */
export function computePixelCursorForce(
  px: number,
  py: number,
  pz: number,
  hitX: number,
  hitY: number,
  hitZ: number,
  swipeX: number,
  swipeY: number,
  radius: number
): PixelImpulseResult {
  const r = Math.max(1e-4, radius);
  const dx = px - hitX;
  const dy = py - hitY;
  const dz = (pz - hitZ) * 0.45;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (distSq >= r * r) {
    return { fx: 0, fy: 0, fz: 0, tiltX: 0, tiltY: 0, falloff: 0, hit: false };
  }

  const dist = Math.sqrt(distSq);
  const t = 1 - dist / r;
  const falloff = t * t * (3 - 2 * t);

  const hasRadial = dist > 1e-4;
  const nx = hasRadial ? dx / dist : 0;
  const ny = hasRadial ? dy / dist : 0;

  const csx = clamp(swipeX, -1.6, 1.6);
  const csy = clamp(swipeY, -1.6, 1.6);

  // Cohesive 3D magnetic wave: gentle radial breathing + smooth forward Z bulge & tilt
  // so pixels ripple together like a sculpted pin-wall without opening a dark hole.
  const radialPush = 0.085 * falloff * (1.0 - t * 0.42);
  const fx = clamp(nx * radialPush + csx * 0.1 * falloff, -0.22, 0.22);
  const fy = clamp(ny * radialPush + csy * 0.1 * falloff, -0.22, 0.22);
  const fz = clamp(0.46 * falloff, 0, 0.52);

  const tiltY = clamp(nx * falloff * 0.4 + csx * 0.18 * falloff, -0.52, 0.52);
  const tiltX = clamp(-ny * falloff * 0.4 - csy * 0.18 * falloff, -0.52, 0.52);

  return { fx, fy, fz, tiltX, tiltY, falloff, hit: true };
}

/**
 * Tuned underdamped spring coefficients (damping ratio ~0.41-0.43) giving
 * circular portrait pins a fluid, cohesive elastic snap-back with gentle overshoot.
 */
export const PORTRAIT_SPRING_PARAMS = {
  xyStiffness: 210,
  xyDamping: 12.2,
  zStiffness: 225,
  zDamping: 12.6,
  tiltStiffness: 235,
  tiltDamping: 13.0,
  swipeVelocityBoost: 10.0,
} as const;

export interface OrganicSpringFactors {
  stiffnessFactor: number;
  dampingFactor: number;
}

/**
 * Computes deterministic subtle per-pin elasticity variation (0..1 smooth field input)
 * so neighboring pins snap back in a fluid cascading wave rather than rigidly or noisily.
 */
export function computeOrganicSpringCoeffs(wave01: number): OrganicSpringFactors {
  const h = clamp(wave01, 0, 1);
  return {
    stiffnessFactor: 0.92 + h * 0.16,
    dampingFactor: 0.94 + (1 - h) * 0.12,
  };
}

/**
 * Normalizes an optional exploration index cleanly so rapid clicks or stale refs
 * never step out of bounds (`null` represents the full museum overview).
 */
export function normalizeExplorationIndex(
  index: number | null | undefined,
  total: number
): number | null {
  if (index === null || index === undefined || total <= 0) return null;
  if (!Number.isFinite(index)) return null;
  return clamp(Math.round(index), 0, total - 1);
}

export interface ExplorationEmphasis {
  scale: number;
  dimFactor: number;
  accentStrength: number;
}

/**
 * Computes target scale, opacity/dim factor, and orange highlight strength for
 * one installation inside the Explorations gallery based on selection state.
 */
export function computeExplorationEmphasis(
  exhibitIndex: number,
  activeIndex: number | null
): ExplorationEmphasis {
  if (activeIndex === null) {
    return { scale: 1.0, dimFactor: 1.0, accentStrength: 0.72 };
  }
  if (exhibitIndex === activeIndex) {
    return { scale: 1.1, dimFactor: 1.0, accentStrength: 1.0 };
  }
  return { scale: 0.88, dimFactor: 0.14, accentStrength: 0.08 };
}

export interface TurntablePlan {
  /** Number of chapters skipped (always >= 1 when spinning) */
  steps: number;
  /** Spin direction: +1 forward, -1 backward */
  direction: 1 | -1;
  /** Total rotation delta in radians (steps * 2π * direction) */
  deltaAngleRad: number;
  /** Total spin duration in seconds (scaled so multi-chapter jumps spin faster per turn) */
  durationSec: number;
}

/**
 * Computes a full-revolution turntable spin plan between two chapter indices.
 * Single-chapter changes rotate exactly 360° smoothly; skipping N chapters
 * rotates N × 360° briskly in the direction of travel.
 */
export function computeTurntablePlan(
  fromChapter: number,
  toChapter: number
): TurntablePlan | null {
  const delta = Math.round(toChapter) - Math.round(fromChapter);
  if (delta === 0) return null;
  const steps = Math.abs(delta);
  const direction: 1 | -1 = delta > 0 ? 1 : -1;
  const durationSec = clamp(1.06 + steps * 0.22, 1.28, 2.2);
  return {
    steps,
    direction,
    deltaAngleRad: delta * Math.PI * 2,
    durationSec,
  };
}

/**
 * Smooth weighted quartic in-out easing giving the circular pedestal turntable
 * a dignified lift-off, swift mid-spin revolution, and velvet deceleration.
 */
export function easeInOutQuart(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

export interface TurntableSample {
  angleRad: number;
  /** True once the spin passes halfway so outgoing artwork swaps to incoming cleanly */
  swapped: boolean;
  /** Subtle scale breath dip around the swap peak (1.0 at ends, ~0.88 at midpoint) */
  artworkScale: number;
  /** Subtle vertical settle dip around the swap peak (0 at ends, ~-0.14 at midpoint) */
  artworkOffsetY: number;
  done: boolean;
}

export function evaluateTurntableSpin(
  startAngleRad: number,
  deltaAngleRad: number,
  rawProgress: number
): TurntableSample {
  const t = clamp(rawProgress, 0, 1);
  const eased = easeInOutQuart(t);
  const angleRad = startAngleRad + deltaAngleRad * eased;
  const midDip = Math.sin(t * Math.PI);
  return {
    angleRad,
    swapped: t >= 0.5,
    artworkScale: 1 - midDip * 0.12,
    artworkOffsetY: -midDip * 0.14,
    done: t >= 1,
  };
}

/**
 * Silky C2-continuous quintic in-out easing (zero velocity AND zero acceleration
 * jerk at both start and finish) tailored for cinematic camera orbit sweeps.
 */
export function easeInOutQuint(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 16 * c * c * c * c * c : 1 - Math.pow(-2 * c + 2, 5) / 2;
}

/**
 * Gentle harmonic in-out easing suited for subtle crane elevation & breathing arcs.
 */
export function easeInOutSine(t: number): number {
  const c = clamp(t, 0, 1);
  return 0.5 * (1 - Math.cos(Math.PI * c));
}

/**
 * Returns the shortest signed angular delta between two angles in radians within [-π, π].
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Computes a well-paced cinematic camera orbit duration (seconds) from angular sweep
 * and world-space travel distance.
 */
export function computeCameraOrbitDuration(angularDeltaRad: number, distance: number): number {
  const angleFactor = Math.abs(angularDeltaRad) / Math.PI;
  const distFactor = clamp(distance / 10, 0, 1);
  return clamp(0.92 + angleFactor * 0.36 + distFactor * 0.28, 0.92, 1.56);
}

export interface CameraOrbitStart {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface CameraOrbitPose {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  done: boolean;
}

/**
 * Evaluates a C2-eased spherical orbital camera transition between a captured start pose
 * and a live destination pose. Writes directly into `out` for zero per-frame allocations.
 *
 * - Look-at target leads slightly ahead using quintic easing so the lens naturally glances
 *   toward the incoming installation before completing the sweep.
 * - Azimuth travels along the shortest signed arc around the moving focal point.
 * - Radius & height add gentle crane clearance proportional to angular sweep so wide orbits
 *   gracefully arc around installations instead of cutting flat chords through them.
 */
export function evaluateCameraOrbitInto(
  start: CameraOrbitStart,
  endPosX: number,
  endPosY: number,
  endPosZ: number,
  endTargetX: number,
  endTargetY: number,
  endTargetZ: number,
  rawProgress: number,
  out: CameraOrbitPose
): CameraOrbitPose {
  const t = clamp(rawProgress, 0, 1);
  const kPos = easeInOutQuint(t);
  // Subtle camera-target lead-in feels like an attentive camera operator
  const kTarget = easeInOutQuint(clamp(t * 1.08, 0, 1));
  const kArc = easeInOutSine(t);

  const tx = start.targetX + (endTargetX - start.targetX) * kTarget;
  const ty = start.targetY + (endTargetY - start.targetY) * kTarget;
  const tz = start.targetZ + (endTargetZ - start.targetZ) * kTarget;

  // Express both start & destination relative to their own look-at targets
  const sdx = start.posX - start.targetX;
  const sdy = start.posY - start.targetY;
  const sdz = start.posZ - start.targetZ;

  const edx = endPosX - endTargetX;
  const edy = endPosY - endTargetY;
  const edz = endPosZ - endTargetZ;

  const startRadius = Math.hypot(sdx, sdz);
  const endRadius = Math.hypot(edx, edz);
  const startAzimuth = Math.atan2(sdx, sdz);
  const endAzimuth = Math.atan2(edx, edz);

  const deltaAz = shortestAngleDelta(startAzimuth, endAzimuth);
  const sweepRatio = clamp(Math.abs(deltaAz) / (Math.PI * 0.75), 0, 1);
  const midBell = Math.sin(t * Math.PI);

  // If either endpoint sits nearly directly overhead (degenerate azimuth), fall back cleanly to eased Cartesian
  if (startRadius < 0.05 || endRadius < 0.05) {
    out.posX = start.posX + (endPosX - start.posX) * kPos;
    out.posY = start.posY + (endPosY - start.posY) * kPos + midBell * 0.14 * sweepRatio;
    out.posZ = start.posZ + (endPosZ - start.posZ) * kPos;
  } else {
    const az = startAzimuth + deltaAz * kPos;
    // Gentle outward radial breathing prevents clipping through center exhibits on wide swings
    const radiusBoost = midBell * sweepRatio * Math.min(1.15, (startRadius + endRadius) * 0.09);
    const radius = startRadius + (endRadius - startRadius) * kPos + radiusBoost;
    // Subtle crane elevation arc scaled cleanly to angular sweep
    const craneLift = midBell * sweepRatio * 0.24;
    const yOff = sdy + (edy - sdy) * kArc + craneLift;

    out.posX = tx + Math.sin(az) * radius;
    out.posY = ty + yOff;
    out.posZ = tz + Math.cos(az) * radius;
  }

  out.targetX = tx;
  out.targetY = ty;
  out.targetZ = tz;
  out.done = t >= 1;
  return out;
}

