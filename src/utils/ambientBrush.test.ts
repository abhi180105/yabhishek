import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePinOrganicWarp,
  createAmbientBrushField,
  evaluateAmbientBrushMix,
  stepAmbientBrushField,
} from './ambientBrush';

function sampleGridCoverage(tSec: number): {
  coloredFraction: number;
  maxMix: number;
  signature: number;
} {
  const field = createAmbientBrushField();
  stepAmbientBrushField(field, tSec);

  const steps = 28;
  let total = 0;
  let colored = 0;
  let maxMix = 0;
  let signature = 0;

  for (let iy = 0; iy < steps; iy++) {
    const v = (iy + 0.5) / steps;
    for (let ix = 0; ix < steps; ix++) {
      const u = (ix + 0.5) / steps;
      const { warpX, warpY, grain } = computePinOrganicWarp(u, v);
      const mix = evaluateAmbientBrushMix(field, u + warpX, v + warpY, grain, tSec);
      total++;
      if (mix > 0.12) colored++;
      if (mix > maxMix) maxMix = mix;
      signature += mix * ((ix + 1) * 0.13 + (iy + 1) * 0.29);
    }
  }

  return { coloredFraction: colored / total, maxMix, signature };
}

test('ambient brush keeps portrait predominantly monochrome at all sampled moments', () => {
  // Sample 24 moments spanning > 70 seconds of continuous motion
  let sawActiveStroke = false;
  for (let i = 0; i < 24; i++) {
    const t = i * 3.1;
    const stats = sampleGridCoverage(t);
    assert.ok(
      stats.coloredFraction < 0.48,
      `At t=${t.toFixed(1)}s, too much portrait coloured: ${(stats.coloredFraction * 100).toFixed(1)}%`
    );
    if (stats.coloredFraction > 0.03 && stats.maxMix > 0.4) {
      sawActiveStroke = true;
    }
  }
  assert.ok(sawActiveStroke, 'Expected clearly visible organic colour strokes during cycle');
});

test('ambient brush continuously moves and breathes (never freezes in full colour)', () => {
  const s0 = sampleGridCoverage(0.5);
  const s1 = sampleGridCoverage(4.2);
  const s2 = sampleGridCoverage(9.8);
  const s3 = sampleGridCoverage(17.5);
  const s4 = sampleGridCoverage(26.3);

  const sigs = [s0.signature, s1.signature, s2.signature, s3.signature, s4.signature];
  for (let i = 0; i < sigs.length - 1; i++) {
    assert.ok(
      Math.abs(sigs[i] - sigs[i + 1]) > 1.0,
      `Expected continuous movement between sample ${i} and ${i + 1}`
    );
  }
  // Ensure even deep in time (e.g. 26s, 60s, 120s) it never settles to 100% colour
  const late = sampleGridCoverage(120.4);
  assert.ok(late.coloredFraction < 0.48, 'Portrait must never stay locked in full colour');
});

test('evaluateAmbientBrushMix returns values strictly within [0, 1]', () => {
  const field = createAmbientBrushField();
  stepAmbientBrushField(field, 5.2);
  for (let iy = 0; iy <= 15; iy++) {
    for (let ix = 0; ix <= 15; ix++) {
      const u = ix / 15;
      const v = iy / 15;
      const { warpX, warpY, grain } = computePinOrganicWarp(u, v);
      const mix = evaluateAmbientBrushMix(field, u + warpX, v + warpY, grain, 5.2);
      assert.ok(Number.isFinite(mix) && mix >= 0 && mix <= 1);
    }
  }
});
