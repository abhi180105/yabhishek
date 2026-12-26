import * as THREE from 'three';
import { PHOTOGRAPHS, type PhotoEntry } from '../../../data/interests';
import { damp } from '../../../utils/exhibitionMath';
import {
  computeInterestFrameEmphasis,
  computePhotoFrameSize,
  getPhotoGalleryLayout,
} from '../../../utils/interestsHelpers';
import type { ArtworkHandle } from './BeginningArtwork';

export interface InterestsArtworkHandle extends ArtworkHandle {
  hitTargets: THREE.Object3D[];
  setHoveredPhotoId: (photoId: string | null) => void;
  setFocusedPhotoId: (photoId: string | null) => void;
  updateTimed: (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    dt: number,
    snap?: boolean
  ) => void;
}

interface PhotoInstallation {
  photo: PhotoEntry;
  root: THREE.Group;
  framePivot: THREE.Group;
  baseZ: number;
  photoMat: THREE.MeshBasicMaterial;
  frameMat: THREE.MeshStandardMaterial;
  matBoardMat: THREE.MeshStandardMaterial;
  plaqueMat: THREE.MeshBasicMaterial;
  accentBarMat: THREE.MeshBasicMaterial;
  spotGlowMat: THREE.MeshBasicMaterial;
  rodMat: THREE.MeshStandardMaterial;
  lampBulbMat: THREE.MeshBasicMaterial;
  currentOpacity: number;
  currentZ: number;
  currentScale: number;
  currentAccent: number;
  fullLoadStarted: boolean;
}

function createPhotoPlaqueTexture(index: string, maxAniso: number): THREE.CanvasTexture {
  const width = 512;
  const height = 88;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(12,12,11,0.94)';
  ctx.fillRect(2, 2, width - 4, height - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Accent index marker
  ctx.fillStyle = '#E47A35';
  ctx.fillRect(20, 22, 5, 44);

  ctx.fillStyle = '#E47A35';
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(index, 42, 44);

  ctx.fillStyle = '#F5F5F2';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText('PHOTOGRAPHY', 96, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createWarmWashTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.14, 10, w * 0.5, h * 0.34, h * 0.62);
  grad.addColorStop(0, 'rgba(245, 212, 174, 0.30)');
  grad.addColorStop(0.32, 'rgba(228, 122, 53, 0.14)');
  grad.addColorStop(0.7, 'rgba(228, 122, 53, 0.03)');
  grad.addColorStop(1, 'rgba(228, 122, 53, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const _frameBaseColor = new THREE.Color(0x1b1b19);
const _frameHoverColor = new THREE.Color(0x2a2926);
const _rodBaseColor = new THREE.Color(0x4a4a46);
const _dimSlate = new THREE.Color(0x101010);
const _lampWarm = new THREE.Color(0xffe1be);
const _lampAccent = new THREE.Color(0xe47a35);

/**
 * Chapter 06 — INTERESTS (3D Minimalist Architectural Exhibition & Creative Studio)
 * Houses physical museum-grade framed photographic installations displaying the real
 * optimized WebP photographs at exact natural aspect ratios inside a curved dark
 * concrete pavilion with grounded tension rods, gallery track lighting, and subtle
 * warm orange accents. Structured around INTEREST_SECTIONS so future interests can
 * extend the gallery without rebuilding the core architecture.
 */
export function createInterestsArtwork(
  maxAniso: number,
  isCompact = false
): InterestsArtworkHandle {
  const group = new THREE.Group();
  group.name = 'InterestsGalleryArtwork';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];
  const installations: PhotoInstallation[] = [];

  const texLoader = new THREE.TextureLoader();
  let disposed = false;

  // Shared materials for dark minimalist architectural studio
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x151514,
    roughness: 0.88,
    metalness: 0.08,
  });
  const concreteRibMat = new THREE.MeshStandardMaterial({
    color: 0x1d1d1b,
    roughness: 0.78,
    metalness: 0.14,
  });
  const brushedTrimMat = new THREE.MeshStandardMaterial({
    color: 0x52524d,
    roughness: 0.36,
    metalness: 0.72,
  });
  const datumLineMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.12,
  });
  const orangeLineMat = new THREE.LineBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.32,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  mats.push(
    concreteMat,
    concreteRibMat,
    brushedTrimMat,
    datumLineMat,
    orangeLineMat,
    hitMat
  );

  // =========================================================================
  // BACKGROUND — Curved Architectural Concrete Gallery Pavilion
  // =========================================================================
  const wallSegments = isCompact ? 7 : 11;
  const wallRadius = 4.95;
  const wallHeight = 3.85;
  const panelGeo = new THREE.BoxGeometry(1.18, wallHeight, 0.18);
  const pilasterGeo = new THREE.BoxGeometry(0.11, wallHeight + 0.14, 0.28);
  geos.push(panelGeo, pilasterGeo);

  const wallArcStart = Math.PI * 1.14;
  const wallArcEnd = Math.PI * 1.86;
  for (let i = 0; i < wallSegments; i++) {
    const t = i / (wallSegments - 1);
    const angle = wallArcStart + t * (wallArcEnd - wallArcStart);
    const wx = Math.cos(angle) * wallRadius;
    const wz = Math.sin(angle) * wallRadius * 0.56 + 0.55;

    const panel = new THREE.Mesh(panelGeo, concreteMat);
    panel.position.set(wx, wallHeight / 2, wz);
    panel.rotation.y = -angle - Math.PI / 2;
    panel.receiveShadow = true;
    group.add(panel);

    if (i % 2 === 0) {
      const rib = new THREE.Mesh(pilasterGeo, concreteRibMat);
      rib.position.set(wx * 0.992, wallHeight / 2 + 0.04, wz + 0.06);
      rib.rotation.y = -angle - Math.PI / 2;
      group.add(rib);
    }
  }

  // Suspended upper gallery track lighting arc connecting all photo bays cleanly
  const railPts: THREE.Vector3[] = [];
  const railCount = 24;
  for (let i = 0; i <= railCount; i++) {
    const t = i / railCount;
    const angle = Math.PI * 1.12 + t * (Math.PI * 0.76);
    railPts.push(
      new THREE.Vector3(Math.cos(angle) * 3.85, 3.38, Math.sin(angle) * 1.95 + 0.18)
    );
  }
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railGeo = new THREE.TubeGeometry(railCurve, isCompact ? 28 : 48, 0.028, 8, false);
  const corniceGeo = new THREE.TubeGeometry(railCurve, isCompact ? 28 : 48, 0.01, 6, false);
  geos.push(railGeo, corniceGeo);

  const railMesh = new THREE.Mesh(railGeo, brushedTrimMat);
  group.add(railMesh);
  const corniceLight = new THREE.Mesh(
    corniceGeo,
    new THREE.MeshBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.45 })
  );
  mats.push(corniceLight.material as THREE.Material);
  corniceLight.position.y = -0.045;
  group.add(corniceLight);

  // Subtle concentric architectural floor datum arcs grounding the exhibition
  const floorArcPts: number[] = [];
  const floorSegs = isCompact ? 32 : 64;
  [2.35, 3.55, 4.55].forEach((r) => {
    for (let i = 0; i < floorSegs; i++) {
      const a0 = Math.PI * 1.05 + (i / floorSegs) * Math.PI * 0.9;
      const a1 = Math.PI * 1.05 + ((i + 1) / floorSegs) * Math.PI * 0.9;
      floorArcPts.push(
        Math.cos(a0) * r,
        0.018,
        Math.sin(a0) * r * 0.68 + 0.25,
        Math.cos(a1) * r,
        0.018,
        Math.sin(a1) * r * 0.68 + 0.25
      );
    }
  });
  const floorArcGeo = new THREE.BufferGeometry();
  floorArcGeo.setAttribute('position', new THREE.Float32BufferAttribute(floorArcPts, 3));
  geos.push(floorArcGeo);
  group.add(new THREE.LineSegments(floorArcGeo, datumLineMat));

  // Shared light wash texture behind each suspended photographic bay
  const washTex = createWarmWashTexture();
  texs.push(washTex);

  // Shared small structural geometries
  const plinthGeo = new THREE.BoxGeometry(0.76, 0.075, 0.32);
  const spotHoodGeo = new THREE.CylinderGeometry(0.055, 0.092, 0.18, 16);
  const lampBulbGeo = new THREE.CircleGeometry(0.068, 16);
  const rodGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 8);
  geos.push(plinthGeo, spotHoodGeo, lampBulbGeo, rodGeo);

  // =========================================================================
  // MIDGROUND — 4 Physical Museum-Grade Photographic Installations
  // =========================================================================
  PHOTOGRAPHS.forEach((photo, idx) => {
    const layout = getPhotoGalleryLayout(photo.id, idx);
    const frameSize = computePhotoFrameSize(
      photo.width,
      photo.height,
      layout.maxWidth,
      layout.maxHeight
    );

    const root = new THREE.Group();
    root.name = `InterestPhoto-${photo.id}`;
    root.position.set(layout.position[0], 0, layout.position[2]);
    root.rotation.y = layout.rotationY;

    // Grounded weighted concrete floor plinth directly under the frame
    const plinth = new THREE.Mesh(plinthGeo, concreteRibMat);
    plinth.position.set(0, 0.0375, 0);
    plinth.scale.x = Math.max(1, (frameSize.width + 0.24) / 0.76);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    root.add(plinth);

    // Subtle radial datum ray from center toward plinth
    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0.02, 0.35, layout.position[0] * 0.92, 0.02, layout.position[2] * 0.92],
        3
      )
    );
    geos.push(rayGeo);
    group.add(new THREE.LineSegments(rayGeo, idx % 2 === 0 ? datumLineMat : orangeLineMat));

    // Twin vertical anodized suspension rods from floor plinth up to track rail (y = 3.38)
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0x4a4a46,
      roughness: 0.38,
      metalness: 0.74,
    });
    mats.push(rodMat);
    const rodOffsetX = frameSize.width * 0.36;
    const rodTopY = 3.38;
    const rodH = rodTopY - 0.06;
    [-rodOffsetX, rodOffsetX].forEach((rx) => {
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.scale.y = rodH;
      rod.position.set(rx, 0.06 + rodH / 2, -0.02);
      root.add(rod);
    });

    // Overhead angled gallery spotlight hood aimed down at the photograph
    const hood = new THREE.Mesh(spotHoodGeo, concreteRibMat);
    hood.position.set(0, layout.position[1] + frameSize.height / 2 + 0.42, 0.38);
    hood.rotation.x = 0.58;
    root.add(hood);

    const lampBulbMat = new THREE.MeshBasicMaterial({
      color: _lampWarm.clone(),
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });
    mats.push(lampBulbMat);
    const bulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
    bulb.position.set(0, -0.092, 0);
    bulb.rotation.x = Math.PI / 2;
    hood.add(bulb);

    // Subtle warm gallery light wash on plane slightly behind the frame
    const spotGlowMat = new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mats.push(spotGlowMat);
    const washGeo = new THREE.PlaneGeometry(frameSize.width + 1.05, frameSize.height + 1.35);
    geos.push(washGeo);
    const wash = new THREE.Mesh(washGeo, spotGlowMat);
    wash.position.set(0, layout.position[1] + 0.06, -0.14);
    root.add(wash);

    // Frame Pivot (smooth hover forward shift + gentle scale + filter emphasis)
    const framePivot = new THREE.Group();
    framePivot.position.set(0, layout.position[1], 0);
    root.add(framePivot);

    const outerW = frameSize.width + 0.16;
    const outerH = frameSize.height + 0.16;
    const matW = frameSize.width + 0.07;
    const matH = frameSize.height + 0.07;

    const frameMat = new THREE.MeshStandardMaterial({
      color: _frameBaseColor.clone(),
      roughness: 0.46,
      metalness: 0.42,
      transparent: true,
      opacity: 1,
    });
    const matBoardMat = new THREE.MeshStandardMaterial({
      color: 0x0f0f0e,
      roughness: 0.88,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    mats.push(frameMat, matBoardMat);

    // Solid museum frame housing
    const outerGeo = new THREE.BoxGeometry(outerW, outerH, 0.1);
    const innerMatGeo = new THREE.PlaneGeometry(matW, matH);
    const photoGeo = new THREE.PlaneGeometry(frameSize.width, frameSize.height);
    const edgeGeo = new THREE.EdgesGeometry(outerGeo);
    geos.push(outerGeo, innerMatGeo, photoGeo, edgeGeo);

    const outerBox = new THREE.Mesh(outerGeo, frameMat);
    outerBox.castShadow = true;
    outerBox.receiveShadow = true;
    framePivot.add(outerBox);

    const frameWire = new THREE.LineSegments(edgeGeo, datumLineMat);
    framePivot.add(frameWire);

    const matBoard = new THREE.Mesh(innerMatGeo, matBoardMat);
    matBoard.position.z = 0.052;
    framePivot.add(matBoard);

    // Real photograph surface preserving exact natural aspect ratio (toneMapped: false for faithful color)
    const photoMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      toneMapped: false,
    });
    mats.push(photoMat);
    const photoPlane = new THREE.Mesh(photoGeo, photoMat);
    photoPlane.position.z = 0.057;
    framePivot.add(photoPlane);

    texLoader.load(photo.thumbSrc, (loaded) => {
      if (disposed) {
        loaded.dispose();
        return;
      }
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = maxAniso;
      loaded.minFilter = THREE.LinearMipmapLinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      texs.push(loaded);
      photoMat.map = loaded;
      photoMat.needsUpdate = true;
    });

    // Razor-thin portfolio orange accent datum strip along lower frame edge
    const accentBarGeo = new THREE.BoxGeometry(outerW * 0.96, 0.018, 0.02);
    geos.push(accentBarGeo);
    const accentBarMat = new THREE.MeshBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.48,
      toneMapped: false,
    });
    mats.push(accentBarMat);
    const accentBar = new THREE.Mesh(accentBarGeo, accentBarMat);
    accentBar.position.set(0, -outerH / 2 - 0.028, 0.048);
    framePivot.add(accentBar);

    // Crisp engraved architectural plaque suspended below each frame
    const plaqueTex = createPhotoPlaqueTexture(photo.index, maxAniso);
    texs.push(plaqueTex);
    const plaqueMat = new THREE.MeshBasicMaterial({
      map: plaqueTex,
      transparent: true,
      opacity: 0.94,
      toneMapped: false,
    });
    mats.push(plaqueMat);
    const plaqueGeo = new THREE.PlaneGeometry(Math.min(1.42, outerW + 0.04), 0.24);
    geos.push(plaqueGeo);
    const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaque.position.set(0, -outerH / 2 - 0.18, 0.04);
    framePivot.add(plaque);

    // Generous invisible raycast collider covering frame + plaque
    const hitGeo = new THREE.BoxGeometry(outerW + 0.14, outerH + 0.48, 0.26);
    geos.push(hitGeo);
    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.set(0, -0.08, 0.04);
    hit.userData.photoId = photo.id;
    framePivot.add(hit);
    hitTargets.push(hit);

    installations.push({
      photo,
      root,
      framePivot,
      baseZ: 0,
      photoMat,
      frameMat,
      matBoardMat,
      plaqueMat,
      accentBarMat,
      spotGlowMat,
      rodMat,
      lampBulbMat,
      currentOpacity: 0.96,
      currentZ: 0,
      currentScale: 1,
      currentAccent: 0.48,
      fullLoadStarted: false,
    });

    group.add(root);
  });

  let hoveredPhotoId: string | null = null;
  let focusedPhotoId: string | null = null;

  const ensureFullTexture = (inst: PhotoInstallation) => {
    if (inst.fullLoadStarted || inst.photo.fullSrc === inst.photo.thumbSrc) return;
    inst.fullLoadStarted = true;
    texLoader.load(inst.photo.fullSrc, (loaded) => {
      if (disposed) {
        loaded.dispose();
        return;
      }
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = maxAniso;
      loaded.minFilter = THREE.LinearMipmapLinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      texs.push(loaded);
      inst.photoMat.map = loaded;
      inst.photoMat.needsUpdate = true;
    });
  };

  const updateTimed = (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    dt: number,
    snap = false
  ) => {
    const hasAnyFocused = focusedPhotoId !== null;

    installations.forEach((inst, i) => {
      const isFocused = focusedPhotoId === inst.photo.id;
      if (isFocused) ensureFullTexture(inst);
      const isHovered = hoveredPhotoId === inst.photo.id;
      const target = computeInterestFrameEmphasis(true, isHovered, false, isFocused, hasAnyFocused);

      if (snap) {
        inst.currentOpacity = target.opacity;
        inst.currentZ = target.zOffset;
        inst.currentScale = target.scale;
        inst.currentAccent = target.accentStrength;
      } else {
        inst.currentOpacity = damp(inst.currentOpacity, target.opacity, 8.2, dt);
        inst.currentZ = damp(inst.currentZ, target.zOffset, 8.5, dt);
        inst.currentScale = damp(inst.currentScale, target.scale, 8.8, dt);
        inst.currentAccent = damp(inst.currentAccent, target.accentStrength, 8.4, dt);
      }

      const gentleBreath =
        snap || hasAnyFocused ? 0 : Math.sin(elapsed * 0.5 + i * 1.3) * 0.012;
      inst.framePivot.position.z = inst.baseZ + inst.currentZ;
      inst.framePivot.position.y = getPhotoGalleryLayout(inst.photo.id, i).position[1] + gentleBreath;
      inst.framePivot.scale.setScalar(inst.currentScale);

      inst.photoMat.opacity = inst.currentOpacity;
      inst.plaqueMat.opacity = Math.max(0.16, inst.currentOpacity);
      inst.frameMat.color
        .copy(_dimSlate)
        .lerp(
          isHovered || isFocused ? _frameHoverColor : _frameBaseColor,
          Math.max(0.35, inst.currentOpacity)
        );
      inst.rodMat.color.copy(_dimSlate).lerp(_rodBaseColor, 0.35 + 0.65 * inst.currentOpacity);
      inst.accentBarMat.opacity = inst.currentAccent;
      inst.spotGlowMat.opacity = 0.12 + inst.currentAccent * 0.72;
      inst.lampBulbMat.color
        .copy(_lampWarm)
        .lerp(_lampAccent, isHovered ? 0.55 : isFocused ? 0.2 : inst.currentAccent * 0.25);
      inst.lampBulbMat.opacity = 0.2 + inst.currentAccent * 0.8;
    });

    // Subtle contemplative hall parallax (locked straight-on when zoomed into a frame)
    const targetRotY = isCompact || hasAnyFocused ? 0 : pointerX * 0.026;
    const targetRotX = isCompact || hasAnyFocused ? 0 : -pointerY * 0.008;
    group.rotation.y = snap ? targetRotY : damp(group.rotation.y, targetRotY, 4.2, dt);
    group.rotation.x = snap ? targetRotX : damp(group.rotation.x, targetRotX, 4.2, dt);
  };

  return {
    group,
    hitTargets,
    setHoveredPhotoId: (photoId: string | null) => {
      hoveredPhotoId = photoId;
    },
    setFocusedPhotoId: (photoId: string | null) => {
      focusedPhotoId = photoId;
    },
    update: (elapsed: number, pointerX: number, pointerY: number) => {
      updateTimed(elapsed, pointerX, pointerY, 0.016);
    },
    updateTimed,
    dispose: () => {
      disposed = true;
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
