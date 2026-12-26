import * as THREE from 'three';
import {
  createComponentFocusSystem,
  createFloorDisc,
  createGridFloorTexture,
  createPanelTexture,
  type ProjectWorldHandle,
} from './worldTypes';

const _tmp = new THREE.Vector3();

// ===========================================================================
// WORLD 01 — NETSCYTHE (Dark Cybersecurity Operations Environment)
// ===========================================================================
export function buildNetScytheWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-NetScythe';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0x06080b, 0xe47a35);

  const floorTex = createGridFloorTexture('#07090d', 'rgba(130,170,210,0.18)', '#E47A35', maxAniso);
  texs.push(floorTex);
  const floorGeo = new THREE.PlaneGeometry(28, 28);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.85,
    metalness: 0.16,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  geos.push(floorGeo);
  mats.push(floorMat);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const opsDeck = createFloorDisc(4.8, 0x0e131a, 0.72, 0.3, geos, mats);
  group.add(opsDeck);

  // Subtle concentric perimeter ring markers
  const ringGeo = new THREE.TorusGeometry(4.8, 0.016, 8, isCompact ? 40 : 72);
  const innerRingG = new THREE.TorusGeometry(2.6, 0.01, 6, isCompact ? 32 : 56);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.36 });
  const innerRingMat = new THREE.MeshBasicMaterial({ color: 0x6ea0c8, transparent: true, opacity: 0.22 });
  geos.push(ringGeo, innerRingG);
  mats.push(ringMat, innerRingMat);
  const rim = new THREE.Mesh(ringGeo, ringMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.01;
  group.add(rim);
  const innerRim = new THREE.Mesh(innerRingG, innerRingMat);
  innerRim.rotation.x = Math.PI / 2;
  innerRim.position.y = 0.01;
  group.add(innerRim);

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.42, metalness: 0.65 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x768291, roughness: 0.3, metalness: 0.78 });
  const opsWallMat = new THREE.MeshStandardMaterial({ color: 0x0e131b, roughness: 0.8, metalness: 0.2 });
  const orangeGlow = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    emissive: 0xe47a35,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  });
  const warnRed = new THREE.MeshStandardMaterial({
    color: 0xc93d38,
    emissive: 0xc93d38,
    emissiveIntensity: 0.6,
    roughness: 0.28,
    metalness: 0.2,
  });
  const wireCyan = new THREE.LineBasicMaterial({ color: 0x6ea0c8, transparent: true, opacity: 0.42 });
  const wireRed = new THREE.LineBasicMaterial({ color: 0xc93d38, transparent: true, opacity: 0.75 });
  mats.push(darkMetal, steel, opsWallMat, orangeGlow, warnRed, wireCyan, wireRed);

  // BACKGROUND LAYER — Ops-room architectural columns, rear racks & overhead truss
  const colG = new THREE.BoxGeometry(0.28, 4.2, 0.28);
  const bgBeamG = new THREE.BoxGeometry(8.8, 0.16, 0.24);
  const bgRackG = new THREE.BoxGeometry(0.86, 2.5, 0.54);
  const bgRackEdgeG = new THREE.EdgesGeometry(bgRackG);
  const cableTrayG = new THREE.BoxGeometry(0.16, 0.04, 1);
  geos.push(colG, bgBeamG, bgRackG, bgRackEdgeG, cableTrayG);

  [-4.2, -1.6, 1.6, 4.2].forEach((cx) => {
    const col = new THREE.Mesh(colG, opsWallMat);
    col.position.set(cx, 2.1, -3.9);
    group.add(col);
  });
  const bgBeam = new THREE.Mesh(bgBeamG, darkMetal);
  bgBeam.position.set(0, 4.15, -3.9);
  group.add(bgBeam);

  [-3.2, -2.0, 2.0, 3.2].forEach((rx, idx) => {
    const rr = new THREE.Mesh(bgRackG, opsWallMat);
    rr.position.set(rx, 1.25, -3.35);
    rr.rotation.y = rx < 0 ? 0.22 : -0.22;
    group.add(rr);
    const rrEdge = new THREE.LineSegments(bgRackEdgeG, wireCyan);
    rrEdge.position.copy(rr.position);
    rrEdge.rotation.copy(rr.rotation);
    group.add(rrEdge);
    const ledStripG = new THREE.BoxGeometry(0.06, 1.4, 0.04);
    geos.push(ledStripG);
    const ledStrip = new THREE.Mesh(ledStripG, idx === 2 ? warnRed : orangeGlow);
    ledStrip.position.set(rx + (rx < 0 ? 0.2 : -0.2), 1.35, -3.02);
    group.add(ledStrip);
  });

  // Floor cable conduit trays connecting Core Gateway to surrounding stations
  const cableRoutes: [number, number, number, number][] = [
    [0, -0.4, -2.15, 0.35],
    [0, -0.4, 2.1, -0.1],
    [0, -0.4, -0.95, 1.65],
    [0, -0.4, 0, -3.2],
  ];
  cableRoutes.forEach(([x1, z1, x2, z2]) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const tray = new THREE.Mesh(cableTrayG, darkMetal);
    tray.scale.z = len;
    tray.position.set((x1 + x2) / 2, 0.025, (z1 + z2) / 2);
    tray.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    group.add(tray);
  });

  // Subtle volumetric light cone sweeping overhead above core
  const coneG = new THREE.ConeGeometry(2.8, 5.4, 32, 1, true);
  const coneM = new THREE.MeshBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  geos.push(coneG);
  mats.push(coneM);
  const cone = new THREE.Mesh(coneG, coneM);
  cone.position.set(0, 2.75, -0.45);
  group.add(cone);

  // COMPONENT 1 (index 1): Core Gateway & Packet Monitoring
  const coreGroup = new THREE.Group();
  coreGroup.name = 'netscythe-monitoring';
  coreGroup.position.set(0, 0, -0.45);
  const corePlinthG = new THREE.CylinderGeometry(0.88, 1.0, 0.14, 8);
  const rackG = new THREE.BoxGeometry(0.96, 2.32, 0.66);
  const rackEdgeG = new THREE.EdgesGeometry(rackG);
  const bladeG = new THREE.BoxGeometry(0.8, 0.08, 0.7);
  const ledG = new THREE.BoxGeometry(0.2, 0.028, 0.72);
  const antennaG = new THREE.CylinderGeometry(0.02, 0.032, 0.92, 8);
  geos.push(corePlinthG, rackG, rackEdgeG, bladeG, ledG, antennaG);

  const corePlinth = new THREE.Mesh(corePlinthG, darkMetal);
  corePlinth.position.y = 0.07;
  coreGroup.add(corePlinth);
  const rack = new THREE.Mesh(rackG, darkMetal);
  rack.position.y = 1.28;
  rack.castShadow = true;
  coreGroup.add(rack);
  const rackEdges = new THREE.LineSegments(rackEdgeG, wireCyan);
  rackEdges.position.copy(rack.position);
  coreGroup.add(rackEdges);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(bladeG, steel);
    blade.position.y = 0.48 + i * 0.31;
    coreGroup.add(blade);
    const led = new THREE.Mesh(ledG, i === 4 ? warnRed : orangeGlow);
    led.position.set(i % 2 === 0 ? -0.2 : 0.2, 0.48 + i * 0.31, 0);
    coreGroup.add(led);
  }
  [-0.3, 0.3].forEach((ax) => {
    const ant = new THREE.Mesh(antennaG, steel);
    ant.position.set(ax, 2.86, 0);
    coreGroup.add(ant);
  });
  group.add(coreGroup);

  // Ambient wireless topology nodes + traveling packets (environmental context)
  const nodeCoords: [number, number, number][] = [
    [-2.15, 1.25, 0.35],
    [-2.75, 1.95, -1.75],
    [-1.15, 2.55, -2.2],
    [1.4, 2.4, -2.05],
    [2.1, 1.38, -0.1],
    [2.55, 0.98, 1.55],
    [-1.75, 0.72, 1.95],
  ];
  const nodeBodyG = new THREE.OctahedronGeometry(0.22, 0);
  const nodeRingG = new THREE.TorusGeometry(0.34, 0.014, 8, 24);
  const mastG = new THREE.CylinderGeometry(0.02, 0.035, 1, 8);
  const packetG = new THREE.SphereGeometry(0.055, 8, 8);
  geos.push(nodeBodyG, nodeRingG, mastG, packetG);

  const hubVec = new THREE.Vector3(0, 1.62, -0.45);
  const linkPts: number[] = [];
  const alertPts: number[] = [];
  const packets: { mesh: THREE.Mesh; a: THREE.Vector3; b: THREE.Vector3; speed: number; phase: number }[] = [];
  const rings: THREE.Mesh[] = [];

  nodeCoords.forEach(([x, y, z], i) => {
    const pos = new THREE.Vector3(x, y, z);
    const mast = new THREE.Mesh(mastG, darkMetal);
    mast.scale.y = y;
    mast.position.set(x, y / 2, z);
    group.add(mast);
    const n = new THREE.Mesh(nodeBodyG, i === 4 ? warnRed : i % 2 === 0 ? orangeGlow : steel);
    n.position.copy(pos);
    group.add(n);
    const r = new THREE.Mesh(nodeRingG, i === 4 ? warnRed : orangeGlow);
    r.position.copy(pos);
    r.rotation.x = Math.PI / 2;
    group.add(r);
    rings.push(r);

    if (i === 4 || i === 1) {
      alertPts.push(x, y, z, hubVec.x, hubVec.y, hubVec.z);
    } else {
      linkPts.push(x, y, z, hubVec.x, hubVec.y, hubVec.z);
    }
    const next = nodeCoords[(i + 1) % nodeCoords.length];
    linkPts.push(x, y, z, next[0], next[1], next[2]);

    const pMesh = new THREE.Mesh(packetG, i === 4 ? warnRed : orangeGlow);
    group.add(pMesh);
    packets.push({ mesh: pMesh, a: pos, b: hubVec, speed: 0.34 + (i % 3) * 0.08, phase: i * 0.21 });
  });

  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkPts, 3));
  const aGeo = new THREE.BufferGeometry();
  aGeo.setAttribute('position', new THREE.Float32BufferAttribute(alertPts, 3));
  geos.push(lGeo, aGeo);
  group.add(new THREE.LineSegments(lGeo, wireCyan));
  group.add(new THREE.LineSegments(aGeo, wireRed));

  // COMPONENT 0 (index 0): Network Discovery Station (left)
  const discoveryGroup = new THREE.Group();
  discoveryGroup.name = 'netscythe-discovery';
  discoveryGroup.position.set(-2.15, 0, 0.35);
  const discBaseG = new THREE.BoxGeometry(0.68, 0.9, 0.56);
  const discPanelG = new THREE.PlaneGeometry(1.52, 0.94);
  const term1Tex = createPanelTexture(
    {
      header: 'discovery.py',
      badge: 'LAB',
      bg: '#0a0e14',
      accent: '#E47A35',
      lines: ['> Subnet scan module', '• Host discovery mapping', '• AP beacon inventory', 'ENV: Kali Linux'],
      accentBars: [0.3, 0.7, 0.5, 0.9, 0.4, 0.65],
    },
    maxAniso
  );
  texs.push(term1Tex);
  const pMat1 = new THREE.MeshBasicMaterial({ map: term1Tex, side: THREE.DoubleSide, toneMapped: false });
  geos.push(discBaseG, discPanelG);
  mats.push(pMat1);
  const discBase = new THREE.Mesh(discBaseG, darkMetal);
  discBase.position.y = 0.45;
  discBase.castShadow = true;
  discoveryGroup.add(discBase);
  const p1 = new THREE.Mesh(discPanelG, pMat1);
  p1.position.set(0, 1.98, 0);
  p1.rotation.y = 0.42;
  discoveryGroup.add(p1);
  group.add(discoveryGroup);

  // COMPONENT 2 (index 2): Attack Simulation Station (right)
  const simGroup = new THREE.Group();
  simGroup.name = 'netscythe-simulation';
  simGroup.position.set(2.1, 0, -0.1);
  const term2Tex = createPanelTexture(
    {
      header: 'packet_monitor.py',
      badge: 'ISOLATED',
      bg: '#0a0e14',
      accent: '#C93D38',
      lines: ['> Assessment exercises', '• Controlled lab tests', '• Alert path highlights', 'MODE: Kali Linux Lab'],
      accentBars: [0.6, 0.4, 0.85, 0.5, 0.95, 0.45],
    },
    maxAniso
  );
  texs.push(term2Tex);
  const pMat2 = new THREE.MeshBasicMaterial({ map: term2Tex, side: THREE.DoubleSide, toneMapped: false });
  mats.push(pMat2);
  const simBase = new THREE.Mesh(discBaseG, darkMetal);
  simBase.position.y = 0.45;
  simBase.castShadow = true;
  simGroup.add(simBase);
  const p2 = new THREE.Mesh(discPanelG, pMat2);
  p2.position.set(0, 2.04, 0);
  p2.rotation.y = -0.45;
  simGroup.add(p2);
  group.add(simGroup);

  // COMPONENT 3 (index 3): Results & Log Analysis Console (foreground left-center)
  const resultsGroup = new THREE.Group();
  resultsGroup.name = 'netscythe-results';
  resultsGroup.position.set(-0.95, 0, 1.65);
  const deskG = new THREE.BoxGeometry(1.12, 0.72, 0.48);
  const consoleFaceG = new THREE.PlaneGeometry(1.06, 0.62);
  const resTex = createPanelTexture(
    {
      width: 384,
      height: 224,
      header: 'RESULTS & LOGS',
      badge: 'PYQT',
      bg: '#0a0f16',
      accent: '#E47A35',
      lines: ['> Session log stream', '• Hosts & frame review', '• Local export ready'],
    },
    maxAniso
  );
  texs.push(resTex);
  const resMat = new THREE.MeshBasicMaterial({ map: resTex, side: THREE.DoubleSide, toneMapped: false });
  geos.push(deskG, consoleFaceG);
  mats.push(resMat);
  const resDesk = new THREE.Mesh(deskG, darkMetal);
  resDesk.position.y = 0.36;
  resDesk.castShadow = true;
  resultsGroup.add(resDesk);
  const resScreen = new THREE.Mesh(consoleFaceG, resMat);
  resScreen.position.set(0, 1.05, -0.05);
  resScreen.rotation.set(-0.22, 0.24, 0);
  resultsGroup.add(resScreen);
  group.add(resultsGroup);

  // Register components strictly matching projects.ts order
  focus.register({
    index: 0,
    componentId: 'network-discovery',
    group: discoveryGroup,
    ringPos: [-2.15, 0.04, 0.35],
    ringRadius: 0.96,
    hitHeight: 2.5,
  });
  focus.register({
    index: 1,
    componentId: 'network-monitoring',
    group: coreGroup,
    ringPos: [0, 0.04, -0.45],
    ringRadius: 1.18,
    hitHeight: 3.1,
  });
  focus.register({
    index: 2,
    componentId: 'attack-simulation',
    group: simGroup,
    ringPos: [2.1, 0.04, -0.1],
    ringRadius: 0.96,
    hitHeight: 2.5,
  });
  focus.register({
    index: 3,
    componentId: 'results-analysis',
    group: resultsGroup,
    ringPos: [-0.95, 0.04, 1.65],
    ringRadius: 0.88,
    hitHeight: 1.6,
  });

  let activeHotspot: number | null = null;

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      activeHotspot = idx;
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      rings.forEach((r, i) => {
        r.rotation.z = t * (i === activeHotspot ? 1.4 : 0.45);
      });
      packets.forEach((p) => {
        const u = (t * p.speed + p.phase) % 1;
        _tmp.lerpVectors(p.a, p.b, u);
        p.mesh.position.copy(_tmp);
        p.mesh.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.45);
      });
      cone.rotation.y = t * 0.12;
      p1.position.y = 1.98 + Math.sin(t * 1.1) * 0.035;
      p2.position.y = 2.04 + Math.cos(t * 1.0) * 0.035;
      focus.update(elapsed, dt, rm);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

// ===========================================================================
// WORLD 02 — AI-DRIVEN DIGITAL TWIN (Virtual Industrial Intelligence)
// ===========================================================================
export function buildDigitalTwinWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-DigitalTwin';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0x0b0e12, 0xe47a35);

  const floorTex = createGridFloorTexture('#0d1014', 'rgba(180,195,210,0.14)', '#E47A35', maxAniso);
  texs.push(floorTex);
  const fGeo = new THREE.PlaneGeometry(28, 28);
  const fMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88, metalness: 0.12 });
  geos.push(fGeo);
  mats.push(fMat);
  const floor = new THREE.Mesh(fGeo, fMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const concrete = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.78, metalness: 0.1 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.56, metalness: 0.5 });
  const brushed = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.32, metalness: 0.74 });
  const orange = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    emissive: 0xe47a35,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.25,
  });
  const holoWire = new THREE.LineBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.74 });
  const holoSteel = new THREE.LineBasicMaterial({ color: 0xaad0f0, transparent: true, opacity: 0.48 });
  mats.push(concrete, darkSteel, brushed, orange, holoWire, holoSteel);

  const slab = createFloorDisc(4.9, 0x1a1e23, 0.75, 0.22, geos, mats);
  group.add(slab);

  // Subtle floor zone markings around the industrial plant
  const outerTrackG = new THREE.TorusGeometry(4.9, 0.016, 8, isCompact ? 40 : 72);
  const outerTrackM = new THREE.MeshBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.3 });
  geos.push(outerTrackG);
  mats.push(outerTrackM);
  const outerTrack = new THREE.Mesh(outerTrackG, outerTrackM);
  outerTrack.rotation.x = Math.PI / 2;
  outerTrack.position.y = 0.01;
  group.add(outerTrack);

  // BACKGROUND LAYER — Industrial facility gantry, catwalk & background silos
  const pillarG = new THREE.BoxGeometry(0.18, 4.1, 0.18);
  const beamG = new THREE.BoxGeometry(7.2, 0.16, 0.22);
  const railG = new THREE.BoxGeometry(7.2, 0.05, 0.05);
  const bgSiloG = new THREE.CylinderGeometry(0.55, 0.58, 2.8, isCompact ? 14 : 24);
  geos.push(pillarG, beamG, railG, bgSiloG);

  [-3.4, 3.4].forEach((px) => {
    const pil = new THREE.Mesh(pillarG, brushed);
    pil.position.set(px, 2.05, -2.35);
    group.add(pil);
  });
  const beam = new THREE.Mesh(beamG, concrete);
  beam.position.set(0, 3.72, -2.35);
  group.add(beam);
  const catRail = new THREE.Mesh(railG, brushed);
  catRail.position.set(0, 4.08, -2.35);
  group.add(catRail);
  [-3.6, 3.8].forEach((sx) => {
    const silo = new THREE.Mesh(bgSiloG, darkSteel);
    silo.position.set(sx, 1.4, -2.9);
    group.add(silo);
  });

  // Shared industrial plant factory builder
  const buildPlant = (isHolo: boolean): THREE.Group => {
    const p = new THREE.Group();
    const bayG = new THREE.BoxGeometry(1.5, 0.95, 1.15);
    const bayEG = new THREE.EdgesGeometry(bayG);
    const cylG = new THREE.CylinderGeometry(0.42, 0.44, 1.35, isCompact ? 14 : 24);
    const cylEG = new THREE.EdgesGeometry(cylG);
    const pipeG = new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8);
    geos.push(bayG, bayEG, cylG, cylEG, pipeG);

    [-1.4, 0.2].forEach((bx) => {
      if (isHolo) {
        const w = new THREE.LineSegments(bayEG, holoSteel);
        w.position.set(bx, 0.48, -0.3);
        p.add(w);
      } else {
        const m = new THREE.Mesh(bayG, concrete);
        m.position.set(bx, 0.48, -0.3);
        m.castShadow = true;
        m.receiveShadow = true;
        p.add(m);
        const bayEdges = new THREE.LineSegments(bayEG, holoSteel);
        bayEdges.position.copy(m.position);
        p.add(bayEdges);
      }
    });
    [1.75, 2.45].forEach((tx, idx) => {
      if (isHolo) {
        const w = new THREE.LineSegments(cylEG, idx === 0 ? holoWire : holoSteel);
        w.position.set(tx, 0.68, -0.35 + idx * 0.6);
        p.add(w);
      } else {
        const t = new THREE.Mesh(cylG, idx === 0 ? brushed : concrete);
        t.position.set(tx, 0.68, -0.35 + idx * 0.6);
        t.castShadow = true;
        p.add(t);
      }
    });
    const pipeEdgeG = isHolo ? new THREE.EdgesGeometry(pipeG) : null;
    if (pipeEdgeG) geos.push(pipeEdgeG);
    const pipe = pipeEdgeG
      ? new THREE.LineSegments(pipeEdgeG, holoWire)
      : new THREE.Mesh(pipeG, brushed);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0.55, 0.86, 0.35);
    p.add(pipe);
    return p;
  };

  // COMPONENT 0: Physical System
  const physicalLayer = buildPlant(false);
  physicalLayer.name = 'dt-physical';
  group.add(physicalLayer);

  // COMPONENT 2: Mirrored Digital Model (elevated hologram)
  const holoLayer = buildPlant(true);
  holoLayer.name = 'dt-model';
  holoLayer.position.y = 2.05;
  group.add(holoLayer);

  // COMPONENT 1: Sensor Acquisition Pedestal & vertical telemetry beacons
  const sensorGroup = new THREE.Group();
  sensorGroup.name = 'dt-sensors';
  const pedG = new THREE.CylinderGeometry(0.32, 0.38, 1.05, 16);
  const beaconG = new THREE.SphereGeometry(0.085, 10, 10);
  geos.push(pedG, beaconG);
  const sensorPed = new THREE.Mesh(pedG, darkSteel);
  sensorPed.position.set(1.95, 0.52, 0.82);
  sensorPed.castShadow = true;
  sensorGroup.add(sensorPed);
  const sensorCap = new THREE.Mesh(beaconG, orange);
  sensorCap.position.set(1.95, 1.15, 0.82);
  sensorGroup.add(sensorCap);

  const beamPts: number[] = [];
  const beacons: THREE.Mesh[] = [];
  [
    [-1.4, -0.3],
    [0.2, -0.3],
    [1.75, -0.35],
    [2.45, 0.25],
  ].forEach(([x, z]) => {
    beamPts.push(x, 1.15, z, x, 2.55, z);
    const b = new THREE.Mesh(beaconG, orange);
    b.position.set(x, 1.8, z);
    sensorGroup.add(b);
    beacons.push(b);
  });
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPts, 3));
  geos.push(bGeo);
  sensorGroup.add(new THREE.LineSegments(bGeo, holoWire));
  group.add(sensorGroup);

  // COMPONENT 3: Prediction & Threat-Path Analysis Console (left foreground)
  const predGroup = new THREE.Group();
  predGroup.name = 'dt-prediction';
  predGroup.position.set(-2.35, 0, 0.9);
  const predPedG = new THREE.BoxGeometry(0.55, 0.95, 0.46);
  const predFaceG = new THREE.PlaneGeometry(1.42, 0.86);
  const predTex = createPanelTexture(
    {
      width: 384,
      height: 232,
      header: 'THREAT MODELING',
      badge: 'CONCEPT',
      bg: '#101419',
      accent: '#E47A35',
      lines: ['> Attack-path simulation', '• Policy comparison', '• Defense feedback loop'],
      accentBars: [0.35, 0.8, 0.5, 0.72, 0.45, 0.9],
    },
    maxAniso
  );
  texs.push(predTex);
  const predMat = new THREE.MeshBasicMaterial({ map: predTex, side: THREE.DoubleSide, toneMapped: false });
  geos.push(predPedG, predFaceG);
  mats.push(predMat);
  const predPed = new THREE.Mesh(predPedG, darkSteel);
  predPed.position.y = 0.48;
  predGroup.add(predPed);
  const predScreen = new THREE.Mesh(predFaceG, predMat);
  predScreen.position.set(0, 1.55, 0);
  predScreen.rotation.y = 0.46;
  predGroup.add(predScreen);
  group.add(predGroup);

  // Sweeping scan ring between physical & virtual replica
  const scanG = new THREE.TorusGeometry(2.9, 0.018, 8, isCompact ? 36 : 64);
  geos.push(scanG);
  const scanRing = new THREE.Mesh(scanG, orange);
  scanRing.rotation.x = Math.PI / 2;
  scanRing.position.y = 1.6;
  group.add(scanRing);

  // COMPONENT 4: Visualization Plaque (right)
  const visGroup = new THREE.Group();
  visGroup.name = 'dt-visualization';
  visGroup.position.set(3.05, 0, 0.6);
  const plaqueTex = createPanelTexture(
    {
      header: 'MIRRORED TOPOLOGY',
      badge: 'RESEARCH',
      bg: '#101419',
      accent: '#E47A35',
      lines: ['> Physical-to-virtual sync', '• Threat-path evaluation', '• Defense policy loop', 'SCOPE: Research Framework'],
    },
    maxAniso
  );
  texs.push(plaqueTex);
  const pG = new THREE.PlaneGeometry(1.66, 0.98);
  const pM = new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide, toneMapped: false });
  const standG = new THREE.CylinderGeometry(0.035, 0.05, 1.1, 10);
  geos.push(pG, standG);
  mats.push(pM);
  const visStand = new THREE.Mesh(standG, brushed);
  visStand.position.y = 0.55;
  visGroup.add(visStand);
  const plaque = new THREE.Mesh(pG, pM);
  plaque.position.y = 1.52;
  plaque.rotation.y = -0.46;
  visGroup.add(plaque);
  group.add(visGroup);

  focus.register({
    index: 0,
    componentId: 'physical-system',
    group: physicalLayer,
    ringPos: [-0.6, 0.04, -0.2],
    ringRadius: 2.15,
    hitPos: [-0.85, 0.72, -0.2],
    hitRadius: 1.55,
    hitHeight: 1.4,
    scaleOnFocus: false,
  });
  focus.register({
    index: 1,
    componentId: 'sensor-acquisition',
    group: sensorGroup,
    ringPos: [1.95, 0.04, 0.82],
    ringRadius: 0.78,
    hitPos: [1.95, 1.25, 0.3],
    hitRadius: 0.9,
    hitHeight: 2.2,
    scaleOnFocus: false,
  });
  focus.register({
    index: 2,
    componentId: 'digital-model',
    group: holoLayer,
    ringPos: [0.2, 2.02, -0.2],
    ringRadius: 2.25,
    hitPos: [0, 2.55, -0.25],
    hitRadius: 1.9,
    hitHeight: 1.35,
    scaleOnFocus: false,
  });
  focus.register({
    index: 3,
    componentId: 'prediction-analysis',
    group: predGroup,
    ringPos: [-2.35, 0.04, 0.9],
    ringRadius: 0.88,
    hitHeight: 2.1,
  });
  focus.register({
    index: 4,
    componentId: 'visualization',
    group: visGroup,
    ringPos: [3.05, 0.04, 0.6],
    ringRadius: 0.88,
    hitHeight: 2.1,
  });

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      holoLayer.position.y = 2.02 + Math.sin(t * 0.9) * 0.055;
      scanRing.position.y = 1.55 + Math.sin(t * 1.15) * 0.42;
      scanRing.rotation.z = t * 0.18;
      beacons.forEach((b, i) => {
        const u = (t * 0.45 + i * 0.25) % 1;
        b.position.y = 1.15 + u * 1.38;
      });
      focus.update(elapsed, dt, rm);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

// ===========================================================================
// WORLD 03 — GROWTHSTACK (Digital Media & Learning Studio)
// ===========================================================================
export function buildGrowthStackWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-GrowthStack';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0x0b0b0e, 0xe47a35);

  const floorG = new THREE.PlaneGeometry(26, 26);
  const floorM = new THREE.MeshStandardMaterial({ color: 0x09090c, roughness: 0.9, metalness: 0.1 });
  geos.push(floorG);
  mats.push(floorM);
  const floor = new THREE.Mesh(floorG, floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const deck = createFloorDisc(4.8, 0x131319, 0.72, 0.25, geos, mats);
  group.add(deck);

  const stageMat = new THREE.MeshStandardMaterial({ color: 0x1e1e26, roughness: 0.48, metalness: 0.42 });
  const acousticMat = new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.82, metalness: 0.12 });
  const aluminum = new THREE.MeshStandardMaterial({ color: 0x9c9ca4, roughness: 0.28, metalness: 0.78 });
  const orange = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    emissive: 0xe47a35,
    emissiveIntensity: 0.4,
    roughness: 0.34,
    metalness: 0.18,
  });
  const wire = new THREE.LineBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.65 });
  mats.push(stageMat, acousticMat, aluminum, orange, wire);

  // BACKGROUND LAYER — Curved studio acoustic slat backdrop wall & light truss
  const slatG = new THREE.BoxGeometry(0.18, 3.6, 0.12);
  geos.push(slatG);
  const slatCount = isCompact ? 11 : 17;
  for (let i = 0; i < slatCount; i++) {
    const a = -0.78 + (i / (slatCount - 1)) * 1.56;
    const s = new THREE.Mesh(slatG, i % 4 === 0 ? stageMat : acousticMat);
    s.position.set(Math.sin(a) * 3.8, 1.8, -Math.cos(a) * 2.9);
    s.rotation.y = a;
    group.add(s);
  }
  const trussG = new THREE.TorusGeometry(2.65, 0.04, 8, isCompact ? 32 : 56, Math.PI);
  geos.push(trussG);
  const truss = new THREE.Mesh(trussG, aluminum);
  truss.rotation.x = Math.PI / 2;
  truss.rotation.z = Math.PI;
  truss.position.set(0, 3.22, -0.65);
  group.add(truss);

  // Curved panoramic array of 3 studio monitors
  const screenSpecs = [
    {
      name: 'gs-access',
      compIdx: 3,
      compId: 'access-control',
      header: 'REST API & RBAC',
      badge: '15 ROUTES',
      lines: ['> 77 Express Endpoints', '• 3 Admin Permission Tiers', '• Route Authorization', '• Analytics & Access'],
      accentBars: [0.55, 0.85, 0.7, 0.95, 0.6, 0.8, 0.45],
      pos: [-2.25, 1.85, -0.7] as [number, number, number],
      rotY: 0.42,
      w: 1.9,
      h: 1.25,
    },
    {
      name: 'gs-video',
      compIdx: 2,
      compId: 'video-delivery',
      header: 'BUNNY STREAM PIPELINE',
      badge: 'MEDIA',
      lines: ['> Video Transcoding Flow', '• Adaptive Delivery', '• Course Playback Sync', 'STATUS: Completed Build'],
      accentBars: [0.4, 0.65, 0.9, 0.75, 0.55, 0.85, 0.7, 0.92],
      pos: [0, 2.02, -1.35] as [number, number, number],
      rotY: 0,
      w: 2.55,
      h: 1.56,
    },
    {
      name: 'gs-admin',
      compIdx: 4,
      compId: 'administration',
      header: 'POSTGRES / PRISMA',
      badge: '15 TABLES',
      lines: ['> Relational Migrations', '• Courses & Lessons', '• Enrollments & Roles', '• Creator Governance'],
      accentBars: [0.7, 0.5, 0.9, 0.65, 0.75, 0.4, 0.82],
      pos: [2.25, 1.85, -0.7] as [number, number, number],
      rotY: -0.42,
      w: 1.9,
      h: 1.25,
    },
  ];

  const screenMeshes: THREE.Group[] = [];
  screenSpecs.forEach((sc) => {
    const sg = new THREE.Group();
    sg.name = sc.name;
    sg.position.set(sc.pos[0], sc.pos[1], sc.pos[2]);
    sg.rotation.y = sc.rotY;

    const frameG = new THREE.BoxGeometry(sc.w + 0.14, sc.h + 0.14, 0.09);
    const faceG = new THREE.PlaneGeometry(sc.w, sc.h);
    const postG = new THREE.CylinderGeometry(0.045, 0.06, sc.pos[1] - sc.h / 2 + 0.1, 12);
    geos.push(frameG, faceG, postG);

    const frame = new THREE.Mesh(frameG, stageMat);
    frame.castShadow = true;
    sg.add(frame);

    const tex = createPanelTexture(
      {
        header: sc.header,
        badge: sc.badge,
        bg: '#14141b',
        accent: '#E47A35',
        lines: sc.lines,
        accentBars: sc.accentBars,
      },
      maxAniso
    );
    texs.push(tex);
    const fm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    mats.push(fm);
    const face = new THREE.Mesh(faceG, fm);
    face.position.z = 0.05;
    sg.add(face);

    const post = new THREE.Mesh(postG, aluminum);
    post.position.set(0, -sc.h / 2 - (sc.pos[1] - sc.h / 2) / 2, -0.02);
    sg.add(post);

    group.add(sg);
    screenMeshes.push(sg);

    focus.register({
      index: sc.compIdx,
      componentId: sc.compId,
      group: sg,
      ringPos: [sc.pos[0], 0.04, sc.pos[2]],
      ringRadius: sc.compIdx === 2 ? 1.35 : 1.05,
      hitPos: [sc.pos[0], sc.pos[1], sc.pos[2]],
      hitRadius: sc.compIdx === 2 ? 1.35 : 1.08,
      hitHeight: 1.85,
      activeScale: 1.04,
    });
  });

  // COMPONENT 0: Foreground Authentication Control Console (left-front)
  const authGroup = new THREE.Group();
  authGroup.name = 'gs-auth';
  authGroup.position.set(-1.35, 0, 1.35);
  const authDeskG = new THREE.BoxGeometry(1.18, 0.72, 0.56);
  const authTex = createPanelTexture(
    {
      width: 320,
      height: 192,
      header: 'AUTH GATEWAY',
      badge: 'JWT',
      bg: '#16161d',
      accent: '#E47A35',
      lines: ['> Session verification', '• Bcrypt password hash', '• Role claim guard'],
    },
    maxAniso
  );
  texs.push(authTex);
  const authFaceG = new THREE.PlaneGeometry(1.06, 0.62);
  const authFaceM = new THREE.MeshBasicMaterial({ map: authTex, toneMapped: false });
  geos.push(authDeskG, authFaceG);
  mats.push(authFaceM);
  const authDesk = new THREE.Mesh(authDeskG, stageMat);
  authDesk.position.y = 0.36;
  authDesk.castShadow = true;
  authGroup.add(authDesk);
  const authFace = new THREE.Mesh(authFaceG, authFaceM);
  authFace.position.set(0, 1.04, -0.06);
  authFace.rotation.set(-0.2, 0.25, 0);
  authGroup.add(authFace);
  group.add(authGroup);

  focus.register({
    index: 0,
    componentId: 'authentication',
    group: authGroup,
    ringPos: [-1.35, 0.04, 1.35],
    ringRadius: 0.9,
    hitHeight: 1.65,
  });

  // COMPONENT 1: Foreground layered course-module cards (right-front)
  const coursesGroup = new THREE.Group();
  coursesGroup.name = 'gs-courses';
  coursesGroup.position.set(1.2, 0, 0.95);
  const moduleCards: THREE.Mesh[] = [];
  const cardG = new THREE.BoxGeometry(0.76, 0.48, 0.055);
  const cardStripG = new THREE.BoxGeometry(0.76, 0.045, 0.062);
  const cardTex = createPanelTexture(
    {
      width: 256,
      height: 160,
      header: 'LESSON MODULE',
      bg: '#16161d',
      border: 'rgba(228,122,53,0.4)',
      accent: '#E47A35',
      lines: ['> Video Unit', '• Notes & Quiz'],
    },
    maxAniso
  );
  texs.push(cardTex);
  const cardFaceG = new THREE.PlaneGeometry(0.7, 0.4);
  const cardFaceM = new THREE.MeshBasicMaterial({ map: cardTex, toneMapped: false });
  geos.push(cardG, cardStripG, cardFaceG);
  mats.push(cardFaceM);
  for (let i = 0; i < 3; i++) {
    const cm = new THREE.Mesh(cardG, stageMat);
    cm.position.set(-0.78 + i * 0.78, 0.72 + (i % 2) * 0.16, (i - 1) * -0.14);
    cm.rotation.y = (1 - i) * 0.18;
    const strip = new THREE.Mesh(cardStripG, i === 1 ? orange : aluminum);
    strip.position.y = 0.22;
    cm.add(strip);
    const face = new THREE.Mesh(cardFaceG, cardFaceM);
    face.position.set(0, -0.02, 0.03);
    cm.add(face);
    coursesGroup.add(cm);
    moduleCards.push(cm);
  }
  group.add(coursesGroup);

  focus.register({
    index: 1,
    componentId: 'course-management',
    group: coursesGroup,
    ringPos: [1.2, 0.04, 0.95],
    ringRadius: 1.2,
    hitHeight: 1.5,
  });

  // Traveling content distribution pulses along curved arc
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.3, 1.12, 0.0),
    new THREE.Vector3(-0.9, 0.98, 0.65),
    new THREE.Vector3(0.9, 0.98, 0.65),
    new THREE.Vector3(2.3, 1.12, 0.0),
  ]);
  const railGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
  geos.push(railGeo);
  group.add(new THREE.Line(railGeo, wire));

  const pulseG = new THREE.BoxGeometry(0.14, 0.09, 0.05);
  geos.push(pulseG);
  const pulses: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const pm = new THREE.Mesh(pulseG, orange);
    group.add(pm);
    pulses.push(pm);
  }

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      pulses.forEach((p, i) => {
        const u = (t * 0.24 + i * 0.25) % 1;
        curve.getPointAt(u, _tmp);
        p.position.copy(_tmp);
        p.rotation.y = u * 0.8;
      });
      moduleCards.forEach((c, i) => {
        c.position.y = 0.72 + (i % 2) * 0.16 + Math.sin(t * 1.1 + i * 0.7) * 0.035;
      });
      screenMeshes[1].position.y = 2.02 + Math.sin(t * 0.6) * 0.02;
      focus.update(elapsed, dt, rm);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

// ===========================================================================
// WORLD 04 — ANPR (Dark Cinematic Roadway & Vision Pipeline)
// ===========================================================================
export function buildANPRWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-ANPR';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0x07090d, 0xe47a35);

  // Expanded roadway extending cleanly into horizon fog
  const roadG = new THREE.PlaneGeometry(6.2, 26);
  const roadM = new THREE.MeshStandardMaterial({ color: 0x10141a, roughness: 0.42, metalness: 0.28 });
  const shoulderG = new THREE.PlaneGeometry(28, 28);
  const shoulderM = new THREE.MeshStandardMaterial({ color: 0x07090d, roughness: 0.92, metalness: 0.05 });
  geos.push(roadG, shoulderG);
  mats.push(roadM, shoulderM);
  const shoulder = new THREE.Mesh(shoulderG, shoulderM);
  shoulder.rotation.x = -Math.PI / 2;
  shoulder.position.y = -0.02;
  group.add(shoulder);

  const road = new THREE.Mesh(roadG, roadM);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.0;
  road.receiveShadow = true;
  group.add(road);

  // Solid edge lines & center dashed lane markings
  const edgeLineG = new THREE.PlaneGeometry(0.1, 26);
  const stripeG = new THREE.PlaneGeometry(0.11, 0.95);
  const stripeM = new THREE.MeshBasicMaterial({ color: 0xd8dce2, transparent: true, opacity: 0.5 });
  const edgeM = new THREE.MeshBasicMaterial({ color: 0xc2cbd6, transparent: true, opacity: 0.34 });
  geos.push(edgeLineG, stripeG);
  mats.push(stripeM, edgeM);
  [-2.85, 2.85].forEach((ex) => {
    const el = new THREE.Mesh(edgeLineG, edgeM);
    el.rotation.x = -Math.PI / 2;
    el.position.set(ex, 0.012, 0);
    group.add(el);
  });
  for (let z = -11; z <= 11; z += 2.2) {
    const s = new THREE.Mesh(stripeG, stripeM);
    s.rotation.x = -Math.PI / 2;
    s.position.set(0, 0.015, z);
    group.add(s);
  }

  // Painted orange detection zone box on the asphalt
  const dzPts = new Float32Array([
    -1.25, 0.02, -0.5, 1.25, 0.02, -0.5,
    1.25, 0.02, -0.5, 1.25, 0.02, 2.2,
    1.25, 0.02, 2.2, -1.25, 0.02, 2.2,
    -1.25, 0.02, 2.2, -1.25, 0.02, -0.5,
  ]);
  const dzG = new THREE.BufferGeometry();
  dzG.setAttribute('position', new THREE.BufferAttribute(dzPts, 3));
  const orangeWire = new THREE.LineBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.95 });
  const trackWire = new THREE.LineBasicMaterial({ color: 0x8db6e0, transparent: true, opacity: 0.78 });
  geos.push(dzG);
  mats.push(orangeWire, trackWire);
  group.add(new THREE.LineSegments(dzG, orangeWire));

  const steel = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.4, metalness: 0.72 });
  const darkPaint = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.28, metalness: 0.78 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xc2c8cf, roughness: 0.24, metalness: 0.85 });
  const headGlow = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const tailGlow = new THREE.MeshBasicMaterial({ color: 0xe47a35 });
  mats.push(steel, darkPaint, silver, headGlow, tailGlow);

  // BACKGROUND LAYER — Guardrails & receding streetlights along both shoulders
  const railBarG = new THREE.BoxGeometry(0.1, 0.14, 20);
  const poleG = new THREE.CylinderGeometry(0.05, 0.065, 3.8, 8);
  const armG = new THREE.BoxGeometry(0.95, 0.06, 0.08);
  const lampG = new THREE.BoxGeometry(0.28, 0.05, 0.12);
  geos.push(railBarG, poleG, armG, lampG);
  [-3.35, 3.35].forEach((gx) => {
    const gr = new THREE.Mesh(railBarG, steel);
    gr.position.set(gx, 0.46, -1.5);
    group.add(gr);
  });
  [-6.8, -2.8, 1.8].forEach((lz) => {
    [-3.65, 3.65].forEach((lx) => {
      const pole = new THREE.Mesh(poleG, steel);
      pole.position.set(lx, 1.9, lz);
      group.add(pole);
      const arm = new THREE.Mesh(armG, steel);
      arm.position.set(lx + (lx < 0 ? 0.44 : -0.44), 3.75, lz);
      group.add(arm);
      const lamp = new THREE.Mesh(lampG, headGlow);
      lamp.position.set(lx + (lx < 0 ? 0.82 : -0.82), 3.7, lz);
      group.add(lamp);
    });
  });

  // Distant background vehicle silhouette for highway scale
  const distCarG = new THREE.BoxGeometry(1.35, 0.68, 2.5);
  const distCarM = new THREE.MeshStandardMaterial({ color: 0x161b23, roughness: 0.5, metalness: 0.5 });
  geos.push(distCarG);
  mats.push(distCarM);
  const distCar = new THREE.Mesh(distCarG, distCarM);
  distCar.position.set(1.45, 0.36, -7.8);
  group.add(distCar);

  // COMPONENT 0: Overhead Gantry & YOLO Vehicle Detection Rig
  const gantryGroup = new THREE.Group();
  gantryGroup.name = 'anpr-vehicle';
  const pilG = new THREE.BoxGeometry(0.24, 3.35, 0.24);
  const spanG = new THREE.BoxGeometry(6.4, 0.24, 0.28);
  const camBoxG = new THREE.BoxGeometry(0.36, 0.26, 0.46);
  geos.push(pilG, spanG, camBoxG);
  [-3.05, 3.05].forEach((px) => {
    const p = new THREE.Mesh(pilG, steel);
    p.position.set(px, 1.67, -1.8);
    gantryGroup.add(p);
  });
  const span = new THREE.Mesh(spanG, steel);
  span.position.set(0, 3.28, -1.8);
  gantryGroup.add(span);
  [-0.55, 0.55].forEach((cx) => {
    const camBox = new THREE.Mesh(camBoxG, darkPaint);
    camBox.position.set(cx, 2.98, -1.55);
    camBox.rotation.x = 0.45;
    gantryGroup.add(camBox);
  });
  const fovConeG = new THREE.ConeGeometry(2.2, 3.9, isCompact ? 16 : 32, 1, true);
  const fovConeM = new THREE.MeshBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.055,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  geos.push(fovConeG);
  mats.push(fovConeM);
  const fovCone = new THREE.Mesh(fovConeG, fovConeM);
  fovCone.position.set(0, 1.68, -0.35);
  fovCone.rotation.x = 0.46;
  gantryGroup.add(fovCone);
  group.add(gantryGroup);

  // Stylized multi-part composite sedan car gliding through detection corridor
  const car = new THREE.Group();
  car.position.set(0, 0, 0.35);
  const chassisG = new THREE.BoxGeometry(1.52, 0.46, 3.1);
  const cabinG = new THREE.BoxGeometry(1.32, 0.42, 1.55);
  const wheelG = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 18);
  const lightBarG = new THREE.BoxGeometry(0.36, 0.08, 0.05);
  const glassG = new THREE.BoxGeometry(1.34, 0.24, 1.48);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.15, metalness: 0.88 });
  geos.push(chassisG, cabinG, wheelG, lightBarG, glassG);
  mats.push(glassM);

  const chassis = new THREE.Mesh(chassisG, darkPaint);
  chassis.position.y = 0.48;
  chassis.castShadow = true;
  car.add(chassis);
  const cabin = new THREE.Mesh(cabinG, silver);
  cabin.position.set(0, 0.88, -0.18);
  cabin.castShadow = true;
  car.add(cabin);
  const glassBand = new THREE.Mesh(glassG, glassM);
  glassBand.position.set(0, 0.88, -0.18);
  car.add(glassBand);
  [
    [-0.78, 0.28, 0.95],
    [0.78, 0.28, 0.95],
    [-0.78, 0.28, -0.95],
    [0.78, 0.28, -0.95],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelG, steel);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    car.add(w);
  });
  [-0.5, 0.5].forEach((lx) => {
    const hl = new THREE.Mesh(lightBarG, headGlow);
    hl.position.set(lx, 0.52, 1.55);
    car.add(hl);
    const tl = new THREE.Mesh(lightBarG, tailGlow);
    tl.position.set(lx, 0.54, -1.55);
    car.add(tl);
  });

  // Corner-bracket YOLO 3D bounding box tightly framing vehicle
  const bw = 0.96, bh = 0.72, bd = 1.75, tk = 0.28;
  const boxPts: number[] = [];
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sy) => {
      [-1, 1].forEach((sz) => {
        const x = sx * bw, y = 0.68 + sy * bh, z = sz * bd;
        boxPts.push(x, y, z, x - sx * tk, y, z);
        boxPts.push(x, y, z, x, y - sy * tk, z);
        boxPts.push(x, y, z, x, y, z - sz * tk);
      });
    });
  });
  const bboxG = new THREE.BufferGeometry();
  bboxG.setAttribute('position', new THREE.Float32BufferAttribute(boxPts, 3));
  geos.push(bboxG);
  car.add(new THREE.LineSegments(bboxG, orangeWire));
  group.add(car);

  // COMPONENT 2: Plate Detection / Crop Zone on vehicle front bumper
  const plateGroup = new THREE.Group();
  plateGroup.name = 'anpr-plate';
  const plateG = new THREE.BoxGeometry(0.48, 0.15, 0.04);
  const laserG = new THREE.PlaneGeometry(1.9, 0.08);
  const laserM = new THREE.MeshBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });
  geos.push(plateG, laserG);
  mats.push(laserM);
  const carPlate = new THREE.Mesh(plateG, headGlow);
  carPlate.position.set(0, 0.36, 1.56);
  plateGroup.add(carPlate);
  const laser = new THREE.Mesh(laserG, laserM);
  laser.position.set(0, 0.45, 1.76);
  plateGroup.add(laser);
  car.add(plateGroup);

  // COMPONENT 1: DeepSORT Trajectory Corridor
  const trackGroup = new THREE.Group();
  trackGroup.name = 'anpr-tracking';
  const trajPts = new Float32Array([
    -0.36, 0.14, -4.8, -0.36, 0.14, 0.4,
    0.36, 0.14, -4.8, 0.36, 0.14, 0.4,
    0, 0.14, -4.8, 0, 0.14, 0.4,
  ]);
  const trajG = new THREE.BufferGeometry();
  trajG.setAttribute('position', new THREE.BufferAttribute(trajPts, 3));
  geos.push(trajG);
  trackGroup.add(new THREE.LineSegments(trajG, trackWire));
  const tickG = new THREE.BoxGeometry(0.84, 0.04, 0.06);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x8db6e0, transparent: true, opacity: 0.55 });
  geos.push(tickG);
  mats.push(tickMat);
  for (let i = 0; i < 4; i++) {
    const tkMesh = new THREE.Mesh(tickG, tickMat);
    tkMesh.position.set(0, 0.14, -4.0 + i * 1.15);
    trackGroup.add(tkMesh);
  }
  group.add(trackGroup);

  // COMPONENT 3: EasyOCR Readout Panel (right)
  const ocrGroup = new THREE.Group();
  ocrGroup.name = 'anpr-ocr';
  ocrGroup.position.set(1.85, 0, 0.2);
  const plateTex = createPanelTexture(
    {
      header: 'EASYOCR READOUT',
      badge: 'RECORDED DEMO',
      bg: '#0c1018',
      accent: '#E47A35',
      lines: ['> YOLO Box: vehicle', '• DeepSORT ID: track_01', '• Plate: SAMPLE-PLATE', 'MODE: Demo Video Flow'],
    },
    maxAniso
  );
  texs.push(plateTex);
  const oG = new THREE.PlaneGeometry(1.72, 1.02);
  const oM = new THREE.MeshBasicMaterial({ map: plateTex, side: THREE.DoubleSide, toneMapped: false });
  const postG = new THREE.CylinderGeometry(0.03, 0.045, 1.1, 8);
  geos.push(oG, postG);
  mats.push(oM);
  const ocrPost = new THREE.Mesh(postG, steel);
  ocrPost.position.y = 0.55;
  ocrGroup.add(ocrPost);
  const overlay = new THREE.Mesh(oG, oM);
  overlay.position.y = 1.58;
  overlay.rotation.y = -0.35;
  ocrGroup.add(overlay);
  group.add(ocrGroup);

  // COMPONENT 4: Roadside Result Aggregation Kiosk (left shoulder)
  const resultsGroup = new THREE.Group();
  resultsGroup.name = 'anpr-results';
  resultsGroup.position.set(-2.15, 0, 0.65);
  const kBaseG = new THREE.BoxGeometry(0.58, 0.92, 0.44);
  const kFaceG = new THREE.PlaneGeometry(1.38, 0.84);
  const kTex = createPanelTexture(
    {
      width: 384,
      height: 232,
      header: 'PIPELINE OUTPUT',
      badge: 'DEMO LOG',
      bg: '#0c1018',
      accent: '#E47A35',
      lines: ['> Track ID → Plate text', '• Frame de-duplication', '• Structured demo rows'],
    },
    maxAniso
  );
  texs.push(kTex);
  const kMat = new THREE.MeshBasicMaterial({ map: kTex, side: THREE.DoubleSide, toneMapped: false });
  geos.push(kBaseG, kFaceG);
  mats.push(kMat);
  const kBase = new THREE.Mesh(kBaseG, darkPaint);
  kBase.position.y = 0.46;
  resultsGroup.add(kBase);
  const kScreen = new THREE.Mesh(kFaceG, kMat);
  kScreen.position.y = 1.42;
  kScreen.rotation.y = 0.42;
  resultsGroup.add(kScreen);
  group.add(resultsGroup);

  focus.register({
    index: 0,
    componentId: 'vehicle-detection',
    group: gantryGroup,
    ringPos: [0, 0.04, -1.8],
    ringRadius: 2.3,
    hitPos: [0, 2.55, -1.75],
    hitRadius: 1.5,
    hitHeight: 1.65,
    scaleOnFocus: false,
  });
  focus.register({
    index: 1,
    componentId: 'object-tracking',
    group: trackGroup,
    ringPos: [0, 0.04, -1.8],
    ringRadius: 1.15,
    hitPos: [-0.3, 0.45, -1.4],
    hitRadius: 1.1,
    hitHeight: 0.9,
    scaleOnFocus: false,
  });
  focus.register({
    index: 2,
    componentId: 'plate-detection',
    group: plateGroup,
    ringPos: [0, 0.04, 1.55],
    ringRadius: 0.85,
    hitPos: [0, 0.55, 1.35],
    hitRadius: 0.85,
    hitHeight: 0.95,
    scaleOnFocus: false,
  });
  focus.register({
    index: 3,
    componentId: 'ocr-recognition',
    group: ocrGroup,
    ringPos: [1.85, 0.04, 0.2],
    ringRadius: 0.95,
    hitHeight: 2.2,
  });
  focus.register({
    index: 4,
    componentId: 'result-processing',
    group: resultsGroup,
    ringPos: [-2.15, 0.04, 0.65],
    ringRadius: 0.88,
    hitHeight: 2.0,
  });

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      car.position.z = rm ? 0.35 : Math.sin(t * 0.65) * 0.95 + 0.15;
      laser.position.y = 0.22 + (Math.sin(t * 2.8) * 0.5 + 0.5) * 0.52;
      overlay.position.y = 1.58 + Math.sin(t * 1.1) * 0.035;
      focus.update(elapsed, dt, rm);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
