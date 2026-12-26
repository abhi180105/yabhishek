import * as THREE from 'three';

export interface ProjectWorldHandle {
  group: THREE.Group;
  /** Simplified raycast proxy meshes with userData.hotspotIndex = number */
  hitTargets: THREE.Object3D[];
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

export interface PanelTextureOpts {
  width?: number;
  height?: number;
  bg?: string;
  border?: string;
  accent?: string;
  fg?: string;
  muted?: string;
  header: string;
  badge?: string;
  lines: string[];
  accentBars?: number[];
}

export function createPanelTexture(
  opts: PanelTextureOpts,
  maxAniso: number
): THREE.CanvasTexture {
  const width = opts.width ?? 512;
  const height = opts.height ?? 320;
  const bg = opts.bg ?? '#0e1116';
  const border = opts.border ?? 'rgba(255,255,255,0.22)';
  const accent = opts.accent ?? '#E47A35';
  const fg = opts.fg ?? '#F2F2EE';
  const muted = opts.muted ?? '#9A9EA6';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  // Subtle top accent stripe
  ctx.fillStyle = accent;
  ctx.fillRect(4, 4, width - 8, 6);

  ctx.fillStyle = accent;
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.header, 24, 24);

  if (opts.badge) {
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    const bw = ctx.measureText(opts.badge).width + 20;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(width - bw - 22, 22, bw, 26);
    ctx.fillStyle = accent;
    ctx.fillText(opts.badge, width - bw - 12, 29);
  }

  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(24, 58);
  ctx.lineTo(width - 24, 58);
  ctx.stroke();

  let y = 78;
  opts.lines.forEach((line, i) => {
    const isHighlight = line.startsWith('>') || line.startsWith('•');
    ctx.fillStyle = isHighlight ? accent : i % 2 === 0 ? fg : muted;
    ctx.font = `${isHighlight ? 600 : 400} 18px "IBM Plex Mono", monospace`;
    ctx.fillText(line, 24, y);
    y += 32;
  });

  if (opts.accentBars && opts.accentBars.length > 0) {
    const barAreaY = height - 84;
    const maxW = width - 48;
    const step = maxW / opts.accentBars.length;
    opts.accentBars.forEach((val, idx) => {
      const h = Math.max(8, Math.min(54, val * 54));
      ctx.fillStyle = idx % 3 === 0 ? accent : muted;
      ctx.globalAlpha = idx % 3 === 0 ? 0.92 : 0.42;
      ctx.fillRect(24 + idx * step, barAreaY + (54 - h), step * 0.62, h);
    });
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftGroundShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.16)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGridFloorTexture(
  bgHex: string,
  lineHex: string,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAniso;
  return tex;
}

export function addHotspotProxy(
  parent: THREE.Group,
  hitTargets: THREE.Object3D[],
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
  hotspotIndex: number,
  radius: number,
  height: number,
  position: [number, number, number]
) {
  const g = new THREE.CylinderGeometry(radius, radius, height, 10);
  const m = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  geos.push(g);
  mats.push(m);
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.userData.hotspotIndex = hotspotIndex;
  parent.add(mesh);
  hitTargets.push(mesh);
}

/** Shared helper for creating a rounded box-like architectural deck grounded at y=0. */
export function createFloorDisc(
  radius: number,
  color: number,
  roughness: number,
  metalness: number,
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[]
) {
  const g = new THREE.CylinderGeometry(radius, radius + 0.08, 0.06, 48);
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  geos.push(g);
  mats.push(m);
  const mesh = new THREE.Mesh(g, m);
  mesh.position.y = -0.03;
  mesh.receiveShadow = true;
  return mesh;
}

export interface ComponentFocusSpec {
  index: number;
  componentId: string;
  /** Group whose owned meshes will be spotlighted or subtly dimmed during inspection. */
  group: THREE.Object3D;
  /** World-space position of the focus halo ring center. */
  ringPos: [number, number, number];
  /** Radius of the ground/focus halo ring. */
  ringRadius: number;
  /** Optional override for raycast hit proxy center (defaults to ringPos raised by hitHeight/2). */
  hitPos?: [number, number, number];
  hitRadius?: number;
  hitHeight?: number;
  /** Optional subtle scale pop factor when active (default 1.035). */
  activeScale?: number;
  /** When false, skip scaling the group (useful for large structural groups). */
  scaleOnFocus?: boolean;
}

interface TrackedMat {
  mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  baseColor: THREE.Color;
  baseEmissive: number;
  isStandard: boolean;
}

interface RegisteredComponent {
  index: number;
  componentId: string;
  group: THREE.Object3D;
  baseScale: THREE.Vector3;
  activeScale: number;
  scaleOnFocus: boolean;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  outerRing: THREE.Mesh;
  outerRingMat: THREE.MeshBasicMaterial;
  trackedMats: TrackedMat[];
  currentWeight: number;
  currentDim: number;
}

export interface ComponentFocusSystem {
  register: (spec: ComponentFocusSpec) => void;
  setActive: (index: number | null) => void;
  update: (elapsed: number, dt: number, reducedMotion: boolean) => void;
}

/**
 * Reusable museum-spotlight focus system for all 8 Project Worlds.
 * Avoids shader recompiles and depth-sorting glitches by dimming unrelated
 * component-owned materials toward the room atmosphere color while raising
 * a crisp `#E47A35` dual halo ring around the inspected component.
 */
export function createComponentFocusSystem(
  parent: THREE.Group,
  hitTargets: THREE.Object3D[],
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
  dimTargetHex: number,
  accentHex = 0xe47a35
): ComponentFocusSystem {
  const entries: RegisteredComponent[] = [];
  const dimTarget = new THREE.Color(dimTargetHex);
  const _workColor = new THREE.Color();
  const baseUnitRingGeo = new THREE.TorusGeometry(1, 0.022, 8, 48);
  const baseOuterRingGeo = new THREE.TorusGeometry(1.13, 0.008, 6, 48);
  geos.push(baseUnitRingGeo, baseOuterRingGeo);

  let activeIndex: number | null = null;

  const cloneIfNeeded = (
    mesh: THREE.Mesh,
    ownedSet: Set<THREE.Material>
  ): TrackedMat[] => {
    const out: TrackedMat[] = [];
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const replaced = list.map((raw) => {
      if (
        raw instanceof THREE.MeshStandardMaterial ||
        raw instanceof THREE.MeshBasicMaterial
      ) {
        let target = raw;
        if (!ownedSet.has(raw)) {
          target = raw.clone();
          mats.push(target);
          ownedSet.add(target);
        }
        out.push({
          mat: target,
          baseColor: target.color.clone(),
          baseEmissive:
            target instanceof THREE.MeshStandardMaterial ? target.emissiveIntensity : 0,
          isStandard: target instanceof THREE.MeshStandardMaterial,
        });
        return target;
      }
      return raw;
    });
    mesh.material = Array.isArray(mesh.material) ? replaced : replaced[0];
    return out;
  };

  return {
    register: (spec) => {
      const owned = new Set<THREE.Material>();
      const trackedMats: TrackedMat[] = [];
      const seenMats = new Set<THREE.Material>();

      spec.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const added = cloneIfNeeded(obj, owned);
          added.forEach((tm) => {
            if (!seenMats.has(tm.mat)) {
              seenMats.add(tm.mat);
              trackedMats.push(tm);
            }
          });
        }
      });

      const ringMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      mats.push(ringMat, outerRingMat);

      const ring = new THREE.Mesh(baseUnitRingGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(spec.ringPos[0], spec.ringPos[1], spec.ringPos[2]);
      ring.scale.setScalar(spec.ringRadius);
      ring.visible = false;
      parent.add(ring);

      const outerRing = new THREE.Mesh(baseOuterRingGeo, outerRingMat);
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.set(spec.ringPos[0], spec.ringPos[1] + 0.008, spec.ringPos[2]);
      outerRing.scale.setScalar(spec.ringRadius);
      outerRing.visible = false;
      parent.add(outerRing);

      // Clickable raycast proxy carrying both hotspotIndex and componentId
      const hr = spec.hitRadius ?? Math.max(0.75, spec.ringRadius * 0.92);
      const hh = spec.hitHeight ?? 1.8;
      const hp: [number, number, number] = spec.hitPos ?? [
        spec.ringPos[0],
        spec.ringPos[1] + hh * 0.45,
        spec.ringPos[2],
      ];
      const hg = new THREE.CylinderGeometry(hr, hr, hh, 10);
      const hm = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      geos.push(hg);
      mats.push(hm);
      const hitMesh = new THREE.Mesh(hg, hm);
      hitMesh.position.set(hp[0], hp[1], hp[2]);
      hitMesh.userData.hotspotIndex = spec.index;
      hitMesh.userData.componentId = spec.componentId;
      hitMesh.userData.sceneObjectId = spec.componentId;
      parent.add(hitMesh);
      hitTargets.push(hitMesh);

      entries.push({
        index: spec.index,
        componentId: spec.componentId,
        group: spec.group,
        baseScale: spec.group.scale.clone(),
        activeScale: spec.activeScale ?? 1.035,
        scaleOnFocus: spec.scaleOnFocus ?? true,
        ring,
        ringMat,
        outerRing,
        outerRingMat,
        trackedMats,
        currentWeight: 0,
        currentDim: 0,
      });
    },
    setActive: (index) => {
      activeIndex = index;
    },
    update: (elapsed, dt, reducedMotion) => {
      const k = reducedMotion ? 1 : 1 - Math.exp(-7.5 * Math.min(0.05, dt));
      const pulse = reducedMotion ? 1 : 1 + Math.sin(elapsed * 3.1) * 0.035;
      const hasAny = activeIndex !== null;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const isTarget = activeIndex === e.index;
        const targetWeight = isTarget ? 1 : 0;
        const targetDim = hasAny && !isTarget ? 1 : 0;

        e.currentWeight += (targetWeight - e.currentWeight) * k;
        e.currentDim += (targetDim - e.currentDim) * k;

        if (e.currentWeight > 0.015) {
          e.ring.visible = true;
          e.outerRing.visible = true;
          e.ringMat.opacity = e.currentWeight * (0.78 + (pulse - 1) * 2.2);
          e.outerRingMat.opacity = e.currentWeight * 0.36;
          e.outerRing.rotation.z = reducedMotion ? 0 : elapsed * 0.45;
          const rs = e.ring.scale.x;
          // Preserve radius via outerRing slight pulse around base
          e.outerRing.scale.setScalar(rs * pulse);
        } else {
          e.ring.visible = false;
          e.outerRing.visible = false;
        }

        if (e.scaleOnFocus) {
          const mult = 1 + (e.activeScale - 1) * e.currentWeight;
          e.group.scale.set(
            e.baseScale.x * mult,
            e.baseScale.y * mult,
            e.baseScale.z * mult
          );
        }

        const dimAmt = e.currentDim * 0.56;
        for (let m = 0; m < e.trackedMats.length; m++) {
          const tm = e.trackedMats[m];
          _workColor.copy(tm.baseColor).lerp(dimTarget, dimAmt);
          tm.mat.color.copy(_workColor);
          if (tm.isStandard) {
            const std = tm.mat as THREE.MeshStandardMaterial;
            std.emissiveIntensity =
              tm.baseEmissive * (1 - e.currentDim * 0.72 + e.currentWeight * 0.35);
          }
        }
      }
    },
  };
}

