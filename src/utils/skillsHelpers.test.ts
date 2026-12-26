import assert from 'node:assert/strict';
import test from 'node:test';
import { SKILL_CATEGORIES } from '../data/skills';
import { PROJECTS } from '../data/projects';
import {
  computeGlobalProficiencyCounts,
  computeProficiencyCounts,
  countDuplicateNormalizedSkills,
  findSkillById,
  normalizeSkillCategoryIndex,
} from './skillsHelpers';

test('skill inventory covers all 14 requested categories with no duplicate names', () => {
  assert.equal(SKILL_CATEGORIES.length, 14);
  const dupes = countDuplicateNormalizedSkills(SKILL_CATEGORIES);
  assert.deepEqual(dupes, []);
});

test('every skill entry has valid proficiency, non-empty usage, and only verified project IDs', () => {
  const validProjectIds = new Set(PROJECTS.map((p) => p.id));
  const validLevels = new Set(['Hands-on', 'Working Knowledge', 'Exposure']);
  const seenIds = new Set<string>();

  for (const cat of SKILL_CATEGORIES) {
    assert.ok(cat.items.length > 0, `Category ${cat.id} should not be empty`);
    for (const item of cat.items) {
      assert.ok(!seenIds.has(item.id), `Duplicate skill id: ${item.id}`);
      seenIds.add(item.id);
      assert.ok(validLevels.has(item.level), `Invalid level for ${item.name}`);
      assert.ok(item.usage.trim().length > 15, `Usage too short for ${item.name}`);
      for (const pid of item.projects ?? []) {
        assert.ok(
          validProjectIds.has(pid),
          `Skill ${item.name} references unknown project ${pid}`
        );
      }
    }
  }
});

test('proficiency count helpers sum cleanly to category and global totals', () => {
  const first = computeProficiencyCounts(SKILL_CATEGORIES[0].items);
  assert.equal(first.handsOn + first.working + first.exposure, SKILL_CATEGORIES[0].items.length);

  const global = computeGlobalProficiencyCounts(SKILL_CATEGORIES);
  assert.equal(global.handsOn + global.working + global.exposure, global.total);
  assert.ok(global.total >= 110, `Expected broad inventory (>=110 skills), got ${global.total}`);
  assert.ok(global.handsOn > 0 && global.working > 0 && global.exposure > 0);
});

test('normalizeSkillCategoryIndex and findSkillById handle bounds and unknown IDs safely', () => {
  assert.equal(normalizeSkillCategoryIndex(-4, 14), 0);
  assert.equal(normalizeSkillCategoryIndex(99, 14), 13);
  assert.equal(normalizeSkillCategoryIndex(Number.NaN, 14), 0);
  assert.equal(normalizeSkillCategoryIndex(null, 14), 0);

  const match = findSkillById('indicconformer');
  assert.ok(match);
  assert.equal(match.category.id, 'speech-ai');
  assert.equal(match.skill.level, 'Hands-on');
  assert.equal(findSkillById('does-not-exist'), null);
});
