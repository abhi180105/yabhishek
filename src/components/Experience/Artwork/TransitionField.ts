import * as THREE from 'three';

export interface TransitionFieldHandle {
  group: THREE.Group;
  update: (elapsed: number, transitionPulse: number, scrollVelocity: number) => void;
  updateThemeBlend: (darkFactor: number) => void;
  dispose: () => void;
}

/**
 * Lightweight shared ambient particle/node field spanning the exhibition hall.
 * Provides spatial depth and subtle continuity between chapters as the camera travels,
 * briefly fanning outward during chapter transitions without cluttering the focal artwork.
 */
export function createTransitionField(isCompact: boolean): TransitionFieldHandle {
  const group = new THREE.Group();
  group.name = 'ExhibitionContinuityField';

  const count = isCompact ? 56 : 132;
  const basePositions = new Float32Array(count * 3);
  const currentPositions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // Deterministic seeded spatial distribution keeping center pedestal clear
    const h1 = Math.abs(Math.sin(i * 12.9898 + 1.23) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233 + 4.56) * 24634.6345) % 1;
    const h3 = Math.abs(Math.sin(i * 39.425 + 7.89) * 19283.4712) % 1;

    const ringRadius = 3.2 + h1 * 4.8;
    const angle = h2 * Math.PI * 2;
    const x = Math.cos(angle) * ringRadius;
    const y = 0.65 + h3 * 4.35;
    const z = Math.sin(angle) * ringRadius * 0.85 - 1.2;

    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;

    currentPositions[i * 3] = x;
    currentPositions[i * 3 + 1] = y;
    currentPositions[i * 3 + 2] = z;
    seeds[i] = h1;
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(currentPositions, 3);
  geo.setAttribute('position', posAttr);

  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: isCompact ? 0.045 : 0.052,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);

  const darkCol = new THREE.Color('#D8D8D4');
  const lightCol = new THREE.Color('#2A2A28');

  return {
    group,
    update: (elapsed: number, transitionPulse: number, scrollVelocity: number) => {
      const expand = 1 + transitionPulse * 0.22;
      const zDrift = scrollVelocity * 0.6;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const s = seeds[i];
        currentPositions[i3] =
          basePositions[i3] * expand + Math.sin(elapsed * 0.28 + s * 6.28) * 0.14;
        currentPositions[i3 + 1] =
          basePositions[i3 + 1] + Math.cos(elapsed * 0.24 + s * 9.42) * 0.16;
        currentPositions[i3 + 2] =
          basePositions[i3 + 2] + Math.sin(elapsed * 0.2 + s * 5.0) * 0.2 + zDrift * (s - 0.5);
      }
      posAttr.needsUpdate = true;
      mat.opacity = 0.2 + transitionPulse * 0.22;
    },
    updateThemeBlend: (darkFactor: number) => {
      const f = THREE.MathUtils.clamp(darkFactor, 0, 1);
      mat.color.copy(lightCol).lerp(darkCol, f);
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
