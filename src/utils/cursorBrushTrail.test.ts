import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURSOR_STAMP_LIFE_SEC,
  createCursorBrushTrail,
  evaluateCursorBrushMix,
  stepCursorBrushTrail,
} from './cursorBrushTrail';
import { computePinOrganicWarp } from './ambientBrush';

test('cursor brush trail leaves temporary directional colour trail and fades smoothly to monochrome', () => {
  const trail = createCursorBrushTrail();

  // Stroke diagonally across the face
  stepCursorBrushTrail(trail, true, 0.32, 0.50, 1.0);
  stepCursorBrushTrail(trail, true, 0.45, 0.54, 1.06);
  stepCursorBrushTrail(trail, true, 0.62, 0.59, 1.12);

  assert.ok(trail.activeCount >= 3, 'Expected interpolated brush stamps along drag');

  // Inside the stroke reveals rich colour; far corners stay strictly 0 (monochrome)
  const hitMid = evaluateCursorBrushMix(trail, 0.45, 0.54, 0, 1.12);
  const hitFar = evaluateCursorBrushMix(trail, 0.12, 0.15, 0, 1.12);
  assert.ok(hitMid > 0.85, `Expected strong colour reveal on stroke, got ${hitMid}`);
  assert.equal(hitFar, 0);

  // Move pointer off portrait (mouse leave) and verify gradual contraction/fade
  stepCursorBrushTrail(trail, false, 0, 0, 1.25);
  const earlyFade = evaluateCursorBrushMix(trail, 0.45, 0.54, 0, 1.25);
  stepCursorBrushTrail(trail, false, 0, 0, 2.5);
  const midFade = evaluateCursorBrushMix(trail, 0.45, 0.54, 0, 2.5);

  assert.ok(midFade < earlyFade, 'Expected trail to fade gradually after mouse leave');
  assert.ok(midFade > 0, 'Expected trail to linger smoothly mid-fade');

  // Past full stamp life, strictly zero residual colour remains
  stepCursorBrushTrail(trail, false, 0, 0, 1.2 + CURSOR_STAMP_LIFE_SEC * 1.4);
  assert.equal(trail.activeCount, 0);
  assert.equal(evaluateCursorBrushMix(trail, 0.45, 0.54, 0, 5.0), 0);
});

test('cursor brush produces elongated irregular stroke shape (not a uniform circle)', () => {
  const trail = createCursorBrushTrail();
  // Purely horizontal brush stroke along u
  stepCursorBrushTrail(trail, true, 0.40, 0.50, 0.0);
  stepCursorBrushTrail(trail, true, 0.55, 0.50, 0.1);

  const stamp = trail.stamps[0];
  assert.ok(stamp.active);
  assert.ok(stamp.rx > stamp.ry * 1.2, 'Expected elongated brushstroke ellipse along motion');

  // Check warp/grain produces bounded irregular feathered values in [0,1]
  for (let iy = 0; iy < 10; iy++) {
    for (let ix = 0; ix < 10; ix++) {
      const u = 0.35 + (ix / 9) * 0.25;
      const v = 0.40 + (iy / 9) * 0.20;
      const { warpX, warpY, grain } = computePinOrganicWarp(u, v);
      const val = evaluateCursorBrushMix(trail, u + warpX, v + warpY, grain, 0.1);
      assert.ok(Number.isFinite(val) && val >= 0 && val <= 1);
    }
  }
});

test('cursor brush handles fast sweeps cleanly without leaving gaps', () => {
  const trail = createCursorBrushTrail();
  stepCursorBrushTrail(trail, true, 0.25, 0.48, 0.0);
  stepCursorBrushTrail(trail, true, 0.72, 0.48, 0.08);

  // Sample midpoint along the fast sweep — must be painted, not a blank gap
  const midMix = evaluateCursorBrushMix(trail, 0.485, 0.48, 0, 0.08);
  assert.ok(midMix > 0.55, `Expected continuous midpoint coverage, got ${midMix}`);
});
