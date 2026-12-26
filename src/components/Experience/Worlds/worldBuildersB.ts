import * as THREE from 'three';
import {
  createComponentFocusSystem,
  createFloorDisc,
  createPanelTexture,
  type ProjectWorldHandle,
} from './worldTypes';

const _tmp = new THREE.Vector3();

// ===========================================================================
// WORLD 05 — PPF CAFE (Warm Sunlit Modern Cafe Operations)
// ===========================================================================
export function buildPPFCafeWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-PPFCafe';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0xefeae2, 0xd8722b);

  // Warm limestone & oak architectural cafe diorama
  const floorG = new THREE.PlaneGeometry(26, 26);
  const floorM = new THREE.MeshStandardMaterial({ color: 0xe6dfd4, roughness: 0.9, metalness: 0.0 });
  geos.push(floorG);
  mats.push(floorM);
  const floor = new THREE.Mesh(floorG, floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const deck = createFloorDisc(4.65, 0xd9cebe, 0.85, 0.02, geos, mats);
  group.add(deck);

  const oak = new THREE.MeshStandardMaterial({ color: 0x8a5e3c, roughness: 0.72, metalness: 0.04 });
  const darkWalnut = new THREE.MeshStandardMaterial({ color: 0x4b3220, roughness: 0.68, metalness: 0.05 });
  const creamStone = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.62, metalness: 0.02 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc99c58, roughness: 0.28, metalness: 0.82 });
  const charcoal = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.45, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.28,
  });
  const warmAccent = new THREE.MeshStandardMaterial({
    color: 0xd8722b,
    emissive: 0xd8722b,
    emissiveIntensity: 0.26,
    roughness: 0.36,
    metalness: 0.12,
  });
  const warmWire = new THREE.LineBasicMaterial({ color: 0xd8722b, transparent: true, opacity: 0.8 });
  mats.push(oak, darkWalnut, creamStone, brass, charcoal, glass, warmAccent, warmWire);

  // BACKGROUND LAYER — Back wall + side architectural wing walls + rear shelf & canisters
  const wallG = new THREE.BoxGeometry(6.4, 3.15, 0.18);
  const wingG = new THREE.BoxGeometry(0.18, 3.15, 2.35);
  const shelfG = new THREE.BoxGeometry(5.2, 0.06, 0.32);
  const jarG = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12);
  geos.push(wallG, wingG, shelfG, jarG);
  const wall = new THREE.Mesh(wallG, creamStone);
  wall.position.set(0, 1.58, -1.72);
  wall.receiveShadow = true;
  group.add(wall);

  [-3.12, 3.12].forEach((wx) => {
    const wing = new THREE.Mesh(wingG, creamStone);
    wing.position.set(wx, 1.42, -0.95);
    wing.scale.set(1, 0.9, 0.72);
    wing.receiveShadow = true;
    group.add(wing);
  });

  const shelf = new THREE.Mesh(shelfG, oak);
  shelf.position.set(0, 1.38, -1.48);
  group.add(shelf);
  [-1.95, -1.65, -0.35, 0.0, 0.35, 1.75].forEach((jx, idx) => {
    const jar = new THREE.Mesh(jarG, idx % 2 === 0 ? charcoal : brass);
    jar.position.set(jx, 1.52, -1.46);
    group.add(jar);
  });

  // Warm wall sconces flanking menu boards
  const sconceG = new THREE.CylinderGeometry(0.06, 0.08, 0.24, 12);
  geos.push(sconceG);
  [-2.4, 2.4].forEach((sx) => {
    const sc = new THREE.Mesh(sconceG, brass);
    sc.position.set(sx, 2.15, -1.56);
    group.add(sc);
  });

  // Subtle bistro cafe high-table & stool silhouette on right foreground flank
  const bistroTopG = new THREE.CylinderGeometry(0.42, 0.42, 0.045, 24);
  const bistroLegG = new THREE.CylinderGeometry(0.035, 0.045, 0.78, 12);
  const stoolSeatG = new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16);
  const stoolLegG = new THREE.CylinderGeometry(0.02, 0.025, 0.54, 8);
  geos.push(bistroTopG, bistroLegG, stoolSeatG, stoolLegG);
  const bTableTop = new THREE.Mesh(bistroTopG, oak);
  bTableTop.position.set(2.95, 0.78, 1.25);
  bTableTop.castShadow = true;
  group.add(bTableTop);
  const bTableLeg = new THREE.Mesh(bistroLegG, charcoal);
  bTableLeg.position.set(2.95, 0.39, 1.25);
  group.add(bTableLeg);
  const stool = new THREE.Mesh(stoolSeatG, creamStone);
  stool.position.set(3.45, 0.54, 1.55);
  group.add(stool);
  const sLeg = new THREE.Mesh(stoolLegG, charcoal);
  sLeg.position.set(3.45, 0.27, 1.55);
  group.add(sLeg);

  // Slatted oak counter with cream marble countertop (architectural centerpiece)
  const counterBaseG = new THREE.BoxGeometry(3.95, 0.94, 0.94);
  const counterTopG = new THREE.BoxGeometry(4.12, 0.08, 1.12);
  const slatG = new THREE.BoxGeometry(0.06, 0.88, 0.04);
  geos.push(counterBaseG, counterTopG, slatG);
  const counterBase = new THREE.Mesh(counterBaseG, darkWalnut);
  counterBase.position.set(0, 0.47, 0.2);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  group.add(counterBase);
  const counterTop = new THREE.Mesh(counterTopG, creamStone);
  counterTop.position.set(0, 0.98, 0.2);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  group.add(counterTop);
  const slatCount = isCompact ? 12 : 20;
  for (let i = 0; i < slatCount; i++) {
    const s = new THREE.Mesh(slatG, oak);
    s.position.set(-1.78 + (i / (slatCount - 1)) * 3.56, 0.46, 0.68);
    group.add(s);
  }

  // Hanging brass pendant lamps anchored to slim overhead rail
  const railG = new THREE.BoxGeometry(3.4, 0.06, 0.08);
  const cordG = new THREE.CylinderGeometry(0.01, 0.01, 0.44, 8);
  const shadeG = new THREE.ConeGeometry(0.24, 0.2, 18, 1, true);
  const bulbG = new THREE.SphereGeometry(0.055, 10, 10);
  geos.push(railG, cordG, shadeG, bulbG);
  const rail = new THREE.Mesh(railG, charcoal);
  rail.position.set(0, 3.16, 0.48);
  group.add(rail);
  [-1.25, 0, 1.25].forEach((lx) => {
    const cord = new THREE.Mesh(cordG, charcoal);
    cord.position.set(lx, 2.94, 0.48);
    group.add(cord);
    const shade = new THREE.Mesh(shadeG, brass);
    shade.position.set(lx, 2.7, 0.48);
    group.add(shade);
    const bulb = new THREE.Mesh(bulbG, warmAccent);
    bulb.position.set(lx, 2.64, 0.48);
    group.add(bulb);
  });

  // COMPONENT 0: Menu Board (left back wall)
  const menuGroup = new THREE.Group();
  menuGroup.name = 'cafe-menu';
  menuGroup.position.set(-1.1, 2.08, -1.6);
  const menuTex1 = createPanelTexture(
    {
      header: 'MENU / ESPRESSO',
      bg: '#231e1a',
      border: 'rgba(201,156,88,0.45)',
      accent: '#E47A35',
      fg: '#F6F0E6',
      muted: '#C2B4A1',
      lines: ['• Flat White', '• Cappuccino', '• Pour Over', '• Cold Brew'],
    },
    maxAniso
  );
  texs.push(menuTex1);
  const mbG = new THREE.PlaneGeometry(1.62, 0.98);
  const mbM1 = new THREE.MeshBasicMaterial({ map: menuTex1, toneMapped: false });
  geos.push(mbG);
  mats.push(mbM1);
  menuGroup.add(new THREE.Mesh(mbG, mbM1));
  group.add(menuGroup);

  // COMPONENT 4: Sales & RLS Reporting Board (right back wall)
  const reportGroup = new THREE.Group();
  reportGroup.name = 'cafe-reports';
  reportGroup.position.set(1.1, 2.08, -1.6);
  const menuTex2 = createPanelTexture(
    {
      header: 'SERVERLESS POS',
      badge: 'RLS',
      bg: '#231e1a',
      border: 'rgba(201,156,88,0.45)',
      accent: '#E47A35',
      fg: '#F6F0E6',
      muted: '#C2B4A1',
      lines: ['> 59 API Routes', '• Public / Staff / Admin', '• 20 Tables (RLS)', '• 46/46 Unit Tests'],
    },
    maxAniso
  );
  texs.push(menuTex2);
  const mbM2 = new THREE.MeshBasicMaterial({ map: menuTex2, toneMapped: false });
  mats.push(mbM2);
  reportGroup.add(new THREE.Mesh(mbG, mbM2));
  group.add(reportGroup);

  // COMPONENT 1: Order Processing (Espresso machine, cup, pickup tray & pastry case)
  const orderGroup = new THREE.Group();
  orderGroup.name = 'cafe-orders';
  const espBodyG = new THREE.BoxGeometry(0.68, 0.44, 0.46);
  const espHeadG = new THREE.BoxGeometry(0.62, 0.14, 0.12);
  const cupG = new THREE.CylinderGeometry(0.065, 0.048, 0.1, 14);
  const caseG = new THREE.BoxGeometry(0.78, 0.34, 0.46);
  const trayG = new THREE.BoxGeometry(0.56, 0.03, 0.38);
  geos.push(espBodyG, espHeadG, cupG, caseG, trayG);
  const esp = new THREE.Mesh(espBodyG, brass);
  esp.position.set(-1.12, 1.24, 0.12);
  esp.castShadow = true;
  orderGroup.add(esp);
  const espHead = new THREE.Mesh(espHeadG, charcoal);
  espHead.position.set(-1.12, 1.28, 0.36);
  orderGroup.add(espHead);
  const cup = new THREE.Mesh(cupG, creamStone);
  cup.position.set(-1.12, 1.08, 0.44);
  orderGroup.add(cup);
  const pastryCase = new THREE.Mesh(caseG, glass);
  pastryCase.position.set(-0.2, 1.19, 0.2);
  orderGroup.add(pastryCase);
  const tray = new THREE.Mesh(trayG, brass);
  tray.position.set(-0.2, 1.04, 0.2);
  orderGroup.add(tray);
  group.add(orderGroup);

  // COMPONENT 2: Billing POS Terminal
  const billingGroup = new THREE.Group();
  billingGroup.name = 'cafe-billing';
  const posStandG = new THREE.BoxGeometry(0.14, 0.26, 0.14);
  const posScreenG = new THREE.BoxGeometry(0.58, 0.39, 0.04);
  geos.push(posStandG, posScreenG);
  const posStand = new THREE.Mesh(posStandG, charcoal);
  posStand.position.set(0.95, 1.15, 0.22);
  billingGroup.add(posStand);
  const posScreen = new THREE.Mesh(posScreenG, charcoal);
  posScreen.position.set(0.95, 1.38, 0.25);
  posScreen.rotation.x = -0.35;
  billingGroup.add(posScreen);
  const posFaceG = new THREE.PlaneGeometry(0.52, 0.33);
  const posFaceTex = createPanelTexture(
    {
      width: 256,
      height: 160,
      header: 'ORDER #042',
      bg: '#1c1a17',
      accent: '#E47A35',
      lines: ['Flat White x1', 'Paid · Verified'],
    },
    maxAniso
  );
  texs.push(posFaceTex);
  const posFaceM = new THREE.MeshBasicMaterial({ map: posFaceTex, toneMapped: false });
  geos.push(posFaceG);
  mats.push(posFaceM);
  const posFace = new THREE.Mesh(posFaceG, posFaceM);
  posFace.position.set(0, 0, 0.025);
  posScreen.add(posFace);
  group.add(billingGroup);

  // COMPONENT 3: Payment Reader & Thermal Receipt Unit
  const payGroup = new THREE.Group();
  payGroup.name = 'cafe-payment';
  const printerG = new THREE.BoxGeometry(0.24, 0.16, 0.28);
  const receiptG = new THREE.BoxGeometry(0.12, 0.14, 0.012);
  const readerG = new THREE.BoxGeometry(0.15, 0.08, 0.22);
  geos.push(printerG, receiptG, readerG);
  const printer = new THREE.Mesh(printerG, charcoal);
  printer.position.set(1.52, 1.1, 0.18);
  payGroup.add(printer);
  const receipt = new THREE.Mesh(receiptG, creamStone);
  receipt.position.set(1.52, 1.24, 0.14);
  receipt.rotation.x = -0.25;
  payGroup.add(receipt);
  const reader = new THREE.Mesh(readerG, warmAccent);
  reader.position.set(1.58, 1.06, 0.45);
  payGroup.add(reader);
  group.add(payGroup);

  // Order workflow token path (Espresso → Tray → POS → Payment)
  const flowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 1.48, 0.35),
    new THREE.Vector3(-0.18, 1.66, 0.52),
    new THREE.Vector3(0.95, 1.56, 0.38),
    new THREE.Vector3(1.56, 1.32, 0.42),
  ]);
  const flowGeo = new THREE.BufferGeometry().setFromPoints(flowCurve.getPoints(32));
  geos.push(flowGeo);
  group.add(new THREE.Line(flowGeo, warmWire));
  const tokenG = new THREE.SphereGeometry(0.06, 10, 10);
  geos.push(tokenG);
  const token = new THREE.Mesh(tokenG, warmAccent);
  group.add(token);

  focus.register({
    index: 0,
    componentId: 'menu-management',
    group: menuGroup,
    ringPos: [-1.1, 2.08, -1.52],
    ringRadius: 0.92,
    hitPos: [-1.1, 2.08, -1.55],
    hitRadius: 0.95,
    hitHeight: 1.2,
    scaleOnFocus: false,
  });
  focus.register({
    index: 1,
    componentId: 'order-processing',
    group: orderGroup,
    ringPos: [-0.8, 1.03, 0.25],
    ringRadius: 0.88,
    hitPos: [-1.05, 1.24, 0.2],
    hitRadius: 0.82,
    hitHeight: 1.1,
    scaleOnFocus: false,
  });
  focus.register({
    index: 2,
    componentId: 'billing',
    group: billingGroup,
    ringPos: [0.95, 1.03, 0.25],
    ringRadius: 0.46,
    hitPos: [0.95, 1.32, 0.25],
    hitRadius: 0.52,
    hitHeight: 0.95,
    scaleOnFocus: false,
  });
  focus.register({
    index: 3,
    componentId: 'payment-management',
    group: payGroup,
    ringPos: [1.55, 1.03, 0.3],
    ringRadius: 0.36,
    hitPos: [1.55, 1.12, 0.3],
    hitRadius: 0.42,
    hitHeight: 0.72,
    scaleOnFocus: false,
  });
  focus.register({
    index: 4,
    componentId: 'sales-reporting',
    group: reportGroup,
    ringPos: [1.1, 2.08, -1.52],
    ringRadius: 0.92,
    hitPos: [1.1, 2.08, -1.55],
    hitRadius: 0.95,
    hitHeight: 1.2,
    scaleOnFocus: false,
  });

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      const u = (t * 0.28) % 1;
      flowCurve.getPointAt(u, _tmp);
      token.position.copy(_tmp);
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
// WORLD 06 — SECURE FILE TRANSFER (Two Vaults + Segmented Transit Tunnel)
// ===========================================================================
export function buildSecureTransferWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-SecureFileTransfer';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0x080b10, 0xe47a35);

  const floorG = new THREE.PlaneGeometry(28, 28);
  const floorM = new THREE.MeshStandardMaterial({ color: 0x0a0e14, roughness: 0.88, metalness: 0.14 });
  geos.push(floorG);
  mats.push(floorM);
  const floor = new THREE.Mesh(floorG, floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const bayMat = new THREE.MeshStandardMaterial({ color: 0x161d26, roughness: 0.42, metalness: 0.6 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x10151c, roughness: 0.58, metalness: 0.45 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xadb8c4, roughness: 0.28, metalness: 0.8 });
  const orange = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    emissive: 0xe47a35,
    emissiveIntensity: 0.48,
    roughness: 0.3,
    metalness: 0.22,
  });
  const wireBlue = new THREE.LineBasicMaterial({ color: 0x7ea6cc, transparent: true, opacity: 0.48 });
  mats.push(bayMat, frameMat, silver, orange, wireBlue);

  // BACKGROUND LAYER — Architectural network corridor framing pillars & floor cable tray
  const pilG = new THREE.BoxGeometry(0.22, 3.6, 0.22);
  const trayG = new THREE.BoxGeometry(6.8, 0.05, 0.72);
  const railG = new THREE.BoxGeometry(3.8, 0.06, 0.06);
  geos.push(pilG, trayG, railG);
  [-3.8, -1.6, 1.6, 3.8].forEach((px) => {
    const p = new THREE.Mesh(pilG, frameMat);
    p.position.set(px, 1.8, -2.55);
    group.add(p);
  });
  const tray = new THREE.Mesh(trayG, frameMat);
  tray.position.set(0, 0.025, 0);
  group.add(tray);

  // Structural cradle rails supporting the octagonal transmission tunnel
  [-0.5, 0.5].forEach((rz) => {
    const rail = new THREE.Mesh(railG, silver);
    rail.position.set(0, 0.7, rz);
    group.add(rail);
  });

  // Two separated digital vault architectures (Sender & Receiver)
  const buildVault = (name: string, x: number, header: string, badge: string): THREE.Group => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, 0, 0);
    const padG = new THREE.CylinderGeometry(1.18, 1.28, 0.12, 8);
    const archG = new THREE.BoxGeometry(1.14, 2.34, 1.38);
    const archEdge = new THREE.EdgesGeometry(archG);
    const slotG = new THREE.BoxGeometry(0.18, 0.06, 0.96);
    geos.push(padG, archG, archEdge, slotG);

    const pad = new THREE.Mesh(padG, bayMat);
    pad.position.y = 0.06;
    v.add(pad);
    const body = new THREE.Mesh(archG, bayMat);
    body.position.y = 1.28;
    body.castShadow = true;
    v.add(body);
    const archEdges = new THREE.LineSegments(archEdge, wireBlue);
    archEdges.position.copy(body.position);
    v.add(archEdges);
    for (let s = 0; s < 4; s++) {
      const slot = new THREE.Mesh(slotG, s === 0 ? orange : silver);
      slot.position.set(x < 0 ? 0.52 : -0.52, 0.7 + s * 0.42, 0);
      v.add(slot);
    }

    const panelTex = createPanelTexture(
      {
        width: 384,
        height: 240,
        header,
        badge,
        bg: '#0c121a',
        accent: '#E47A35',
        lines:
          x < 0
            ? ['> Dispatch payload', '• Chunk sequence', 'STATE: Sending']
            : ['> Incoming stream', '• Arrival check', 'STATE: Received'],
      },
      maxAniso
    );
    texs.push(panelTex);
    const pG = new THREE.PlaneGeometry(1.38, 0.86);
    const pM = new THREE.MeshBasicMaterial({ map: panelTex, side: THREE.DoubleSide, toneMapped: false });
    geos.push(pG);
    mats.push(pM);
    const panel = new THREE.Mesh(pG, pM);
    panel.position.set(x < 0 ? 0.65 : -0.65, 2.9, 0.12);
    panel.rotation.y = x < 0 ? 0.24 : -0.24;
    v.add(panel);
    group.add(v);
    return v;
  };

  // COMPONENT 1: Sender Bay & COMPONENT 4: Receiver Bay
  const senderGroup = buildVault('sft-sender', -2.55, 'SENDER BAY', 'SOURCE');
  const receiverGroup = buildVault('sft-receiver', 2.55, 'RECEIVER BAY', 'TARGET');

  // COMPONENT 0: Foreground File Selection Console (left)
  const selGroup = new THREE.Group();
  selGroup.name = 'sft-selection';
  selGroup.position.set(-3.1, 0, 0.95);
  const selBaseG = new THREE.BoxGeometry(0.62, 0.78, 0.48);
  const selFaceG = new THREE.PlaneGeometry(1.12, 0.68);
  const selTex = createPanelTexture(
    {
      width: 320,
      height: 192,
      header: 'FILE SELECT',
      badge: 'QUEUE',
      bg: '#0c121a',
      accent: '#E47A35',
      lines: ['> Target payload staged', '• Header metadata ready', '• Ready for dispatch'],
    },
    maxAniso
  );
  texs.push(selTex);
  const selMat = new THREE.MeshBasicMaterial({ map: selTex, side: THREE.DoubleSide, toneMapped: false });
  geos.push(selBaseG, selFaceG);
  mats.push(selMat);
  const selBase = new THREE.Mesh(selBaseG, bayMat);
  selBase.position.y = 0.39;
  selGroup.add(selBase);
  const selScreen = new THREE.Mesh(selFaceG, selMat);
  selScreen.position.y = 1.24;
  selScreen.rotation.y = 0.4;
  selGroup.add(selScreen);
  group.add(selGroup);

  // COMPONENT 2: Central segmented octagonal transmission tunnel
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'sft-tunnel';
  const ringCount = isCompact ? 7 : 11;
  const ringG = new THREE.TorusGeometry(0.68, 0.024, 8, 8);
  const fileG = new THREE.BoxGeometry(0.42, 0.56, 0.08);
  geos.push(ringG, fileG);
  const tunnelRings: THREE.Mesh[] = [];
  for (let i = 0; i < ringCount; i++) {
    const rm = new THREE.MeshStandardMaterial({
      color: 0x5c7288,
      emissive: 0xe47a35,
      emissiveIntensity: 0.06,
      roughness: 0.3,
      metalness: 0.72,
    });
    mats.push(rm);
    const r = new THREE.Mesh(ringG, rm);
    r.rotation.y = Math.PI / 2;
    r.position.set(-1.7 + (i / (ringCount - 1)) * 3.1, 1.32, 0);
    tunnelGroup.add(r);
    tunnelRings.push(r);
  }
  const files: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(fileG, i === 0 ? orange : silver);
    f.position.set(-1.7 + i * 1.35, 1.32, 0);
    tunnelGroup.add(f);
    files.push(f);
  }
  group.add(tunnelGroup);

  // COMPONENT 3: Integrity Verification Gate Ring (right entrance before Receiver)
  const checkGroup = new THREE.Group();
  checkGroup.name = 'sft-integrity';
  checkGroup.position.set(1.55, 0, 0);
  const gateRingG = new THREE.TorusGeometry(0.84, 0.045, 10, 8);
  const gatePostG = new THREE.BoxGeometry(0.08, 0.55, 0.14);
  geos.push(gateRingG, gatePostG);
  const gateRing = new THREE.Mesh(gateRingG, orange);
  gateRing.rotation.y = Math.PI / 2;
  gateRing.position.y = 1.32;
  checkGroup.add(gateRing);
  const gatePost = new THREE.Mesh(gatePostG, silver);
  gatePost.position.y = 0.28;
  checkGroup.add(gatePost);
  group.add(checkGroup);

  focus.register({
    index: 0,
    componentId: 'file-selection',
    group: selGroup,
    ringPos: [-3.1, 0.04, 0.95],
    ringRadius: 0.72,
    hitHeight: 1.75,
  });
  focus.register({
    index: 1,
    componentId: 'transfer-initiation',
    group: senderGroup,
    ringPos: [-2.55, 0.04, 0],
    ringRadius: 1.38,
    hitHeight: 3.1,
  });
  focus.register({
    index: 2,
    componentId: 'transmission',
    group: tunnelGroup,
    ringPos: [-0.15, 0.04, 0],
    ringRadius: 1.35,
    hitPos: [0, 1.32, 0],
    hitRadius: 1.35,
    hitHeight: 1.65,
    scaleOnFocus: false,
  });
  focus.register({
    index: 3,
    componentId: 'integrity-verification',
    group: checkGroup,
    ringPos: [1.55, 0.04, 0],
    ringRadius: 0.85,
    hitPos: [1.55, 1.32, 0],
    hitRadius: 0.75,
    hitHeight: 1.85,
  });
  focus.register({
    index: 4,
    componentId: 'file-reception',
    group: receiverGroup,
    ringPos: [2.55, 0.04, 0],
    ringRadius: 1.38,
    hitHeight: 3.1,
  });

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      files.forEach((f, i) => {
        const u = (t * 0.24 + i / files.length) % 1;
        f.position.x = -1.85 + u * 3.7;
        f.rotation.y = u * Math.PI * 0.5;
        f.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.35);
      });
      tunnelRings.forEach((r, i) => {
        const rx = r.position.x;
        let near = 0;
        files.forEach((f) => {
          const d = Math.abs(f.position.x - rx);
          if (d < 0.7) near = Math.max(near, 1 - d / 0.7);
        });
        const m = r.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = Math.max(m.emissiveIntensity * 0.85, 0.04 + near * 0.72);
        r.rotation.x = t * 0.14 + i * 0.12;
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
// WORLD 07 — GYANBOOSTER (Bright Contemporary Education Ecosystem)
// ===========================================================================
export function buildGyanBoosterWorld(
  maxAniso: number,
  _isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-GyanBooster';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0xeceff1, 0xe47a35);

  const floorG = new THREE.PlaneGeometry(26, 26);
  const floorM = new THREE.MeshStandardMaterial({ color: 0xe6e9ec, roughness: 0.9, metalness: 0.0 });
  geos.push(floorG);
  mats.push(floorM);
  const floor = new THREE.Mesh(floorG, floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const deck = createFloorDisc(4.7, 0xd8dde2, 0.84, 0.04, geos, mats);
  group.add(deck);

  const slate = new THREE.MeshStandardMaterial({ color: 0x2f363d, roughness: 0.5, metalness: 0.25 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf7f8f9, roughness: 0.65, metalness: 0.04 });
  const wallTint = new THREE.MeshStandardMaterial({ color: 0xe1e5e9, roughness: 0.85, metalness: 0.02 });
  const accent = new THREE.MeshStandardMaterial({
    color: 0xe47a35,
    emissive: 0xe47a35,
    emissiveIntensity: 0.22,
    roughness: 0.36,
    metalness: 0.14,
  });
  const archLine = new THREE.LineBasicMaterial({ color: 0xe47a35, transparent: true, opacity: 0.82 });
  mats.push(slate, ivory, wallTint, accent, archLine);

  // BACKGROUND LAYER — Clean contemporary architectural arches behind Admin hub
  const archG = new THREE.TorusGeometry(2.85, 0.09, 10, 48, Math.PI);
  const backColG = new THREE.BoxGeometry(0.24, 2.8, 0.24);
  geos.push(archG, backColG);
  const bgArch = new THREE.Mesh(archG, ivory);
  bgArch.position.set(0, 0.5, -2.9);
  group.add(bgArch);
  [-2.85, 2.85].forEach((bx) => {
    const col = new THREE.Mesh(backColG, wallTint);
    col.position.set(bx, 1.4, -2.9);
    group.add(col);
  });

  // Floor pathway strips connecting Auth → Student / Parent → Admin
  const pathPts = new Float32Array([
    0, 0.02, 1.55, -1.85, 0.02, 0.55,
    0, 0.02, 1.55, 1.85, 0.02, 0.55,
    -1.85, 0.02, 0.55, 0, 0.02, -1.25,
    1.85, 0.02, 0.55, 0, 0.02, -1.25,
    0, 0.02, -1.25, 0, 0.02, -2.15,
  ]);
  const pathG = new THREE.BufferGeometry();
  pathG.setAttribute('position', new THREE.BufferAttribute(pathPts, 3));
  geos.push(pathG);
  group.add(new THREE.LineSegments(pathG, archLine));

  // COMPONENT 0: Foreground Authentication Pedestal
  const authGroup = new THREE.Group();
  authGroup.name = 'gb-auth';
  authGroup.position.set(0, 0, 1.55);
  const authColG = new THREE.CylinderGeometry(0.3, 0.36, 0.56, 20);
  const authBadgeG = new THREE.OctahedronGeometry(0.18, 0);
  geos.push(authColG, authBadgeG);
  const authCol = new THREE.Mesh(authColG, slate);
  authCol.position.y = 0.28;
  authCol.castShadow = true;
  authGroup.add(authCol);
  const authBadge = new THREE.Mesh(authBadgeG, accent);
  authBadge.position.y = 0.84;
  authGroup.add(authBadge);
  group.add(authGroup);

  // Role Stations matching projects.ts indices: Student & Faculty=1, Parent/Driver/Guard=2, Admin & 29 Modules=3
  const roles = [
    {
      compIdx: 1,
      compId: 'student-management',
      name: 'gb-student',
      pos: [-1.85, 0, 0.55] as [number, number, number],
      h: 0.36,
      header: 'STUDENT · FACULTY',
      badge: '2 OF 6 ROLES',
      lines: ['• React & Mobile clients', '• Schedules & coursework', '• Isolated role routes'],
      rotY: 0.42,
    },
    {
      compIdx: 3,
      compId: 'administration',
      name: 'gb-admin',
      pos: [0, 0, -1.25] as [number, number, number],
      h: 0.78,
      header: 'FASTAPI · ADMIN',
      badge: '219 ENDPOINTS',
      lines: ['> 29 FastAPI modules', '• 33 migrated PG tables', '• 6-role RBAC · SQLAlchemy'],
      rotY: 0,
    },
    {
      compIdx: 2,
      compId: 'parent-portal',
      name: 'gb-parent',
      pos: [1.85, 0, 0.55] as [number, number, number],
      h: 0.36,
      header: 'PARENT · OPS',
      badge: '3 OF 6 ROLES',
      lines: ['• OTP parent auth', '• Driver transport routes', '• Guard entry workflows'],
      rotY: -0.42,
    },
  ];

  const bookG = new THREE.BoxGeometry(0.28, 0.06, 0.2);
  geos.push(bookG);

  roles.forEach((role, i) => {
    const rg = new THREE.Group();
    rg.name = role.name;
    rg.position.set(role.pos[0], 0, role.pos[2]);

    const platG = new THREE.CylinderGeometry(0.95, 1.05, role.h, 32);
    const deskG = new THREE.BoxGeometry(1.18, 0.1, 0.56);
    const screenG = new THREE.BoxGeometry(1.48, 0.92, 0.06);
    geos.push(platG, deskG, screenG);

    const plat = new THREE.Mesh(platG, i === 1 ? slate : ivory);
    plat.position.y = role.h / 2;
    plat.receiveShadow = true;
    plat.castShadow = true;
    rg.add(plat);

    const desk = new THREE.Mesh(deskG, i === 1 ? accent : slate);
    desk.position.set(0, role.h + 0.52, 0.12);
    desk.castShadow = true;
    rg.add(desk);

    // Subtle contextual props (books/tablet on desks)
    const prop = new THREE.Mesh(bookG, i === 1 ? ivory : accent);
    prop.position.set(-0.34, role.h + 0.6, 0.14);
    prop.rotation.y = 0.22;
    rg.add(prop);

    const screenHolder = new THREE.Group();
    screenHolder.position.set(0, role.h + (i === 1 ? 1.48 : 1.24), -0.2);
    screenHolder.rotation.y = role.rotY;

    const frame = new THREE.Mesh(screenG, slate);
    frame.castShadow = true;
    screenHolder.add(frame);

    const tex = createPanelTexture(
      {
        width: 384,
        height: 240,
        header: role.header,
        badge: role.badge,
        bg: '#ffffff',
        border: 'rgba(47,54,61,0.28)',
        accent: '#E47A35',
        fg: '#1D2329',
        muted: '#5D6670',
        lines: role.lines,
      },
      maxAniso
    );
    texs.push(tex);
    const fgG = new THREE.PlaneGeometry(1.4, 0.84);
    const fgM = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    geos.push(fgG);
    mats.push(fgM);
    const face = new THREE.Mesh(fgG, fgM);
    face.position.z = 0.036;
    screenHolder.add(face);
    rg.add(screenHolder);

    group.add(rg);
    focus.register({
      index: role.compIdx,
      componentId: role.compId,
      group: rg,
      ringPos: [role.pos[0], 0.04, role.pos[2]],
      ringRadius: 1.18,
      hitPos: [role.pos[0], role.h + 0.85, role.pos[2]],
      hitRadius: 1.05,
      hitHeight: 2.25,
    });
  });

  // COMPONENT 4: Shared Database & API Core Plinth behind Admin
  const dbGroup = new THREE.Group();
  dbGroup.name = 'gb-db';
  dbGroup.position.set(0, 0, -2.55);
  const dbDiscG = new THREE.CylinderGeometry(0.64, 0.64, 0.2, 28);
  const dbRingG = new THREE.TorusGeometry(0.66, 0.022, 8, 36);
  geos.push(dbDiscG, dbRingG);
  for (let d = 0; d < 3; d++) {
    const disc = new THREE.Mesh(dbDiscG, d === 1 ? slate : ivory);
    disc.position.y = 0.36 + d * 0.3;
    disc.castShadow = true;
    dbGroup.add(disc);
    const dr = new THREE.Mesh(dbRingG, accent);
    dr.rotation.x = Math.PI / 2;
    dr.position.y = 0.36 + d * 0.3;
    dbGroup.add(dr);
  }
  group.add(dbGroup);

  focus.register({
    index: 0,
    componentId: 'authentication',
    group: authGroup,
    ringPos: [0, 0.04, 1.55],
    ringRadius: 0.64,
    hitHeight: 1.45,
  });
  focus.register({
    index: 4,
    componentId: 'database-api',
    group: dbGroup,
    ringPos: [0, 0.04, -2.25],
    ringRadius: 0.94,
    hitHeight: 1.9,
  });

  // Arched sync paths connecting Student ↔ Admin ↔ Parent
  const c1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.4, 1.3, 0.25),
    new THREE.Vector3(-0.75, 2.15, -0.45),
    new THREE.Vector3(-0.2, 1.75, -1.05),
  ]);
  const c2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 1.75, -1.05),
    new THREE.Vector3(0.75, 2.15, -0.45),
    new THREE.Vector3(1.4, 1.3, 0.25),
  ]);
  const g1 = new THREE.BufferGeometry().setFromPoints(c1.getPoints(24));
  const g2 = new THREE.BufferGeometry().setFromPoints(c2.getPoints(24));
  geos.push(g1, g2);
  group.add(new THREE.Line(g1, archLine));
  group.add(new THREE.Line(g2, archLine));

  const orbG = new THREE.SphereGeometry(0.075, 10, 10);
  geos.push(orbG);
  const o1 = new THREE.Mesh(orbG, accent);
  const o2 = new THREE.Mesh(orbG, accent);
  group.add(o1, o2);

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      c1.getPointAt((t * 0.3) % 1, _tmp);
      o1.position.copy(_tmp);
      c2.getPointAt((t * 0.3 + 0.5) % 1, _tmp);
      o2.position.copy(_tmp);
      authBadge.rotation.y = t * 0.65;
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
// WORLD 08 — NIVAN (Calm Stone Sanctuary for Focus & Habits)
// ===========================================================================
export function buildNivanWorld(
  maxAniso: number,
  isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-Nivan';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0xe9e6e0, 0xd8722b);

  const floorG = new THREE.PlaneGeometry(26, 26);
  const floorM = new THREE.MeshStandardMaterial({ color: 0xe4e0d8, roughness: 0.94, metalness: 0.0 });
  geos.push(floorG);
  mats.push(floorM);
  const floor = new THREE.Mesh(floorG, floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const stone = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.78, metalness: 0.02 });
  const warmStone = new THREE.MeshStandardMaterial({ color: 0xeae4da, roughness: 0.86, metalness: 0.01 });
  const warmWood = new THREE.MeshStandardMaterial({ color: 0xb09373, roughness: 0.72, metalness: 0.02 });
  const sageCharcoal = new THREE.MeshStandardMaterial({ color: 0x3b423d, roughness: 0.55, metalness: 0.14 });
  const whisperOrange = new THREE.MeshStandardMaterial({
    color: 0xd8722b,
    emissive: 0xd8722b,
    emissiveIntensity: 0.18,
    roughness: 0.42,
    metalness: 0.1,
  });
  mats.push(stone, warmStone, warmWood, sageCharcoal, whisperOrange);

  // Subtle calm backdrop travertine arch screen preserving generous negative space
  const screenWallG = new THREE.BoxGeometry(5.2, 2.55, 0.14);
  const vaseG = new THREE.CylinderGeometry(0.11, 0.16, 0.36, 16);
  const stemG = new THREE.CylinderGeometry(0.012, 0.014, 0.48, 6);
  geos.push(screenWallG, vaseG, stemG);
  const backdrop = new THREE.Mesh(screenWallG, warmStone);
  backdrop.position.set(0, 1.28, -1.65);
  backdrop.receiveShadow = true;
  group.add(backdrop);
  const vase = new THREE.Mesh(vaseG, stone);
  vase.position.set(-1.95, 0.72, -0.78);
  group.add(vase);
  const stem = new THREE.Mesh(stemG, sageCharcoal);
  stem.position.set(-1.95, 1.04, -0.78);
  stem.rotation.z = 0.08;
  group.add(stem);

  // Serene low pale-stone sanctuary platform / desk
  const deskG = new THREE.BoxGeometry(4.5, 0.24, 2.35);
  const baseG = new THREE.BoxGeometry(3.25, 0.36, 1.55);
  geos.push(deskG, baseG);
  const base = new THREE.Mesh(baseG, warmWood);
  base.position.set(0, 0.18, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const desk = new THREE.Mesh(deskG, stone);
  desk.position.set(0, 0.42, 0);
  desk.castShadow = true;
  desk.receiveShadow = true;
  group.add(desk);

  // COMPONENT 0: Goal Intention Slate (front-center)
  const goalGroup = new THREE.Group();
  goalGroup.name = 'nivan-goals';
  goalGroup.position.set(0, 0.56, 0.65);
  const tabletG = new THREE.BoxGeometry(1.18, 0.04, 0.58);
  const goalTex = createPanelTexture(
    {
      width: 320,
      height: 160,
      header: 'TODAY · GOALS',
      bg: '#fbf8f3',
      border: 'rgba(59,66,61,0.18)',
      accent: '#D8722B',
      fg: '#2B302C',
      muted: '#6E736F',
      lines: ['• One calm priority', '• Deep focus block'],
    },
    maxAniso
  );
  texs.push(goalTex);
  const goalFaceG = new THREE.PlaneGeometry(1.1, 0.5);
  const goalFaceM = new THREE.MeshBasicMaterial({ map: goalTex, toneMapped: false });
  geos.push(tabletG, goalFaceG);
  mats.push(goalFaceM);
  const tablet = new THREE.Mesh(tabletG, stone);
  tablet.rotation.x = -0.18;
  goalGroup.add(tablet);
  const goalFace = new THREE.Mesh(goalFaceG, goalFaceM);
  goalFace.rotation.x = -Math.PI / 2 - 0.18;
  goalFace.position.y = 0.025;
  goalGroup.add(goalFace);
  group.add(goalGroup);

  // COMPONENT 1: Machined calm concentric Focus Timer ring dial with delicate ticks
  const timerGroup = new THREE.Group();
  timerGroup.name = 'nivan-focus';
  timerGroup.position.set(0, 1.48, -0.55);
  const outerRingG = new THREE.TorusGeometry(0.72, 0.032, 12, isCompact ? 40 : 72);
  const innerRingG = new THREE.TorusGeometry(0.56, 0.012, 8, isCompact ? 32 : 56);
  const tickG = new THREE.BoxGeometry(0.016, 0.075, 0.02);
  const handG = new THREE.BoxGeometry(0.024, 0.46, 0.024);
  const postG = new THREE.CylinderGeometry(0.028, 0.04, 0.48, 12);
  geos.push(outerRingG, innerRingG, tickG, handG, postG);

  const outerRing = new THREE.Mesh(outerRingG, sageCharcoal);
  outerRing.castShadow = true;
  timerGroup.add(outerRing);
  const innerRing = new THREE.Mesh(innerRingG, warmWood);
  timerGroup.add(innerRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tk = new THREE.Mesh(tickG, i % 3 === 0 ? whisperOrange : sageCharcoal);
    tk.position.set(Math.sin(a) * 0.64, Math.cos(a) * 0.64, 0.018);
    tk.rotation.z = -a;
    timerGroup.add(tk);
  }
  const handPivot = new THREE.Group();
  const hand = new THREE.Mesh(handG, whisperOrange);
  hand.position.y = 0.22;
  handPivot.add(hand);
  timerGroup.add(handPivot);
  const timerStand = new THREE.Mesh(postG, sageCharcoal);
  timerStand.position.y = -0.82;
  timerGroup.add(timerStand);
  group.add(timerGroup);

  // COMPONENT 2: Minimal layered journal pages & resting brass pen at left
  const journalGroup = new THREE.Group();
  journalGroup.name = 'nivan-journal';
  const jTex = createPanelTexture(
    {
      width: 320,
      height: 220,
      header: 'DAILY JOURNAL',
      badge: 'IN DEV',
      bg: '#fbf8f3',
      border: 'rgba(59,66,61,0.2)',
      accent: '#D8722B',
      fg: '#2B302C',
      muted: '#6E736F',
      lines: ['Quiet focus session', '• Clear priorities', '• Evening reflection'],
    },
    maxAniso
  );
  texs.push(jTex);
  const pageG = new THREE.BoxGeometry(1.05, 0.03, 0.72);
  const pageFaceG = new THREE.PlaneGeometry(0.98, 0.66);
  const penG = new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8);
  const pageFaceM = new THREE.MeshBasicMaterial({ map: jTex, toneMapped: false });
  geos.push(pageG, pageFaceG, penG);
  mats.push(pageFaceM);

  const page1 = new THREE.Mesh(pageG, stone);
  page1.position.set(-1.18, 0.62, 0.32);
  page1.rotation.set(0.08, 0.24, 0);
  journalGroup.add(page1);
  const page2 = new THREE.Mesh(pageG, stone);
  page2.position.set(-1.12, 0.76, 0.26);
  page2.rotation.set(0.16, 0.14, 0);
  const pageFace = new THREE.Mesh(pageFaceG, pageFaceM);
  pageFace.rotation.x = -Math.PI / 2;
  pageFace.position.y = 0.018;
  page2.add(pageFace);
  journalGroup.add(page2);
  const pen = new THREE.Mesh(penG, whisperOrange);
  pen.rotation.set(Math.PI / 2, 0, -0.35);
  pen.position.set(-1.72, 0.56, 0.44);
  journalGroup.add(pen);
  group.add(journalGroup);

  // COMPONENT 3: Ascending serene Habit Progression blocks at right
  const habitGroup = new THREE.Group();
  habitGroup.name = 'nivan-habits';
  const habitBlocks: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const h = 0.18 + i * 0.14;
    const bg = new THREE.BoxGeometry(0.16, h, 0.42);
    geos.push(bg);
    const bm = new THREE.Mesh(bg, i === 4 ? whisperOrange : i % 2 === 0 ? warmWood : sageCharcoal);
    bm.position.set(0.86 + i * 0.21, 0.54 + h / 2, 0.22);
    bm.castShadow = true;
    habitGroup.add(bm);
    habitBlocks.push(bm);
  }
  group.add(habitGroup);

  focus.register({
    index: 0,
    componentId: 'goal-management',
    group: goalGroup,
    ringPos: [0, 0.55, 0.65],
    ringRadius: 0.62,
    hitPos: [0, 0.64, 0.65],
    hitRadius: 0.68,
    hitHeight: 0.55,
  });
  focus.register({
    index: 1,
    componentId: 'focus-sessions',
    group: timerGroup,
    ringPos: [0, 0.55, -0.55],
    ringRadius: 0.8,
    hitPos: [0, 1.48, -0.55],
    hitRadius: 0.85,
    hitHeight: 1.75,
  });
  focus.register({
    index: 2,
    componentId: 'journal',
    group: journalGroup,
    ringPos: [-1.18, 0.55, 0.3],
    ringRadius: 0.72,
    hitPos: [-1.18, 0.78, 0.28],
    hitRadius: 0.75,
    hitHeight: 0.9,
  });
  focus.register({
    index: 3,
    componentId: 'habit-tracking',
    group: habitGroup,
    ringPos: [1.28, 0.55, 0.22],
    ringRadius: 0.74,
    hitPos: [1.26, 0.88, 0.22],
    hitRadius: 0.78,
    hitHeight: 1.15,
    scaleOnFocus: false,
  });

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.5 : elapsed;
      handPivot.rotation.z = -t * 0.18;
      page2.position.y = 0.76 + Math.sin(t * 0.75) * 0.022;
      habitBlocks.forEach((b, i) => {
        const pulse = Math.sin(t * 0.8 + i * 0.5) * 0.022;
        b.scale.y = 1 + pulse;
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
// WORLD 09 — BR PUBLIC SCHOOL (Clean Institutional Web & Publishing Studio)
// ===========================================================================
export function buildBRPublicSchoolWorld(
  maxAniso: number,
  _isCompact: boolean
): ProjectWorldHandle {
  const group = new THREE.Group();
  group.name = 'World-BRPublicSchool';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const focus = createComponentFocusSystem(group, hitTargets, geos, mats, 0xeef1f4, 0xd8722b);

  const floorG = new THREE.PlaneGeometry(26, 26);
  const floorM = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.9, metalness: 0.0 });
  geos.push(floorG);
  mats.push(floorM);
  const floor = new THREE.Mesh(floorG, floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const deck = createFloorDisc(4.65, 0xd6dde5, 0.85, 0.04, geos, mats);
  group.add(deck);

  const slate = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.48, metalness: 0.28 });
  const limestone = new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.68, metalness: 0.03 });
  const azureSteel = new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.42, metalness: 0.32 });
  const softStone = new THREE.MeshStandardMaterial({ color: 0xdde3ea, roughness: 0.84, metalness: 0.02 });
  const accent = new THREE.MeshStandardMaterial({
    color: 0xd8722b,
    emissive: 0xd8722b,
    emissiveIntensity: 0.2,
    roughness: 0.38,
    metalness: 0.14,
  });
  const lineMat = new THREE.LineBasicMaterial({ color: 0xd8722b, transparent: true, opacity: 0.8 });
  mats.push(slate, limestone, azureSteel, softStone, accent, lineMat);

  // BACKGROUND LAYER — Crisp architectural colonnade framing the school installation
  const lintelG = new THREE.BoxGeometry(5.6, 0.22, 0.44);
  const colG = new THREE.BoxGeometry(0.28, 3.05, 0.28);
  const plinthG = new THREE.BoxGeometry(5.8, 0.18, 0.56);
  geos.push(lintelG, colG, plinthG);
  const backPlinth = new THREE.Mesh(plinthG, softStone);
  backPlinth.position.set(0, 0.09, -2.55);
  group.add(backPlinth);
  const lintel = new THREE.Mesh(lintelG, limestone);
  lintel.position.set(0, 3.22, -2.55);
  lintel.castShadow = true;
  group.add(lintel);
  [-2.45, -1.22, 1.22, 2.45].forEach((cx) => {
    const col = new THREE.Mesh(colG, limestone);
    col.position.set(cx, 1.62, -2.55);
    col.castShadow = true;
    group.add(col);
  });

  // Floor routing lines connecting Dashboard → CMS Flow → Website → Azure
  const pathPts = new Float32Array([
    0, 0.025, 0.55, 1.55, 0.025, -0.25,
    1.55, 0.025, -0.25, -1.55, 0.025, -0.25,
    0, 0.025, 0.55, -1.55, 0.025, -0.25,
    -1.55, 0.025, -0.25, 0, 0.025, -2.0,
    1.55, 0.025, -0.25, 0, 0.025, -2.0,
  ]);
  const pathG = new THREE.BufferGeometry();
  pathG.setAttribute('position', new THREE.BufferAttribute(pathPts, 3));
  geos.push(pathG);
  group.add(new THREE.LineSegments(pathG, lineMat));

  const panelFrameG = new THREE.BoxGeometry(1.64, 1.08, 0.08);
  const panelFaceG = new THREE.PlaneGeometry(1.54, 0.98);
  const baseBlockG = new THREE.BoxGeometry(1.36, 0.44, 0.68);
  geos.push(panelFrameG, panelFaceG, baseBlockG);

  // COMPONENT 0: Dynamic School Website (Left facade display)
  const webGroup = new THREE.Group();
  webGroup.name = 'br-website';
  webGroup.position.set(-1.55, 0, -0.25);
  const webBase = new THREE.Mesh(baseBlockG, limestone);
  webBase.position.y = 0.22;
  webBase.castShadow = true;
  webBase.receiveShadow = true;
  webGroup.add(webBase);
  const webStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.16), slate);
  geos.push(webStand.geometry);
  webStand.position.y = 0.72;
  webGroup.add(webStand);
  const webHolder = new THREE.Group();
  webHolder.position.set(0, 1.48, 0);
  webHolder.rotation.y = 0.34;
  webHolder.add(new THREE.Mesh(panelFrameG, slate));
  const webTex = createPanelTexture(
    {
      width: 420,
      height: 268,
      header: 'BR PUBLIC SCHOOL',
      badge: 'LIVE SITE',
      bg: '#ffffff',
      border: 'rgba(38,49,61,0.24)',
      accent: '#D8722B',
      fg: '#1D252E',
      muted: '#5D6874',
      lines: ['• Dynamic public pages', '• Announcements & notices', '• brpublicschool.com'],
    },
    maxAniso
  );
  texs.push(webTex);
  const webFaceMat = new THREE.MeshBasicMaterial({ map: webTex, toneMapped: false });
  mats.push(webFaceMat);
  const webFace = new THREE.Mesh(panelFaceG, webFaceMat);
  webFace.position.z = 0.045;
  webHolder.add(webFace);
  webGroup.add(webHolder);
  group.add(webGroup);

  // COMPONENT 1: Custom Administrative Dashboard (Center foreground console)
  const dashGroup = new THREE.Group();
  dashGroup.name = 'br-dashboard';
  dashGroup.position.set(0, 0, 0.55);
  const deskPedG = new THREE.CylinderGeometry(0.76, 0.86, 0.62, 24);
  const screenTiltG = new THREE.BoxGeometry(1.52, 0.86, 0.07);
  const screenTiltFaceG = new THREE.PlaneGeometry(1.42, 0.76);
  geos.push(deskPedG, screenTiltG, screenTiltFaceG);
  const dashPed = new THREE.Mesh(deskPedG, slate);
  dashPed.position.y = 0.31;
  dashPed.castShadow = true;
  dashPed.receiveShadow = true;
  dashGroup.add(dashPed);
  const dashTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.045, 24), accent);
  geos.push(dashTrim.geometry);
  dashTrim.position.y = 0.64;
  dashGroup.add(dashTrim);
  const dashNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.44, 16), slate);
  geos.push(dashNeck.geometry);
  dashNeck.position.set(0, 0.86, 0.0);
  dashGroup.add(dashNeck);
  const dashHolder = new THREE.Group();
  dashHolder.position.set(0, 1.38, 0.06);
  dashHolder.rotation.x = -0.14;
  dashHolder.add(new THREE.Mesh(screenTiltG, slate));
  const dashTex = createPanelTexture(
    {
      width: 420,
      height: 224,
      header: 'ADMIN DASHBOARD',
      badge: 'STAFF UI',
      bg: '#1c242d',
      border: 'rgba(216,114,43,0.45)',
      accent: '#E47A35',
      fg: '#F4F6F8',
      muted: '#A6B1BC',
      lines: ['> Manage pages & notices', '• No code changes needed', '• Staff publishing access'],
    },
    maxAniso
  );
  texs.push(dashTex);
  const dashFaceMat = new THREE.MeshBasicMaterial({ map: dashTex, toneMapped: false });
  mats.push(dashFaceMat);
  const dashFace = new THREE.Mesh(screenTiltFaceG, dashFaceMat);
  dashFace.position.z = 0.04;
  dashHolder.add(dashFace);
  dashGroup.add(dashHolder);
  group.add(dashGroup);

  // COMPONENT 2: No-Code Content Management Flow (Right publishing display)
  const cmsGroup = new THREE.Group();
  cmsGroup.name = 'br-cms';
  cmsGroup.position.set(1.55, 0, -0.25);
  const cmsBase = new THREE.Mesh(baseBlockG, limestone);
  cmsBase.position.y = 0.22;
  cmsBase.castShadow = true;
  cmsBase.receiveShadow = true;
  cmsGroup.add(cmsBase);
  const cmsStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.16), accent);
  geos.push(cmsStand.geometry);
  cmsStand.position.y = 0.72;
  cmsGroup.add(cmsStand);
  const cmsHolder = new THREE.Group();
  cmsHolder.position.set(0, 1.48, 0);
  cmsHolder.rotation.y = -0.34;
  cmsHolder.add(new THREE.Mesh(panelFrameG, slate));
  const cmsTex = createPanelTexture(
    {
      width: 420,
      height: 268,
      header: 'CONTENT PUBLISHING',
      badge: 'CMS FLOW',
      bg: '#ffffff',
      border: 'rgba(216,114,43,0.34)',
      accent: '#D8722B',
      fg: '#1D252E',
      muted: '#5D6874',
      lines: ['• Edit → Publish live', '• Built for non-tech staff', '• Zero developer handoff'],
    },
    maxAniso
  );
  texs.push(cmsTex);
  const cmsFaceMat = new THREE.MeshBasicMaterial({ map: cmsTex, toneMapped: false });
  mats.push(cmsFaceMat);
  const cmsFace = new THREE.Mesh(panelFaceG, cmsFaceMat);
  cmsFace.position.z = 0.045;
  cmsHolder.add(cmsFace);
  cmsGroup.add(cmsHolder);
  group.add(cmsGroup);

  // COMPONENT 3: Microsoft Azure Production Hosting Plinth (Back center)
  const azureGroup = new THREE.Group();
  azureGroup.name = 'br-azure';
  azureGroup.position.set(0, 0, -2.0);
  const tierG = new THREE.BoxGeometry(1.75, 0.24, 0.68);
  const coreRingG = new THREE.TorusGeometry(0.46, 0.032, 10, 36);
  const beaconG = new THREE.OctahedronGeometry(0.24, 0);
  geos.push(tierG, coreRingG, beaconG);
  for (let i = 0; i < 3; i++) {
    const tier = new THREE.Mesh(tierG, i === 1 ? azureSteel : limestone);
    tier.position.y = 0.56 + i * 0.34;
    tier.castShadow = true;
    azureGroup.add(tier);
  }
  const azureRing = new THREE.Mesh(coreRingG, azureSteel);
  azureRing.position.y = 2.08;
  azureGroup.add(azureRing);
  const azureBeacon = new THREE.Mesh(beaconG, accent);
  azureBeacon.position.y = 2.08;
  azureGroup.add(azureBeacon);
  group.add(azureGroup);

  // Animated publishing cards traveling cleanly above Admin console from CMS Flow → Website facade
  const publishCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.15, 1.65, -0.15),
    new THREE.Vector3(0.0, 2.38, -0.45),
    new THREE.Vector3(-1.15, 1.65, -0.15),
  ]);
  const curveG = new THREE.BufferGeometry().setFromPoints(publishCurve.getPoints(28));
  geos.push(curveG);
  group.add(new THREE.Line(curveG, lineMat));
  const pulseCardG = new THREE.BoxGeometry(0.18, 0.12, 0.04);
  geos.push(pulseCardG);
  const cardA = new THREE.Mesh(pulseCardG, accent);
  const cardB = new THREE.Mesh(pulseCardG, azureSteel);
  group.add(cardA, cardB);

  focus.register({
    index: 0,
    componentId: 'public-website',
    group: webGroup,
    ringPos: [-1.55, 0.04, -0.25],
    ringRadius: 1.08,
    hitPos: [-1.55, 1.25, -0.25],
    hitRadius: 1.05,
    hitHeight: 2.35,
  });
  focus.register({
    index: 1,
    componentId: 'admin-dashboard',
    group: dashGroup,
    ringPos: [0, 0.04, 0.55],
    ringRadius: 1.0,
    hitPos: [0, 1.0, 0.55],
    hitRadius: 0.98,
    hitHeight: 1.95,
  });
  focus.register({
    index: 2,
    componentId: 'content-publishing',
    group: cmsGroup,
    ringPos: [1.55, 0.04, -0.25],
    ringRadius: 1.08,
    hitPos: [1.55, 1.25, -0.25],
    hitRadius: 1.05,
    hitHeight: 2.35,
  });
  focus.register({
    index: 3,
    componentId: 'azure-deployment',
    group: azureGroup,
    ringPos: [0, 0.04, -2.0],
    ringRadius: 1.18,
    hitPos: [0, 1.55, -2.0],
    hitRadius: 1.1,
    hitHeight: 2.65,
  });

  return {
    group,
    hitTargets,
    setActiveHotspot: (idx) => {
      focus.setActive(idx);
    },
    update: (elapsed, dt, _blend, _px, _py, rm) => {
      const t = rm ? 0.45 : elapsed;
      publishCurve.getPointAt((t * 0.24) % 1, _tmp);
      cardA.position.copy(_tmp);
      publishCurve.getPointAt((t * 0.24 + 0.5) % 1, _tmp);
      cardB.position.copy(_tmp);
      azureBeacon.rotation.y = t * 0.55;
      azureRing.rotation.z = -t * 0.28;
      focus.update(elapsed, dt, rm);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

