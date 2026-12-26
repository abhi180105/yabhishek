import assert from 'node:assert/strict';
import test from 'node:test';
import { PERSONAL } from '../data/personal.ts';
import {
  computeExperienceStageBlend,
  cycleExperienceSelection,
  normalizeExperienceId,
  resolveExperienceSelection,
} from './experienceHelpers.ts';

test('PERSONAL.experiences defines two separate AIonOS internships with exact dates and zero cross-contamination', () => {
  assert.equal(PERSONAL.experiences.length, 2);
  const [cv2025, speech2026] = PERSONAL.experiences;

  assert.equal(cv2025.id, 'cv-2025');
  assert.equal(cv2025.company, 'AIonOS');
  assert.equal(cv2025.role, 'IT Intern');
  assert.equal(cv2025.duration, 'May 2025 – July 2025');
  assert.equal(cv2025.domain, 'Artificial Intelligence & Computer Vision');
  assert.equal(cv2025.responsibilities.length, 4);
  assert.equal(cv2025.technologies.length, 6);

  const cvBlob = JSON.stringify(cv2025).toLowerCase();
  for (const forbidden of ['indicconformer', 'wer', 'cer', 'rtf', 'hindi', 'bengali', 'tamil', 'asr']) {
    assert.equal(cvBlob.includes(forbidden), false, `2025 CV entry must not mention "${forbidden}"`);
  }

  assert.equal(speech2026.id, 'speech-2026');
  assert.equal(speech2026.company, 'AIonOS');
  assert.equal(speech2026.role, 'IT Intern');
  assert.equal(speech2026.duration, 'May 2026 – July 2026');
  assert.equal(speech2026.domain, 'Artificial Intelligence & Speech Recognition');
  assert.equal(speech2026.responsibilities.length, 4);
  assert.equal(speech2026.technologies.length, 7);

  const speechBlob = JSON.stringify(speech2026).toLowerCase();
  for (const forbidden of ['yolo', 'saas', 'object detection', 'bounding box']) {
    assert.equal(
      speechBlob.includes(forbidden),
      false,
      `2026 Speech AI entry must not mention "${forbidden}"`
    );
  }
});

test('normalizeExperienceId parses valid tokens and safely returns null for unknown values', () => {
  assert.equal(normalizeExperienceId('2025'), 'cv-2025');
  assert.equal(normalizeExperienceId('cv-2025'), 'cv-2025');
  assert.equal(normalizeExperienceId('01'), 'cv-2025');
  assert.equal(normalizeExperienceId('2026'), 'speech-2026');
  assert.equal(normalizeExperienceId('speech-2026'), 'speech-2026');
  assert.equal(normalizeExperienceId('02'), 'speech-2026');
  assert.equal(normalizeExperienceId('overview'), null);
  assert.equal(normalizeExperienceId(''), null);
  assert.equal(normalizeExperienceId(null), null);
});

test('resolveExperienceSelection and cycleExperienceSelection navigate cleanly without merging', () => {
  assert.equal(resolveExperienceSelection(PERSONAL.experiences, null), null);
  assert.equal(resolveExperienceSelection(PERSONAL.experiences, 'cv-2025')?.year, '2025');
  assert.equal(resolveExperienceSelection(PERSONAL.experiences, 'speech-2026')?.year, '2026');

  assert.equal(cycleExperienceSelection(null, 1), 'cv-2025');
  assert.equal(cycleExperienceSelection('cv-2025', 1), 'speech-2026');
  assert.equal(cycleExperienceSelection('speech-2026', 1), null);
  assert.equal(cycleExperienceSelection(null, -1), 'speech-2026');
});

test('computeExperienceStageBlend cleanly separates overview vs focused single-internship staging', () => {
  const overview = computeExperienceStageBlend(null);
  assert.equal(overview.dividerVisible, true);
  assert.ok(overview.cvTargetX < 0 && overview.speechTargetX > 0);
  assert.ok(overview.cvTargetScale > 0.5 && overview.speechTargetScale > 0.5);

  const cv = computeExperienceStageBlend('cv-2025');
  assert.equal(cv.dividerVisible, false);
  assert.equal(cv.cvTargetX, 0);
  assert.equal(cv.cvTargetScale, 1.0);
  assert.ok(cv.speechTargetScale < 0.05);

  const speech = computeExperienceStageBlend('speech-2026');
  assert.equal(speech.dividerVisible, false);
  assert.equal(speech.speechTargetX, 0);
  assert.equal(speech.speechTargetScale, 1.0);
  assert.ok(speech.cvTargetScale < 0.05);
});
