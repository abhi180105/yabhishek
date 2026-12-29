/**
 * Continuous ambient paintbrush & organic colour-breathing engine.
 *
 * Keeps the hero portrait predominantly crisp black & white at every moment
 * while 4 overlapping, irregular paintbrush ribbons slowly drift, expand,
 * contract, and gently fade original photograph colours in and out.
 */

export interface AmbientStrokeConfig {
  /** Base quadratic Bézier endpoints in normalized portrait UV (0..1, v=0 bottom, v=1 top) */
  p0x: number;
  p0y: number;
  cpx: number;
  cpy: number;
  p1x: number;
  p1y: number;
  /** Slow drift amplitude along X and Y */
  driftX: number;
  driftY: number;
  /** Spatial drift speeds (rad/sec) — irrational ratios avoid mechanical loops */
  speedA: number;
  speedB: number;
  /** Base brush half-width in normalized UV space */
  baseHalfWidth: number;
  /** Subtle breathing width variation fraction (0..0.45) */
  widthBreathAmp: number;
  /** Opacity breath cycle frequency (rad/sec) and starting phase */
  breathSpeed: number;
  breathPhase: number;
  /** Peak colour reveal strength for this ribbon (0..1) */
  peakAlpha: number;
  /** Soft bristle feathering sharpness exponent & seed */
  bristleSeed: number;
  /** Drift phase offset */
  phase: number;
}

export interface StrokeSamplePoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  halfW: number;
  taper: number;
}

export interface ActiveAmbientStroke {
  alpha: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  bristleSeed: number;
  samples: StrokeSamplePoint[];
}

export interface AmbientBrushField {
  strokes: ActiveAmbientStroke[];
  maxAlpha: number;
}

export const AMBIENT_STROKE_SAMPLES = 10; // 11 points along each curved stroke

/**
 * 4 staggered, organic paintbrush ribbons choreographed primarily across
 * the face, eyes, lips, cheeks, forehead, and neck where natural skin/lip
 * colour breathes quietly against the crisp monochrome portrait.
 */
export const AMBIENT_PORTRAIT_STROKES: readonly AmbientStrokeConfig[] = [
  // 0: Flowing focal ribbon sweeping eyes, bridge & temples
  {
    p0x: 0.24,
    p0y: 0.56,
    cpx: 0.50,
    cpy: 0.63,
    p1x: 0.76,
    p1y: 0.52,
    driftX: 0.095,
    driftY: 0.062,
    speedA: 0.24,
    speedB: 0.167,
    baseHalfWidth: 0.096,
    widthBreathAmp: 0.28,
    breathSpeed: 0.62,
    breathPhase: 0.2,
    peakAlpha: 0.98,
    bristleSeed: 1.7,
    phase: 0.3,
  },
  // 1: Diagonal cheek-to-lip-to-jaw wash
  {
    p0x: 0.25,
    p0y: 0.42,
    cpx: 0.51,
    cpy: 0.50,
    p1x: 0.75,
    p1y: 0.41,
    driftX: 0.088,
    driftY: 0.072,
    speedA: 0.193,
    speedB: 0.259,
    baseHalfWidth: 0.106,
    widthBreathAmp: 0.28,
    breathSpeed: 0.53,
    breathPhase: 1.95,
    peakAlpha: 0.98,
    bristleSeed: 4.3,
    phase: 1.85,
  },
  // 2: Forehead, brow & upper ear crescent
  {
    p0x: 0.28,
    p0y: 0.64,
    cpx: 0.50,
    cpy: 0.74,
    p1x: 0.72,
    p1y: 0.61,
    driftX: 0.090,
    driftY: 0.056,
    speedA: 0.179,
    speedB: 0.221,
    baseHalfWidth: 0.088,
    widthBreathAmp: 0.30,
    breathSpeed: 0.47,
    breathPhase: 3.65,
    peakAlpha: 0.95,
    bristleSeed: 7.1,
    phase: 3.4,
  },
  // 3: Graceful lower cheek, chin, neck & collar veil
  {
    p0x: 0.36,
    p0y: 0.44,
    cpx: 0.50,
    cpy: 0.34,
    p1x: 0.62,
    p1y: 0.22,
    driftX: 0.082,
    driftY: 0.052,
    speedA: 0.214,
    speedB: 0.148,
    baseHalfWidth: 0.088,
    widthBreathAmp: 0.26,
    breathSpeed: 0.57,
    breathPhase: 5.05,
    peakAlpha: 0.92,
    bristleSeed: 9.8,
    phase: 5.1,
  },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2(x: number, y: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    sum += vnoise(x * freq, y * freq) * amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum;
}

/**
 * Pre-bakes organic canvas warp & bristle grain per portrait pin once at load
 * so per-frame ambient brush evaluation achieves organic textured edges at zero GC cost.
 */
export function computePinOrganicWarp(
  u: number,
  v: number
): { warpX: number; warpY: number; grain: number } {
  const warpX = (fbm2(u * 5.8 + 1.3, v * 5.8 + 4.7) - 0.5) * 0.088;
  const warpY = (fbm2(u * 5.8 + 7.1, v * 5.8 + 2.4) - 0.5) * 0.088;
  const grain = (fbm2(u * 14.5 + 3.7, v * 14.5 + 8.1) - 0.5) * 2; // -1..1
  return { warpX, warpY, grain };
}

/**
 * Allocates reusable stroke sample buffers once (zero per-frame allocations).
 */
export function createAmbientBrushField(): AmbientBrushField {
  const strokes: ActiveAmbientStroke[] = AMBIENT_PORTRAIT_STROKES.map((cfg) => ({
    alpha: 0,
    minX: 0,
    maxX: 0,
    minY: 0,
    maxY: 0,
    bristleSeed: cfg.bristleSeed,
    samples: Array.from({ length: AMBIENT_STROKE_SAMPLES + 1 }, () => ({
      x: 0,
      y: 0,
      nx: 0,
      ny: 1,
      halfW: 0,
      taper: 0,
    })),
  }));
  return { strokes, maxAlpha: 0 };
}

/**
 * Advances all continuous organic brush ribbons & breathing envelopes to time `tSec`.
 * Uses gentle raised-cosine breathing with staggered phases so the portrait always
 * stays predominantly monochrome with 1–2 subtle flowing colour ribbons at a time.
 */
export function stepAmbientBrushField(field: AmbientBrushField, tSec: number): number {
  let maxAlpha = 0;

  for (let i = 0; i < AMBIENT_PORTRAIT_STROKES.length; i++) {
    const cfg = AMBIENT_PORTRAIT_STROKES[i];
    const active = field.strokes[i];

    // Gentle non-uniform organic breathing keeping 1–2 ribbons quietly present
    const primaryBreath = 0.5 - 0.5 * Math.cos(tSec * cfg.breathSpeed + cfg.breathPhase);
    const modBreath = 0.88 + 0.12 * Math.sin(tSec * cfg.breathSpeed * 0.37 + cfg.phase);
    const envelope = Math.pow(clamp01(primaryBreath * modBreath), 0.95);
    const alpha = envelope * cfg.peakAlpha;
    active.alpha = alpha;

    if (alpha <= 0.008) {
      active.minX = 2;
      active.maxX = -1;
      active.minY = 2;
      active.maxY = -1;
      continue;
    }

    if (alpha > maxAlpha) maxAlpha = alpha;

    // Gentle continuous curved drift (endpoints & control point move slightly out of phase)
    const a1 = tSec * cfg.speedA + cfg.phase;
    const b1 = tSec * cfg.speedB + cfg.phase * 1.3;
    const p0x = cfg.p0x + Math.sin(a1) * cfg.driftX;
    const p0y = cfg.p0y + Math.cos(b1) * cfg.driftY;
    const cpx = cfg.cpx + Math.sin(b1 * 1.15 + 1.2) * cfg.driftX * 1.25;
    const cpy = cfg.cpy + Math.cos(a1 * 0.92 + 0.7) * cfg.driftY * 1.3;
    const p1x = cfg.p1x + Math.sin(a1 * 0.86 + 2.5) * cfg.driftX;
    const p1y = cfg.p1y + Math.cos(b1 * 1.07 + 2.1) * cfg.driftY;

    // Animated brush length contraction/expansion — paints gracefully along curved arc
    const sweepCenter = 0.5 + 0.18 * Math.sin(tSec * 0.31 + cfg.phase);
    const sweepHalfSpan = 0.34 + 0.12 * (0.5 + 0.5 * Math.sin(tSec * 0.43 + cfg.breathPhase));
    const sStart = clamp01(sweepCenter - sweepHalfSpan);
    const sEnd = clamp01(sweepCenter + sweepHalfSpan);

    // Overall width expansion & contraction synchronized loosely with breath
    const widthBreath =
      1.0 + cfg.widthBreathAmp * Math.sin(tSec * cfg.breathSpeed * 0.85 + cfg.phase * 0.9);
    const sizeScale = (0.78 + 0.32 * envelope) * widthBreath;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let j = 0; j <= AMBIENT_STROKE_SAMPLES; j++) {
      const f = j / AMBIENT_STROKE_SAMPLES;
      const s = sStart + (sEnd - sStart) * f;
      const omt = 1 - s;

      const x = omt * omt * p0x + 2 * omt * s * cpx + s * s * p1x;
      const y = omt * omt * p0y + 2 * omt * s * cpy + s * s * p1y;
      const tx = 2 * omt * (cpx - p0x) + 2 * s * (p1x - cpx);
      const ty = 2 * omt * (cpy - p0y) + 2 * s * (p1y - cpy);
      const tLen = Math.hypot(tx, ty) || 1;
      const nx = -ty / tLen;
      const ny = tx / tLen;

      // Tapered bristle entry/exit + gentle mid-stroke pressure swell
      const taper = Math.pow(Math.sin(f * Math.PI), 0.72);
      const pressure = 0.82 + 0.28 * Math.sin(f * Math.PI * 2.3 + cfg.bristleSeed + tSec * 0.25);
      const halfW = cfg.baseHalfWidth * sizeScale * (0.35 + 0.75 * taper) * pressure;

      const pt = active.samples[j];
      pt.x = x;
      pt.y = y;
      pt.nx = nx;
      pt.ny = ny;
      pt.halfW = halfW;
      pt.taper = taper;

      // Conservative bounding box including pre-baked warp & bristle pad
      const pad = halfW + 0.032;
      if (x - pad < minX) minX = x - pad;
      if (x + pad > maxX) maxX = x + pad;
      if (y - pad < minY) minY = y - pad;
      if (y + pad > maxY) maxY = y + pad;
    }

    active.minX = minX;
    active.maxX = maxX;
    active.minY = minY;
    active.maxY = maxY;
  }

  field.maxAlpha = maxAlpha;
  return maxAlpha;
}

/**
 * Evaluates the combined ambient paint-stroke reveal factor (0..1) for a single
 * portrait pin using its pre-baked organic warp & grain. Strictly 0 outside all
 * active moving brush ribbons.
 */
export function evaluateAmbientBrushMix(
  field: AmbientBrushField,
  warpedU: number,
  warpedV: number,
  pinGrain: number,
  tSec: number
): number {
  if (field.maxAlpha <= 0.008) return 0;

  let combined = 0;

  for (let i = 0; i < field.strokes.length; i++) {
    const st = field.strokes[i];
    if (st.alpha <= 0.008) continue;
    if (warpedU < st.minX || warpedU > st.maxX || warpedV < st.minY || warpedV > st.maxY) {
      continue;
    }

    const samples = st.samples;
    let bestD2 = Infinity;
    let bestIdx = 0;

    for (let j = 0; j < samples.length; j++) {
      const pt = samples[j];
      const dx = warpedU - pt.x;
      const dy = warpedV - pt.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = j;
      }
    }

    const pt = samples[bestIdx];
    const localHalfW = pt.halfW + pinGrain * 0.022;
    if (localHalfW <= 0.004) continue;

    const dist = Math.sqrt(bestD2);
    if (dist >= localHalfW) continue;

    // Soft feathered outer edge with rich, true-colour interior plateau
    const edgeT = 1 - dist / localHalfW;
    const fEdge = clamp01(edgeT / 0.62);
    const softEdge = fEdge * fEdge * (3 - 2 * fEdge);

    // Subtle moving parallel bristle-hair striations along stroke normal
    const perp = (warpedU - pt.x) * pt.nx + (warpedV - pt.y) * pt.ny;
    const bristle =
      0.88 +
      0.12 *
        Math.sin(
          perp * 72 + st.bristleSeed * 2.1 + pinGrain * 2.2 - tSec * 0.45
        );
    const fineGrain = 0.92 + 0.08 * pinGrain;
    const coreAlpha = Math.min(1, st.alpha * 1.18);

    const contrib = clamp01(softEdge * (0.58 + 0.42 * pt.taper) * bristle * fineGrain * coreAlpha);
    // Soft union prevents harsh double-clamped hotspots where ribbons briefly cross
    combined = 1 - (1 - combined) * (1 - contrib);
  }

  return clamp01(combined);
}
