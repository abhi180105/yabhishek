import * as THREE from 'three';
import { computeBustAnatomicalDepth } from '../../../utils/exhibitionMath';
import {
  computePinOrganicWarp,
  createAmbientBrushField,
  evaluateAmbientBrushMix,
  stepAmbientBrushField,
} from '../../../utils/ambientBrush';
import {
  createCursorBrushTrail,
  evaluateCursorBrushMix,
  stepCursorBrushTrail,
} from '../../../utils/cursorBrushTrail';
import { createGlowHaloTexture, createSocialGlyphTexture } from '../textures';
import { PERSONAL, type ContactLink } from '../../../data/personal';

export interface ContactOrbitAnchor {
  id: ContactLink['id'];
  mesh: THREE.Group;
}

export interface PortraitArtworkHandle {
  group: THREE.Group;
  contactOrbitGroup: THREE.Group;
  contactAnchors: ContactOrbitAnchor[];
  setAssemble: (amount: number) => void;
  setContactMode: (isContact: boolean) => void;
  setHoveredContact: (id: ContactLink['id'] | null) => void;
  update: (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    dt?: number,
    pointerRay?: THREE.Ray | null
  ) => void;
  isDeformed: () => boolean;
  dispose: () => void;
}

const PORTRAIT_URL = PERSONAL.portraitPath;

// Pre-allocated math helpers for zero-GC per-frame updates & silhouette raycast
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3(1, 1, 1);
const _dummyMatrix = new THREE.Matrix4();
const _tmpColor = new THREE.Color();
const _localHit = new THREE.Vector3();

/**
 * 2-pass Chamfer Euclidean distance transform returning 0..1 normalized edge distance.
 * Bottom border is treated as solid so torso stays grounded smoothly down to the plinth.
 */
function computeEdgeDistanceField(mask: Uint8Array, cols: number, rows: number): Float32Array {
  const dist = new Float32Array(cols * rows);
  const INF = 1e6;
  const diag = 1.41421356;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!mask[i]) {
        dist[i] = 0;
      } else if (x === 0 || x === cols - 1 || y === 0) {
        dist[i] = 1;
      } else {
        dist[i] = INF;
      }
    }
  }

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!mask[i]) continue;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - cols] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - cols - 1] + diag);
      if (x < cols - 1 && y > 0) d = Math.min(d, dist[i - cols + 1] + diag);
      dist[i] = d;
    }
  }

  for (let y = rows - 1; y >= 0; y--) {
    for (let x = cols - 1; x >= 0; x--) {
      const i = y * cols + x;
      if (!mask[i]) continue;
      let d = dist[i];
      if (x < cols - 1) d = Math.min(d, dist[i + 1] + 1);
      if (y < rows - 1) d = Math.min(d, dist[i + cols] + 1);
      if (x < cols - 1 && y < rows - 1) d = Math.min(d, dist[i + cols + 1] + diag);
      if (x > 0 && y < rows - 1) d = Math.min(d, dist[i + cols - 1] + diag);
      dist[i] = d;
    }
  }

  const normScale = cols * 0.095;
  const smooth = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      let cnt = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= rows) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= cols) continue;
          sum += dist[ny * cols + nx];
          cnt++;
        }
      }
      smooth[y * cols + x] = Math.min(1, sum / Math.max(1, cnt) / normScale);
    }
  }
  return smooth;
}

/**
 * Applies a classical rounded museum-bust bottom shoulder crop mask (0..1)
 * so the torso tapers smoothly and gracefully directly into the circular plinth collar.
 */
function bustSilhouetteAlpha(u: number, v: number): number {
  const dx = Math.abs(u - 0.5);
  if (v >= 0.3) return 1.0;
  const t = v / 0.3;
  const curve = Math.pow(Math.max(0, t), 0.62);
  const maxHalfW = 0.24 + curve * 0.23;
  const edge = (maxHalfW - dx) / 0.036;
  return Math.max(0, Math.min(1, edge));
}

/**
 * Builds radial domed-bevel normal & roughness maps for circular pixel pin caps
 * so raking directional light catches a crisp specular crescent on every round pixel.
 */
function buildCircularPinMaps(maxAniso: number): {
  normalTex: THREE.DataTexture;
  roughTex: THREE.DataTexture;
} {
  const size = 64;
  const center = (size - 1) * 0.5;
  const normalBytes = new Uint8Array(size * size * 4);
  const roughBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = (x - center) / center;
      const dy = (y - center) / center;
      const dist = Math.min(1, Math.hypot(dx, dy));

      // Flat satin inner face transitioning smoothly to a rounded chamfer along the outer rim
      let nx = 0;
      let ny = 0;
      const rimStart = 0.68;
      if (dist > rimStart && dist > 1e-4) {
        const bevelT = (dist - rimStart) / (1 - rimStart);
        const slope = bevelT * 0.72;
        nx = (dx / dist) * slope;
        ny = (dy / dist) * slope;
      }

      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      normalBytes[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      normalBytes[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      normalBytes[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      normalBytes[idx + 3] = 255;

      // Satin pin face center, slightly rougher outer chamfer edge
      const rough = dist > rimStart ? 0.64 : 0.42;
      const rByte = Math.round(rough * 255);
      roughBytes[idx] = rByte;
      roughBytes[idx + 1] = rByte;
      roughBytes[idx + 2] = rByte;
      roughBytes[idx + 3] = 255;
    }
  }

  const normalTex = new THREE.DataTexture(normalBytes, size, size, THREE.RGBAFormat);
  normalTex.flipY = true;
  normalTex.anisotropy = maxAniso;
  normalTex.needsUpdate = true;

  const roughTex = new THREE.DataTexture(roughBytes, size, size, THREE.RGBAFormat);
  roughTex.flipY = true;
  roughTex.anisotropy = maxAniso;
  roughTex.needsUpdate = true;

  return { normalTex, roughTex };
}

/**
 * Builds a physical, shadow-casting 3D voxel/pixel sculptural bust from Abhishek Yadav's
 * real cutout PNG. Each visible cell is a chamfered 3D extruded block anchored over a
 * monolithic dark sculpted core shell with real spring physics reacting to cursor hover.
 */
export function createPortraitArtwork(isCompactDevice: boolean): PortraitArtworkHandle {
  const group = new THREE.Group();
  group.name = 'PortraitSculptedBustArtwork';

  const bustPivot = new THREE.Group();
  bustPivot.name = 'SculptedBustPivot';
  bustPivot.position.set(0, 0, -0.05);
  group.add(bustPivot);

  const contactOrbitGroup = new THREE.Group();
  contactOrbitGroup.name = 'ContactOrbitGlyphs';
  contactOrbitGroup.visible = false;
  group.add(contactOrbitGroup);

  const disposableTex: THREE.Texture[] = [];
  const disposableGeo: THREE.BufferGeometry[] = [];
  const disposableMat: THREE.Material[] = [];

  // Stepped circular exhibition plinth collar cradling the rounded lower bust cleanly
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x151515,
    roughness: 0.56,
    metalness: 0.28,
    envMapIntensity: 0.6,
  });
  const plinthRimMat = new THREE.MeshStandardMaterial({
    color: 0xa6a6a1,
    roughness: 0.3,
    metalness: 0.78,
    envMapIntensity: 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    roughness: 0.35,
    metalness: 0.2,
  });
  disposableMat.push(plinthMat, plinthRimMat, accentMat);

  const riserGeo = new THREE.CylinderGeometry(1.56, 1.66, 0.36, 56);
  const riser = new THREE.Mesh(riserGeo, plinthMat);
  riser.position.set(0, 0.74, -0.16);
  riser.receiveShadow = true;
  riser.castShadow = true;
  bustPivot.add(riser);

  const riserLipGeo = new THREE.TorusGeometry(1.56, 0.015, 10, 64);
  const riserLip = new THREE.Mesh(riserLipGeo, plinthRimMat);
  riserLip.rotation.x = Math.PI / 2;
  riserLip.position.set(0, 0.92, -0.16);
  riserLip.receiveShadow = true;
  bustPivot.add(riserLip);

  const accentArcGeo = new THREE.TorusGeometry(1.63, 0.011, 8, 64);
  const accentArc = new THREE.Mesh(accentArcGeo, accentMat);
  accentArc.rotation.x = Math.PI / 2;
  accentArc.position.set(0, 0.62, -0.16);
  bustPivot.add(accentArc);
  disposableGeo.push(riserGeo, riserLipGeo, accentArcGeo);

  // Subtle architectural halo behind the cranium (never crosses face)
  const meridianMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.14,
  });
  const orangeHaloMat = new THREE.LineBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.72,
  });
  disposableMat.push(meridianMat, orangeHaloMat);

  const backRingGeo = new THREE.TorusGeometry(1.88, 0.008, 6, 96);
  const backRingEdges = new THREE.EdgesGeometry(backRingGeo);
  const backRing = new THREE.LineSegments(backRingEdges, meridianMat);
  backRing.position.set(0, 2.72, -0.82);
  group.add(backRing);

  // Delicate tilted orange sculptural ring hovering cleanly behind the head/shoulders
  const haloRingGeo = new THREE.TorusGeometry(1.48, 0.012, 10, 96);
  const haloRing = new THREE.Mesh(haloRingGeo, accentMat);
  haloRing.position.set(0, 3.05, -0.78);
  haloRing.rotation.set(0.28, -0.22, 0.14);
  bustPivot.add(haloRing);
  disposableGeo.push(backRingGeo, backRingEdges, haloRingGeo);

  // Subtle datum crosshair behind the bust
  const datumGeo = new THREE.BufferGeometry();
  const datumPts = [
    -3.2, 2.6, -1.35, 3.2, 2.6, -1.35,
    0, 0.72, -1.35, 0, 4.45, -1.35,
  ];
  datumGeo.setAttribute('position', new THREE.Float32BufferAttribute(datumPts, 3));
  group.add(new THREE.LineSegments(datumGeo, meridianMat));
  disposableGeo.push(datumGeo);

  // Contact chapter orbiting channel glyph cards (mapped directly to personal.ts links)
  const glyphConfigs: Array<{
    id: ContactLink['id'];
    label: string;
    radius: number;
    y: number;
    angle: number;
    accent: boolean;
  }> = [
    { id: 'email', label: 'EMAIL', radius: 2.28, y: 1.92, angle: -0.9, accent: true },
    { id: 'github', label: 'GITHUB', radius: 2.32, y: 1.56, angle: 0.45, accent: false },
    { id: 'linkedin', label: 'LINKEDIN', radius: 2.15, y: 1.18, angle: 2.1, accent: false },
    { id: 'resume', label: 'RESUME', radius: 2.36, y: 1.66, angle: 3.7, accent: false },
  ];
  const orbitMeshes: {
    id: ContactLink['id'];
    mesh: THREE.Group;
    wireMat: THREE.LineBasicMaterial;
    hoverFrame: THREE.LineSegments;
    hoverFrameMat: THREE.LineBasicMaterial;
    haloPlane: THREE.Mesh;
    haloMat: THREE.MeshBasicMaterial;
    accent: boolean;
    radius: number;
    y: number;
    baseAngle: number;
    hoverScale: number;
    hoverAmount: number;
  }[] = [];

  const hoverFrameBoxGeo = new THREE.BoxGeometry(0.76, 0.76, 0.12);
  const sharedHoverFrameGeo = new THREE.EdgesGeometry(hoverFrameBoxGeo);
  hoverFrameBoxGeo.dispose();
  disposableGeo.push(sharedHoverFrameGeo);

  const sharedHaloGeo = new THREE.PlaneGeometry(1.48, 1.48);
  const sharedHaloTex = createGlowHaloTexture();
  disposableGeo.push(sharedHaloGeo);
  disposableTex.push(sharedHaloTex);

  glyphConfigs.forEach((cfg) => {
    const holder = new THREE.Group();
    holder.name = `ContactGlyph-${cfg.id}`;
    const tex = createSocialGlyphTexture(cfg.id, cfg.label, cfg.accent);
    disposableTex.push(tex);
    const cardGeo = new THREE.BoxGeometry(0.56, 0.56, 0.04);
    const frontMat = new THREE.MeshBasicMaterial({ map: tex });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: cfg.accent ? 0xe47a35 : 0x2a2a28,
      roughness: 0.5,
      metalness: 0.2,
    });
    disposableGeo.push(cardGeo);
    disposableMat.push(frontMat, edgeMat);
    const card = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, frontMat]);
    holder.add(card);

    // Subtle soft orange glow halo plane seated behind card, fades in on hover
    const haloMat = new THREE.MeshBasicMaterial({
      map: sharedHaloTex,
      transparent: true,
      opacity: cfg.accent ? 0.18 : 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposableMat.push(haloMat);
    const haloPlane = new THREE.Mesh(sharedHaloGeo, haloMat);
    haloPlane.position.z = -0.045;
    holder.add(haloPlane);

    const wireBoxGeo = new THREE.BoxGeometry(0.68, 0.68, 0.1);
    const wireGeo = new THREE.EdgesGeometry(wireBoxGeo);
    wireBoxGeo.dispose();
    const wireMat = new THREE.LineBasicMaterial({
      color: cfg.accent ? 0xe47a35 : 0xffffff,
      transparent: true,
      opacity: cfg.accent ? 0.72 : 0.34,
    });
    disposableGeo.push(wireGeo);
    disposableMat.push(wireMat);
    holder.add(new THREE.LineSegments(wireGeo, wireMat));

    const hoverFrameMat = new THREE.LineBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0,
    });
    disposableMat.push(hoverFrameMat);
    const hoverFrame = new THREE.LineSegments(sharedHoverFrameGeo, hoverFrameMat);
    holder.add(hoverFrame);

    contactOrbitGroup.add(holder);
    orbitMeshes.push({
      id: cfg.id,
      mesh: holder,
      wireMat,
      hoverFrame,
      hoverFrameMat,
      haloPlane,
      haloMat,
      accent: cfg.accent,
      radius: cfg.radius,
      y: cfg.y,
      baseAngle: cfg.angle,
      hoverScale: 1,
      hoverAmount: 0,
    });
  });
  const contactAnchors: ContactOrbitAnchor[] = orbitMeshes.map((item) => ({
    id: item.id,
    mesh: item.mesh,
  }));

  const mailWireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.75, 0.52, 0.02));
  const mailAccent = new THREE.LineSegments(mailWireGeo, orangeHaloMat);
  mailAccent.position.set(-1.75, 3.05, -0.5);
  mailAccent.rotation.set(0.1, 0.25, -0.18);
  contactOrbitGroup.add(mailAccent);
  disposableGeo.push(mailWireGeo);

  const bustMeshHolder = new THREE.Group();
  bustMeshHolder.name = 'SculptedBustMeshHolder';
  bustPivot.add(bustMeshHolder);

  // Per-pin rest geometry, colour targets & pre-baked organic brush warp/grain
  let blockCount = 0;
  let restX = new Float32Array(0);
  let restY = new Float32Array(0);
  let restZ = new Float32Array(0);
  let monoR = new Float32Array(0);
  let monoG = new Float32Array(0);
  let monoB = new Float32Array(0);
  let origR = new Float32Array(0);
  let origG = new Float32Array(0);
  let origB = new Float32Array(0);
  let warpedU = new Float32Array(0);
  let warpedV = new Float32Array(0);
  let pinGrain = new Float32Array(0);
  let wasColored = new Uint8Array(0);
  let introRandZ = new Float32Array(0);

  let voxelMesh: THREE.InstancedMesh | null = null;
  let bustCoreMesh: THREE.Mesh | null = null;
  let blockGeoRef: THREE.BufferGeometry | null = null;
  let coreGeoRef: THREE.BufferGeometry | null = null;

  let assembleAmount = 1;
  let lastAssembleRendered = -1;
  let isContactMode = false;
  let hoveredContactId: ContactLink['id'] | null = null;

  // Continuous ambient brush-stroke & interactive cursor/touch paintbrush trail state
  const ambientField = createAmbientBrushField();
  const cursorTrail = createCursorBrushTrail();
  const raycasterProxy = new THREE.Raycaster();
  let bustWorldWidth = 2.65;
  let bustWorldHeight = 3.44;
  const bustBaseY = 0.88;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ambientStartMs = 0;

  const buildBustFromImage = (img: HTMLImageElement) => {
    const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);

    // Finer circular 3D pixel pins keeping exact portrait worldHeight/worldWidth unchanged
    const cols = isCompactDevice ? 98 : 144;
    const rows = Math.round(cols / imgAspect);

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    const sctx = sampleCanvas.getContext('2d')!;
    sctx.clearRect(0, 0, cols, rows);
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(img, 0, 0, cols, rows);
    const pixels = sctx.getImageData(0, 0, cols, rows).data;

    const rawMask = new Uint8Array(cols * rows);
    const luma = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      const v = 1 - y / Math.max(1, rows - 1);
      for (let x = 0; x < cols; x++) {
        const u = x / Math.max(1, cols - 1);
        const i = y * cols + x;
        const p = i * 4;
        const r = pixels[p];
        const g = pixels[p + 1];
        const b = pixels[p + 2];
        const a = pixels[p + 3];
        const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        luma[i] = l;
        const isOpaqueBg = a > 225 && l > 0.965 && Math.abs(r - g) < 8 && Math.abs(g - b) < 8;
        const insideBustCrop = bustSilhouetteAlpha(u, v) > 0.44;
        rawMask[i] = a > 52 && !isOpaqueBg && insideBustCrop ? 1 : 0;
      }
    }

    const edgeField = computeEdgeDistanceField(rawMask, cols, rows);

    const worldHeight = isCompactDevice ? 3.12 : 3.44;
    const worldWidth = worldHeight * imgAspect;
    bustWorldHeight = worldHeight;
    bustWorldWidth = worldWidth;
    const baseY = bustBaseY; // seated squarely into the museum plinth collar
    const depthScale = isCompactDevice ? 0.96 : 1.08;

    const cellW = worldWidth / cols;
    const cellH = worldHeight / rows;
    const pinRadius = Math.min(cellW, cellH) * 0.465;
    const tileD = cellW * 3.1; // deep circular pixel pins emerging from dark core

    // Collect visible pixel blocks
    const visibleIndices: number[] = [];
    for (let i = 0; i < cols * rows; i++) {
      if (rawMask[i]) visibleIndices.push(i);
    }

    blockCount = visibleIndices.length;
    restX = new Float32Array(blockCount);
    restY = new Float32Array(blockCount);
    restZ = new Float32Array(blockCount);
    monoR = new Float32Array(blockCount);
    monoG = new Float32Array(blockCount);
    monoB = new Float32Array(blockCount);
    origR = new Float32Array(blockCount);
    origG = new Float32Array(blockCount);
    origB = new Float32Array(blockCount);
    warpedU = new Float32Array(blockCount);
    warpedV = new Float32Array(blockCount);
    pinGrain = new Float32Array(blockCount);
    wasColored = new Uint8Array(blockCount);
    introRandZ = new Float32Array(blockCount);

    // Hollow sculpted dark-graphite relief shell sitting recessed behind the pixel pins
    // (no rear protruding shell so the portrait stays cleanly hollow from the back).
    const corePos = new Float32Array(cols * rows * 3);
    for (let y = 0; y < rows; y++) {
      const v = 1 - y / Math.max(1, rows - 1);
      for (let x = 0; x < cols; x++) {
        const u = x / Math.max(1, cols - 1);
        const i = y * cols + x;
        const d = computeBustAnatomicalDepth(u, v, edgeField[i], luma[i]);

        const wx = (u - 0.5) * worldWidth;
        const wy = baseY + v * worldHeight;
        const torsoSweep = (1 - Math.min(1, v / 0.36)) * Math.pow(Math.abs(u - 0.5) * 2, 1.9) * -0.4;

        const fi = i * 3;
        corePos[fi] = wx;
        corePos[fi + 1] = wy;
        corePos[fi + 2] = d.frontZ * depthScale + torsoSweep - tileD * 0.42;
      }
    }

    const coreIndices: number[] = [];
    const insideQuad = (x: number, y: number) =>
      x >= 0 &&
      y >= 0 &&
      x < cols - 1 &&
      y < rows - 1 &&
      rawMask[y * cols + x] === 1 &&
      rawMask[y * cols + x + 1] === 1 &&
      rawMask[(y + 1) * cols + x] === 1 &&
      rawMask[(y + 1) * cols + x + 1] === 1;

    for (let y = 0; y < rows - 1; y++) {
      for (let x = 0; x < cols - 1; x++) {
        const a = y * cols + x;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (insideQuad(x, y)) {
          coreIndices.push(a, c, b, b, c, d);
        }
      }
    }

    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.BufferAttribute(corePos, 3));
    cGeo.setIndex(coreIndices);
    cGeo.computeVertexNormals();
    cGeo.computeBoundingSphere();

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x101010,
      roughness: 0.88,
      metalness: 0.14,
      envMapIntensity: 0.28,
      side: THREE.DoubleSide,
    });
    disposableMat.push(coreMat);

    coreGeoRef = cGeo;

    bustCoreMesh = new THREE.Mesh(cGeo, coreMat);
    bustCoreMesh.name = 'AbhishekSculptedCore';
    bustCoreMesh.castShadow = true;
    bustCoreMesh.receiveShadow = true;
    bustMeshHolder.add(bustCoreMesh);

    // Physical beveled InstancedMesh circular pixel pins
    const { normalTex, roughTex } = buildCircularPinMaps(8);
    disposableTex.push(normalTex, roughTex);

    const radialSegs = 8;
    const pinGeo = new THREE.CylinderGeometry(pinRadius, pinRadius, tileD, radialSegs);
    pinGeo.rotateX(Math.PI / 2); // Orient circular cap face directly toward +Z viewer
    blockGeoRef = pinGeo;

    const pinCapMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: roughTex,
      roughness: 1.0,
      metalness: 0.12,
      envMapIntensity: 0.46,
    });
    const pinBarrelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.14,
      envMapIntensity: 0.36,
    });
    disposableMat.push(pinCapMat, pinBarrelMat);

    // CylinderGeometry groups: [0] barrel side, [1] front cap, [2] back cap
    voxelMesh = new THREE.InstancedMesh(pinGeo, [pinBarrelMat, pinCapMat, pinCapMat], blockCount);
    voxelMesh.name = 'AbhishekPixelBlocks';
    voxelMesh.castShadow = true;
    voxelMesh.receiveShadow = true;
    voxelMesh.frustumCulled = false;

    for (let k = 0; k < blockCount; k++) {
      const i = visibleIndices[k];
      const y = Math.floor(i / cols);
      const x = i - y * cols;
      const u = x / Math.max(1, cols - 1);
      const v = 1 - y / Math.max(1, rows - 1);

      const d = computeBustAnatomicalDepth(u, v, edgeField[i], luma[i]);
      const p = i * 4;
      const l = luma[i];

      const wx = (u - 0.5) * worldWidth;
      const wy = baseY + v * worldHeight;
      const torsoSweep = (1 - Math.min(1, v / 0.36)) * Math.pow(Math.abs(u - 0.5) * 2, 1.9) * -0.4;
      // Subtle luminance-driven physical step height reinforces crisp directional relief shadows
      const microRelief = (l - 0.38) * 0.085;
      const surfaceZ = d.frontZ * depthScale + torsoSweep + microRelief;

      restX[k] = wx;
      restY[k] = wy;
      restZ[k] = surfaceZ - tileD * 0.42;

      const warp = computePinOrganicWarp(u, v);
      warpedU[k] = u + warp.warpX;
      warpedV[k] = v + warp.warpY;
      pinGrain[k] = warp.grain;

      // Deterministic pseudo-random scatter for initial assembly glide only
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const fracHash = hash - Math.floor(hash);
      introRandZ[k] = (fracHash - 0.3) * 0.9;

      // Pure neutral black-and-white starting curve preserving facial lighting & sharpness
      const sCurve = Math.max(0, Math.min(1, (l - 0.05) / 0.9));
      const contrast = sCurve < 0.5
        ? 2 * sCurve * sCurve
        : 1 - Math.pow(-2 * sCurve + 2, 2) / 2;
      const baseTone = Math.min(1, 0.055 + contrast * 0.78);

      const mr = baseTone;
      const mg = baseTone;
      const mb = baseTone;

      const or = pixels[p] / 255;
      const og = pixels[p + 1] / 255;
      const ob = pixels[p + 2] / 255;

      monoR[k] = mr;
      monoG[k] = mg;
      monoB[k] = mb;
      origR[k] = or;
      origG[k] = og;
      origB[k] = ob;

      // Always open in pure neutral black & white (also calm final state for reduced motion)
      _tmpColor.setRGB(mr, mg, mb, THREE.SRGBColorSpace);
      voxelMesh.setColorAt(k, _tmpColor);

      _dummyPos.set(restX[k], restY[k], restZ[k]);
      _dummyQuat.identity();
      _dummyScale.setScalar(1);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      voxelMesh.setMatrixAt(k, _dummyMatrix);
    }

    if (voxelMesh.instanceColor) voxelMesh.instanceColor.needsUpdate = true;
    voxelMesh.instanceMatrix.needsUpdate = true;
    voxelMesh.computeBoundingSphere();

    bustMeshHolder.add(voxelMesh);
    lastAssembleRendered = -1;
    ambientStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  };

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (!group.userData.disposed) {
      buildBustFromImage(img);
    }
  };
  img.onerror = () => {
    // Graceful silent fallback without broken boxes
  };
  img.src = PORTRAIT_URL;

  return {
    group,
    contactOrbitGroup,
    contactAnchors,
    setAssemble: (amount: number) => {
      assembleAmount = THREE.MathUtils.clamp(amount, 0, 1);
    },
    setContactMode: (isContact: boolean) => {
      isContactMode = isContact;
      contactOrbitGroup.visible = isContact;
      if (!isContact) hoveredContactId = null;
    },
    setHoveredContact: (id: ContactLink['id'] | null) => {
      hoveredContactId = id;
    },
    isDeformed: () => false,
    update: (
      elapsed: number,
      pointerX: number,
      pointerY: number,
      dt = 0.016,
      pointerRay: THREE.Ray | null = null
    ) => {
      void dt;
      const eased = assembleAmount * assembleAmount * (3 - 2 * assembleAmount);
      bustMeshHolder.position.y = (1 - eased) * -0.45;
      bustMeshHolder.scale.setScalar(0.94 + eased * 0.06);

      // Dignified subtle 3/4 sculptural sway
      const baseTurn = isContactMode ? 0.05 : -0.1;
      const slowSweep = Math.sin(elapsed * 0.34) * 0.08;
      const targetYaw = baseTurn + slowSweep + pointerX * 0.24;
      const targetPitch = -pointerY * 0.05;

      bustPivot.rotation.y = THREE.MathUtils.lerp(bustPivot.rotation.y, targetYaw, 0.08);
      bustPivot.rotation.x = THREE.MathUtils.lerp(bustPivot.rotation.x, targetPitch, 0.08);

      // Subtle behind-the-crown orbital halo motion
      haloRing.rotation.y = -0.22 + Math.sin(elapsed * 0.32) * 0.16;
      haloRing.rotation.x = 0.28 + Math.cos(elapsed * 0.26) * 0.08;
      backRing.rotation.z = -elapsed * 0.06;

      if (contactOrbitGroup.visible) {
        const flankPositions = [
          [-2.62, 2.08, 0.22, 0.26],
          [-2.42, 1.24, -0.08, 0.2],
          [2.62, 2.04, 0.18, -0.26],
          [2.42, 1.2, -0.08, -0.2],
        ];
        orbitMeshes.forEach((item, idx) => {
          const [bx, by, bz, baseRotY] = flankPositions[idx] || [2.5, 1.6, 0, -0.22];
          const isHovered = hoveredContactId === item.id;
          item.hoverAmount = THREE.MathUtils.lerp(item.hoverAmount, isHovered ? 1 : 0, 0.14);
          const h = item.hoverAmount;
          const targetScale = 1.0 + h * 0.2;
          item.hoverScale = THREE.MathUtils.lerp(item.hoverScale, targetScale, 0.18);
          item.mesh.scale.setScalar(item.hoverScale);
          item.mesh.position.set(
            bx + Math.sin(elapsed * 0.45 + idx * 1.4) * 0.045,
            by + Math.sin(elapsed * 0.65 + idx * 1.2) * 0.045 + h * 0.07,
            bz + Math.cos(elapsed * 0.4 + idx) * 0.06 + h * 0.28
          );
          const idleRotY = baseRotY + Math.sin(elapsed * 0.38 + idx) * 0.05;
          item.mesh.rotation.y = THREE.MathUtils.lerp(idleRotY, baseRotY * 0.16, h);
          item.mesh.rotation.x = THREE.MathUtils.lerp(0, -0.05, h);
          item.wireMat.color.setHex(isHovered || item.accent ? 0xe47a35 : 0xffffff);
          item.wireMat.opacity = Math.max(
            item.accent ? 0.72 : 0.34,
            0.34 + h * 0.66
          );
          const pulse = isHovered ? 0.035 * Math.sin(elapsed * 5.0) : 0;
          item.hoverFrame.scale.setScalar(0.98 + h * 0.16 + pulse);
          item.hoverFrameMat.opacity = h * (0.68 + (isHovered ? Math.sin(elapsed * 5.0) * 0.14 : 0));
          const baseHalo = item.accent ? 0.18 : 0.0;
          item.haloMat.opacity = baseHalo + h * (0.72 + (isHovered ? Math.sin(elapsed * 4.4) * 0.12 : 0));
          item.haloPlane.scale.setScalar(0.86 + h * 0.42 + pulse * 0.8);
        });
        mailAccent.rotation.z = -0.18 + Math.sin(elapsed * 0.72) * 0.06;
      }

      // Zero deformation: pins remain rigidly seated on the sculpted bust.
      // Progressive choreographed paint-brush colour reveal strictly inside portrait pins.
      if (voxelMesh && blockCount > 0) {
        const assembleChanged = Math.abs(eased - lastAssembleRendered) > 0.0005;
        if (assembleChanged) {
          const scatterScale = (1 - eased) * 1.1;
          _dummyQuat.identity();
          _dummyScale.setScalar(1);
          for (let k = 0; k < blockCount; k++) {
            _dummyPos.set(restX[k], restY[k], restZ[k] + introRandZ[k] * scatterScale);
            _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
            voxelMesh.setMatrixAt(k, _dummyMatrix);
          }
          voxelMesh.instanceMatrix.needsUpdate = true;
          lastAssembleRendered = eased;
        }

        if (!reducedMotion) {
          const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const tSec = Math.max(0, (nowMs - ambientStartMs) / 1000);
          // Smooth gentle fade-in from pure monochrome on initial load
          const introFade = Math.max(0, Math.min(1, (tSec - 0.35) / 1.5));

          // Raycast strictly against the sculpted bust core so background/UI never spawn paint
          let hitActive = false;
          let hitU = 0;
          let hitV = 0;
          if (pointerRay && bustCoreMesh) {
            bustMeshHolder.updateWorldMatrix(true, false);
            raycasterProxy.ray.copy(pointerRay);
            const hits = raycasterProxy.intersectObject(bustCoreMesh, false);
            if (hits.length > 0) {
              _localHit.copy(hits[0].point);
              bustMeshHolder.worldToLocal(_localHit);
              hitU = _localHit.x / Math.max(0.01, bustWorldWidth) + 0.5;
              hitV = (_localHit.y - bustBaseY) / Math.max(0.01, bustWorldHeight);
              hitActive = true;
            }
          }

          const cursorBaseRadius = isCompactDevice ? 0.115 : 0.095;
          const activeStamps = stepCursorBrushTrail(
            cursorTrail,
            hitActive,
            hitU,
            hitV,
            tSec,
            cursorBaseRadius
          );

          if (introFade > 0 || activeStamps > 0) {
            if (introFade > 0) {
              stepAmbientBrushField(ambientField, tSec);
            }
            let dirty = false;

            for (let k = 0; k < blockCount; k++) {
              const wu = warpedU[k];
              const wv = warpedV[k];
              const gr = pinGrain[k];

              const ambientMix =
                introFade > 0
                  ? evaluateAmbientBrushMix(ambientField, wu, wv, gr, tSec) * introFade
                  : 0;
              const cursorMix =
                activeStamps > 0
                  ? evaluateCursorBrushMix(cursorTrail, wu, wv, gr, tSec)
                  : 0;

              // Natural soft union blend between ambient breathing strokes & user's brush trail
              const mix =
                ambientMix > 0 && cursorMix > 0
                  ? 1 - (1 - ambientMix) * (1 - cursorMix)
                  : ambientMix + cursorMix;

              const mr = monoR[k];
              const mg = monoG[k];
              const mb = monoB[k];

              if (mix > 0.002) {
                const sheen = Math.sin(mix * Math.PI) * 0.022;
                const fr = Math.min(1, mr + (origR[k] - mr) * mix + sheen);
                const fg = Math.min(1, mg + (origG[k] - mg) * mix + sheen * 0.92);
                const fb = Math.min(1, mb + (origB[k] - mb) * mix + sheen * 0.78);
                _tmpColor.setRGB(fr, fg, fb, THREE.SRGBColorSpace);
                voxelMesh.setColorAt(k, _tmpColor);
                wasColored[k] = 1;
                dirty = true;
              } else if (wasColored[k] === 1) {
                _tmpColor.setRGB(mr, mg, mb, THREE.SRGBColorSpace);
                voxelMesh.setColorAt(k, _tmpColor);
                wasColored[k] = 0;
                dirty = true;
              }
            }

            if (dirty && voxelMesh.instanceColor) {
              voxelMesh.instanceColor.needsUpdate = true;
            }
          }
        }
      }
    },
    dispose: () => {
      group.userData.disposed = true;
      blockGeoRef?.dispose();
      coreGeoRef?.dispose();
      disposableTex.forEach((t) => t.dispose());
      disposableGeo.forEach((g) => g.dispose());
      disposableMat.forEach((m) => m.dispose());
    },
  };
}

