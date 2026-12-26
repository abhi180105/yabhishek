import * as THREE from 'three';
import type { ExperienceId } from '../../../data/personal';
import { computeExperienceStageBlend } from '../../../utils/experienceHelpers';
import { damp } from '../../../utils/exhibitionMath';
import { createPanelTexture } from '../textures';

export interface AIArtworkHandle {
  group: THREE.Group;
  hitTargets: THREE.Object3D[];
  setActiveExperience: (id: ExperienceId | null) => void;
  updateTimed: (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    dt: number,
    instant: boolean
  ) => void;
  dispose: () => void;
}

interface SignalPulse {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
  phase: number;
}

/**
 * Generates a crisp monochrome vision-frame schematic showing perspective grid,
 * crosshair reticle, and YOLO-style detection bounding boxes (no invented scores).
 */
function createVisionFrameTexture(
  frameLabel: string,
  primaryAccent: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryAccent ? '#F7F7F4' : '#ECECE8';
  ctx.fillRect(0, 0, w, h);

  // Subtle pixel grid
  ctx.strokeStyle = 'rgba(16,16,16,0.075)';
  ctx.lineWidth = 1;
  for (let gx = 32; gx < w; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 32; gy < h; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Horizon perspective rays
  ctx.strokeStyle = 'rgba(16,16,16,0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 215);
  ctx.lineTo(w, 215);
  ctx.moveTo(w * 0.5, 215);
  ctx.lineTo(40, h);
  ctx.moveTo(w * 0.5, 215);
  ctx.lineTo(w - 40, h);
  ctx.stroke();

  // Abstract silhouette blocks detected on frame plane
  ctx.fillStyle = 'rgba(20,20,18,0.12)';
  ctx.fillRect(68, 128, 122, 148);
  ctx.fillRect(244, 96, 174, 152);
  ctx.fillRect(390, 176, 76, 110);

  // Corner-bracket detection boxes (no fabricated numeric accuracy scores)
  const drawBox = (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    color: string,
    tag: string
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    // Bold corner ticks
    const tick = 14;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bx, by + tick);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + tick, by);
    ctx.moveTo(bx + bw - tick, by);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + tick);
    ctx.moveTo(bx, by + bh - tick);
    ctx.lineTo(bx, by + bh);
    ctx.lineTo(bx + tick, by + bh);
    ctx.moveTo(bx + bw - tick, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + bw, by + bh - tick);
    ctx.stroke();

    // Small tag header
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    const tw = ctx.measureText(tag).width + 14;
    ctx.fillStyle = color;
    ctx.fillRect(bx, by - 22, tw, 22);
    ctx.fillStyle = color === '#E47A35' ? '#080808' : '#F5F5F5';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, bx + 7, by - 11);
  };

  drawBox(60, 118, 138, 166, '#E47A35', 'OBJ_A · YOLO');
  drawBox(234, 86, 194, 170, '#181816', 'OBJ_B · BOX');
  if (primaryAccent) {
    drawBox(382, 166, 92, 128, '#E47A35', 'ROI');
  }

  // Top frame header strip
  ctx.fillStyle = '#141412';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = '#E47A35';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(frameLabel, 14, 17);
  ctx.fillStyle = '#EAEAE6';
  ctx.textAlign = 'right';
  ctx.fillText('2025 · INFERENCE', w - 14, 17);

  // Outer architectural frame border
  ctx.strokeStyle = '#101010';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp circular/hex token badge texture for multilingual ASR language nodes.
 */
function createLanguageNodeTexture(
  nativeScript: string,
  latinLabel: string,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141412';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#E47A35';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  ctx.fillStyle = '#F5F5F2';
  ctx.font = '700 62px "Inter", "Noto Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nativeScript, size / 2, size / 2 - 18);

  ctx.fillStyle = '#E47A35';
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.fillText(latinLabel.toUpperCase(), size / 2, size - 54);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp small divider badge marking the separation between 2025 & 2026 terms.
 */
function createYearMarkerTexture(
  year: string,
  domainShort: string,
  isAccent: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isAccent ? '#E47A35' : '#141412';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isAccent ? '#141412' : '#E47A35';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = isAccent ? '#080808' : '#F5F5F2';
  ctx.font = '700 40px "Anton", Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(year, 20, h / 2 - 6);

  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = isAccent ? '#080808' : '#E47A35';
  ctx.textAlign = 'right';
  ctx.fillText(domainShort, w - 20, h / 2 + 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a crisp L-bracketed 3D bounding box wireframe cage for YOLO visualization.
 */
function createBracketBox(
  w: number,
  h: number,
  d: number,
  material: THREE.LineBasicMaterial
): THREE.LineSegments {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const t = Math.min(w, h) * 0.24;
  const verts: number[] = [];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (const [sx, sy] of corners) {
    const cx = sx * hw;
    const cy = sy * hh;
    for (const sz of [-1, 1]) {
      const cz = sz * hd;
      verts.push(cx, cy, cz, cx - sx * t, cy, cz);
      verts.push(cx, cy, cz, cx, cy - sy * t, cz);
      verts.push(cx, cy, cz, cx, cy, cz - sz * Math.min(hd, t * 0.7));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return new THREE.LineSegments(geo, material);
}

/**
 * Chapter 03 — Experience & Research (Light Monochrome)
 * Houses TWO distinct, separately selectable AIonOS internship environments:
 *   1. cv-2025: Computer Vision (detection frames, YOLO bounding boxes, inference pipeline)
 *   2. speech-2026: Speech AI (IndicConformer neural lattice, waveforms, HI/BN/TA language nodes, GPU rack)
 * Overview mode arranges both side-by-side across a crisp divider so recruiters immediately
 * recognize two distinct summer internships rather than one continuous stint.
 */
export function createAIArtwork(maxAniso: number): AIArtworkHandle {
  const group = new THREE.Group();
  group.name = 'ExperienceAIArtwork';
  const baseY = 0.56;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  // Shared monochrome + orange exhibition palette
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0x1c1c1a,
    roughness: 0.42,
    metalness: 0.28,
  });
  const metallicMat = new THREE.MeshStandardMaterial({
    color: 0x6e6e69,
    roughness: 0.3,
    metalness: 0.72,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xe6e6e0,
    roughness: 0.8,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    roughness: 0.32,
    metalness: 0.16,
  });
  const barMat = new THREE.MeshStandardMaterial({
    color: 0x2f2f2c,
    roughness: 0.5,
    metalness: 0.22,
  });
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x101010,
    transparent: true,
    opacity: 0.25,
  });
  const orangeLineMat = new THREE.LineBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.9,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  mats.push(nodeMat, metallicMat, paperMat, accentMat, barMat, lineMat, orangeLineMat, hitMat);

  // ---------------------------------------------------------------------------
  // CENTRAL OVERVIEW DIVIDER (visible only when viewing both internships together)
  // ---------------------------------------------------------------------------
  const dividerGroup = new THREE.Group();
  dividerGroup.name = 'ExperienceDivider';
  const pillarGeo = new THREE.BoxGeometry(0.035, 3.15, 0.035);
  const footGeo = new THREE.BoxGeometry(0.42, 0.055, 0.22);
  const markerDotGeo = new THREE.OctahedronGeometry(0.085, 0);
  geos.push(pillarGeo, footGeo, markerDotGeo);

  const divPillar = new THREE.Mesh(pillarGeo, metallicMat);
  divPillar.position.set(0, baseY + 1.58, 0);
  dividerGroup.add(divPillar);

  const divFoot = new THREE.Mesh(footGeo, nodeMat);
  divFoot.position.set(0, baseY + 0.028, 0);
  dividerGroup.add(divFoot);

  const divBeacon = new THREE.Mesh(markerDotGeo, accentMat);
  divBeacon.position.set(0, baseY + 3.24, 0);
  dividerGroup.add(divBeacon);

  group.add(dividerGroup);

  // ---------------------------------------------------------------------------
  // EXPERIENCE 01 — 2025 COMPUTER VISION INSTALLATION
  // ---------------------------------------------------------------------------
  const cvGroup = new THREE.Group();
  cvGroup.name = 'ExperienceCV2025';

  // Stepped optical base plinth
  const cvBaseGeo = new THREE.BoxGeometry(2.65, 0.14, 1.45);
  geos.push(cvBaseGeo);
  const cvBase = new THREE.Mesh(cvBaseGeo, nodeMat);
  cvBase.position.set(0, baseY + 0.07, 0);
  cvBase.receiveShadow = true;
  cvBase.castShadow = true;
  cvGroup.add(cvBase);

  // Twin vertical stanchion rails framing the stacked image planes
  const railGeo = new THREE.BoxGeometry(0.05, 2.32, 0.05);
  geos.push(railGeo);
  [-1.24, 1.24].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, metallicMat);
    rail.position.set(rx, baseY + 1.22, -0.35);
    cvGroup.add(rail);
  });

  // 3 stacked image/video frames moving through YOLO inference
  const frameGeo = new THREE.PlaneGeometry(2.12, 1.42);
  const frameBackGeo = new THREE.BoxGeometry(2.18, 1.48, 0.025);
  geos.push(frameGeo, frameBackGeo);

  const frameTex0 = createVisionFrameTexture('FRAME t+0 · DETECT', true, maxAniso);
  const frameTex1 = createVisionFrameTexture('FRAME t-1 · TRACK', false, maxAniso);
  const frameTex2 = createVisionFrameTexture('FRAME t-2 · INPUT', false, maxAniso);
  texs.push(frameTex0, frameTex1, frameTex2);

  const frameFrontMat0 = new THREE.MeshBasicMaterial({ map: frameTex0, toneMapped: false });
  const frameFrontMat1 = new THREE.MeshBasicMaterial({ map: frameTex1, toneMapped: false });
  const frameFrontMat2 = new THREE.MeshBasicMaterial({ map: frameTex2, toneMapped: false });
  mats.push(frameFrontMat0, frameFrontMat1, frameFrontMat2);

  const cvFrameMeshes: THREE.Group[] = [];
  [
    { mat: frameFrontMat2, z: -0.62, y: baseY + 1.88, x: -0.22 },
    { mat: frameFrontMat1, z: -0.34, y: baseY + 1.72, x: -0.1 },
    { mat: frameFrontMat0, z: -0.04, y: baseY + 1.56, x: 0.02 },
  ].forEach((spec, idx) => {
    const holder = new THREE.Group();
    const back = new THREE.Mesh(frameBackGeo, idx === 2 ? nodeMat : paperMat);
    holder.add(back);
    const face = new THREE.Mesh(frameGeo, spec.mat);
    face.position.z = 0.015;
    holder.add(face);
    holder.position.set(spec.x, spec.y, spec.z);
    cvGroup.add(holder);
    cvFrameMeshes.push(holder);
  });

  // 3D parallax corner-bracket bounding box cages projecting off primary frame
  const bbox1 = createBracketBox(0.62, 0.72, 0.28, orangeLineMat);
  geos.push(bbox1.geometry);
  bbox1.position.set(-0.46, baseY + 1.5, 0.14);
  cvGroup.add(bbox1);

  const bbox2 = createBracketBox(0.84, 0.76, 0.22, lineMat);
  geos.push(bbox2.geometry);
  bbox2.position.set(0.32, baseY + 1.62, 0.1);
  cvGroup.add(bbox2);

  // Horizontal scanning sweep laser bar moving smoothly across front detection frame
  const scanBarGeo = new THREE.BoxGeometry(2.14, 0.022, 0.04);
  geos.push(scanBarGeo);
  const scanBar = new THREE.Mesh(scanBarGeo, accentMat);
  scanBar.position.set(0.02, baseY + 1.56, 0.02);
  cvGroup.add(scanBar);

  // Front connected inference pipeline nodes (Input -> YOLO -> Eval -> SaaS)
  const pipeNodeGeo = new THREE.BoxGeometry(0.34, 0.18, 0.24);
  const pulseGeo = new THREE.SphereGeometry(0.045, 12, 12);
  geos.push(pipeNodeGeo, pulseGeo);
  const cvPipePositions: THREE.Vector3[] = [];
  [-0.96, -0.32, 0.32, 0.96].forEach((px, idx) => {
    const pos = new THREE.Vector3(px, baseY + 0.34, 0.42);
    cvPipePositions.push(pos);
    const node = new THREE.Mesh(pipeNodeGeo, idx === 1 || idx === 3 ? accentMat : nodeMat);
    node.position.copy(pos);
    node.castShadow = true;
    cvGroup.add(node);
  });
  const cvPipeLineVerts: number[] = [];
  const cvPulses: SignalPulse[] = [];
  for (let i = 0; i < cvPipePositions.length - 1; i++) {
    const a = cvPipePositions[i];
    const b = cvPipePositions[i + 1];
    cvPipeLineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const pulse = new THREE.Mesh(pulseGeo, accentMat);
    cvGroup.add(pulse);
    cvPulses.push({
      mesh: pulse,
      start: a,
      end: b,
      speed: 0.55,
      phase: i * 0.31,
    });
  }
  const cvPipeLineGeo = new THREE.BufferGeometry();
  cvPipeLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(cvPipeLineVerts, 3));
  geos.push(cvPipeLineGeo);
  cvGroup.add(new THREE.LineSegments(cvPipeLineGeo, orangeLineMat));

  // Crisp CV year marker + research placard floating above
  const cvYearTex = createYearMarkerTexture('2025', 'VISION', true, maxAniso);
  const cvCardTex = createPanelTexture(
    'COMPUTER VISION',
    ['YOLO Model Evaluation', 'Inference Workflows', '>> SaaS Integration'],
    false,
    'MAY–JUL 2025',
    460,
    200,
    maxAniso
  );
  texs.push(cvYearTex, cvCardTex);
  const yearBadgeGeo = new THREE.PlaneGeometry(0.96, 0.34);
  const cardGeo = new THREE.PlaneGeometry(1.56, 0.68);
  geos.push(yearBadgeGeo, cardGeo);
  const cvYearMat = new THREE.MeshBasicMaterial({ map: cvYearTex, side: THREE.DoubleSide, toneMapped: false });
  const cvCardMat = new THREE.MeshBasicMaterial({ map: cvCardTex, side: THREE.DoubleSide, toneMapped: false });
  mats.push(cvYearMat, cvCardMat);

  const cvYearBadge = new THREE.Mesh(yearBadgeGeo, cvYearMat);
  cvYearBadge.position.set(0, baseY + 0.78, 0.32);
  cvGroup.add(cvYearBadge);

  const cvPlacard = new THREE.Mesh(cardGeo, cvCardMat);
  cvPlacard.position.set(0, baseY + 2.94, -0.2);
  cvGroup.add(cvPlacard);

  // Invisible raycast click target for selecting 2025 CV directly on the stage
  const cvHitGeo = new THREE.BoxGeometry(2.65, 3.2, 1.55);
  geos.push(cvHitGeo);
  const cvHit = new THREE.Mesh(cvHitGeo, hitMat);
  cvHit.position.set(0, baseY + 1.65, 0);
  cvHit.userData.experienceId = 'cv-2025';
  cvGroup.add(cvHit);
  hitTargets.push(cvHit);

  group.add(cvGroup);

  // ---------------------------------------------------------------------------
  // EXPERIENCE 02 — 2026 SPEECH AI INSTALLATION
  // ---------------------------------------------------------------------------
  const speechGroup = new THREE.Group();
  speechGroup.name = 'ExperienceSpeech2026';

  // GPU inference compute blade rack base
  const rackBaseGeo = new THREE.BoxGeometry(2.65, 0.16, 1.45);
  const bladeGeo = new THREE.BoxGeometry(0.18, 0.24, 0.62);
  geos.push(rackBaseGeo, bladeGeo);

  const rackBase = new THREE.Mesh(rackBaseGeo, nodeMat);
  rackBase.position.set(0, baseY + 0.08, 0);
  rackBase.castShadow = true;
  rackBase.receiveShadow = true;
  speechGroup.add(rackBase);

  [-0.95, -0.62, -0.29, 0.29, 0.62, 0.95].forEach((bx, i) => {
    const blade = new THREE.Mesh(bladeGeo, i === 2 || i === 3 ? accentMat : metallicMat);
    blade.position.set(bx, baseY + 0.24, -0.32);
    blade.castShadow = true;
    speechGroup.add(blade);
  });

  // Multilingual audio waveform bars arrayed along front plinth edge
  const barCount = 24;
  const barGeo = new THREE.BoxGeometry(0.056, 1, 0.056);
  geos.push(barGeo);
  const waveBars: { mesh: THREE.Mesh; phase: number; amp: number }[] = [];
  for (let i = 0; i < barCount; i++) {
    const t = i / (barCount - 1) - 0.5;
    const envelope = Math.cos(t * Math.PI * 0.96);
    const isAccentBar = i === 10 || i === 12 || i === 15;
    const mesh = new THREE.Mesh(barGeo, isAccentBar ? accentMat : barMat);
    mesh.position.set(t * 2.38, baseY + 0.28, 0.52 - Math.cos(t * Math.PI) * 0.12);
    mesh.castShadow = true;
    speechGroup.add(mesh);
    waveBars.push({
      mesh,
      phase: i * 0.48,
      amp: 0.16 + envelope * 0.46,
    });
  }

  // Differentiated 3-layer IndicConformer neural lattice
  const layerSpecs = [
    { x: -1.16, count: 4, spreadY: 1.18, geoIdx: 0 },
    { x: 0.0, count: 5, spreadY: 1.56, geoIdx: 1 },
    { x: 1.16, count: 4, spreadY: 1.18, geoIdx: 2 },
  ];
  const inputGeo = new THREE.OctahedronGeometry(0.098, 0);
  const hiddenGeo = new THREE.IcosahedronGeometry(0.11, 1);
  const outputGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.14, 6);
  geos.push(inputGeo, hiddenGeo, outputGeo);
  const layerGeos = [inputGeo, hiddenGeo, outputGeo];

  const layerNodes: THREE.Vector3[][] = [];
  layerSpecs.forEach((layer, lIdx) => {
    const arr: THREE.Vector3[] = [];
    for (let i = 0; i < layer.count; i++) {
      const yOff = layer.count === 1 ? 0 : (i / (layer.count - 1) - 0.5) * layer.spreadY;
      const zOff = Math.sin(i * 1.45 + lIdx * 1.1) * 0.34 - 0.14;
      const pos = new THREE.Vector3(layer.x, baseY + 1.66 + yOff, zOff);
      arr.push(pos);

      const isAccent = (lIdx === 1 && (i === 1 || i === 3)) || (lIdx === 2 && i === 1);
      const node = new THREE.Mesh(
        layerGeos[layer.geoIdx],
        isAccent ? accentMat : lIdx === 1 ? nodeMat : metallicMat
      );
      node.position.copy(pos);
      if (isAccent) node.scale.setScalar(1.22);
      if (lIdx === 2) node.rotation.z = Math.PI / 2;
      node.castShadow = true;
      speechGroup.add(node);
    }
    layerNodes.push(arr);
  });

  const darkLinks: number[] = [];
  const orangeLinks: number[] = [];
  const speechPulses: SignalPulse[] = [];
  let orangeCounter = 0;
  for (let l = 0; l < layerNodes.length - 1; l++) {
    const curr = layerNodes[l];
    const next = layerNodes[l + 1];
    curr.forEach((a, ai) => {
      next.forEach((b, bi) => {
        if ((ai + bi + l) % 3 === 0) {
          orangeLinks.push(a.x, a.y, a.z, b.x, b.y, b.z);
          if (orangeCounter < 9) {
            const pulse = new THREE.Mesh(pulseGeo, accentMat);
            speechGroup.add(pulse);
            speechPulses.push({
              mesh: pulse,
              start: a,
              end: b,
              speed: 0.42 + (l === 1 ? 0.08 : 0),
              phase: (orangeCounter * 0.23 + l * 0.4) % 1,
            });
          }
          orangeCounter++;
        } else {
          darkLinks.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      });
    });
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.Float32BufferAttribute(darkLinks, 3));
  const oGeo = new THREE.BufferGeometry();
  oGeo.setAttribute('position', new THREE.Float32BufferAttribute(orangeLinks, 3));
  geos.push(dGeo, oGeo);
  speechGroup.add(new THREE.LineSegments(dGeo, lineMat));
  speechGroup.add(new THREE.LineSegments(oGeo, orangeLineMat));

  // Twin architectural spine rings framing encoder core
  const outerRingGeo = new THREE.TorusGeometry(0.92, 0.012, 10, 72);
  const innerRingGeo = new THREE.TorusGeometry(0.66, 0.01, 10, 56);
  geos.push(outerRingGeo, innerRingGeo);
  const outerRing = new THREE.Mesh(outerRingGeo, nodeMat);
  outerRing.position.set(0, baseY + 1.62, -0.32);
  outerRing.rotation.set(0.18, Math.PI / 2, 0);
  speechGroup.add(outerRing);

  const innerRing = new THREE.Mesh(innerRingGeo, metallicMat);
  innerRing.position.set(0, baseY + 1.62, -0.22);
  innerRing.rotation.set(0.28, -0.34, 0);
  speechGroup.add(innerRing);

  // Three floating language nodes (Hindi, Bengali, Tamil) tethered to encoder core
  const langConfigs = [
    { native: 'हिन्दी', label: 'Hindi', pos: [-1.18, baseY + 2.52, 0.34] as const },
    { native: 'বাংলা', label: 'Bengali', pos: [0.0, baseY + 2.74, 0.72] as const },
    { native: 'தமிழ்', label: 'Tamil', pos: [1.18, baseY + 2.52, 0.34] as const },
  ];
  const langGeo = new THREE.BoxGeometry(0.46, 0.46, 0.035);
  geos.push(langGeo);
  const langMeshes: THREE.Mesh[] = [];
  const tetherVerts: number[] = [];
  langConfigs.forEach((lc) => {
    const tex = createLanguageNodeTexture(lc.native, lc.label, maxAniso);
    texs.push(tex);
    const lMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    mats.push(lMat);
    const token = new THREE.Mesh(langGeo, [nodeMat, nodeMat, nodeMat, nodeMat, lMat, lMat]);
    token.position.set(lc.pos[0], lc.pos[1], lc.pos[2]);
    speechGroup.add(token);
    langMeshes.push(token);
    // Route tether cleanly behind the language token so it never crosses over the label text
    tetherVerts.push(lc.pos[0], lc.pos[1] - 0.14, lc.pos[2] - 0.06, 0, baseY + 1.66, -0.18);
  });
  const tetherGeo = new THREE.BufferGeometry();
  tetherGeo.setAttribute('position', new THREE.Float32BufferAttribute(tetherVerts, 3));
  geos.push(tetherGeo);
  speechGroup.add(new THREE.LineSegments(tetherGeo, orangeLineMat));

  // Crisp Speech AI year marker + IndicConformer benchmark placard
  const spYearTex = createYearMarkerTexture('2026', 'SPEECH', false, maxAniso);
  const spCardTex = createPanelTexture(
    'INDICCONFORMER',
    ['Hindi · Bengali · Tamil', 'WER · CER · RTF Eval', '>> GPU Speech Pipelines'],
    false,
    'MAY–JUL 2026',
    460,
    200,
    maxAniso
  );
  texs.push(spYearTex, spCardTex);
  const spYearMat = new THREE.MeshBasicMaterial({ map: spYearTex, side: THREE.DoubleSide, toneMapped: false });
  const spCardMat = new THREE.MeshBasicMaterial({ map: spCardTex, side: THREE.DoubleSide, toneMapped: false });
  mats.push(spYearMat, spCardMat);

  const spYearBadge = new THREE.Mesh(yearBadgeGeo, spYearMat);
  spYearBadge.position.set(0, baseY + 0.78, 0.34);
  speechGroup.add(spYearBadge);

  const spPlacard = new THREE.Mesh(cardGeo, spCardMat);
  spPlacard.position.set(0, baseY + 3.4, -0.16);
  speechGroup.add(spPlacard);

  // Invisible raycast click target for selecting 2026 Speech AI directly on the stage
  const spHitGeo = new THREE.BoxGeometry(2.65, 3.35, 1.55);
  geos.push(spHitGeo);
  const spHit = new THREE.Mesh(spHitGeo, hitMat);
  spHit.position.set(0, baseY + 1.72, 0);
  spHit.userData.experienceId = 'speech-2026';
  speechGroup.add(spHit);
  hitTargets.push(spHit);

  group.add(speechGroup);

  // Initial overview placement state
  let activeExpId: ExperienceId | null = null;
  let cvX = -1.48;
  let cvZ = 0.06;
  let cvScale = 0.62;
  let cvRotY = 0.14;
  let spX = 1.48;
  let spZ = 0.06;
  let spScale = 0.62;
  let spRotY = -0.14;
  let divScaleY = 1;

  const tmpPos = new THREE.Vector3();

  return {
    group,
    hitTargets,
    setActiveExperience: (id: ExperienceId | null) => {
      activeExpId = id;
    },
    updateTimed: (
      elapsed: number,
      pointerX: number,
      pointerY: number,
      dt: number,
      instant: boolean
    ) => {
      const target = computeExperienceStageBlend(activeExpId);
      const lambda = 4.4;
      if (instant) {
        cvX = target.cvTargetX;
        cvZ = target.cvTargetZ;
        cvScale = target.cvTargetScale;
        cvRotY = target.cvTargetRotY;
        spX = target.speechTargetX;
        spZ = target.speechTargetZ;
        spScale = target.speechTargetScale;
        spRotY = target.speechTargetRotY;
        divScaleY = target.dividerVisible ? 1 : 0.001;
      } else {
        cvX = damp(cvX, target.cvTargetX, lambda, dt);
        cvZ = damp(cvZ, target.cvTargetZ, lambda, dt);
        cvScale = damp(cvScale, target.cvTargetScale, lambda, dt);
        cvRotY = damp(cvRotY, target.cvTargetRotY, lambda, dt);
        spX = damp(spX, target.speechTargetX, lambda, dt);
        spZ = damp(spZ, target.speechTargetZ, lambda, dt);
        spScale = damp(spScale, target.speechTargetScale, lambda, dt);
        spRotY = damp(spRotY, target.speechTargetRotY, lambda, dt);
        divScaleY = damp(divScaleY, target.dividerVisible ? 1 : 0.001, 5.2, dt);
      }

      // Apply transforms & visibility cleanly so unfocused scene never bleeds into focused view
      cvGroup.visible = cvScale > 0.04;
      cvGroup.position.set(cvX, 0, cvZ);
      cvGroup.scale.setScalar(Math.max(0.001, cvScale));
      cvGroup.rotation.y = cvRotY;

      speechGroup.visible = spScale > 0.04;
      speechGroup.position.set(spX, 0, spZ);
      speechGroup.scale.setScalar(Math.max(0.001, spScale));
      speechGroup.rotation.y = spRotY;

      dividerGroup.visible = divScaleY > 0.04;
      dividerGroup.scale.set(1, Math.max(0.001, divScaleY), 1);
      divBeacon.rotation.y = elapsed * 0.9;

      // Animate 2025 Computer Vision scene
      if (cvGroup.visible) {
        const scanOffset = Math.sin(elapsed * 1.15) * 0.62;
        scanBar.position.y = baseY + 1.56 + scanOffset;
        bbox1.position.z = 0.14 + Math.sin(elapsed * 1.4) * 0.035;
        bbox2.position.z = 0.1 + Math.cos(elapsed * 1.2) * 0.03;
        cvFrameMeshes.forEach((fm, idx) => {
          fm.position.y = baseY + 1.88 - idx * 0.16 + Math.sin(elapsed * 0.65 + idx * 0.8) * 0.018;
        });
        cvPlacard.position.y = baseY + 2.94 + Math.sin(elapsed * 0.65) * 0.025;
        cvPulses.forEach((p) => {
          const t = (elapsed * p.speed + p.phase) % 1;
          tmpPos.lerpVectors(p.start, p.end, t);
          p.mesh.position.copy(tmpPos);
          p.mesh.scale.setScalar(0.65 + Math.sin(t * Math.PI) * 0.55);
        });
      }

      // Animate 2026 Speech AI scene
      if (speechGroup.visible) {
        waveBars.forEach((b) => {
          const h = Math.max(
            0.09,
            b.amp * (0.42 + 0.58 * Math.abs(Math.sin(elapsed * 1.7 + b.phase)))
          );
          b.mesh.scale.y = h;
          b.mesh.position.y = baseY + 0.14 + h / 2;
        });
        speechPulses.forEach((p) => {
          const t = (elapsed * p.speed + p.phase) % 1;
          tmpPos.lerpVectors(p.start, p.end, t);
          p.mesh.position.copy(tmpPos);
          p.mesh.scale.setScalar(0.65 + Math.sin(t * Math.PI) * 0.55);
        });
        innerRing.rotation.z = elapsed * 0.16;
        outerRing.rotation.z = -elapsed * 0.07;
        langMeshes.forEach((token, idx) => {
          token.position.y = langConfigs[idx].pos[1] + Math.sin(elapsed * 0.9 + idx * 1.5) * 0.04;
        });
        spPlacard.position.y = baseY + 3.4 + Math.sin(elapsed * 0.62 + 1.2) * 0.025;
      }

      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, pointerX * 0.08, 0.06);
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -pointerY * 0.02, 0.06);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
