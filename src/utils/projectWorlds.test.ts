import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../data/chapters';
import { PHOTO_COLLECTIONS, PHOTOGRAPHS } from '../data/photography';
import { PROJECTS } from '../data/projects';
import {
  clampWorldMode,
  computeWorldCameraPose,
  computeWorldTransitionBlend,
  cycleComponentIndex,
  cycleProjectWorld,
  easeInOutCubic,
  findComponentIndexById,
  normalizeProjectIndex,
  resolveComponentSelection,
} from './projectWorlds';

test('normalizeProjectIndex clamps out-of-range indices and rejects NaN or null', () => {
  assert.equal(normalizeProjectIndex(null, 9), null);
  assert.equal(normalizeProjectIndex(undefined, 9), null);
  assert.equal(normalizeProjectIndex(NaN, 9), null);
  assert.equal(normalizeProjectIndex(-3, 9), 0);
  assert.equal(normalizeProjectIndex(12, 9), 8);
  assert.equal(normalizeProjectIndex(4, 9), 4);
  assert.equal(normalizeProjectIndex(2, 0), null);
});

test('cycleProjectWorld wraps forward and backward across 9 worlds cleanly', () => {
  assert.equal(cycleProjectWorld(0, -1, 9), 8);
  assert.equal(cycleProjectWorld(8, 1, 9), 0);
  assert.equal(cycleProjectWorld(3, 2, 9), 5);
  assert.equal(cycleProjectWorld(0, 0, 0), 0);
});

test('clampWorldMode recognizes details/experience and respects caller fallback', () => {
  assert.equal(clampWorldMode('details'), 'details');
  assert.equal(clampWorldMode('experience'), 'experience');
  assert.equal(clampWorldMode('unknown'), 'experience');
  assert.equal(clampWorldMode(null), 'experience');
  assert.equal(clampWorldMode(null, 'details'), 'details');
  assert.equal(clampWorldMode('unknown', 'details'), 'details');
});

test('resolveComponentSelection safely falls back to overview and prevents stale state', () => {
  const netscythe = PROJECTS[0];
  const anpr = PROJECTS[3];

  const overview = resolveComponentSelection(netscythe.components, null);
  assert.equal(overview.mode, 'overview');
  assert.equal(overview.index, null);
  assert.equal(overview.component, null);

  const selected = resolveComponentSelection(netscythe.components, 1);
  assert.equal(selected.mode, 'component');
  assert.equal(selected.index, 1);
  assert.equal(selected.component?.id, 'network-monitoring');

  // Out-of-range index from another project with more components resets to overview
  const stale = resolveComponentSelection(netscythe.components, 4);
  assert.equal(stale.mode, 'overview');
  assert.equal(stale.component, null);

  // Unknown component ID on another project returns null
  assert.equal(findComponentIndexById(anpr.components, 'network-monitoring'), null);
  assert.equal(findComponentIndexById(anpr.components, 'ocr-recognition'), 3);

  assert.equal(cycleComponentIndex(null, 1, 4), 0);
  assert.equal(cycleComponentIndex(null, -1, 4), 3);
  assert.equal(cycleComponentIndex(3, 1, 4), 0);
  assert.equal(cycleComponentIndex(0, -1, 4), 3);
});

test('all 9 projects define complete overviews, unique component IDs, and synced hotspots', () => {
  assert.equal(PROJECTS.length, 9);
  const globalSceneIds = new Set<string>();

  PROJECTS.forEach((project) => {
    assert.ok(project.problem.length > 10, `${project.id} missing problem`);
    assert.ok(project.solution.length > 10, `${project.id} missing solution`);
    assert.ok(project.architecture.length > 10, `${project.id} missing architecture`);
    assert.ok(project.howItWorks.length >= 3, `${project.id} missing howItWorks steps`);
    assert.ok(project.components.length >= 4, `${project.id} should have >= 4 components`);
    assert.equal(
      project.hotspots.length,
      project.components.length,
      `${project.id} hotspots must stay synced 1:1 with components`
    );

    const localIds = new Set<string>();
    project.components.forEach((c, idx) => {
      assert.ok(!localIds.has(c.id), `duplicate component id ${c.id} in ${project.id}`);
      localIds.add(c.id);
      assert.ok(!globalSceneIds.has(c.sceneObjectId), `duplicate sceneObjectId ${c.sceneObjectId}`);
      globalSceneIds.add(c.sceneObjectId);
      assert.ok(c.purpose.length > 5);
      assert.ok(c.implementationStatus.length > 3);
      assert.ok(c.responsibilities.length >= 2);
      assert.equal(project.hotspots[idx].id, c.id);
      assert.equal(project.hotspots[idx].label, c.label);
    });
  });
});

test('computeWorldTransitionBlend progresses cleanly from exhibition to full world presence', () => {
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(1), 1);

  const start = computeWorldTransitionBlend(0);
  assert.equal(start.exhibitionOpacity, 1);
  assert.equal(start.worldPresence, 0);
  assert.equal(start.uiReveal, 0);

  const mid = computeWorldTransitionBlend(0.5);
  assert.ok(mid.worldScale > 0.85 && mid.worldScale < 1);
  assert.ok(mid.worldPresence > 0 && mid.worldPresence < 1);

  const end = computeWorldTransitionBlend(1);
  assert.equal(end.exhibitionOpacity, 0);
  assert.equal(end.worldPresence, 1);
  assert.equal(end.worldScale, 1);
  assert.equal(end.worldLiftY, 0);
  assert.equal(end.uiReveal, 1);
});

test('computeWorldCameraPose handles mobile pullback, reduced motion, and hotspot focus', () => {
  const spec = {
    position: [2, 3, 8] as [number, number, number],
    target: [0, 1.5, 0] as [number, number, number],
    orbitAmplitude: 0.25,
    orbitSpeed: 0.4,
    mobilePullbackZ: 4,
    mobileLiftY: 1,
  };

  const rmPose = computeWorldCameraPose(spec, 3.0, false, false, 1, 1, true, null);
  assert.deepEqual(rmPose.position, [2, 3, 8]);
  assert.deepEqual(rmPose.target, [0, 1.5, 0]);

  const mobPose = computeWorldCameraPose(spec, 3.0, true, true, 1, 1, false, null);
  assert.ok(mobPose.position[2] > rmPose.position[2]);
  assert.ok(mobPose.position[1] > rmPose.position[1]);

  const hotPose = computeWorldCameraPose(spec, 0, false, false, 0, 0, false, {
    cameraOffset: [0, 1.2, 3.2],
    target: [1.5, 1.0, -0.5],
  });
  assert.deepEqual(hotPose.position, [1.5, 2.2, 2.7]);
  assert.deepEqual(hotPose.target, [1.5, 1.0, -0.5]);
});

test('GyanBooster matches resume specifications and BR Public School is wired cleanly', () => {
  const gb = PROJECTS.find((p) => p.id === 'gyanbooster');
  assert.ok(gb, 'GyanBooster missing');
  assert.equal(gb.status, 'Ongoing');
  assert.ok(gb.technologies.includes('FastAPI'));
  assert.ok(gb.technologies.includes('SQLAlchemy'));
  assert.ok(gb.technologies.includes('Alembic'));
  assert.ok(!gb.technologies.includes('Node.js'));
  assert.ok(!gb.technologies.includes('Express.js'));
  assert.ok(gb.architecture.includes('219 FastAPI'));
  assert.ok(gb.architecture.includes('33 migrated PostgreSQL tables'));
  assert.equal(gb.repoHref, 'https://github.com/abhi180105/gyanbooster-app');

  const br = PROJECTS.find((p) => p.id === 'br-public-school');
  assert.ok(br, 'BR Public School missing');
  assert.equal(br.index, '09');
  assert.equal(br.demoHref, 'https://www.brpublicschool.com/');
  assert.equal(br.repoHref, 'https://github.com/abhi180105/brschool');
  assert.ok(br.technologies.includes('Microsoft Azure'));

  const gs = PROJECTS.find((p) => p.id === 'growthstack');
  assert.ok(gs);
  assert.equal(gs.demoHref, 'https://www.growthstack.co.in/');
  assert.equal(gs.repoHref, undefined, 'Unverified aprayadav repo must not be assigned');
});

test('chapters and photography archive are properly indexed and non-empty', () => {
  assert.equal(CHAPTERS.length, 8);
  assert.equal(CHAPTERS[6].id, 'interests');
  assert.equal(CHAPTERS[6].shortLabel, 'INTERESTS');
  assert.equal(CHAPTERS[7].id, 'contact');

  assert.equal(PHOTOGRAPHS.length, 4);
  const ids = new Set<string>();
  const validCollections = new Set(PHOTO_COLLECTIONS.filter((c) => c !== 'All'));
  PHOTOGRAPHS.forEach((photo) => {
    assert.ok(!ids.has(photo.id), `Duplicate photo id ${photo.id}`);
    ids.add(photo.id);
    assert.ok(validCollections.has(photo.collection));
    assert.ok(photo.width > 0 && photo.height > 0);
    assert.ok(photo.thumbSrc.startsWith('/assets/photography/'));
    assert.ok(photo.fullSrc.startsWith('/assets/photography/'));
  });
});

