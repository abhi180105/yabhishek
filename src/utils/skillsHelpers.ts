import {
  SKILL_CATEGORIES,
  type ProficiencyLevel,
  type SkillCategory,
  type SkillEntry,
} from '../data/skills';

export interface ProficiencyCounts {
  handsOn: number;
  working: number;
  exposure: number;
  total: number;
}

export function normalizeSkillCategoryIndex(
  index: number | null | undefined,
  total: number
): number {
  if (total <= 0) return 0;
  if (index === null || index === undefined || !Number.isFinite(index)) return 0;
  const rounded = Math.round(index);
  return Math.max(0, Math.min(total - 1, rounded));
}

export function computeProficiencyCounts(items: SkillEntry[]): ProficiencyCounts {
  let handsOn = 0;
  let working = 0;
  let exposure = 0;

  for (let i = 0; i < items.length; i++) {
    const lvl: ProficiencyLevel = items[i].level;
    if (lvl === 'Hands-on') handsOn++;
    else if (lvl === 'Working Knowledge') working++;
    else exposure++;
  }

  return { handsOn, working, exposure, total: items.length };
}

export function computeGlobalProficiencyCounts(
  categories: SkillCategory[] = SKILL_CATEGORIES
): ProficiencyCounts {
  const all: SkillEntry[] = [];
  for (let i = 0; i < categories.length; i++) {
    for (let j = 0; j < categories[i].items.length; j++) {
      all.push(categories[i].items[j]);
    }
  }
  return computeProficiencyCounts(all);
}

export function findSkillById(
  skillId: string | null | undefined,
  categories: SkillCategory[] = SKILL_CATEGORIES
): { categoryIndex: number; category: SkillCategory; skill: SkillEntry } | null {
  if (!skillId) return null;
  for (let i = 0; i < categories.length; i++) {
    const cat = categories[i];
    for (let j = 0; j < cat.items.length; j++) {
      if (cat.items[j].id === skillId) {
        return { categoryIndex: i, category: cat, skill: cat.items[j] };
      }
    }
  }
  return null;
}

export function countDuplicateNormalizedSkills(
  categories: SkillCategory[] = SKILL_CATEGORIES
): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (let i = 0; i < categories.length; i++) {
    for (let j = 0; j < categories[i].items.length; j++) {
      const key = categories[i].items[j].name.trim().toLowerCase();
      if (seen.has(key)) duplicates.push(categories[i].items[j].name);
      else seen.add(key);
    }
  }
  return duplicates;
}
