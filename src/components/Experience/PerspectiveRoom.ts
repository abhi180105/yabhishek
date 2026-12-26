import * as THREE from 'three';

export interface PerspectiveRoomHandle {
  group: THREE.Group;
  setTheme: (isDark: boolean) => void;
  updateThemeBlend: (darkFactor: number) => void;
  dispose: () => void;
}

/**
 * Builds an architectural wireframe exhibition hall with floor, ceiling, back wall,
 * and converging left/right perspective grids to anchor the spatial museum experience.
 */
export function createPerspectiveRoom(): PerspectiveRoomHandle {
  const group = new THREE.Group();
  group.name = 'PerspectiveExhibitionRoom';

  const halfW = 9.2;
  const floorY = 0;
  const ceilY = 6.2;
  const backZ = -10.5;
  const frontZ = 10.5;

  const linePositions: number[] = [];
  const edgePositions: number[] = [];

  const pushSeg = (
    target: number[],
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number
  ) => {
    target.push(x1, y1, z1, x2, y2, z2);
  };

  // Floor & Ceiling grid
  const xSteps = 12;
  const zSteps = 14;
  for (let i = 0; i <= xSteps; i++) {
    const x = -halfW + (2 * halfW * i) / xSteps;
    pushSeg(linePositions, x, floorY, backZ, x, floorY, frontZ);
    pushSeg(linePositions, x, ceilY, backZ, x, ceilY, frontZ);
  }
  for (let j = 0; j <= zSteps; j++) {
    const z = backZ + ((frontZ - backZ) * j) / zSteps;
    pushSeg(linePositions, -halfW, floorY, z, halfW, floorY, z);
    pushSeg(linePositions, -halfW, ceilY, z, halfW, ceilY, z);
  }

  // Left & Right wall grids
  const ySteps = 6;
  for (let k = 0; k <= ySteps; k++) {
    const y = floorY + ((ceilY - floorY) * k) / ySteps;
    pushSeg(linePositions, -halfW, y, backZ, -halfW, y, frontZ);
    pushSeg(linePositions, halfW, y, backZ, halfW, y, frontZ);
    // Back wall horizontal lines
    pushSeg(linePositions, -halfW, y, backZ, halfW, y, backZ);
  }
  for (let j = 0; j <= zSteps; j++) {
    const z = backZ + ((frontZ - backZ) * j) / zSteps;
    pushSeg(linePositions, -halfW, floorY, z, -halfW, ceilY, z);
    pushSeg(linePositions, halfW, floorY, z, halfW, ceilY, z);
  }
  for (let i = 0; i <= xSteps; i++) {
    const x = -halfW + (2 * halfW * i) / xSteps;
    pushSeg(linePositions, x, floorY, backZ, x, ceilY, backZ);
  }

  // Primary room structural seams slightly crisper than inner grid
  pushSeg(edgePositions, -halfW, floorY, backZ, -halfW, floorY, frontZ);
  pushSeg(edgePositions, halfW, floorY, backZ, halfW, floorY, frontZ);
  pushSeg(edgePositions, -halfW, ceilY, backZ, -halfW, ceilY, frontZ);
  pushSeg(edgePositions, halfW, ceilY, backZ, halfW, ceilY, frontZ);
  pushSeg(edgePositions, -halfW, floorY, backZ, halfW, floorY, backZ);
  pushSeg(edgePositions, -halfW, ceilY, backZ, halfW, ceilY, backZ);
  pushSeg(edgePositions, -halfW, floorY, backZ, -halfW, ceilY, backZ);
  pushSeg(edgePositions, halfW, floorY, backZ, halfW, ceilY, backZ);

  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const gridMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  gridLines.renderOrder = -1;
  group.add(gridLines);

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  group.add(edgeLines);

  // Solid matte floor plane slightly below grid to prevent z-fighting and ground shadows
  const floorGeo = new THREE.PlaneGeometry(halfW * 2.6, (frontZ - backZ) * 1.4);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = floorY - 0.03;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Subtle registration tick marks at mid-wall horizon
  const accentTicksGeo = new THREE.BufferGeometry();
  const accentTickPts = [
    -halfW + 0.05, 1.9, -2.5, -halfW + 0.55, 1.9, -2.5,
    halfW - 0.55, 1.9, -2.5, halfW - 0.05, 1.9, -2.5,
  ];
  accentTicksGeo.setAttribute('position', new THREE.Float32BufferAttribute(accentTickPts, 3));
  const accentTickMat = new THREE.LineBasicMaterial({
    color: 0xe47a35,
    transparent: true,
    opacity: 0.65,
  });
  group.add(new THREE.LineSegments(accentTicksGeo, accentTickMat));

  const darkFloor = new THREE.Color('#010101');
  const lightFloor = new THREE.Color('#ECECE9');
  const darkLine = new THREE.Color('#FFFFFF');
  const lightLine = new THREE.Color('#101010');

  const updateThemeBlend = (darkFactor: number) => {
    const f = THREE.MathUtils.clamp(darkFactor, 0, 1);
    floorMat.color.copy(lightFloor).lerp(darkFloor, f);
    floorMat.envMapIntensity = THREE.MathUtils.lerp(0.22, 0.0, f);
    gridMat.color.copy(lightLine).lerp(darkLine, f);
    edgeMat.color.copy(lightLine).lerp(darkLine, f);
    gridMat.opacity = THREE.MathUtils.lerp(0.14, 0.16, f);
    edgeMat.opacity = THREE.MathUtils.lerp(0.25, 0.28, f);
  };

  return {
    group,
    setTheme: (isDark: boolean) => updateThemeBlend(isDark ? 1 : 0),
    updateThemeBlend,
    dispose: () => {
      gridGeo.dispose();
      gridMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      accentTicksGeo.dispose();
      accentTickMat.dispose();
    },
  };
}
