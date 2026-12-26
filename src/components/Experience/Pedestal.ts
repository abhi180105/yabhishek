import * as THREE from 'three';
import { stepSpring } from '../../utils/exhibitionMath';
import { createContactShadowTexture, createPedestalSurfaceTexture } from './textures';
import { disposeGlyphCache, getGlyphAdvance, getGlyphGeometry } from './glyphShapes';

interface PhysicalLetter {
  slot: THREE.Group;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  baseX: number;
  baseZ: number;
  baseAngle: number;
  baseScale: THREE.Vector3;
  y: number;
  vy: number;
  zOffset: number;
  vz: number;
  rx: number;
  vrx: number;
  ry: number;
  vry: number;
  rz: number;
  vrz: number;
  delay: number;
  lastNudgeAt: number;
}

export interface PedestalHandle {
  group: THREE.Group;
  titlePivot: THREE.Group;
  letterMeshes: THREE.Object3D[];
  setTitle: (
    text: string,
    isDark: boolean,
    swingDirection?: 1 | -1 | 0,
    heightScale?: number
  ) => void;
  nudgeLetter: (mesh: THREE.Object3D, strength?: number, pointerDirX?: number) => void;
  triggerSwing: (direction: 1 | -1) => void;
  updatePhysics: (dt: number, elapsed: number, instant?: boolean, allowIdleHop?: boolean) => void;
  setTheme: (isDark: boolean) => void;
  updateThemeBlend: (darkFactor: number) => void;
  setTargetRotationY: (angle: number) => void;
  dispose: () => void;
}

const PEDESTAL_RADIUS = 3.25;
const PEDESTAL_HEIGHT = 0.44;
const DECK_TOP_Y = 0.1 + PEDESTAL_HEIGHT;

/**
 * Builds the central circular exhibition pedestal with concentric beveled layers,
 * contact grounding shadow, and genuine individual extruded 3D letter blocks
 * driven by spring physics and carousel swing rotation.
 */
export function createPedestal(maxAniso: number): PedestalHandle {
  const group = new THREE.Group();
  group.name = 'ExhibitionPedestal';

  // Contact shadow disc grounded flush on floor
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(PEDESTAL_RADIUS * 2.55, PEDESTAL_RADIUS * 2.55);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  group.add(shadowMesh);

  // Sub-base shadow skirt ring
  const subRingGeo = new THREE.CylinderGeometry(
    PEDESTAL_RADIUS * 0.96,
    PEDESTAL_RADIUS * 1.0,
    0.1,
    72
  );
  const subRingMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.88,
    metalness: 0.08,
  });
  const subRing = new THREE.Mesh(subRingGeo, subRingMat);
  subRing.position.y = 0.05;
  subRing.receiveShadow = true;
  subRing.castShadow = true;
  group.add(subRing);

  // Primary extruded cylinder deck
  const darkSurfaceTex = createPedestalSurfaceTexture(true, maxAniso);
  const lightSurfaceTex = createPedestalSurfaceTexture(false, maxAniso);

  const deckGeo = new THREE.CylinderGeometry(
    PEDESTAL_RADIUS,
    PEDESTAL_RADIUS * 0.995,
    PEDESTAL_HEIGHT,
    72
  );
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x202020,
    roughness: 0.72,
    metalness: 0.14,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: darkSurfaceTex,
    roughness: 0.78,
    metalness: 0.06,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: 0x101010,
    roughness: 0.9,
  });

  const deck = new THREE.Mesh(deckGeo, [sideMat, topMat, bottomMat]);
  deck.position.y = 0.1 + PEDESTAL_HEIGHT / 2;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // Top beveled rim ring for crisp silhouette highlight
  const rimGeo = new THREE.TorusGeometry(PEDESTAL_RADIUS - 0.025, 0.028, 16, 96);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x9b9b96,
    roughness: 0.28,
    metalness: 0.58,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = DECK_TOP_Y;
  group.add(rim);

  // Subtle lower chamfered collar ring grounding deck to sub-base
  const collarGeo = new THREE.TorusGeometry(PEDESTAL_RADIUS * 0.985, 0.018, 12, 96);
  const collar = new THREE.Mesh(collarGeo, rimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.1;
  group.add(collar);

  // Subtle recessed inner exhibition circle
  const innerRingGeo = new THREE.RingGeometry(
    PEDESTAL_RADIUS * 0.705,
    PEDESTAL_RADIUS * 0.718,
    96
  );
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = DECK_TOP_Y + 0.006;
  group.add(innerRing);

  // Small muted orange registration notch at front center of pedestal
  const notchGeo = new THREE.BoxGeometry(0.16, 0.045, 0.085);
  const notchMat = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    roughness: 0.36,
    metalness: 0.16,
  });
  const notch = new THREE.Mesh(notchGeo, notchMat);
  notch.position.set(0, DECK_TOP_Y + 0.02, PEDESTAL_RADIUS - 0.036);
  group.add(notch);

  // Container for individual physical 3D extruded letter blocks
  const titlePivot = new THREE.Group();
  titlePivot.name = 'PedestalPhysicalTypography';
  titlePivot.position.y = DECK_TOP_Y + 0.004;
  group.add(titlePivot);

  // Shared physical PBR materials for extruded letters (front face + shaded side wall)
  const letterFrontMat = new THREE.MeshStandardMaterial({
    color: 0xf5f5f5,
    roughness: 0.48,
    metalness: 0.06,
  });
  const letterSideMat = new THREE.MeshStandardMaterial({
    color: 0x62625e,
    roughness: 0.62,
    metalness: 0.16,
  });
  const letterMaterials = [letterFrontMat, letterSideMat];

  // Shared unit soft contact-shadow plane placed under every physical letter block
  const letterShadowGeo = new THREE.PlaneGeometry(0.85, 0.72);
  const letters: PhysicalLetter[] = [];
  const letterMeshes: THREE.Object3D[] = [];
  const letterLookup = new Map<THREE.Object3D, PhysicalLetter>();

  const clearLetters = () => {
    for (const item of letters) {
      titlePivot.remove(item.slot);
      item.shadowMat.dispose();
    }
    letters.length = 0;
    letterMeshes.length = 0;
    letterLookup.clear();
  };

  let currentText = '';
  let currentDark = true;
  let currentTopDark = true;
  let nextIdleHopAt = 2.6;
  let lastHopIndex = -1;

  // Carousel pedestal Y-axis spring state
  let swingOffset = 0;
  let swingVel = 0;
  let targetBaseRotY = 0;

  const arcRadius = PEDESTAL_RADIUS * 0.895;
  const maxArcAngle = Math.PI * 0.56;

  const buildTitle = (
    text: string,
    isDark: boolean,
    swingDirection: 1 | -1 | 0,
    heightScale = 1
  ) => {
    clearLetters();
    currentText = text;
    currentDark = isDark;

    const chars = Array.from(text.toUpperCase());
    if (chars.length === 0) return;

    const kerning = 0.095;
    let totalRawWidth = 0;
    const advances = chars.map((ch) => getGlyphAdvance(ch));
    for (let i = 0; i < advances.length; i++) {
      totalRawWidth += advances[i];
      if (i < advances.length - 1) {
        totalRawWidth += chars[i] === ' ' || chars[i + 1] === ' ' ? 0.05 : kerning;
      }
    }

    const maxArcLength = arcRadius * maxArcAngle;
    const sx = THREE.MathUtils.clamp(maxArcLength / Math.max(0.1, totalRawWidth), 0.5, 0.72) * (heightScale < 0.9 ? 0.94 : 1);
    const sy = THREE.MathUtils.clamp(sx * 1.24, 0.64, 0.82) * heightScale;
    const sz = THREE.MathUtils.clamp(sx * 0.96, 0.62, 0.82) * (heightScale < 0.9 ? 0.88 : 1);

    const totalArc = totalRawWidth * sx;
    const startArc = -totalArc / 2;

    let cursor = 0;
    let letterIdx = 0;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const adv = advances[i];
      const centerRaw = cursor + adv / 2;
      cursor += adv + (chars[i] === ' ' || chars[i + 1] === ' ' ? 0.05 : kerning);

      const metrics = getGlyphGeometry(ch);
      if (!metrics) continue;

      const arcPos = startArc + centerRaw * sx;
      const angle = arcPos / arcRadius;
      const baseX = Math.sin(angle) * arcRadius;
      const baseZ = Math.cos(angle) * arcRadius;

      const slot = new THREE.Group();
      slot.position.set(baseX, 0, baseZ);
      slot.rotation.y = angle;

      // Grounded soft shadow directly beneath this letter block
      const sMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: isDark ? 0.55 : 0.44,
      });
      const shadowPlane = new THREE.Mesh(letterShadowGeo, sMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.set(0, 0.004, -0.04);
      shadowPlane.scale.set(metrics.width * sx * 1.45, sz * 1.35, 1);
      slot.add(shadowPlane);

      const mesh = new THREE.Mesh(metrics.geometry, letterMaterials);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.scale.set(sx, sy, sz);
      mesh.userData.letterIndex = letterIdx;
      mesh.userData.char = ch;
      slot.add(mesh);

      // Tight staggered drop & micro-tilt so letters settle cleanly on the pedestal
      const animateDrop = swingDirection !== 0;
      const dir = swingDirection === 0 ? 1 : swingDirection;
      const order = dir === 1 ? letterIdx : chars.length - 1 - letterIdx;

      const item: PhysicalLetter = {
        slot,
        mesh,
        shadow: shadowPlane,
        shadowMat: sMat,
        baseX,
        baseZ,
        baseAngle: angle,
        baseScale: new THREE.Vector3(sx, sy, sz),
        y: animateDrop ? 0.16 + (letterIdx % 3) * 0.07 : 0,
        vy: 0,
        zOffset: 0,
        vz: 0,
        rx: animateDrop ? (letterIdx % 2 === 0 ? -0.1 : 0.08) : 0,
        vrx: 0,
        ry: animateDrop ? dir * 0.09 : 0,
        vry: 0,
        rz: animateDrop ? ((letterIdx % 3) - 1) * 0.04 : 0,
        vrz: 0,
        delay: animateDrop ? order * 0.015 : 0,
        lastNudgeAt: -10,
      };

      mesh.position.set(0, item.y, item.zOffset);
      mesh.rotation.set(item.rx, item.ry, item.rz);

      letters.push(item);
      letterMeshes.push(mesh);
      letterLookup.set(mesh, item);
      titlePivot.add(slot);
      letterIdx++;
    }

    if (swingDirection !== 0) {
      swingOffset = THREE.MathUtils.clamp(swingOffset + swingDirection * 0.28, -0.42, 0.42);
      swingVel = -swingDirection * 0.22;
    }
  };

  const nudgeInternal = (item: PhysicalLetter, strength = 1, pointerDirX = 0, nowSec = 0) => {
    if (nowSec > 0 && nowSec - item.lastNudgeAt < 0.2) return;
    item.lastNudgeAt = nowSec;

    const s = THREE.MathUtils.clamp(strength, 0.4, 1.8);
    // Physical pop upward & slight backward drift exposing solid 3D extruded side walls
    item.vy = Math.max(item.vy, 3.8 * s);
    item.vz = THREE.MathUtils.clamp(item.vz - 1.3 * s, -2.5, 1.2);
    item.vrx = THREE.MathUtils.clamp(item.vrx - 2.9 * s, -5.0, 5.0);
    item.vry = THREE.MathUtils.clamp(
      item.vry + (pointerDirX !== 0 ? pointerDirX * 2.4 : (Math.random() - 0.5) * 2.8) * s,
      -5.0,
      5.0
    );
    item.vrz = THREE.MathUtils.clamp(item.vrz + (Math.random() - 0.5) * 2.0 * s, -3.8, 3.8);
    item.delay = 0;
  };

  // Theme colors matched to reference video's dark/light physical blocks
  const darkSide = new THREE.Color('#1E1E1E');
  const lightSide = new THREE.Color('#D7D7D2');
  const darkSub = new THREE.Color('#0E0E0E');
  const lightSub = new THREE.Color('#BFBFBA');
  const darkRim = new THREE.Color('#8E8E8A');
  const lightRim = new THREE.Color('#2B2B29');

  const darkLetterFront = new THREE.Color('#EBEBE6');
  const lightLetterFront = new THREE.Color('#141414');
  const darkLetterSide = new THREE.Color('#3F3F3D');
  const lightLetterSide = new THREE.Color('#747470');

  const updateThemeBlend = (darkFactor: number) => {
    const f = THREE.MathUtils.clamp(darkFactor, 0, 1);
    sideMat.color.copy(lightSide).lerp(darkSide, f);
    subRingMat.color.copy(lightSub).lerp(darkSub, f);
    rimMat.color.copy(lightRim).lerp(darkRim, f);
    innerRingMat.color.set(f > 0.5 ? 0xffffff : 0x101010);
    shadowMat.opacity = THREE.MathUtils.lerp(0.28, 0.52, f);

    // Physical 3D letters invert front/side reflectance cleanly between dark & light rooms
    letterFrontMat.color.copy(lightLetterFront).lerp(darkLetterFront, f);
    letterSideMat.color.copy(lightLetterSide).lerp(darkLetterSide, f);
    letterFrontMat.roughness = THREE.MathUtils.lerp(0.68, 0.82, f);
    letterFrontMat.metalness = THREE.MathUtils.lerp(0.04, 0.0, f);
    letterSideMat.roughness = THREE.MathUtils.lerp(0.58, 0.66, f);
    letterSideMat.metalness = THREE.MathUtils.lerp(0.12, 0.14, f);

    const targetDark = f >= 0.5;
    if (targetDark !== currentTopDark) {
      currentTopDark = targetDark;
      topMat.map = targetDark ? darkSurfaceTex : lightSurfaceTex;
      topMat.needsUpdate = true;
    }
    currentDark = targetDark;
  };

  // Seed initial hero title synchronously (scaled modestly so enlarged portrait leads)
  buildTitle('ABHISHEK YADAV', true, 0, 0.8);

  return {
    group,
    titlePivot,
    letterMeshes,
    setTitle: (
      text: string,
      isDark: boolean,
      swingDirection: 1 | -1 | 0 = 0,
      heightScale = 1
    ) => {
      if (text !== currentText) {
        buildTitle(text, isDark, swingDirection, heightScale);
      } else if (isDark !== currentDark && swingDirection !== 0) {
        swingOffset = THREE.MathUtils.clamp(swingOffset + swingDirection * 0.28, -0.42, 0.42);
      }
    },
    nudgeLetter: (mesh: THREE.Object3D, strength = 1, pointerDirX = 0) => {
      const item = letterLookup.get(mesh);
      if (item) {
        nudgeInternal(item, strength, pointerDirX, performance.now() / 1000);
      }
    },
    triggerSwing: (direction: 1 | -1) => {
      swingOffset = THREE.MathUtils.clamp(swingOffset + direction * 0.28, -0.42, 0.42);
      swingVel = -direction * 0.22;
    },
    updatePhysics: (dt: number, elapsed: number, instant = false, allowIdleHop = false) => {
      if (instant) {
        swingOffset = 0;
        swingVel = 0;
        group.rotation.y = targetBaseRotY;
        for (const item of letters) {
          item.y = 0;
          item.vy = 0;
          item.zOffset = 0;
          item.vz = 0;
          item.rx = 0;
          item.vrx = 0;
          item.ry = 0;
          item.vry = 0;
          item.rz = 0;
          item.vrz = 0;
          item.delay = 0;
          item.mesh.position.set(0, 0, 0);
          item.mesh.rotation.set(0, 0, 0);
          item.shadowMat.opacity = currentDark ? 0.55 : 0.44;
        }
        return;
      }

      // Advance pedestal Y-axis carousel swing spring smoothly and crisply
      const sw = stepSpring(swingOffset, swingVel, 0, 165, 20.5, dt);
      swingOffset = sw.value;
      swingVel = sw.velocity;
      group.rotation.y = targetBaseRotY + swingOffset;

      // Occasional subtle physical letter hop so viewers discover letters are real blocks
      if (allowIdleHop && titlePivot.visible && letters.length > 1 && elapsed >= nextIdleHopAt) {
        let pick = Math.floor(Math.random() * letters.length);
        if (pick === lastHopIndex) pick = (pick + 1) % letters.length;
        lastHopIndex = pick;
        nudgeInternal(letters[pick], 0.9, (Math.random() - 0.5) * 0.8, 0);
        nextIdleHopAt = elapsed + 3.2 + Math.random() * 2.0;
      }

      const baseShadowOp = currentDark ? 0.55 : 0.44;

      for (const item of letters) {
        if (item.delay > 0) {
          item.delay = Math.max(0, item.delay - dt);
          continue;
        }

        // Physical bounce spring (slightly underdamped so letters settle with real weight)
        const sy = stepSpring(item.y, item.vy, 0, 130, 10.5, dt);
        item.y = sy.value;
        item.vy = sy.velocity;
        // Solid pedestal deck floor clamp + crisp elastic micro-bounce
        if (item.y < 0) {
          item.y = 0;
          if (item.vy < -0.35) {
            item.vy = -item.vy * 0.34;
          } else {
            item.vy = 0;
          }
        }

        const sz = stepSpring(item.zOffset, item.vz, 0, 92, 9.8, dt);
        item.zOffset = sz.value;
        item.vz = sz.velocity;

        const srx = stepSpring(item.rx, item.vrx, 0, 105, 9.6, dt);
        item.rx = srx.value;
        item.vrx = srx.velocity;

        const sry = stepSpring(item.ry, item.vry, 0, 98, 9.5, dt);
        item.ry = sry.value;
        item.vry = sry.velocity;

        const srz = stepSpring(item.rz, item.vrz, 0, 118, 10.5, dt);
        item.rz = srz.value;
        item.vrz = srz.velocity;

        item.mesh.position.set(0, item.y, item.zOffset);
        item.mesh.rotation.set(item.rx, item.ry, item.rz);

        // Ground shadow softens and drifts gently as the block lifts into the air
        const liftFactor = THREE.MathUtils.clamp(item.y / 0.85, 0, 1);
        item.shadowMat.opacity = baseShadowOp * (1 - liftFactor * 0.65);
        item.shadow.position.z = -0.04 + item.zOffset * 0.7;
        const shScale = 1 + liftFactor * 0.25;
        item.shadow.scale.set(
          item.baseScale.x * 1.1 * shScale,
          item.baseScale.z * 1.3 * shScale,
          1
        );
      }
    },
    setTheme: (isDark: boolean) => updateThemeBlend(isDark ? 1 : 0),
    updateThemeBlend,
    setTargetRotationY: (angle: number) => {
      targetBaseRotY = angle;
    },
    dispose: () => {
      clearLetters();
      letterShadowGeo.dispose();
      letterFrontMat.dispose();
      letterSideMat.dispose();
      disposeGlyphCache();

      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      subRingGeo.dispose();
      subRingMat.dispose();
      deckGeo.dispose();
      sideMat.dispose();
      topMat.dispose();
      bottomMat.dispose();
      darkSurfaceTex.dispose();
      lightSurfaceTex.dispose();
      rimGeo.dispose();
      collarGeo.dispose();
      rimMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      notchGeo.dispose();
      notchMat.dispose();
    },
  };
}
