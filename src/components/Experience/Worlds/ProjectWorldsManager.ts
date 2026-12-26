import * as THREE from 'three';
import { PROJECTS } from '../../../data/projects';
import { createProjectPreviewTexture } from '../textures';
import {
  buildANPRWorld,
  buildDigitalTwinWorld,
  buildGrowthStackWorld,
  buildNetScytheWorld,
} from './worldBuildersA';
import {
  buildBRPublicSchoolWorld,
  buildGyanBoosterWorld,
  buildNivanWorld,
  buildPPFCafeWorld,
  buildSecureTransferWorld,
} from './worldBuildersB';
import type { ProjectWorldHandle } from './worldTypes';

export interface ProjectWorldsManagerHandle {
  /** Gallery vitrine group mounted on the exhibition pedestal when browsing projects. */
  galleryGroup: THREE.Group;
  /** Full-scale bespoke worlds group mounted when entering a project world. */
  worldStageGroup: THREE.Group;
  /** Portal click targets inside gallery mode (userData.enterProjectIndex = number). */
  portalTargets: THREE.Object3D[];
  /** Hotspot raycast targets for the currently entered world. */
  getActiveHotspotTargets: () => THREE.Object3D[];
  setActiveProject: (index: number) => void;
  setEnteredProject: (index: number | null) => void;
  setActiveHotspot: (index: number | null) => void;
  update: (
    elapsed: number,
    dt: number,
    entryBlend: number,
    pointerX: number,
    pointerY: number,
    reducedMotion: boolean
  ) => void;
  dispose: () => void;
}

function buildWorldById(
  id: string,
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  switch (id) {
    case 'netscythe':
      return buildNetScytheWorld(maxAniso, isCompact);
    case 'digital-twin':
      return buildDigitalTwinWorld(maxAniso, isCompact);
    case 'growthstack':
      return buildGrowthStackWorld(maxAniso, isCompact);
    case 'anpr':
      return buildANPRWorld(maxAniso, isCompact);
    case 'ppf-cafe':
      return buildPPFCafeWorld(maxAniso, isCompact);
    case 'secure-file-transfer':
      return buildSecureTransferWorld(maxAniso, isCompact);
    case 'gyanbooster':
      return buildGyanBoosterWorld(maxAniso, isCompact);
    case 'nivan':
      return buildNivanWorld(maxAniso, isCompact);
    case 'br-public-school':
      return buildBRPublicSchoolWorld(maxAniso, isCompact);
    default:
      return buildNetScytheWorld(maxAniso, isCompact);
  }
}

/**
 * Orchestrates Chapter 05 — Project Exhibition 2.0:
 * - In Gallery mode (`enteredProject === null`), renders a sleek machined portal
 *   vitrine on the exhibition pedestal displaying the selected project preview.
 * - In Entered World mode (`enteredProject !== null`), lazily builds and reveals
 *   that project's full bespoke 3D environment with smooth disposal tracking.
 */
export function createProjectWorldsManager(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldsManagerHandle {
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'ProjectsGalleryPortal';

  const worldStageGroup = new THREE.Group();
  worldStageGroup.name = 'ProjectWorldStage';
  worldStageGroup.visible = false;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const portalTargets: THREE.Object3D[] = [];

  const baseY = 0.56;
  const frameBodyMat = new THREE.MeshStandardMaterial({
    color: 0x181816,
    roughness: 0.5,
    metalness: 0.34,
  });
  const brushedMetal = new THREE.MeshStandardMaterial({
    color: 0x8a8a84,
    roughness: 0.28,
    metalness: 0.74,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    roughness: 0.36,
    metalness: 0.18,
  });
  const wireDark = new THREE.LineBasicMaterial({
    color: 0x101010,
    transparent: true,
    opacity: 0.28,
  });
  mats.push(frameBodyMat, brushedMetal, accent, wireDark);

  const boardGeo = new THREE.BoxGeometry(3.16, 1.98, 0.09);
  const trimBackGeo = new THREE.BoxGeometry(3.26, 2.08, 0.04);
  const standPostGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.74, 16);
  const standBaseGeo = new THREE.BoxGeometry(1.52, 0.065, 0.5);
  const boardEdgesGeo = new THREE.EdgesGeometry(boardGeo);
  const hitGeo = new THREE.BoxGeometry(3.2, 2.1, 0.45);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  geos.push(boardGeo, trimBackGeo, standPostGeo, standBaseGeo, boardEdgesGeo, hitGeo);
  mats.push(hitMat);

  const texLoader = new THREE.TextureLoader();
  const exhibits: THREE.Group[] = [];

  PROJECTS.forEach((proj, i) => {
    const ex = new THREE.Group();
    ex.name = `PortalExhibit-${proj.id}`;

    const standBase = new THREE.Mesh(standBaseGeo, frameBodyMat);
    standBase.position.set(0, baseY + 0.032, -0.32);
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    ex.add(standBase);

    [-0.48, 0.48].forEach((px) => {
      const post = new THREE.Mesh(standPostGeo, brushedMetal);
      post.position.set(px, baseY + 0.42, -0.34);
      post.castShadow = true;
      ex.add(post);
    });

    const fallbackTex = createProjectPreviewTexture(
      proj.index,
      proj.title,
      proj.status,
      proj.previewLines,
      maxAniso,
      proj.id
    );
    texs.push(fallbackTex);

    const frontMat = new THREE.MeshBasicMaterial({
      map: fallbackTex,
      toneMapped: false,
    });
    mats.push(frontMat);

    if (proj.screenshotPath) {
      texLoader.load(proj.screenshotPath, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = maxAniso;
        texs.push(loaded);
        frontMat.map = loaded;
        frontMat.needsUpdate = true;
      });
    }

    const trimBack = new THREE.Mesh(trimBackGeo, brushedMetal);
    trimBack.position.set(0, baseY + 1.72, -0.35);
    ex.add(trimBack);

    const board = new THREE.Mesh(boardGeo, [
      frameBodyMat,
      frameBodyMat,
      frameBodyMat,
      frameBodyMat,
      frontMat,
      frameBodyMat,
    ]);
    board.position.set(0, baseY + 1.72, -0.31);
    board.castShadow = true;
    ex.add(board);

    const frameWire = new THREE.LineSegments(boardEdgesGeo, wireDark);
    frameWire.position.copy(board.position);
    ex.add(frameWire);

    const tabGeo = new THREE.BoxGeometry(0.46, 0.045, 0.11);
    geos.push(tabGeo);
    const tab = new THREE.Mesh(tabGeo, accent);
    tab.position.set(-1.12 + (i % 4) * 0.24, baseY + 2.75, -0.31);
    ex.add(tab);

    // Subtle clickable hit volume so clicking the vitrine enters its 3D world
    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.set(0, baseY + 1.72, -0.25);
    hit.userData.enterProjectIndex = i;
    ex.add(hit);
    portalTargets.push(hit);

    exhibits.push(ex);
    galleryGroup.add(ex);
  });

  // Lazily instantiated worlds cache so initial bundle startup stays ultra-fast
  const worldCache = new Map<string, ProjectWorldHandle>();
  let activeProject = 0;
  let enteredProject: number | null = null;
  let activeHotspot: number | null = null;
  let activeWorldHandle: ProjectWorldHandle | null = null;
  const currentScales: number[] = PROJECTS.map((_, i) => (i === 0 ? 1 : 0.001));

  const ensureWorld = (index: number): ProjectWorldHandle => {
    const cfg = PROJECTS[index] || PROJECTS[0];
    let handle = worldCache.get(cfg.id);
    if (!handle) {
      handle = buildWorldById(cfg.id, maxAniso, isCompact);
      handle.group.visible = false;
      worldCache.set(cfg.id, handle);
      worldStageGroup.add(handle.group);
    }
    return handle;
  };

  return {
    galleryGroup,
    worldStageGroup,
    portalTargets,
    getActiveHotspotTargets: () =>
      enteredProject !== null && activeWorldHandle ? activeWorldHandle.hitTargets : [],
    setActiveProject: (index: number) => {
      const next = Math.max(0, Math.min(exhibits.length - 1, index));
      if (next !== activeProject) {
        activeProject = next;
        currentScales[activeProject] = 0.88;
      }
      for (let i = 0; i < exhibits.length; i++) {
        exhibits[i].visible = i === activeProject;
      }
    },
    setEnteredProject: (index: number | null) => {
      enteredProject = index;
      worldCache.forEach((h) => {
        h.group.visible = false;
      });
      if (index !== null) {
        const handle = ensureWorld(index);
        activeWorldHandle = handle;
        handle.group.visible = true;
        handle.setActiveHotspot(activeHotspot);
        worldStageGroup.visible = true;
      } else {
        activeWorldHandle = null;
      }
    },
    setActiveHotspot: (index: number | null) => {
      activeHotspot = index;
      if (activeWorldHandle) {
        activeWorldHandle.setActiveHotspot(index);
      }
    },
    update: (elapsed, dt, entryBlend, pointerX, pointerY, reducedMotion) => {
      // Gallery vitrine animation
      if (galleryGroup.visible) {
        exhibits.forEach((ex, i) => {
          const isCurrent = i === activeProject;
          ex.visible = isCurrent;
          if (!isCurrent) {
            currentScales[i] = 0.001;
            return;
          }
          currentScales[i] = THREE.MathUtils.lerp(currentScales[i], 1, 0.22);
          const s = currentScales[i];
          ex.scale.setScalar(s);
          ex.position.y = (1 - s) * -0.32;
        });
        galleryGroup.rotation.y = THREE.MathUtils.lerp(
          galleryGroup.rotation.y,
          reducedMotion || isCompact ? 0 : pointerX * 0.08,
          0.06
        );
        galleryGroup.rotation.x = THREE.MathUtils.lerp(
          galleryGroup.rotation.x,
          reducedMotion || isCompact ? 0 : -pointerY * 0.02,
          0.06
        );
      }

      // Active full-scale project world update
      if (activeWorldHandle && entryBlend > 0.01) {
        worldStageGroup.visible = true;
        activeWorldHandle.group.visible = true;
        activeWorldHandle.update(elapsed, dt, entryBlend, pointerX, pointerY, reducedMotion);
      } else {
        worldStageGroup.visible = false;
      }
    },
    dispose: () => {
      worldCache.forEach((h) => h.dispose());
      worldCache.clear();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
