import assert from 'node:assert/strict';
import test from 'node:test';
import { INTEREST_SECTIONS, PHOTOGRAPHS } from '../data/interests';
import {
  computeInterestFrameEmphasis,
  computePhotoFocusCameraPose,
  computePhotoFrameSize,
  filterPhotosByCollection,
  getPhotoGalleryLayout,
  stepLightboxIndex,
} from './interestsHelpers';

test('computePhotoFrameSize preserves exact natural aspect ratios without cropping or stretching', () => {
  for (const photo of PHOTOGRAPHS) {
    const layout = getPhotoGalleryLayout(photo.id, 0);
    const size = computePhotoFrameSize(
      photo.width,
      photo.height,
      layout.maxWidth,
      layout.maxHeight
    );
    const expectedRatio = photo.width / photo.height;
    assert.ok(size.width <= layout.maxWidth + 1e-6);
    assert.ok(size.height <= layout.maxHeight + 1e-6);
    assert.ok(
      Math.abs(size.width / size.height - expectedRatio) < 1e-4,
      `${photo.id} distorted aspect ratio`
    );
  }
});

test('filterPhotosByCollection returns exact subsets and preserves All', () => {
  assert.equal(filterPhotosByCollection(PHOTOGRAPHS, 'All').length, 4);
  assert.equal(filterPhotosByCollection(PHOTOGRAPHS, 'Transit & Night').length, 2);
  assert.equal(filterPhotosByCollection(PHOTOGRAPHS, 'Architecture').length, 1);
  assert.equal(filterPhotosByCollection(PHOTOGRAPHS, 'Still Life & Detail').length, 1);
});

test('stepLightboxIndex wraps forward and backward safely', () => {
  assert.equal(stepLightboxIndex(0, -1, 4), 3);
  assert.equal(stepLightboxIndex(3, 1, 4), 0);
  assert.equal(stepLightboxIndex(1, 1, 4), 2);
  assert.equal(stepLightboxIndex(0, 1, 0), -1);
});

test('computeInterestFrameEmphasis spotlights matches & hovers while dimming filtered neighbors', () => {
  const hovered = computeInterestFrameEmphasis(false, true, true);
  assert.equal(hovered.opacity, 1);
  assert.ok(hovered.zOffset > 0.1);
  assert.ok(hovered.scale > 1.0);

  const dimmed = computeInterestFrameEmphasis(false, false, true);
  const matched = computeInterestFrameEmphasis(true, false, true);
  assert.ok(matched.opacity > dimmed.opacity);
  assert.ok(matched.zOffset > dimmed.zOffset);
  assert.ok(matched.accentStrength > dimmed.accentStrength);
});

test('INTEREST_SECTIONS keeps photography enabled with no empty placeholder sections', () => {
  const enabled = INTEREST_SECTIONS.filter((s) => s.enabled);
  assert.equal(enabled.length, 1);
  assert.equal(enabled[0].id, 'photography');
});

test('computePhotoFocusCameraPose aligns camera head-on along frame normal for desktop and mobile', () => {
  for (const photo of PHOTOGRAPHS) {
    const layout = getPhotoGalleryLayout(photo.id, 0);
    const desktop = computePhotoFocusCameraPose({
      layout,
      photoWidth: photo.width,
      photoHeight: photo.height,
      fovDeg: 38,
      aspect: 1440 / 900,
      isCompact: false,
    });
    const mobile = computePhotoFocusCameraPose({
      layout,
      photoWidth: photo.width,
      photoHeight: photo.height,
      fovDeg: 46,
      aspect: 390 / 844,
      isCompact: true,
    });
    assert.ok(desktop.distance >= 1.55);
    assert.ok(mobile.distance >= desktop.distance * 0.9);
    const dx = desktop.position[0] - desktop.target[0];
    const dz = desktop.position[2] - desktop.target[2];
    const normalDot = (dx * Math.sin(layout.rotationY) + dz * Math.cos(layout.rotationY)) / Math.hypot(dx, dz);
    assert.ok(normalDot > 0.999, `${photo.id} focus camera should align with frame normal`);
  }

  const focused = computeInterestFrameEmphasis(true, false, false, true, true);
  const unfocused = computeInterestFrameEmphasis(true, false, false, false, true);
  assert.equal(focused.opacity, 1.0);
  assert.ok(unfocused.opacity < 0.4);
  assert.ok(focused.zOffset > unfocused.zOffset);
});
