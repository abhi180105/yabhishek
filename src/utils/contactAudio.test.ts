import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONTACT_TONE_PROFILES,
  getContactToneProfile,
  shouldTriggerHoverSound,
} from './contactAudio.ts';

test('each contact channel has a distinct rising tactile pitch profile', () => {
  const ids = ['email', 'github', 'linkedin', 'resume'] as const;
  const hoverFreqs = ids.map((id) => CONTACT_TONE_PROFILES[id].hoverFreq);
  assert.equal(new Set(hoverFreqs).size, ids.length);
  for (let i = 1; i < hoverFreqs.length; i++) {
    assert.ok(hoverFreqs[i] > hoverFreqs[i - 1]);
  }
  ids.forEach((id) => {
    const p = getContactToneProfile(id);
    assert.ok(p.hoverFreq > 200 && p.hoverFreq < 2000);
    assert.ok(p.clickHarmonic > p.clickFreq);
  });
});

test('hover sound cooldown prevents rapid re-trigger bursts', () => {
  assert.equal(shouldTriggerHoverSound(100, 0), true);
  assert.equal(shouldTriggerHoverSound(150, 100), false);
  assert.equal(shouldTriggerHoverSound(175, 100), true);
});
