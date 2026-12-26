import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chapterToProgress,
  clampChapterIndex,
  computeHalftoneDotRadius,
  computeHalftonePeak,
  cycleIndex,
  damp,
  easeOutCubic,
  progressToChapter,
  samplePortraitPixel,
  stepSpring,
} from './exhibitionMath';

test('clampChapterIndex stays within bounds', () => {
  assert.equal(clampChapterIndex(-2, 8), 0);
  assert.equal(clampChapterIndex(99, 8), 7);
  assert.equal(clampChapterIndex(3.4, 8), 3);
  assert.equal(clampChapterIndex(3.6, 8), 4);
  assert.equal(clampChapterIndex(2, 0), 0);
});

test('chapter progress round-trips across 7-chapter and 8-chapter tracks', () => {
  for (let i = 0; i < 7; i++) {
    const p = chapterToProgress(i, 7);
    assert.equal(progressToChapter(p, 7), i);
  }
  assert.equal(chapterToProgress(0, 7), 0);
  assert.equal(chapterToProgress(6, 7), 1);

  for (let i = 0; i < 8; i++) {
    const p = chapterToProgress(i, 8);
    assert.equal(progressToChapter(p, 8), i);
  }
  assert.equal(chapterToProgress(0, 8), 0);
  assert.equal(chapterToProgress(7, 8), 1);
});

test('cycleIndex wraps forward and backward safely', () => {
  assert.equal(cycleIndex(0, -1, 4), 3);
  assert.equal(cycleIndex(3, 1, 4), 0);
  assert.equal(cycleIndex(1, 2, 4), 3);
});

test('damp converges monotonically toward target', () => {
  const a = damp(0, 10, 6, 0.016);
  const b = damp(a, 10, 6, 0.016);
  assert.ok(a > 0 && a < 10);
  assert.ok(b > a && b < 10);
  assert.equal(damp(5, 5, 6, 1), 5);
});

test('samplePortraitPixel discards transparent & white backgrounds while keeping dark suit and skin', () => {
  const transparent = samplePortraitPixel(0, 0, 0, 0);
  assert.equal(transparent.presence, 0);

  const pureWhiteBg = samplePortraitPixel(254, 254, 254, 255);
  assert.equal(pureWhiteBg.presence, 0);

  const skin = samplePortraitPixel(214, 158, 120, 255);
  assert.ok(skin.presence > 0.7);
  assert.ok(skin.brightness > 0.65);

  const darkHairOrSuit = samplePortraitPixel(24, 24, 28, 255);
  assert.ok(darkHairOrSuit.presence > 0.3);
  assert.ok(darkHairOrSuit.brightness > 0.25);
});

test('computeHalftonePeak peaks at midpoint and is zero at ends', () => {
  assert.ok(Math.abs(computeHalftonePeak(0)) < 1e-6);
  assert.ok(Math.abs(computeHalftonePeak(1)) < 1e-6);
  assert.ok(Math.abs(computeHalftonePeak(0.5) - 1) < 1e-6);
});

test('easeOutCubic hits endpoints cleanly', () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutCubic(0.5) > 0.7);
});

test('stepSpring converges cleanly and remains stable at large clamped dt', () => {
  let state = { value: 1.5, velocity: 0 };
  for (let i = 0; i < 120; i++) {
    state = stepSpring(state.value, state.velocity, 0, 180, 16, 0.016);
    assert.ok(Number.isFinite(state.value) && Number.isFinite(state.velocity));
    assert.ok(Math.abs(state.value) < 3.0);
  }
  assert.ok(Math.abs(state.value) < 0.01);

  // Large dt (software WebGL 20fps frame) stays bounded and finite
  let slow = { value: 0, velocity: 4.5 };
  for (let i = 0; i < 40; i++) {
    slow = stepSpring(slow.value, slow.velocity, 0, 220, 18, 0.05);
    assert.ok(Number.isFinite(slow.value) && Math.abs(slow.value) < 2.0);
  }
  assert.ok(Math.abs(slow.value) < 0.05);
});

test('computeHalftoneDotRadius clears at endpoints and sweeps directionally', () => {
  assert.equal(computeHalftoneDotRadius(0.2, 0.5, 0, 1), 0);
  assert.equal(computeHalftoneDotRadius(0.8, 0.5, 1, 1), 0);

  // Incoming wave (direction=1) fills left side before right side
  const leftIn = computeHalftoneDotRadius(0.1, 0.5, 0.25, 1);
  const rightIn = computeHalftoneDotRadius(0.9, 0.5, 0.25, 1);
  assert.ok(leftIn > rightIn);

  // Reverse direction fills right side before left side
  const leftRev = computeHalftoneDotRadius(0.1, 0.5, 0.25, -1);
  const rightRev = computeHalftoneDotRadius(0.9, 0.5, 0.25, -1);
  assert.ok(rightRev > leftRev);

  // Outgoing dissolve clears left side before right side
  const leftOut = computeHalftoneDotRadius(0.1, 0.5, 0.72, 1);
  const rightOut = computeHalftoneDotRadius(0.9, 0.5, 0.72, 1);
  assert.ok(leftOut < rightOut);
});

test('computeBustAnatomicalDepth gives watertight edges and projects nose forward of cheeks/eyes', async () => {
  const { computeBustAnatomicalDepth } = await import('./exhibitionMath');

  const outside = computeBustAnatomicalDepth(0.1, 0.8, 0, 0.5);
  assert.equal(outside.frontZ, 0);
  assert.equal(outside.backZ, 0);

  const nose = computeBustAnatomicalDepth(0.505, 0.468, 1, 0.6);
  const cheek = computeBustAnatomicalDepth(0.398, 0.455, 1, 0.6);
  const eyeSocket = computeBustAnatomicalDepth(0.415, 0.555, 1, 0.3);
  const shoulder = computeBustAnatomicalDepth(0.28, 0.14, 0.9, 0.15);

  assert.ok(Number.isFinite(nose.frontZ) && Number.isFinite(nose.backZ));
  assert.ok(nose.frontZ > cheek.frontZ);
  assert.ok(nose.frontZ > eyeSocket.frontZ);
  assert.ok(shoulder.frontZ > 0.25 && shoulder.backZ > 0.25);
  assert.ok(nose.backZ > 0.4);
});

test('computePixelCursorForce pushes nearby blocks outward/forward, handles center hits safely, and ignores far blocks', async () => {
  const { computePixelCursorForce } = await import('./exhibitionMath');

  // Far block outside radius is completely unaffected
  const far = computePixelCursorForce(2.0, 2.0, 0, 0, 2.0, 0, 0.5, 0, 0.85);
  assert.equal(far.hit, false);
  assert.equal(far.fx, 0);
  assert.equal(far.fy, 0);
  assert.equal(far.fz, 0);

  // Direct hit on block center has finite zero-NaN forward Z pop
  const center = computePixelCursorForce(0, 2.0, 0.3, 0, 2.0, 0.3, 0, 0, 0.85);
  assert.equal(center.hit, true);
  assert.ok(Number.isFinite(center.fx) && Number.isFinite(center.fy) && Number.isFinite(center.fz));
  assert.ok(center.fz > 0.4);

  // Block right of cursor gets gently pushed +X, forward +Z, and tilted right (+tiltY)
  const right = computePixelCursorForce(0.32, 2.0, 0.3, 0, 2.0, 0.3, 0, 0, 0.85);
  assert.equal(right.hit, true);
  assert.ok(right.fx > 0.015);
  assert.ok(right.fz > 0.15 && right.fz < center.fz);
  assert.ok(right.tiltY > 0.08);

  // Removing cursor (target -> 0) springs displaced pixel cleanly back to rest
  let z = { value: center.fz, velocity: 0.4 };
  for (let i = 0; i < 150; i++) {
    z = stepSpring(z.value, z.velocity, 0, 165, 14.5, 0.016);
    assert.ok(Number.isFinite(z.value));
  }
  assert.ok(Math.abs(z.value) < 0.005);
});

test('portrait elastic spring coefficients overshoot gracefully and settle cleanly back to rest', async () => {
  const { PORTRAIT_SPRING_PARAMS, computeOrganicSpringCoeffs } = await import('./exhibitionMath');

  const slowPin = computeOrganicSpringCoeffs(0);
  const fastPin = computeOrganicSpringCoeffs(1);
  assert.ok(fastPin.stiffnessFactor > slowPin.stiffnessFactor);

  // Check underdamped ratio stays organic & cohesive (0.35 < zeta < 0.5) across all pin variations
  for (const h of [0, 0.25, 0.5, 0.75, 1]) {
    const f = computeOrganicSpringCoeffs(h);
    const k = PORTRAIT_SPRING_PARAMS.zStiffness * f.stiffnessFactor;
    const c = PORTRAIT_SPRING_PARAMS.zDamping * f.dampingFactor;
    const zeta = c / (2 * Math.sqrt(k));
    assert.ok(zeta > 0.35 && zeta < 0.5, `Expected cohesive organic zeta in (0.35, 0.5), got ${zeta}`);
  }

  // Releasing a displaced pin overshoots negative slightly then settles to rest within 1.5s
  let s = { value: 0.46, velocity: 0 };
  let minValue = s.value;
  for (let i = 0; i < 95; i++) {
    s = stepSpring(
      s.value,
      s.velocity,
      0,
      PORTRAIT_SPRING_PARAMS.zStiffness,
      PORTRAIT_SPRING_PARAMS.zDamping,
      0.016
    );
    assert.ok(Number.isFinite(s.value) && Number.isFinite(s.velocity));
    if (s.value < minValue) minValue = s.value;
  }
  assert.ok(minValue < -0.04, 'Expected subtle elastic overshoot on snap-back');
  assert.ok(Math.abs(s.value) < 0.005, `Expected settled value near 0, got ${s.value}`);
});

test('normalizeExplorationIndex and computeExplorationEmphasis behave cleanly across overview and focused states', async () => {
  const { normalizeExplorationIndex, computeExplorationEmphasis } = await import('./exhibitionMath');

  assert.equal(normalizeExplorationIndex(null, 6), null);
  assert.equal(normalizeExplorationIndex(undefined, 6), null);
  assert.equal(normalizeExplorationIndex(-4, 6), 0);
  assert.equal(normalizeExplorationIndex(9, 6), 5);
  assert.equal(normalizeExplorationIndex(2, 6), 2);
  assert.equal(normalizeExplorationIndex(NaN, 6), null);
  assert.equal(normalizeExplorationIndex(0, 0), null);

  // Overview leaves all installations evenly present
  const ov = computeExplorationEmphasis(1, null);
  assert.equal(ov.scale, 1.0);
  assert.equal(ov.dimFactor, 1.0);

  // Focused exhibit emphasizes selected item and dims non-selected neighbors
  const sel = computeExplorationEmphasis(3, 3);
  const other = computeExplorationEmphasis(1, 3);
  assert.ok(sel.scale > other.scale);
  assert.ok(sel.dimFactor > other.dimFactor);
  assert.ok(sel.accentStrength > other.accentStrength);
});

test('computeTurntablePlan schedules N x 360° spins faster per turn for skipped chapters', async () => {
  const { computeTurntablePlan, easeInOutQuart, evaluateTurntableSpin } = await import('./exhibitionMath');

  assert.equal(computeTurntablePlan(2, 2), null);

  const single = computeTurntablePlan(0, 1)!;
  assert.equal(single.steps, 1);
  assert.equal(single.direction, 1);
  assert.ok(Math.abs(single.deltaAngleRad - Math.PI * 2) < 1e-6);

  const jump3 = computeTurntablePlan(1, 4)!;
  assert.equal(jump3.steps, 3);
  assert.equal(jump3.direction, 1);
  assert.ok(Math.abs(jump3.deltaAngleRad - Math.PI * 6) < 1e-6);
  // Per-revolution time decreases when skipping multiple sections (faster spinning)
  assert.ok(jump3.durationSec / jump3.steps < single.durationSec / single.steps);

  const back3 = computeTurntablePlan(4, 1)!;
  assert.equal(back3.steps, 3);
  assert.equal(back3.direction, -1);
  assert.ok(Math.abs(back3.deltaAngleRad + Math.PI * 6) < 1e-6);

  assert.equal(easeInOutQuart(0), 0);
  assert.equal(easeInOutQuart(0.5), 0.5);
  assert.equal(easeInOutQuart(1), 1);

  const start = evaluateTurntableSpin(0, Math.PI * 2, 0);
  assert.equal(start.swapped, false);
  assert.equal(start.done, false);
  assert.equal(start.artworkScale, 1);

  const mid = evaluateTurntableSpin(0, Math.PI * 6, 0.5);
  assert.equal(mid.swapped, true);
  assert.ok(Math.abs(mid.angleRad - Math.PI * 3) < 1e-6);
  assert.ok(mid.artworkScale < 0.92);

  const end = evaluateTurntableSpin(0, Math.PI * 6, 1);
  assert.equal(end.done, true);
  assert.ok(Math.abs(end.angleRad - Math.PI * 6) < 1e-6);
  assert.equal(end.artworkScale, 1);
  assert.ok(Math.abs(end.artworkOffsetY) < 1e-6);
});

test('camera orbit easing uses C2 quintic curves, shortest-angle sweep, and curved radial clearance', async () => {
  const {
    easeInOutQuint,
    easeInOutSine,
    shortestAngleDelta,
    computeCameraOrbitDuration,
    evaluateCameraOrbitInto,
  } = await import('./exhibitionMath');

  // Exact endpoints and midpoint symmetry
  assert.equal(easeInOutQuint(0), 0);
  assert.equal(easeInOutQuint(0.5), 0.5);
  assert.equal(easeInOutQuint(1), 1);
  assert.ok(easeInOutQuint(0.1) < 0.01, 'Quintic ease-in should depart gently');
  assert.ok(easeInOutQuint(0.9) > 0.99, 'Quintic ease-out should settle softly');
  assert.equal(easeInOutSine(0), 0);
  assert.ok(Math.abs(easeInOutSine(0.5) - 0.5) < 1e-6);
  assert.equal(easeInOutSine(1), 1);

  // Shortest-angle wrap across +-PI
  const wrapFwd = shortestAngleDelta(Math.PI * 0.9, -Math.PI * 0.9);
  assert.ok(Math.abs(wrapFwd - Math.PI * 0.2) < 1e-6);
  const wrapBack = shortestAngleDelta(-Math.PI * 0.9, Math.PI * 0.9);
  assert.ok(Math.abs(wrapBack + Math.PI * 0.2) < 1e-6);

  // Duration scales smoothly with sweep size and stays bounded
  const shortDur = computeCameraOrbitDuration(0.1, 1.5);
  const wideDur = computeCameraOrbitDuration(Math.PI * 0.9, 11);
  assert.ok(wideDur > shortDur);
  assert.ok(shortDur >= 0.92 && wideDur <= 1.56);

  // Spherical orbit between opposing 90-deg flanks stays outside linear chord & lifts smoothly
  const start = { posX: -6, posY: 2.2, posZ: 6, targetX: 0, targetY: 1.5, targetZ: 0 };
  const out = { posX: 0, posY: 0, posZ: 0, targetX: 0, targetY: 0, targetZ: 0, done: false };

  evaluateCameraOrbitInto(start, 6, 2.2, 6, 0, 1.5, 0, 0, out);
  assert.equal(out.done, false);
  assert.ok(Math.abs(out.posX - start.posX) < 1e-6);
  assert.ok(Math.abs(out.posZ - start.posZ) < 1e-6);

  evaluateCameraOrbitInto(start, 6, 2.2, 6, 0, 1.5, 0, 0.5, out);
  const midRadius = Math.hypot(out.posX - out.targetX, out.posZ - out.targetZ);
  const linearChordMidRadius = 6; // linear lerp midpoint (0, 6) has radius 6
  assert.ok(midRadius > linearChordMidRadius + 2, `Expected spherical arc clearance, got ${midRadius}`);
  assert.ok(out.posY > 2.2, 'Expected subtle crane lift at midpoint of wide orbit');

  evaluateCameraOrbitInto(start, 6, 2.2, 6, 0, 1.5, 0, 1, out);
  assert.equal(out.done, true);
  assert.ok(Math.abs(out.posX - 6) < 1e-6);
  assert.ok(Math.abs(out.posY - 2.2) < 1e-6);
  assert.ok(Math.abs(out.posZ - 6) < 1e-6);
});

