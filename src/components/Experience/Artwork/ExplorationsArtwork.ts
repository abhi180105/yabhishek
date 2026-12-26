import * as THREE from 'three';
import { EXPLORATIONS } from '../../../data/explorations';
import { computeExplorationEmphasis, damp } from '../../../utils/exhibitionMath';
import type { ArtworkHandle } from './BeginningArtwork';

export interface ExplorationsArtworkHandle extends ArtworkHandle {
  hitTargets: THREE.Object3D[];
  setActiveExploration: (index: number | null) => void;
  updateTimed: (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    dt: number,
    snap?: boolean
  ) => void;
}

interface ExhibitInstance {
  root: THREE.Group;
  body: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  labelMat: THREE.MeshBasicMaterial;
  stdMats: THREE.MeshStandardMaterial[];
  lineMats: THREE.LineBasicMaterial[];
  baseStdColors: THREE.Color[];
  baseLineOpacities: number[];
  baseAccentStrength: number;
  currentScale: number;
  currentDim: number;
  currentAccent: number;
  updateLocal: (elapsed: number, accentFactor: number) => void;
}

function createExhibitLabelTexture(
  index: string,
  shortLabel: string,
  maxAniso: number
): THREE.CanvasTexture {
  const width = 512;
  const height = 112;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(10,10,10,0.92)';
  ctx.fillRect(4, 4, width - 8, height - 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  ctx.fillStyle = '#E47A35';
  ctx.fillRect(28, 42, 18, 28);

  ctx.fillStyle = '#E47A35';
  ctx.font = '600 36px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(index, 66, height / 2 + 2);

  ctx.fillStyle = '#F5F5F2';
  ctx.font = '600 34px "IBM Plex Mono", monospace';
  ctx.fillText(shortLabel, 140, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

const _dimColor = new THREE.Color(0x161616);
const _orangeHex = new THREE.Color(0xe47a35);
const _tmpVec = new THREE.Vector3();

/**
 * Chapter 04 — EXPLORATIONS ("Beyond what I build.")
 * Immersive dark futuristic museum gallery housing 6 completely distinct
 * spatial 3D installations connected by delicate floor datum lines.
 */
export function createExplorationsArtwork(
  maxAniso: number,
  isCompact = false
): ExplorationsArtworkHandle {
  const group = new THREE.Group();
  group.name = 'ExplorationsGalleryArtwork';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];
  const exhibits: ExhibitInstance[] = [];

  // Shared museum gallery floor datum arcs & radial connectors
  const datumLineMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.14,
  });
  const orangeDatumMat = new THREE.LineBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.24,
  });
  const stanchionMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a19,
    roughness: 0.65,
    metalness: 0.45,
  });
  mats.push(datumLineMat, orangeDatumMat, stanchionMat);

  // Subtle panoramic gallery outer arc behind the central pedestal
  const arcPts: number[] = [];
  const arcSegs = isCompact ? 36 : 72;
  for (let i = 0; i < arcSegs; i++) {
    const a0 = Math.PI + (i / arcSegs) * Math.PI;
    const a1 = Math.PI + ((i + 1) / arcSegs) * Math.PI;
    const r = 4.65;
    arcPts.push(
      Math.cos(a0) * r,
      0.02,
      Math.sin(a0) * r * 0.92 - 0.1,
      Math.cos(a1) * r,
      0.02,
      Math.sin(a1) * r * 0.92 - 0.1
    );
  }
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPts, 3));
  geos.push(arcGeo);
  group.add(new THREE.LineSegments(arcGeo, datumLineMat));

  // Shared subtle base disc & hit collider geometries
  const hitGeo = new THREE.CylinderGeometry(0.95, 0.95, 2.1, 12);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const padGeo = new THREE.CylinderGeometry(0.76, 0.82, 0.04, 32);
  const ringGeo = new THREE.TorusGeometry(0.84, 0.014, 8, isCompact ? 32 : 56);
  const labelGeo = new THREE.PlaneGeometry(1.16, 0.255);
  geos.push(hitGeo, padGeo, ringGeo, labelGeo);
  mats.push(hitMat);

  const registerExhibit = (
    idx: number,
    buildBody: (
      body: THREE.Group,
      stdMats: THREE.MeshStandardMaterial[],
      lineMats: THREE.LineBasicMaterial[],
      accentMat: THREE.MeshStandardMaterial
    ) => (elapsed: number, accentFactor: number) => void
  ) => {
    const cfg = EXPLORATIONS[idx];
    const root = new THREE.Group();
    root.name = `Exploration-${cfg.id}`;
    root.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);

    // Grounded architectural stanchion connecting elevated back-row exhibits flush to y=0
    if (cfg.position[1] > 0.6) {
      const colH = cfg.position[1];
      const colGeo = new THREE.CylinderGeometry(0.06, 0.11, colH, 12);
      geos.push(colGeo);
      const col = new THREE.Mesh(colGeo, stanchionMat);
      col.position.y = -colH / 2;
      root.add(col);

      const footGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.04, 24);
      geos.push(footGeo);
      const foot = new THREE.Mesh(footGeo, stanchionMat);
      foot.position.y = -colH + 0.02;
      root.add(foot);
    }

    // Subtle radial datum line connecting installation toward central atrium
    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0.018, 0, cfg.position[0] * 0.85, 0.018, cfg.position[2] * 0.85],
        3
      )
    );
    geos.push(rayGeo);
    group.add(new THREE.LineSegments(rayGeo, idx % 2 === 0 ? datumLineMat : orangeDatumMat));

    const body = new THREE.Group();
    root.add(body);

    const stdMats: THREE.MeshStandardMaterial[] = [];
    const lineMats: THREE.LineBasicMaterial[] = [];

    const padMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c1b,
      roughness: 0.72,
      metalness: 0.25,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xe47a35,
      roughness: 0.34,
      metalness: 0.18,
    });
    stdMats.push(padMat, accentMat);
    mats.push(padMat, accentMat);

    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.02;
    pad.receiveShadow = true;
    body.add(pad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.52,
    });
    mats.push(ringMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.032;
    body.add(ring);

    const updateLocal = buildBody(body, stdMats, lineMats, accentMat);

    // Floating crisp minimal exhibit plaque hovering cleanly at foot of installation
    const lblTex = createExhibitLabelTexture(cfg.index, cfg.shortLabel, maxAniso);
    texs.push(lblTex);
    const labelMat = new THREE.MeshBasicMaterial({
      map: lblTex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    mats.push(labelMat);
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.position.set(0, 0.24, 0.9);
    // Slightly angle outer exhibits inward toward gallery camera
    label.rotation.y = THREE.MathUtils.clamp(-cfg.position[0] * 0.12, -0.35, 0.35);
    body.add(label);

    // Invisible generous hit volume for intuitive 3D click selection
    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.y = 1.05;
    hit.userData.explorationIndex = idx;
    root.add(hit);
    hitTargets.push(hit);

    const baseStdColors = stdMats.map((m) => m.color.clone());
    const baseLineOpacities = lineMats.map((m) => m.opacity);

    exhibits.push({
      root,
      body,
      ringMat,
      labelMat,
      stdMats,
      lineMats,
      baseStdColors,
      baseLineOpacities,
      baseAccentStrength: 0.72,
      currentScale: 1,
      currentDim: 1,
      currentAccent: 0.72,
      updateLocal,
    });

    group.add(root);
  };

  // =========================================================================
  // EXHIBIT 01 — ARTIFICIAL INTELLIGENCE (Interconnected 3-tier neural sculpture)
  // =========================================================================
  registerExhibit(0, (body, stdMats, lineMats, accentMat) => {
    const darkNode = new THREE.MeshStandardMaterial({
      color: 0x2a2a28,
      roughness: 0.42,
      metalness: 0.42,
    });
    const silverNode = new THREE.MeshStandardMaterial({
      color: 0xbabcb5,
      roughness: 0.28,
      metalness: 0.75,
    });
    const wire = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
    });
    const orangeWire = new THREE.LineBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.85,
    });
    stdMats.push(darkNode, silverNode);
    lineMats.push(wire, orangeWire);
    mats.push(darkNode, silverNode, wire, orangeWire);

    const neuralCore = new THREE.Group();
    neuralCore.position.y = 1.18;
    body.add(neuralCore);

    const layers = [
      { x: -0.68, count: 3, spread: 0.95 },
      { x: 0, count: 5, spread: 1.32 },
      { x: 0.68, count: 3, spread: 0.95 },
    ];
    const inGeo = new THREE.OctahedronGeometry(0.085, 0);
    const midGeo = new THREE.IcosahedronGeometry(0.092, 1);
    const pulseGeo = new THREE.SphereGeometry(0.04, 10, 10);
    geos.push(inGeo, midGeo, pulseGeo);

    const layerPts: THREE.Vector3[][] = [];
    layers.forEach((l, li) => {
      const arr: THREE.Vector3[] = [];
      for (let i = 0; i < l.count; i++) {
        const y = (i / (l.count - 1) - 0.5) * l.spread;
        const z = Math.sin(i * 1.9 + li * 1.2) * 0.26;
        const p = new THREE.Vector3(l.x, y, z);
        arr.push(p);
        const isAcc = li === 1 && (i === 1 || i === 3);
        const n = new THREE.Mesh(li === 1 ? midGeo : inGeo, isAcc ? accentMat : li === 1 ? darkNode : silverNode);
        n.position.copy(p);
        neuralCore.add(n);
      }
      layerPts.push(arr);
    });

    const normalLinks: number[] = [];
    const accLinks: number[] = [];
    const pulses: { mesh: THREE.Mesh; a: THREE.Vector3; b: THREE.Vector3; speed: number; phase: number }[] = [];
    let count = 0;
    for (let li = 0; li < layerPts.length - 1; li++) {
      layerPts[li].forEach((a, ai) => {
        layerPts[li + 1].forEach((b, bi) => {
          if ((ai + bi + li) % 2 === 0) {
            accLinks.push(a.x, a.y, a.z, b.x, b.y, b.z);
            if (!isCompact || count < 4) {
              const pMesh = new THREE.Mesh(pulseGeo, accentMat);
              neuralCore.add(pMesh);
              pulses.push({
                mesh: pMesh,
                a,
                b,
                speed: 0.42 + (count % 3) * 0.08,
                phase: count * 0.19,
              });
            }
            count++;
          } else {
            normalLinks.push(a.x, a.y, a.z, b.x, b.y, b.z);
          }
        });
      });
    }
    const nlGeo = new THREE.BufferGeometry();
    nlGeo.setAttribute('position', new THREE.Float32BufferAttribute(normalLinks, 3));
    const alGeo = new THREE.BufferGeometry();
    alGeo.setAttribute('position', new THREE.Float32BufferAttribute(accLinks, 3));
    geos.push(nlGeo, alGeo);
    neuralCore.add(new THREE.LineSegments(nlGeo, wire));
    neuralCore.add(new THREE.LineSegments(alGeo, orangeWire));

    return (elapsed) => {
      neuralCore.rotation.y = elapsed * 0.18 + 0.35;
      pulses.forEach((p) => {
        const t = (elapsed * p.speed + p.phase) % 1;
        _tmpVec.lerpVectors(p.a, p.b, t);
        p.mesh.position.copy(_tmpVec);
        p.mesh.scale.setScalar(0.65 + Math.sin(t * Math.PI) * 0.55);
      });
    };
  });

  // =========================================================================
  // EXHIBIT 02 — SPEECH & LANGUAGE (Curved immersive acoustic waveform installation)
  // =========================================================================
  registerExhibit(1, (body, stdMats, lineMats, accentMat) => {
    const barMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4ce,
      roughness: 0.42,
      metalness: 0.36,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x3a3a37,
      roughness: 0.5,
      metalness: 0.65,
    });
    const railMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.25,
    });
    stdMats.push(barMat, capMat);
    lineMats.push(railMat);
    mats.push(barMat, capMat, railMat);

    const barCount = isCompact ? 15 : 23;
    const barGeo = new THREE.BoxGeometry(0.055, 1, 0.055);
    const capGeo = new THREE.BoxGeometry(0.072, 0.025, 0.072);
    geos.push(barGeo, capGeo);

    const bars: { mesh: THREE.Mesh; cap: THREE.Mesh; phase: number; env: number }[] = [];
    const railPts: number[] = [];

    for (let i = 0; i < barCount; i++) {
      const t = i / (barCount - 1) - 0.5;
      const angle = t * Math.PI * 0.68;
      const rx = Math.sin(angle) * 1.18;
      const rz = -Math.cos(angle) * 0.5 + 0.36;
      const env = 0.28 + Math.cos(t * Math.PI * 0.94) * 0.92;
      const isAcc = i === Math.floor(barCount * 0.5) || i === Math.floor(barCount * 0.3) || i === Math.floor(barCount * 0.7);
      const mesh = new THREE.Mesh(barGeo, isAcc ? accentMat : barMat);
      mesh.position.set(rx, 0.5, rz);
      body.add(mesh);

      const cap = new THREE.Mesh(capGeo, isAcc ? accentMat : capMat);
      cap.position.set(rx, 1.0, rz);
      body.add(cap);

      bars.push({ mesh, cap, phase: i * 0.42, env });
      if (i > 0) {
        const prevT = (i - 1) / (barCount - 1) - 0.5;
        const pa = prevT * Math.PI * 0.68;
        railPts.push(Math.sin(pa) * 1.18, 0.06, -Math.cos(pa) * 0.5 + 0.36, rx, 0.06, rz);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPts, 3));
    geos.push(rGeo);
    body.add(new THREE.LineSegments(rGeo, railMat));

    // Delicate overhead acoustic arc
    const archGeo = new THREE.TorusGeometry(1.12, 0.01, 8, isCompact ? 32 : 56, Math.PI);
    geos.push(archGeo);
    const arch = new THREE.Mesh(archGeo, capMat);
    arch.position.set(0, 1.05, 0.0);
    arch.rotation.y = 0;
    body.add(arch);

    return (elapsed) => {
      bars.forEach((b) => {
        const wave = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 1.9 + b.phase));
        const h = Math.max(0.14, b.env * wave * 1.25);
        b.mesh.scale.y = h;
        b.mesh.position.y = 0.06 + h / 2;
        b.cap.position.y = 0.06 + h + 0.035;
      });
    };
  });

  // =========================================================================
  // EXHIBIT 03 — IoT & INTELLIGENT SYSTEMS (Spatial sensor & edge gateway web)
  // =========================================================================
  registerExhibit(2, (body, stdMats, lineMats, accentMat) => {
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x262624,
      roughness: 0.45,
      metalness: 0.48,
    });
    const sensorMat = new THREE.MeshStandardMaterial({
      color: 0xc2c2bc,
      roughness: 0.36,
      metalness: 0.64,
    });
    const netWire = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
    });
    const orangeWire = new THREE.LineBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.85,
    });
    stdMats.push(hubMat, sensorMat);
    lineMats.push(netWire, orangeWire);
    mats.push(hubMat, sensorMat, netWire, orangeWire);

    const iotGroup = new THREE.Group();
    iotGroup.position.y = 0.08;
    body.add(iotGroup);

    // Architectural hexagonal edge gateway tower with precision orange telemetry band
    const hubGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.64, 6);
    const hubEdgeGeo = new THREE.EdgesGeometry(hubGeo);
    const capGeo = new THREE.CylinderGeometry(0.18, 0.16, 0.04, 6);
    const slotGeo = new THREE.BoxGeometry(0.28, 0.02, 0.28);
    geos.push(hubGeo, hubEdgeGeo, capGeo, slotGeo);

    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.position.y = 1.02;
    iotGroup.add(hub);
    hub.add(new THREE.LineSegments(hubEdgeGeo, netWire));

    const hubTopCap = new THREE.Mesh(capGeo, sensorMat);
    hubTopCap.position.y = 1.36;
    iotGroup.add(hubTopCap);

    const hubBaseCap = new THREE.Mesh(capGeo, sensorMat);
    hubBaseCap.position.y = 0.68;
    iotGroup.add(hubBaseCap);

    const slotBand = new THREE.Mesh(slotGeo, accentMat);
    slotBand.position.y = 1.12;
    iotGroup.add(slotBand);

    const hubRingGeo = new THREE.TorusGeometry(0.36, 0.009, 8, 32);
    geos.push(hubRingGeo);
    const hubRing = new THREE.Mesh(hubRingGeo, accentMat);
    hubRing.position.y = 1.02;
    hubRing.rotation.x = Math.PI / 2;
    iotGroup.add(hubRing);

    // Machined chamfered octahedral sensor pods + slender telemetry antennas
    const sensorGeo = new THREE.OctahedronGeometry(0.085, 0);
    const collarGeo = new THREE.TorusGeometry(0.115, 0.007, 6, 6);
    const antGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6);
    const dotGeo = new THREE.SphereGeometry(0.032, 8, 8);
    geos.push(sensorGeo, collarGeo, antGeo, dotGeo);

    const nodePositions: THREE.Vector3[] = [
      new THREE.Vector3(-0.72, 0.66, 0.34),
      new THREE.Vector3(0.72, 0.72, 0.32),
      new THREE.Vector3(-0.6, 1.44, -0.3),
      new THREE.Vector3(0.64, 1.42, -0.26),
      new THREE.Vector3(0.0, 1.66, 0.38),
      new THREE.Vector3(0.0, 0.5, -0.56),
    ];

    const hubPos = new THREE.Vector3(0, 1.02, 0);
    const linkPts: number[] = [];
    const accPts: number[] = [];
    const packets: { mesh: THREE.Mesh; start: THREE.Vector3; end: THREE.Vector3; phase: number }[] = [];

    nodePositions.forEach((np, i) => {
      const pod = new THREE.Group();
      pod.position.copy(np);
      const s = new THREE.Mesh(sensorGeo, i % 3 === 0 ? accentMat : sensorMat);
      pod.add(s);
      const collar = new THREE.Mesh(collarGeo, hubMat);
      collar.rotation.x = Math.PI / 2;
      pod.add(collar);
      const ant = new THREE.Mesh(antGeo, sensorMat);
      ant.position.y = 0.11;
      pod.add(ant);
      iotGroup.add(pod);

      if (i % 2 === 0) {
        accPts.push(np.x, np.y, np.z, hubPos.x, hubPos.y, hubPos.z);
        const pkt = new THREE.Mesh(dotGeo, accentMat);
        iotGroup.add(pkt);
        packets.push({ mesh: pkt, start: np, end: hubPos, phase: i * 0.28 });
      } else {
        linkPts.push(np.x, np.y, np.z, hubPos.x, hubPos.y, hubPos.z);
      }
      // Peer mesh edges
      const next = nodePositions[(i + 1) % nodePositions.length];
      linkPts.push(np.x, np.y, np.z, next.x, next.y, next.z);
    });

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkPts, 3));
    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute('position', new THREE.Float32BufferAttribute(accPts, 3));
    geos.push(lGeo, aGeo);
    iotGroup.add(new THREE.LineSegments(lGeo, netWire));
    iotGroup.add(new THREE.LineSegments(aGeo, orangeWire));

    return (elapsed) => {
      iotGroup.rotation.y = elapsed * 0.14;
      hubRing.rotation.z = elapsed * 0.55;
      packets.forEach((p) => {
        const t = (elapsed * 0.38 + p.phase) % 1;
        _tmpVec.lerpVectors(p.start, p.end, t);
        p.mesh.position.copy(_tmpVec);
      });
    };
  });

  // =========================================================================
  // EXHIBIT 04 — CYBERSECURITY (Abstract layered shield topology & monolith core)
  // =========================================================================
  registerExhibit(3, (body, stdMats, lineMats, accentMat) => {
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x222220,
      roughness: 0.48,
      metalness: 0.38,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x8f8f89,
      roughness: 0.3,
      metalness: 0.72,
    });
    const wireMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
    });
    stdMats.push(coreMat, metalMat);
    lineMats.push(wireMat);
    mats.push(coreMat, metalMat, wireMat);

    // Stepped obsidian defense monolith
    const monolithGeo = new THREE.BoxGeometry(0.42, 1.18, 0.42);
    geos.push(monolithGeo);
    const monolith = new THREE.Mesh(monolithGeo, coreMat);
    monolith.position.y = 0.66;
    monolith.castShadow = true;
    body.add(monolith);

    const monoEdges = new THREE.EdgesGeometry(monolithGeo);
    geos.push(monoEdges);
    monolith.add(new THREE.LineSegments(monoEdges, wireMat));

    const louverGeo = new THREE.BoxGeometry(0.45, 0.025, 0.45);
    geos.push(louverGeo);
    [0.36, 0.66, 0.96].forEach((ly, i) => {
      const l = new THREE.Mesh(louverGeo, i === 1 ? accentMat : metalMat);
      l.position.y = ly;
      body.add(l);
    });

    // Three nested counter-tilted polygonal shield rings raised cleanly clear of base disc
    const shieldRings: THREE.Mesh[] = [];
    const ringSpecs = [
      { r: 0.64, sides: 6, color: accentMat, rot: [0.32, 0.2, 0], y: 0.96 },
      { r: 0.77, sides: 8, color: metalMat, rot: [-0.28, 0.5, 0.2], y: 1.0 },
      { r: 0.88, sides: 6, color: coreMat, rot: [0.15, -0.35, -0.2], y: 1.02 },
    ];
    ringSpecs.forEach((spec) => {
      const g = new THREE.TorusGeometry(spec.r, 0.015, 8, spec.sides);
      geos.push(g);
      const m = new THREE.Mesh(g, spec.color);
      m.position.y = spec.y;
      m.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
      body.add(m);
      shieldRings.push(m);
    });

    return (elapsed) => {
      shieldRings[0].rotation.z = elapsed * 0.28;
      shieldRings[1].rotation.z = -elapsed * 0.18;
      shieldRings[2].rotation.y = elapsed * 0.22;
    };
  });

  // =========================================================================
  // EXHIBIT 05 — COMPUTER VISION (Volumetric optical frustum & scan reticle)
  // =========================================================================
  registerExhibit(4, (body, stdMats, lineMats, accentMat) => {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x262624,
      roughness: 0.48,
      metalness: 0.46,
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xb8b8b2,
      roughness: 0.2,
      metalness: 0.82,
    });
    const gridWire = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.26,
    });
    const reticleWire = new THREE.LineBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.92,
    });
    stdMats.push(bodyMat, lensMat);
    lineMats.push(gridWire, reticleWire);
    mats.push(bodyMat, lensMat, gridWire, reticleWire);

    const cvGroup = new THREE.Group();
    cvGroup.position.y = 0.78;
    body.add(cvGroup);

    // Compact optical sensor housing at back with multi-ring aperture barrel
    const camGeo = new THREE.BoxGeometry(0.46, 0.28, 0.22);
    const camEdgeGeo = new THREE.EdgesGeometry(camGeo);
    const lensGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.18, 24);
    const apertureGeo = new THREE.TorusGeometry(0.088, 0.01, 8, 24);
    const irisGeo = new THREE.RingGeometry(0.032, 0.068, 12);
    geos.push(camGeo, camEdgeGeo, lensGeo, apertureGeo, irisGeo);

    const cam = new THREE.Mesh(camGeo, bodyMat);
    cam.position.set(0, 0, -0.56);
    cvGroup.add(cam);
    cam.add(new THREE.LineSegments(camEdgeGeo, gridWire));

    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, -0.38);
    cvGroup.add(lens);

    const aperture = new THREE.Mesh(apertureGeo, accentMat);
    aperture.position.set(0, 0, -0.285);
    cvGroup.add(aperture);

    const iris = new THREE.Mesh(irisGeo, bodyMat);
    iris.position.set(0, 0, -0.29);
    cvGroup.add(iris);

    // Grounded optical camera riser rod so sensor never hovers detached
    const riserGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.62, 10);
    geos.push(riserGeo);
    const riser = new THREE.Mesh(riserGeo, bodyMat);
    riser.position.set(0, -0.44, -0.56);
    cvGroup.add(riser);

    // Frustum wireframe rays projecting forward through 3 detection planes
    const fPts: number[] = [];
    const corners: [number, number][] = [
      [-0.52, 0.36],
      [0.52, 0.36],
      [0.52, -0.36],
      [-0.52, -0.36],
    ];
    corners.forEach(([cx, cy]) => {
      fPts.push(0, 0, -0.3, cx, cy, 0.58);
    });
    [0.02, 0.3, 0.58].forEach((z, zi) => {
      const s = 0.42 + zi * 0.29;
      const w = 0.52 * s;
      const h = 0.36 * s;
      fPts.push(-w, h, z, w, h, z, w, h, z, w, -h, z, w, -h, z, -w, -h, z, -w, -h, z, -w, h, z);
    });
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPts, 3));
    geos.push(fGeo);
    cvGroup.add(new THREE.LineSegments(fGeo, gridWire));

    // Precision orange corner-bracket bounding box reticle + translucent laser scan sheet
    const bw = 0.24;
    const bh = 0.2;
    const bd = 0.14;
    const tk = 0.07;
    const cornerPts: number[] = [];
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sy) => {
        [-1, 1].forEach((sz) => {
          const x = sx * bw;
          const y = sy * bh;
          const z = sz * bd;
          cornerPts.push(x, y, z, x - sx * tk, y, z);
          cornerPts.push(x, y, z, x, y - sy * tk, z);
          cornerPts.push(x, y, z, x, y, z - sz * tk);
        });
      });
    });
    const reticleGeo = new THREE.BufferGeometry();
    reticleGeo.setAttribute('position', new THREE.Float32BufferAttribute(cornerPts, 3));
    geos.push(reticleGeo);
    const reticle = new THREE.LineSegments(reticleGeo, reticleWire);
    cvGroup.add(reticle);

    const scanSheetMat = new THREE.MeshBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    mats.push(scanSheetMat);
    const scanSheetGeo = new THREE.PlaneGeometry(bw * 1.9, bd * 1.9);
    geos.push(scanSheetGeo);
    const scanSheet = new THREE.Mesh(scanSheetGeo, scanSheetMat);
    scanSheet.rotation.x = Math.PI / 2;
    reticle.add(scanSheet);

    // Internal dual-layered target subject prism inside scan volume
    const subjGeo = new THREE.IcosahedronGeometry(0.145, 0);
    const subjEdgeGeo = new THREE.EdgesGeometry(subjGeo);
    geos.push(subjGeo, subjEdgeGeo);
    const subject = new THREE.Mesh(subjGeo, bodyMat);
    subject.position.set(0, 0, 0.22);
    subject.add(new THREE.LineSegments(subjEdgeGeo, gridWire));
    cvGroup.add(subject);

    return (elapsed, accentFactor) => {
      const scanZ = 0.08 + Math.sin(elapsed * 0.9) * 0.26;
      reticle.position.set(Math.sin(elapsed * 0.5) * 0.06, Math.cos(elapsed * 0.42) * 0.04, scanZ);
      scanSheet.position.y = Math.sin(elapsed * 2.1) * (bh * 0.85);
      scanSheetMat.opacity = 0.06 + 0.16 * accentFactor;
      subject.rotation.y = elapsed * 0.45;
      subject.rotation.x = Math.sin(elapsed * 0.5) * 0.2;
    };
  });

  // =========================================================================
  // EXHIBIT 06 — EXPERIMENTAL COMPUTING (Architectural generative geometry sculpture)
  // =========================================================================
  registerExhibit(5, (body, stdMats, lineMats, accentMat) => {
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0xc2c2bc,
      roughness: 0.24,
      metalness: 0.84,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x222220,
      roughness: 0.44,
      metalness: 0.52,
    });
    const cageWire = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
    });
    const accWire = new THREE.LineBasicMaterial({
      color: 0xe47a35,
      transparent: true,
      opacity: 0.8,
    });
    stdMats.push(knotMat, coreMat);
    lineMats.push(cageWire, accWire);
    mats.push(knotMat, coreMat, cageWire, accWire);

    const sculpGroup = new THREE.Group();
    sculpGroup.position.y = 0.92;
    body.add(sculpGroup);

    // Slender machined (2,3) torus knot ribbon (architectural, not bulky)
    const knotGeo = new THREE.TorusKnotGeometry(
      0.38,
      0.042,
      isCompact ? 64 : 112,
      isCompact ? 8 : 12,
      2,
      3
    );
    geos.push(knotGeo);
    const knot = new THREE.Mesh(knotGeo, knotMat);
    knot.castShadow = true;
    sculpGroup.add(knot);

    // Faceted outer geodesic wireframe icosahedral frame
    const icoGeo = new THREE.IcosahedronGeometry(0.68, 0);
    const icoEdges = new THREE.EdgesGeometry(icoGeo);
    geos.push(icoGeo, icoEdges);
    const cage = new THREE.LineSegments(icoEdges, cageWire);
    sculpGroup.add(cage);

    // Precision nested metallic & orange gimbal rings
    const g1Geo = new THREE.TorusGeometry(0.76, 0.008, 8, isCompact ? 36 : 64);
    const g2Geo = new THREE.TorusGeometry(0.58, 0.007, 8, isCompact ? 32 : 56);
    geos.push(g1Geo, g2Geo);

    const o1 = new THREE.Mesh(g1Geo, accentMat);
    o1.rotation.set(0.68, 0.28, 0);
    sculpGroup.add(o1);

    const o2 = new THREE.Mesh(g2Geo, coreMat);
    o2.rotation.set(-0.58, 0.82, 0.3);
    sculpGroup.add(o2);

    // Crisp suspended orange octahedral core inside lattice
    const coreGeo = new THREE.OctahedronGeometry(0.11, 0);
    const coreEdges = new THREE.EdgesGeometry(coreGeo);
    geos.push(coreGeo, coreEdges);
    const core = new THREE.Mesh(coreGeo, accentMat);
    core.add(new THREE.LineSegments(coreEdges, accWire));
    sculpGroup.add(core);

    return (elapsed) => {
      knot.rotation.y = elapsed * 0.26;
      knot.rotation.x = Math.sin(elapsed * 0.32) * 0.2;
      cage.rotation.y = -elapsed * 0.14;
      cage.rotation.z = Math.sin(elapsed * 0.24) * 0.12;
      o1.rotation.z = elapsed * 0.22;
      o2.rotation.z = -elapsed * 0.18;
      core.rotation.y = -elapsed * 0.55;
    };
  });

  let activeIndex: number | null = null;

  const updateTimed = (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    dt: number,
    snap = false
  ) => {
    exhibits.forEach((ex, i) => {
      const target = computeExplorationEmphasis(i, activeIndex);
      if (snap) {
        ex.currentScale = target.scale;
        ex.currentDim = target.dimFactor;
        ex.currentAccent = target.accentStrength;
      } else {
        ex.currentScale = damp(ex.currentScale, target.scale, 8.5, dt);
        ex.currentDim = damp(ex.currentDim, target.dimFactor, 8.2, dt);
        ex.currentAccent = damp(ex.currentAccent, target.accentStrength, 8.5, dt);
      }

      ex.body.scale.setScalar(ex.currentScale);
      ex.ringMat.opacity = 0.05 + ex.currentAccent * 0.85;
      ex.labelMat.opacity = activeIndex === null ? 0.92 : i === activeIndex ? 1.0 : 0.06;

      // Strong museum-spotlight dimming keeps focused exhibit unmistakable & left UI crisp
      for (let m = 0; m < ex.stdMats.length; m++) {
        const mat = ex.stdMats[m];
        const baseCol = ex.baseStdColors[m];
        const isAccent = baseCol.equals(_orangeHex);
        mat.color.copy(_dimColor).lerp(baseCol, isAccent ? ex.currentAccent : ex.currentDim);
      }
      for (let l = 0; l < ex.lineMats.length; l++) {
        ex.lineMats[l].opacity = ex.baseLineOpacities[l] * (0.08 + 0.92 * ex.currentDim);
      }

      ex.updateLocal(elapsed, ex.currentAccent);
    });

    // Very restrained whole-hall parallax only in overview mode so focused cameras stay locked cleanly
    const targetRotY = activeIndex === null ? pointerX * 0.032 : 0;
    const targetRotX = activeIndex === null ? -pointerY * 0.01 : 0;
    group.rotation.y = snap ? targetRotY : damp(group.rotation.y, targetRotY, 4.5, dt);
    group.rotation.x = snap ? targetRotX : damp(group.rotation.x, targetRotX, 4.5, dt);
  };

  return {
    group,
    hitTargets,
    setActiveExploration: (index: number | null) => {
      activeIndex = index;
    },
    update: (elapsed: number, pointerX: number, pointerY: number) => {
      updateTimed(elapsed, pointerX, pointerY, 0.016);
    },
    updateTimed,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
