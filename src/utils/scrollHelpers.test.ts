import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canScrollInDirection,
  normalizeWheelDelta,
  shouldDriveExhibitionScroll,
} from './scrollHelpers';

test('normalizeWheelDelta handles pixel, line (Firefox), and page modes safely', () => {
  assert.equal(normalizeWheelDelta(100, 0, 900), 100);
  assert.equal(normalizeWheelDelta(3, 1, 900), 108);
  assert.equal(normalizeWheelDelta(-3, 1, 900), -108);
  assert.equal(normalizeWheelDelta(1, 2, 900), 240);
  assert.equal(normalizeWheelDelta(-1, 2, 900), -240);
  assert.equal(normalizeWheelDelta(0, 0, 900), 0);
  assert.equal(normalizeWheelDelta(Number.NaN, 0, 900), 0);
});

test('canScrollInDirection allows chaining to exhibition once a panel hits top or bottom', () => {
  const scrollable = { scrollTop: 0, scrollHeight: 800, clientHeight: 400 };
  assert.equal(canScrollInDirection(scrollable, 40), true);
  assert.equal(canScrollInDirection(scrollable, -40), false);

  const mid = { scrollTop: 200, scrollHeight: 800, clientHeight: 400 };
  assert.equal(canScrollInDirection(mid, 40), true);
  assert.equal(canScrollInDirection(mid, -40), true);

  const bottom = { scrollTop: 400, scrollHeight: 800, clientHeight: 400 };
  assert.equal(canScrollInDirection(bottom, 40), false);
  assert.equal(canScrollInDirection(bottom, -40), true);

  const nonScrollable = { scrollTop: 0, scrollHeight: 380, clientHeight: 400 };
  assert.equal(canScrollInDirection(nonScrollable, 40), false);
  assert.equal(canScrollInDirection(nonScrollable, -40), false);
});

test('shouldDriveExhibitionScroll yields only to zoom, lightbox, project worlds, or scrollable panels', () => {
  assert.equal(
    shouldDriveExhibitionScroll({
      ctrlOrMeta: false,
      lightboxOpen: false,
      inProjectWorld: false,
      nestedPanelCanScroll: false,
    }),
    true
  );
  assert.equal(
    shouldDriveExhibitionScroll({
      ctrlOrMeta: true,
      lightboxOpen: false,
      inProjectWorld: false,
      nestedPanelCanScroll: false,
    }),
    false
  );
  assert.equal(
    shouldDriveExhibitionScroll({
      ctrlOrMeta: false,
      lightboxOpen: true,
      inProjectWorld: false,
      nestedPanelCanScroll: false,
    }),
    false
  );
  assert.equal(
    shouldDriveExhibitionScroll({
      ctrlOrMeta: false,
      lightboxOpen: false,
      inProjectWorld: true,
      nestedPanelCanScroll: false,
    }),
    false
  );
  assert.equal(
    shouldDriveExhibitionScroll({
      ctrlOrMeta: false,
      lightboxOpen: false,
      inProjectWorld: false,
      nestedPanelCanScroll: true,
    }),
    false
  );
});
