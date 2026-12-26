import * as THREE from 'three';
import { SKILL_CATEGORIES, type SkillCategory } from '../../../data/skills';
import { computeProficiencyCounts } from '../../../utils/skillsHelpers';
import { createCodeScreenTexture } from '../textures';
import type { ArtworkHandle } from './BeginningArtwork';

export interface EngineeringArtworkHandle extends ArtworkHandle {
  hitTargets: THREE.Object3D[];
  setActiveCategory: (index: number) => void;
}

const CLUSTER_COLORS: Record<SkillCategory['cluster'], number> = {
  CORE: 0xc8ccd0,
  AI: 0x8ea9c4,
  SEC_INFRA: 0x9aa09a,
  CRAFT: 0xbcb3a4,
};

function drawCategoryOverviewCanvas(
  canvas: HTMLCanvasElement,
  cat: SkillCategory
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const counts = computeProficiencyCounts(cat.items);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0e0e10';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(228,122,53,0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  // Header strip
  ctx.fillStyle = '#E47A35';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText(`CAT ${cat.index} / 14`, 22, 34);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText(`${counts.total} SKILLS`, w - 22, 34);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(22, 48);
  ctx.lineTo(w - 22, 48);
  ctx.stroke();

  // Category title
  ctx.fillStyle = '#F5F5F5';
  ctx.font = '700 28px "Space Grotesk", "Inter", sans-serif';
  const title = cat.name.length > 26 ? `${cat.name.slice(0, 25)}…` : cat.name;
  ctx.fillText(title, 22, 92);

  // Subtle horizontal proficiency ratio strip (honest counts, no percentage scores)
  const barX = 22;
  const barY = 122;
  const barW = w - 44;
  const barH = 10;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(barX, barY, barW, barH);
  const total = Math.max(1, counts.total);
  const wHands = (counts.handsOn / total) * barW;
  const wWork = (counts.working / total) * barW;
  ctx.fillStyle = '#E47A35';
  ctx.fillRect(barX, barY, wHands, barH);
  ctx.fillStyle = '#D4D4CE';
  ctx.fillRect(barX + wHands, barY, wWork, barH);
  ctx.fillStyle = '#555552';
  ctx.fillRect(barX + wHands + wWork, barY, Math.max(0, barW - wHands - wWork), barH);

  // Legend row
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#E47A35';
  ctx.fillText(`HANDS-ON ${counts.handsOn}`, 22, 162);
  ctx.fillStyle = '#D4D4CE';
  ctx.fillText(`WORKING ${counts.working}`, 168, 162);
  ctx.fillStyle = '#8B8B86';
  ctx.fillText(`EXPOSURE ${counts.exposure}`, 308, 162);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillText('>> CLICK NODE OR LIST TO EXPLORE', 22, h - 22);
}

function drawCategoryItemsCanvas(
  canvas: HTMLCanvasElement,
  cat: SkillCategory
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0e0e10';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.fillStyle = '#E47A35';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('KEY TECHNOLOGIES', 22, 34);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.textAlign = 'right';
  ctx.fillText(cat.shortLabel.toUpperCase(), w - 22, 34);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(22, 48);
  ctx.lineTo(w - 22, 48);
  ctx.stroke();

  const shown = cat.items.slice(0, 5);
  shown.forEach((item, idx) => {
    const ry = 80 + idx * 27;
    const isHands = item.level === 'Hands-on';
    const isWork = item.level === 'Working Knowledge';
    ctx.fillStyle = isHands ? '#E47A35' : isWork ? '#D4D4CE' : '#767672';
    ctx.fillRect(22, ry - 11, 6, 13);

    ctx.fillStyle = '#F2F2EE';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    const label = item.name.length > 21 ? `${item.name.slice(0, 20)}…` : item.name;
    ctx.fillText(label, 38, ry);

    ctx.textAlign = 'right';
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = isHands ? '#E47A35' : isWork ? '#A5A59F' : '#6E6E6A';
    ctx.fillText(isHands ? 'H' : isWork ? 'W' : 'E', w - 22, ry);
    ctx.textAlign = 'left';
  });

  if (cat.items.length > 5) {
    ctx.fillStyle = 'rgba(228,122,53,0.9)';
    ctx.font = '500 15px "IBM Plex Mono", monospace';
    ctx.fillText(`+ ${cat.items.length - 5} MORE IN DETAILS PANEL`, 22, h - 18);
  }
}

/**
 * Chapter 02 — Technical Capabilities Command Centre (Dark Monochrome)
 * Preserves the signature architectural workstation hero while expanding the
 * space behind and around it with 14 interactive orbital category nodes linked
 * by orthogonal signal traces and two live-updated floating terminal displays.
 */
export function createEngineeringArtwork(maxAniso: number): EngineeringArtworkHandle {
  const group = new THREE.Group();
  group.name = 'EngineeringArtwork';
  const baseY = 0.56;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x242422,
    roughness: 0.62,
    metalness: 0.28,
  });
  const matSurface = new THREE.MeshStandardMaterial({
    color: 0x161615,
    roughness: 0.92,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x90908b,
    roughness: 0.28,
    metalness: 0.78,
  });
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xd8d8d3,
    roughness: 0.52,
    metalness: 0.06,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    emissive: 0xe47a35,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.16,
  });
  const wireMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
  });
  const orangeLineMat = new THREE.LineBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.85,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  mats.push(bodyMat, matSurface, trimMat, keyMat, accentMat, wireMat, orangeLineMat, hitMat);

  // Desk tabletop slab
  const deskGeo = new THREE.BoxGeometry(2.96, 0.09, 1.48);
  geos.push(deskGeo);
  const desk = new THREE.Mesh(deskGeo, bodyMat);
  desk.position.set(0, baseY + 0.5, -0.04);
  desk.castShadow = true;
  desk.receiveShadow = true;
  group.add(desk);
  const deskEdges = new THREE.EdgesGeometry(deskGeo);
  geos.push(deskEdges);
  desk.add(new THREE.LineSegments(deskEdges, wireMat));

  // Brushed matte desk mat beneath keyboard & trackpad
  const deskMatGeo = new THREE.BoxGeometry(1.92, 0.014, 0.76);
  geos.push(deskMatGeo);
  const deskMat = new THREE.Mesh(deskMatGeo, matSurface);
  deskMat.position.set(-0.22, baseY + 0.552, 0.24);
  deskMat.receiveShadow = true;
  group.add(deskMat);

  // Four tapered brushed aluminum legs grounded cleanly on pedestal
  const legGeo = new THREE.CylinderGeometry(0.036, 0.026, 0.46, 12);
  geos.push(legGeo);
  [
    [-1.3, -0.58],
    [1.3, -0.58],
    [-1.3, 0.48],
    [1.3, 0.48],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, trimMat);
    leg.position.set(lx, baseY + 0.23, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Ultrawide-proportioned monitor chassis with separate recessed display surface
  const codeTex = createCodeScreenTexture(maxAniso);
  texs.push(codeTex);
  const screenMat = new THREE.MeshBasicMaterial({ map: codeTex, toneMapped: false });
  mats.push(screenMat);

  const bezelGeo = new THREE.BoxGeometry(2.08, 1.18, 0.065);
  geos.push(bezelGeo);
  const bezel = new THREE.Mesh(bezelGeo, bodyMat);
  bezel.position.set(-0.14, baseY + 1.5, -0.28);
  bezel.castShadow = true;
  group.add(bezel);

  const bezelTrimGeo = new THREE.BoxGeometry(2.11, 1.21, 0.032);
  geos.push(bezelTrimGeo);
  const bezelTrim = new THREE.Mesh(bezelTrimGeo, trimMat);
  bezelTrim.position.set(-0.14, baseY + 1.5, -0.3);
  group.add(bezelTrim);

  const screenGeo = new THREE.PlaneGeometry(1.96, 1.07);
  geos.push(screenGeo);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(-0.14, baseY + 1.5, -0.245);
  group.add(screen);

  // Subtle orange status bar beneath display bezel
  const chinGeo = new THREE.BoxGeometry(0.18, 0.016, 0.02);
  geos.push(chinGeo);
  const chin = new THREE.Mesh(chinGeo, accentMat);
  chin.position.set(-0.14, baseY + 0.925, -0.24);
  group.add(chin);

  // Precision aluminum stand neck + wide flat base foot
  const standNeckGeo = new THREE.BoxGeometry(0.16, 0.44, 0.06);
  geos.push(standNeckGeo);
  const standNeck = new THREE.Mesh(standNeckGeo, trimMat);
  standNeck.position.set(-0.14, baseY + 0.78, -0.38);
  standNeck.rotation.x = 0.14;
  group.add(standNeck);

  const standFootGeo = new THREE.BoxGeometry(0.68, 0.028, 0.34);
  geos.push(standFootGeo);
  const standFoot = new THREE.Mesh(standFootGeo, trimMat);
  standFoot.position.set(-0.14, baseY + 0.56, -0.26);
  standFoot.receiveShadow = true;
  group.add(standFoot);

  // Mechanical keyboard slab with anodized frame & instanced sculpted keycaps
  const kbBaseGeo = new THREE.BoxGeometry(1.22, 0.052, 0.42);
  geos.push(kbBaseGeo);
  const kbBase = new THREE.Mesh(kbBaseGeo, trimMat);
  kbBase.position.set(-0.28, baseY + 0.584, 0.3);
  kbBase.rotation.x = 0.09;
  kbBase.castShadow = true;
  group.add(kbBase);

  const keyGeo = new THREE.BoxGeometry(0.068, 0.028, 0.068);
  geos.push(keyGeo);
  const cols = 12;
  const rows = 4;
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, cols * rows);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(
        -0.28 + (c - (cols - 1) / 2) * 0.088,
        baseY + 0.625 + (rows - 1 - r) * -0.008,
        0.17 + r * 0.085
      );
      dummy.rotation.x = 0.09;
      dummy.updateMatrix();
      keys.setMatrixAt(idx++, dummy.matrix);
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  keys.computeBoundingSphere();
  group.add(keys);

  // Accent Esc & Enter keys
  const escKey = new THREE.Mesh(keyGeo, accentMat);
  escKey.position.set(-0.28 - 5.5 * 0.088, baseY + 0.632, 0.17);
  escKey.rotation.x = 0.09;
  group.add(escKey);

  const enterKey = new THREE.Mesh(keyGeo, accentMat);
  enterKey.position.set(-0.28 + 5.5 * 0.088, baseY + 0.616, 0.17 + 2 * 0.085);
  enterKey.rotation.x = 0.09;
  group.add(enterKey);

  // Slim precision trackpad beside keyboard
  const padGeo = new THREE.BoxGeometry(0.32, 0.018, 0.24);
  geos.push(padGeo);
  const trackpad = new THREE.Mesh(padGeo, bodyMat);
  trackpad.position.set(0.56, baseY + 0.57, 0.3);
  trackpad.rotation.x = 0.06;
  group.add(trackpad);

  // Compact workstation tower monolith on right edge of desk
  const towerGeo = new THREE.BoxGeometry(0.46, 0.92, 0.68);
  geos.push(towerGeo);
  const tower = new THREE.Mesh(towerGeo, bodyMat);
  tower.position.set(1.18, baseY + 1.0, -0.14);
  tower.castShadow = true;
  group.add(tower);
  const towerEdges = new THREE.EdgesGeometry(towerGeo);
  geos.push(towerEdges);
  tower.add(new THREE.LineSegments(towerEdges, wireMat));

  const towerStripGeo = new THREE.BoxGeometry(0.018, 0.52, 0.018);
  geos.push(towerStripGeo);
  const towerStrip = new THREE.Mesh(towerStripGeo, accentMat);
  towerStrip.position.set(1.18, baseY + 1.06, 0.205);
  group.add(towerStrip);

  // Elevated single-arc architectural command rail sitting cleanly above monitor top
  const nodeSpreadHalf = 1.62;
  const railCurvePts: THREE.Vector3[] = [];
  for (let s = 0; s <= 40; s++) {
    const t = s / 40;
    const x = (t * 2 - 1) * nodeSpreadHalf;
    const z = -0.46 - Math.sin(t * Math.PI) * 0.24;
    const y = baseY + 2.24 + Math.sin(t * Math.PI) * 0.04;
    railCurvePts.push(new THREE.Vector3(x, y, z));
  }
  const railCurve = new THREE.CatmullRomCurve3(railCurvePts);
  const railGeo = new THREE.TubeGeometry(railCurve, 48, 0.008, 6, false);
  geos.push(railGeo);
  const rail = new THREE.Mesh(railGeo, trimMat);
  group.add(rail);

  const nodeGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.055, 6);
  const nodeRingGeo = new THREE.TorusGeometry(0.114, 0.009, 8, 18);
  const nodeHitGeo = new THREE.SphereGeometry(0.19, 8, 8);
  geos.push(nodeGeo, nodeRingGeo, nodeHitGeo);

  const nodes: Array<{
    holder: THREE.Group;
    core: THREE.Mesh;
    coreMat: THREE.MeshStandardMaterial;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    traceMat: THREE.LineBasicMaterial;
    baseYPos: number;
    clusterColor: number;
  }> = [];

  SKILL_CATEGORIES.forEach((cat, i) => {
    const t = i / Math.max(1, SKILL_CATEGORIES.length - 1);
    const nx = (t * 2 - 1) * nodeSpreadHalf;
    const nz = -0.46 - Math.sin(t * Math.PI) * 0.24;
    const stagger = i % 2 === 0 ? -0.025 : 0.045;
    const ny = baseY + 2.24 + Math.sin(t * Math.PI) * 0.04 + stagger;

    const clusterColor = CLUSTER_COLORS[cat.cluster];
    const coreMat = new THREE.MeshStandardMaterial({
      color: clusterColor,
      emissive: 0xe47a35,
      emissiveIntensity: 0,
      roughness: 0.32,
      metalness: 0.65,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
    });
    const traceMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
    });
    mats.push(coreMat, ringMat, traceMat);

    const holder = new THREE.Group();
    holder.position.set(nx, ny, nz);
    const core = new THREE.Mesh(nodeGeo, coreMat);
    core.rotation.x = Math.PI / 2;
    holder.add(core);

    const ring = new THREE.Mesh(nodeRingGeo, ringMat);
    holder.add(ring);

    const hit = new THREE.Mesh(nodeHitGeo, hitMat);
    hit.userData.skillCategoryIndex = i;
    holder.add(hit);
    hitTargets.push(hit);

    group.add(holder);

    // Subtle orthogonal telemetry trace linking node into main workstation monitor spine
    const traceGeo = new THREE.BufferGeometry();
    const hubX = nx * 0.36;
    const hubY = baseY + 1.98;
    const hubZ = -0.32;
    const tracePts = [nx, ny, nz, nx * 0.72, baseY + 2.1, -0.42, hubX, hubY, hubZ];
    traceGeo.setAttribute('position', new THREE.Float32BufferAttribute(tracePts, 3));
    geos.push(traceGeo);
    group.add(new THREE.Line(traceGeo, traceMat));

    nodes.push({
      holder,
      core,
      coreMat,
      ring,
      ringMat,
      traceMat,
      baseYPos: ny,
      clusterColor,
    });
  });

  // Two crisp live-updated floating command terminals centered above the node rail
  const leftCanvas = document.createElement('canvas');
  leftCanvas.width = 480;
  leftCanvas.height = 230;
  const rightCanvas = document.createElement('canvas');
  rightCanvas.width = 480;
  rightCanvas.height = 230;

  const leftTex = new THREE.CanvasTexture(leftCanvas);
  leftTex.colorSpace = THREE.SRGBColorSpace;
  leftTex.anisotropy = maxAniso;
  const rightTex = new THREE.CanvasTexture(rightCanvas);
  rightTex.colorSpace = THREE.SRGBColorSpace;
  rightTex.anisotropy = maxAniso;
  texs.push(leftTex, rightTex);

  const floatGeo = new THREE.PlaneGeometry(1.26, 0.58);
  geos.push(floatGeo);
  const leftMat = new THREE.MeshBasicMaterial({ map: leftTex, side: THREE.DoubleSide, toneMapped: false });
  const rightMat = new THREE.MeshBasicMaterial({ map: rightTex, side: THREE.DoubleSide, toneMapped: false });
  mats.push(leftMat, rightMat);

  const panelBaseY = baseY + 2.74;
  const leftPanel = new THREE.Mesh(floatGeo, leftMat);
  leftPanel.position.set(-0.74, panelBaseY, -0.32);
  leftPanel.rotation.y = 0.14;
  group.add(leftPanel);

  const rightPanel = new THREE.Mesh(floatGeo, rightMat);
  rightPanel.position.set(0.74, panelBaseY, -0.32);
  rightPanel.rotation.y = -0.14;
  group.add(rightPanel);

  // Crisp orthogonal orange signal buses linking floating terminals down behind the node rail to the monitor spine
  const busGeo = new THREE.BufferGeometry();
  const busPts = [
    -0.14, panelBaseY, -0.36, -0.14, panelBaseY, -0.82,
    0.14, panelBaseY, -0.36, 0.14, panelBaseY, -0.82,
    -0.14, panelBaseY, -0.82, -0.14, baseY + 2.09, -0.82,
    0.14, panelBaseY, -0.82, 0.14, baseY + 2.09, -0.82,
  ];
  busGeo.setAttribute('position', new THREE.Float32BufferAttribute(busPts, 3));
  geos.push(busGeo);
  group.add(new THREE.LineSegments(busGeo, orangeLineMat));

  let activeCategoryIdx = -1;
  const setActiveCategory = (nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(SKILL_CATEGORIES.length - 1, nextIdx));
    if (safeIdx === activeCategoryIdx) return;
    activeCategoryIdx = safeIdx;
    const cat = SKILL_CATEGORIES[safeIdx];
    drawCategoryOverviewCanvas(leftCanvas, cat);
    drawCategoryItemsCanvas(rightCanvas, cat);
    leftTex.needsUpdate = true;
    rightTex.needsUpdate = true;

    nodes.forEach((n, i) => {
      const active = i === safeIdx;
      n.coreMat.color.setHex(active ? 0xe47a35 : n.clusterColor);
      n.coreMat.emissiveIntensity = active ? 0.85 : 0.0;
      n.ringMat.color.setHex(active ? 0xe47a35 : 0xffffff);
      n.ringMat.opacity = active ? 0.96 : 0.28;
      n.traceMat.color.setHex(active ? 0xe47a35 : 0xffffff);
      n.traceMat.opacity = active ? 0.9 : 0.14;
    });
  };
  setActiveCategory(0);

  return {
    group,
    hitTargets,
    setActiveCategory,
    update: (elapsed: number, pointerX: number, pointerY: number) => {
      leftPanel.position.y = panelBaseY + Math.sin(elapsed * 0.65) * 0.02;
      rightPanel.position.y = panelBaseY + Math.sin(elapsed * 0.65 + 1.4) * 0.02;

      nodes.forEach((n, i) => {
        const isActive = i === activeCategoryIdx;
        const targetScale = isActive ? 1.44 : 0.95;
        const nextScale = THREE.MathUtils.lerp(n.holder.scale.x, targetScale, 0.14);
        n.holder.scale.setScalar(nextScale);
        n.holder.position.y =
          n.baseYPos + (isActive ? 0.08 : 0) + Math.sin(elapsed * 0.8 + i * 0.55) * 0.016;
        n.ring.rotation.z = elapsed * (isActive ? 0.95 : 0.24) + i * 0.3;
      });

      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, pointerX * 0.09, 0.06);
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -pointerY * 0.028, 0.06);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
