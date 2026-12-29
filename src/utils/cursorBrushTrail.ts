/**
 * Zero-GC interactive paintbrush trail engine in normalized portrait UV space.
 *
 * Moving a mouse or touch finger across the hero portrait lays down elongated,
 * direction-aligned organic brush stamps with feathered bristle edges that
 * temporarily reveal the original photograph's colours before smoothly
 * contracting and fading back into black & white.
 */

export interface CursorBrushStamp {
  active: boolean;
  u: number;
  v: number;
  /** Unit tangent along stroke motion */
  tx: number;
  ty: number;
  /** Unit normal perpendicular to stroke motion */
  nx: number;
  ny: number;
  /** Base ellipse radii in UV space */
  rx: number;
  ry: number;
  /** Wall-clock timestamp (sec) when laid down */
  bornAt: number;
  /** Fade duration (sec) */
  lifeSec: number;
  /** Effective strength after fading (0..1) */
  strength: number;
  /** Current shrunk half-axes used during evaluation */
  curRx: number;
  curRy: number;
  /** Deterministic bristle orientation/seed */
  seed: number;
  /** Tight conservative UV bounding box */
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

export interface CursorBrushTrail {
  stamps: CursorBrushStamp[];
  head: number;
  activeCount: number;
  hasPrev: boolean;
  prevU: number;
  prevV: number;
  lastTx: number;
  lastTy: number;
  lastStampAt: number;
  stampSeq: number;
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

export const MAX_CURSOR_STAMPS = 44;
export const CURSOR_STAMP_LIFE_SEC = 2.6;
export const CURSOR_MIN_SPACING_UV = 0.017;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hash1(n: number): number {
  const s = Math.sin(n * 91.3458) * 47453.5453;
  return s - Math.floor(s);
}

/**
 * Allocates the reusable ring buffer of brush stamps once (zero per-frame GC).
 */
export function createCursorBrushTrail(): CursorBrushTrail {
  const stamps: CursorBrushStamp[] = Array.from({ length: MAX_CURSOR_STAMPS }, () => ({
    active: false,
    u: 0,
    v: 0,
    tx: 1,
    ty: 0,
    nx: 0,
    ny: 1,
    rx: 0.09,
    ry: 0.055,
    bornAt: 0,
    lifeSec: CURSOR_STAMP_LIFE_SEC,
    strength: 0,
    curRx: 0,
    curRy: 0,
    seed: 0,
    minU: 2,
    maxU: -1,
    minV: 2,
    maxV: -1,
  }));

  return {
    stamps,
    head: 0,
    activeCount: 0,
    hasPrev: false,
    prevU: 0,
    prevV: 0,
    lastTx: 0.86,
    lastTy: 0.51,
    lastStampAt: -10,
    stampSeq: 0,
    minU: 2,
    maxU: -1,
    minV: 2,
    maxV: -1,
  };
}

function pushStamp(
  trail: CursorBrushTrail,
  u: number,
  v: number,
  tx: number,
  ty: number,
  nowSec: number,
  speedNorm: number,
  baseRadius: number
): void {
  const stamp = trail.stamps[trail.head];
  trail.head = (trail.head + 1) % MAX_CURSOR_STAMPS;
  const seq = trail.stampSeq++;
  const hA = hash1(seq * 1.37 + 0.7);
  const hB = hash1(seq * 2.91 + 4.3);

  // Brush stretches naturally with motion speed while staying irregular even when slow
  const lenFactor = 1.24 + 0.34 * hA + 0.28 * speedNorm;
  const widFactor = 0.72 + 0.24 * hB;

  stamp.active = true;
  stamp.u = u;
  stamp.v = v;
  stamp.tx = tx;
  stamp.ty = ty;
  stamp.nx = -ty;
  stamp.ny = tx;
  stamp.rx = baseRadius * lenFactor;
  stamp.ry = baseRadius * widFactor;
  stamp.bornAt = nowSec;
  stamp.lifeSec = CURSOR_STAMP_LIFE_SEC * (0.88 + 0.24 * hA);
  stamp.strength = 1;
  stamp.curRx = stamp.rx;
  stamp.curRy = stamp.ry;
  stamp.seed = hA * 6.283185;
}

/**
 * Steps the cursor trail with optional active portrait UV hit coordinates.
 * Interpolates fast movements cleanly into overlapping directional brush strokes
 * and smoothly fades + contracts expired pigment back to black & white.
 */
export function stepCursorBrushTrail(
  trail: CursorBrushTrail,
  hitActive: boolean,
  hitU: number,
  hitV: number,
  nowSec: number,
  baseRadius = 0.088
): number {
  if (hitActive && hitU >= -0.05 && hitU <= 1.05 && hitV >= -0.05 && hitV <= 1.05) {
    const cu = clamp01(hitU);
    const cv = clamp01(hitV);

    if (!trail.hasPrev) {
      // Gentle initial organic brush dab tilted naturally like an artist's wrist
      const angle = 0.42 + (hash1(trail.stampSeq + 3.1) - 0.5) * 0.65;
      trail.lastTx = Math.cos(angle);
      trail.lastTy = Math.sin(angle);
      pushStamp(trail, cu, cv, trail.lastTx, trail.lastTy, nowSec, 0.15, baseRadius);
      trail.prevU = cu;
      trail.prevV = cv;
      trail.hasPrev = true;
      trail.lastStampAt = nowSec;
    } else {
      const dx = cu - trail.prevU;
      const dy = cv - trail.prevV;
      const dist = Math.hypot(dx, dy);

      if (dist >= CURSOR_MIN_SPACING_UV) {
        const rawTx = dx / dist;
        const rawTy = dy / dist;
        // Blend tangent smoothly so sharp wrist turns still produce fluid curved brush marks
        const bTx = trail.lastTx * 0.35 + rawTx * 0.65;
        const bTy = trail.lastTy * 0.35 + rawTy * 0.65;
        const bLen = Math.hypot(bTx, bTy) || 1;
        const tx = bTx / bLen;
        const ty = bTy / bLen;

        const speedNorm = Math.min(1, dist / 0.14);
        const steps = Math.min(7, Math.max(1, Math.floor(dist / 0.022)));
        for (let s = 1; s <= steps; s++) {
          const frac = s / steps;
          pushStamp(
            trail,
            trail.prevU + dx * frac,
            trail.prevV + dy * frac,
            tx,
            ty,
            nowSec,
            speedNorm,
            baseRadius
          );
        }

        trail.prevU = cu;
        trail.prevV = cv;
        trail.lastTx = tx;
        trail.lastTy = ty;
        trail.lastStampAt = nowSec;
      } else if (nowSec - trail.lastStampAt > 0.24) {
        // Subtle refresh while resting gently on one spot — never builds a harsh hard circle
        const jitterAngle = (hash1(trail.stampSeq * 1.7 + nowSec) - 0.5) * 0.85;
        const ca = Math.cos(jitterAngle);
        const sa = Math.sin(jitterAngle);
        const tx = trail.lastTx * ca - trail.lastTy * sa;
        const ty = trail.lastTx * sa + trail.lastTy * ca;
        pushStamp(trail, cu, cv, tx, ty, nowSec, 0.05, baseRadius * 0.94);
        trail.lastStampAt = nowSec;
      }
    }
  } else {
    trail.hasPrev = false;
  }

  let activeCount = 0;
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;

  for (let i = 0; i < MAX_CURSOR_STAMPS; i++) {
    const st = trail.stamps[i];
    if (!st.active) continue;

    const age = nowSec - st.bornAt;
    if (age < 0 || age >= st.lifeSec) {
      st.active = false;
      st.strength = 0;
      continue;
    }

    const lifeLeft = 1 - age / st.lifeSec;
    // Smooth organic drying fade: holds rich colour briefly then releases gently into B&W
    st.strength = Math.pow(lifeLeft, 1.38);

    // Subtle contraction as pigment fades back into monochrome
    const scale = 0.70 + 0.30 * Math.pow(lifeLeft, 0.65);
    st.curRx = st.rx * scale;
    st.curRy = st.ry * scale;

    const pad = Math.max(st.curRx, st.curRy) + 0.032;
    st.minU = st.u - pad;
    st.maxU = st.u + pad;
    st.minV = st.v - pad;
    st.maxV = st.v + pad;

    if (st.minU < minU) minU = st.minU;
    if (st.maxU > maxU) maxU = st.maxU;
    if (st.minV < minV) minV = st.minV;
    if (st.maxV > maxV) maxV = st.maxV;

    activeCount++;
  }

  trail.activeCount = activeCount;
  if (activeCount > 0) {
    trail.minU = minU;
    trail.maxU = maxU;
    trail.minV = minV;
    trail.maxV = maxV;
  } else {
    trail.minU = 2;
    trail.maxU = -1;
    trail.minV = 2;
    trail.maxV = -1;
  }

  return activeCount;
}

/**
 * Evaluates the irregular feathered bristle-brush mask (0..1) at a portrait pin's
 * pre-warped UV coordinates. Returns 0 immediately outside the active trail box.
 */
export function evaluateCursorBrushMix(
  trail: CursorBrushTrail,
  warpedU: number,
  warpedV: number,
  pinGrain: number,
  nowSec: number
): number {
  if (
    trail.activeCount === 0 ||
    warpedU < trail.minU ||
    warpedU > trail.maxU ||
    warpedV < trail.minV ||
    warpedV > trail.maxV
  ) {
    return 0;
  }

  let combined = 0;

  for (let i = 0; i < MAX_CURSOR_STAMPS; i++) {
    const st = trail.stamps[i];
    if (!st.active || st.strength <= 0.004) continue;
    if (warpedU < st.minU || warpedU > st.maxU || warpedV < st.minV || warpedV > st.maxV) {
      continue;
    }

    const dx = warpedU - st.u;
    const dy = warpedV - st.v;
    const along = dx * st.tx + dy * st.ty;
    const perp = dx * st.nx + dy * st.ny;

    // Slight organic width ripple breaking up the ellipse into a hand-painted brush dab
    const rx = st.curRx + pinGrain * 0.022;
    const ry = st.curRy + pinGrain * 0.017;
    if (rx <= 0.005 || ry <= 0.005) continue;

    const uNorm = along / rx;
    const vNorm = perp / ry;
    const d2 = uNorm * uNorm + vNorm * vNorm;
    if (d2 >= 1) continue;

    const edgeT = 1 - Math.sqrt(d2);
    // Feathered outer edge with clear true-colour pigment interior
    const fEdge = clamp01(edgeT / 0.58);
    const softEdge = fEdge * fEdge * (3 - 2 * fEdge);

    // Parallel bristle-hair striations along stroke normal
    const bristle =
      0.86 +
      0.14 *
        Math.sin(
          perp * 78 + st.seed + pinGrain * 2.4 - nowSec * 0.55
        );
    const grainTex = 0.91 + 0.09 * pinGrain;

    const contrib = clamp01(softEdge * bristle * grainTex * st.strength);
    combined = 1 - (1 - combined) * (1 - contrib);
    if (combined > 0.985) return 0.99;
  }

  return clamp01(combined);
}
