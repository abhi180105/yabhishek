import * as THREE from 'three';
import { createPanelTexture } from '../textures';

export interface ArtworkHandle {
  group: THREE.Group;
  update: (elapsed: number, pointerX: number, pointerY: number) => void;
  dispose: () => void;
}

/**
 * Chapter 01 — The Beginning (Light Monochrome)
 * Architectural sculpture of stacked books, minimalist campus blocks, camera prism,
 * orbital curiosity ring, and a muted orange bookmark beacon.
 */
export function createBeginningArtwork(maxAniso: number): ArtworkHandle {
  const group = new THREE.Group();
  group.name = 'BeginningArtwork';
  const baseY = 0.56;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const matteStone = new THREE.MeshStandardMaterial({
    color: 0xd6d6d1,
    roughness: 0.88,
    metalness: 0.04,
  });
  const darkSlate = new THREE.MeshStandardMaterial({
    color: 0x262624,
    roughness: 0.62,
    metalness: 0.12,
  });
  const lightPaper = new THREE.MeshStandardMaterial({
    color: 0xf4f4f1,
    roughness: 0.9,
    metalness: 0.0,
  });
  const brushedMetal = new THREE.MeshStandardMaterial({
    color: 0x777773,
    roughness: 0.32,
    metalness: 0.78,
  });
  const accentOrange = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    roughness: 0.42,
    metalness: 0.08,
  });
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x101010,
    transparent: true,
    opacity: 0.35,
  });
  mats.push(matteStone, darkSlate, lightPaper, brushedMetal, accentOrange, wireMat);

  // Stacked architectural books/monoliths forming primary silhouette
  const bookSpecs = [
    { w: 2.1, h: 0.28, d: 1.5, x: -0.2, z: -0.1, rot: 0.18, mat: darkSlate },
    { w: 1.85, h: 0.24, d: 1.35, x: -0.12, z: -0.05, rot: -0.14, mat: lightPaper },
    { w: 1.65, h: 0.26, d: 1.2, x: -0.04, z: 0.0, rot: 0.09, mat: matteStone },
  ];
  let stackY = baseY;
  bookSpecs.forEach((b) => {
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, b.mat);
    mesh.position.set(b.x, stackY + b.h / 2, b.z);
    mesh.rotation.y = b.rot;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const edges = new THREE.EdgesGeometry(geo);
    geos.push(edges);
    mesh.add(new THREE.LineSegments(edges, wireMat));
    stackY += b.h;
  });

  // Orange bookmark ribbon protruding from the top volume
  const bookmarkGeo = new THREE.BoxGeometry(0.18, 0.04, 1.48);
  geos.push(bookmarkGeo);
  const bookmark = new THREE.Mesh(bookmarkGeo, accentOrange);
  bookmark.position.set(0.28, stackY + 0.02, 0.24);
  bookmark.rotation.y = 0.09;
  group.add(bookmark);

  // Architectural stepped tower (representing Amity University / B.Tech foundation)
  const towerGroup = new THREE.Group();
  const baseBlockGeo = new THREE.BoxGeometry(0.86, 1.35, 0.86);
  geos.push(baseBlockGeo);
  const baseBlock = new THREE.Mesh(baseBlockGeo, matteStone);
  baseBlock.position.y = 0.675;
  baseBlock.castShadow = true;
  towerGroup.add(baseBlock);
  const baseEdges = new THREE.EdgesGeometry(baseBlockGeo);
  geos.push(baseEdges);
  baseBlock.add(new THREE.LineSegments(baseEdges, wireMat));

  const crownGeo = new THREE.OctahedronGeometry(0.42, 0);
  geos.push(crownGeo);
  const crown = new THREE.Mesh(crownGeo, darkSlate);
  crown.position.y = 1.95;
  towerGroup.add(crown);
  const crownWire = new THREE.EdgesGeometry(crownGeo);
  geos.push(crownWire);
  crown.add(new THREE.LineSegments(crownWire, wireMat));

  towerGroup.position.set(-0.22, stackY, -0.08);
  group.add(towerGroup);

  // Minimalist floating camera aperture / photography body prism on right
  const cameraGroup = new THREE.Group();
  const camBodyGeo = new THREE.BoxGeometry(0.62, 0.38, 0.28);
  geos.push(camBodyGeo);
  const camBody = new THREE.Mesh(camBodyGeo, darkSlate);
  cameraGroup.add(camBody);
  const lensGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.18, 20);
  geos.push(lensGeo);
  const lens = new THREE.Mesh(lensGeo, brushedMetal);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.18;
  cameraGroup.add(lens);
  const shutterGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12);
  geos.push(shutterGeo);
  const shutter = new THREE.Mesh(shutterGeo, accentOrange);
  shutter.position.set(0.2, 0.22, 0);
  cameraGroup.add(shutter);
  cameraGroup.position.set(1.25, stackY + 1.1, 0.55);
  cameraGroup.rotation.set(0.08, -0.42, -0.08);
  group.add(cameraGroup);

  // Orbital rings representing curiosity & cross-disciplinary learning
  const orbitGeo = new THREE.TorusGeometry(1.54, 0.012, 8, 96);
  geos.push(orbitGeo);
  const orbit1 = new THREE.Mesh(orbitGeo, brushedMetal);
  orbit1.position.set(0.08, baseY + 1.68, 0.05);
  orbit1.rotation.set(1.15, 0.35, 0.2);
  group.add(orbit1);

  const orbit2Geo = new THREE.TorusGeometry(1.24, 0.01, 8, 84);
  geos.push(orbit2Geo);
  const orbit2 = new THREE.Mesh(orbit2Geo, accentOrange);
  orbit2.position.set(0.08, baseY + 1.68, 0.05);
  orbit2.rotation.set(0.65, -0.55, 0.3);
  group.add(orbit2);

  // Architectural horizontal bands on tower block for museum craft
  const bandGeo = new THREE.BoxGeometry(0.9, 0.045, 0.9);
  geos.push(bandGeo);
  [0.35, 0.72, 1.08].forEach((by) => {
    const band = new THREE.Mesh(bandGeo, darkSlate);
    band.position.y = by;
    towerGroup.add(band);
  });

  // Small floating editorial note panel pulled clear of left text column
  const noteTex = createPanelTexture(
    'FOUNDATION',
    [
      'Amity University, Noida',
      'B.Tech — CSE (IoT & Sec)',
      '// curiosity -> systems',
      '>> Linux / Code / Photo',
    ],
    false,
    'CH 01',
    440,
    240,
    maxAniso
  );
  texs.push(noteTex);
  const panelGeo = new THREE.PlaneGeometry(1.48, 0.82);
  geos.push(panelGeo);
  const panelMat = new THREE.MeshBasicMaterial({ map: noteTex, side: THREE.DoubleSide, toneMapped: false });
  mats.push(panelMat);
  const panel = new THREE.Mesh(panelGeo, panelMat);
  panel.position.set(-1.92, baseY + 3.06, -1.05);
  panel.rotation.y = 0.26;
  group.add(panel);

  return {
    group,
    update: (elapsed: number, pointerX: number, pointerY: number) => {
      crown.rotation.y = elapsed * 0.28;
      crown.rotation.x = Math.sin(elapsed * 0.45) * 0.1;
      crown.position.y = 1.95 + Math.sin(elapsed * 0.72) * 0.036;
      cameraGroup.position.y = stackY + 1.1 + Math.sin(elapsed * 0.62 + 1.2) * 0.032;
      orbit1.rotation.z = elapsed * 0.09;
      orbit2.rotation.z = -elapsed * 0.12;
      panel.position.y = baseY + 3.06 + Math.sin(elapsed * 0.58 + 0.5) * 0.026;
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, pointerX * 0.1, 0.06);
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -pointerY * 0.028, 0.06);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
