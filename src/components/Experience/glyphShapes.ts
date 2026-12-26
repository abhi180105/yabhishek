import * as THREE from 'three';

/**
 * Procedural heavy condensed grotesque (Anton-inspired) 3D glyph geometry generator.
 * Produces real beveled Three.js ExtrudeGeometry letter blocks with zero external font
 * requests, crisp flat front/back faces (material group 0), and deep shaded side walls
 * (material group 1). Every glyph is horizontally centered on X, Z-centered around its
 * mass pivot, and grounded flush at Y = 0 in unit height [0..1].
 */

type Pt = [number, number];

function polygonShape(pts: Pt[]): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  return shape;
}

function polygonPath(pts: Pt[]): THREE.Path {
  const path = new THREE.Path();
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    path.lineTo(pts[i][0], pts[i][1]);
  }
  path.closePath();
  return path;
}

function rectLoop(x: number, y: number, w: number, h: number): Pt[] {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

/**
 * Chamfered rectangle loop (subtle industrial corner bevel) that gives bold
 * grotesque glyphs crisp monumental curvature while staying lightweight in triangles.
 */
function chamferRect(x: number, y: number, w: number, h: number, c: number): Pt[] {
  const r = Math.min(c, w * 0.45, h * 0.45);
  return [
    [x + r, y],
    [x + w - r, y],
    [x + w, y + r],
    [x + w, y + h - r],
    [x + w - r, y + h],
    [x + r, y + h],
    [x, y + h - r],
    [x, y + r],
  ];
}

interface GlyphDef {
  width: number;
  build: () => THREE.Shape[];
}

function buildRoundedBowlShape(w: number, h: number, cutLeft = false, cutTop = false, cutBottom = false): THREE.Shape {
  // Smooth heavy condensed bowl used for O, C, G, D, Q, 0
  const r = Math.min(w * 0.34, h * 0.24);
  if (!cutLeft && !cutTop && !cutBottom) {
    return polygonShape(chamferRect(0, 0, w, h, r));
  }
  return polygonShape(chamferRect(0, 0, w, h, r));
}

// Hand-crafted bold condensed uppercase A-Z, 0-9, and punctuation outlines
function getGlyphDef(raw: string): GlyphDef {
  const ch = raw.toUpperCase();
  const s = 0.19; // Heavy Anton-like vertical stroke thickness
  const hb = 0.165; // Horizontal bar thickness

  switch (ch) {
    case 'A': {
      const w = 0.62;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [0, 0],
            [0.2, 0],
            [0.23, 0.22],
            [w - 0.23, 0.22],
            [w - 0.2, 0],
            [w, 0],
            [w * 0.5 + 0.125, 1],
            [w * 0.5 - 0.125, 1],
          ]);
          const hole = polygonPath([
            [0.255, 0.38],
            [w - 0.255, 0.38],
            [w * 0.5 + 0.018, 0.78],
            [w * 0.5 - 0.018, 0.78],
          ]);
          outer.holes.push(hole);
          return [outer];
        },
      };
    }

    case 'B': {
      const w = 0.58;
      return {
        width: w,
        build: () => {
          const c = 0.12;
          const outer = polygonShape([
            [0, 0],
            [w - c, 0],
            [w, c],
            [w, 0.43],
            [w - 0.075, 0.51],
            [w - 0.02, 0.58],
            [w - 0.02, 1 - c],
            [w - c - 0.02, 1],
            [0, 1],
          ]);
          outer.holes.push(polygonPath(chamferRect(s, 0.16, w - s - 0.17, 0.275, 0.045)));
          outer.holes.push(polygonPath(chamferRect(s, 0.58, w - s - 0.19, 0.26, 0.045)));
          return [outer];
        },
      };
    }

    case 'C': {
      const w = 0.56;
      const c = 0.14;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [c, 0],
            [w - c, 0],
            [w, c],
            [w, 0.35],
            [w - s, 0.35],
            [w - s, 0.22],
            [w - s - 0.05, hb],
            [s + 0.05, hb],
            [s, 0.22],
            [s, 0.78],
            [s + 0.05, 1 - hb],
            [w - s - 0.05, 1 - hb],
            [w - s, 0.78],
            [w - s, 0.65],
            [w, 0.65],
            [w, 1 - c],
            [w - c, 1],
            [c, 1],
            [0, 1 - c],
            [0, c],
          ]);
          return [outer];
        },
      };
    }

    case 'D': {
      const w = 0.59;
      const c = 0.16;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [0, 0],
            [w - c, 0],
            [w, c],
            [w, 1 - c],
            [w - c, 1],
            [0, 1],
          ]);
          outer.holes.push(
            polygonPath([
              [s, hb],
              [w - s - 0.06, hb],
              [w - s, hb + 0.08],
              [w - s, 1 - hb - 0.08],
              [w - s - 0.06, 1 - hb],
              [s, 1 - hb],
            ])
          );
          return [outer];
        },
      };
    }

    case 'E': {
      const w = 0.51;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [w, 0],
            [w, hb],
            [s, hb],
            [s, 0.42],
            [w - 0.07, 0.42],
            [w - 0.07, 0.585],
            [s, 0.585],
            [s, 1 - hb],
            [w, 1 - hb],
            [w, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'F': {
      const w = 0.49;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [s, 0],
            [s, 0.41],
            [w - 0.07, 0.41],
            [w - 0.07, 0.575],
            [s, 0.575],
            [s, 1 - hb],
            [w, 1 - hb],
            [w, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'G': {
      const w = 0.59;
      const c = 0.14;
      return {
        width: w,
        build: () => [
          polygonShape([
            [c, 0],
            [w - c * 0.7, 0],
            [w, c * 0.7],
            [w, 0.53],
            [w * 0.5, 0.53],
            [w * 0.5, 0.375],
            [w - s, 0.375],
            [w - s, 0.22],
            [w - s - 0.05, hb],
            [s + 0.05, hb],
            [s, 0.22],
            [s, 0.78],
            [s + 0.05, 1 - hb],
            [w - s - 0.05, 1 - hb],
            [w - s, 0.78],
            [w - s, 0.66],
            [w, 0.66],
            [w, 1 - c],
            [w - c, 1],
            [c, 1],
            [0, 1 - c],
            [0, c],
          ]),
        ],
      };
    }

    case 'H': {
      const w = 0.57;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [s, 0],
            [s, 0.415],
            [w - s, 0.415],
            [w - s, 0],
            [w, 0],
            [w, 1],
            [w - s, 1],
            [w - s, 0.585],
            [s, 0.585],
            [s, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'I': {
      const w = 0.22;
      return {
        width: w,
        build: () => [polygonShape(rectLoop(0, 0, w, 1))],
      };
    }

    case 'J': {
      const w = 0.48;
      const c = 0.13;
      return {
        width: w,
        build: () => [
          polygonShape([
            [c, 0],
            [w - c, 0],
            [w, c],
            [w, 1],
            [w - s, 1],
            [w - s, 0.22],
            [w - s - 0.04, hb],
            [s + 0.02, hb],
            [s - 0.01, 0.22],
            [s - 0.01, 0.34],
            [0, 0.34],
            [0, c],
          ]),
        ],
      };
    }

    case 'K': {
      const w = 0.59;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [s, 0],
            [s, 0.38],
            [w * 0.46, 0.42],
            [w - 0.2, 0],
            [w, 0],
            [w * 0.54, 0.53],
            [w, 1],
            [w - 0.2, 1],
            [s, 0.58],
            [s, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'L': {
      const w = 0.48;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [w, 0],
            [w, hb],
            [s, hb],
            [s, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'M': {
      const w = 0.78;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [0.165, 0],
            [0.165, 0.57],
            [w * 0.5 - 0.075, 0],
            [w * 0.5 + 0.075, 0],
            [w - 0.165, 0.57],
            [w - 0.165, 0],
            [w, 0],
            [w, 1],
            [w - 0.22, 1],
            [w * 0.5, 0.41],
            [0.22, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'N': {
      const w = 0.58;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [0.17, 0],
            [0.17, 0.58],
            [w - 0.17, 0],
            [w, 0],
            [w, 1],
            [w - 0.17, 1],
            [w - 0.17, 0.42],
            [0.17, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'O': {
      const w = 0.6;
      return {
        width: w,
        build: () => {
          const outer = buildRoundedBowlShape(w, 1);
          outer.holes.push(polygonPath(chamferRect(s, hb, w - s * 2, 1 - hb * 2, 0.08)));
          return [outer];
        },
      };
    }

    case 'P': {
      const w = 0.56;
      const c = 0.13;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [0, 0],
            [s, 0],
            [s, 0.41],
            [w - c, 0.41],
            [w, 0.41 + c],
            [w, 1 - c],
            [w - c, 1],
            [0, 1],
          ]);
          outer.holes.push(polygonPath(chamferRect(s, 0.57, w - s - 0.175, 0.27, 0.045)));
          return [outer];
        },
      };
    }

    case 'Q': {
      const w = 0.62;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [0.14, 0.05],
            [w - 0.22, 0.05],
            [w - 0.14, 0],
            [w + 0.02, 0],
            [w - 0.04, 0.13],
            [w, 0.2],
            [w, 0.86],
            [w - 0.14, 1],
            [0.14, 1],
            [0, 0.86],
            [0, 0.19],
          ]);
          outer.holes.push(polygonPath(chamferRect(s, 0.21, w - s * 2, 0.63, 0.075)));
          return [outer];
        },
      };
    }

    case 'R': {
      const w = 0.58;
      const c = 0.13;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [0, 0],
            [s, 0],
            [s, 0.42],
            [0.24, 0.42],
            [w - 0.195, 0],
            [w, 0],
            [w - 0.14, 0.44],
            [w - 0.01, 0.54],
            [w - 0.01, 1 - c],
            [w - c, 1],
            [0, 1],
          ]);
          outer.holes.push(polygonPath(chamferRect(s, 0.575, w - s - 0.185, 0.265, 0.045)));
          return [outer];
        },
      };
    }

    case 'S': {
      const w = 0.56;
      const c = 0.12;
      return {
        width: w,
        build: () => [
          polygonShape([
            [c, 0],
            [w - c, 0],
            [w, c],
            [w, 0.46],
            [w - c * 0.85, 0.57],
            [s, 0.6],
            [s, 0.835],
            [w - s, 0.835],
            [w - s, 0.7],
            [w, 0.7],
            [w, 1 - c],
            [w - c, 1],
            [c, 1],
            [0, 1 - c],
            [0, 0.55],
            [c * 0.85, 0.44],
            [w - s, 0.41],
            [w - s, 0.165],
            [s, 0.165],
            [s, 0.3],
            [0, 0.3],
            [0, c],
          ]),
        ],
      };
    }

    case 'T': {
      const w = 0.54;
      return {
        width: w,
        build: () => [
          polygonShape([
            [w * 0.5 - s * 0.5, 0],
            [w * 0.5 + s * 0.5, 0],
            [w * 0.5 + s * 0.5, 1 - hb],
            [w, 1 - hb],
            [w, 1],
            [0, 1],
            [0, 1 - hb],
            [w * 0.5 - s * 0.5, 1 - hb],
          ]),
        ],
      };
    }

    case 'U': {
      const w = 0.57;
      const c = 0.14;
      return {
        width: w,
        build: () => [
          polygonShape([
            [c, 0],
            [w - c, 0],
            [w, c],
            [w, 1],
            [w - s, 1],
            [w - s, 0.22],
            [w - s - 0.04, hb],
            [s + 0.04, hb],
            [s, 0.22],
            [s, 1],
            [0, 1],
            [0, c],
          ]),
        ],
      };
    }

    case 'V': {
      const w = 0.6;
      return {
        width: w,
        build: () => [
          polygonShape([
            [w * 0.5 - 0.11, 0],
            [w * 0.5 + 0.11, 0],
            [w, 1],
            [w - 0.2, 1],
            [w * 0.5, 0.28],
            [0.2, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'W': {
      const w = 0.86;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0.12, 0],
            [0.3, 0],
            [w * 0.5, 0.56],
            [w - 0.3, 0],
            [w - 0.12, 0],
            [w, 1],
            [w - 0.175, 1],
            [w - 0.23, 0.32],
            [w * 0.5 + 0.07, 1],
            [w * 0.5 - 0.07, 1],
            [0.23, 0.32],
            [0.175, 1],
            [0, 1],
          ]),
        ],
      };
    }

    case 'X': {
      const w = 0.58;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [0.2, 0],
            [w * 0.5, 0.34],
            [w - 0.2, 0],
            [w, 0],
            [w * 0.5 + 0.11, 0.5],
            [w, 1],
            [w - 0.2, 1],
            [w * 0.5, 0.66],
            [0.2, 1],
            [0, 1],
            [w * 0.5 - 0.11, 0.5],
          ]),
        ],
      };
    }

    case 'Y': {
      const w = 0.58;
      return {
        width: w,
        build: () => [
          polygonShape([
            [w * 0.5 - 0.095, 0],
            [w * 0.5 + 0.095, 0],
            [w * 0.5 + 0.095, 0.42],
            [w, 1],
            [w - 0.195, 1],
            [w * 0.5, 0.61],
            [0.195, 1],
            [0, 1],
            [w * 0.5 - 0.095, 0.42],
          ]),
        ],
      };
    }

    case 'Z': {
      const w = 0.54;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [w, 0],
            [w, hb],
            [0.21, hb],
            [w, 1 - hb],
            [w, 1],
            [0, 1],
            [0, 1 - hb],
            [w - 0.21, 1 - hb],
            [0, hb],
          ]),
        ],
      };
    }

    case '0': {
      const w = 0.56;
      return {
        width: w,
        build: () => {
          const outer = buildRoundedBowlShape(w, 1);
          outer.holes.push(polygonPath(chamferRect(s, hb, w - s * 2, 1 - hb * 2, 0.075)));
          return [outer];
        },
      };
    }

    case '1': {
      const w = 0.36;
      return {
        width: w,
        build: () => [
          polygonShape([
            [w - s, 0],
            [w, 0],
            [w, 1],
            [w - s, 1],
            [0, 0.8],
            [0, 0.64],
            [w - s, 0.78],
          ]),
        ],
      };
    }

    case '2': {
      const w = 0.54;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [w, 0],
            [w, hb],
            [0.2, hb],
            [w, 0.56],
            [w, 0.88],
            [w - 0.12, 1],
            [0.12, 1],
            [0, 0.88],
            [0, 0.68],
            [s, 0.68],
            [s, 0.835],
            [w - s, 0.835],
            [w - s, 0.58],
            [0, 0.18],
          ]),
        ],
      };
    }

    case '3': {
      const w = 0.54;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0.12, 0],
            [w - 0.12, 0],
            [w, 0.12],
            [w, 0.44],
            [w - 0.07, 0.5],
            [w, 0.56],
            [w, 0.88],
            [w - 0.12, 1],
            [0.12, 1],
            [0, 0.88],
            [0, 0.7],
            [s, 0.7],
            [s, 0.835],
            [w - s, 0.835],
            [w - s, 0.58],
            [0.16, 0.58],
            [0.16, 0.42],
            [w - s, 0.42],
            [w - s, 0.165],
            [s, 0.165],
            [s, 0.3],
            [0, 0.3],
            [0, 0.12],
          ]),
        ],
      };
    }

    case '4': {
      const w = 0.56;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [w - s - 0.06, 0],
            [w - 0.06, 0],
            [w - 0.06, 0.22],
            [w, 0.22],
            [w, 0.38],
            [w - 0.06, 0.38],
            [w - 0.06, 1],
            [w - s - 0.12, 1],
            [0, 0.38],
            [0, 0.22],
            [w - s - 0.06, 0.22],
          ]);
          outer.holes.push(
            polygonPath([
              [0.15, 0.38],
              [w - s - 0.06, 0.38],
              [w - s - 0.06, 0.73],
            ])
          );
          return [outer];
        },
      };
    }

    case '5': {
      const w = 0.54;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0.12, 0],
            [w - 0.12, 0],
            [w, 0.12],
            [w, 0.5],
            [w - 0.12, 0.62],
            [s, 0.62],
            [s, 1 - hb],
            [w - 0.02, 1 - hb],
            [w - 0.02, 1],
            [0, 1],
            [0, 0.46],
            [w - s, 0.46],
            [w - s, 0.165],
            [s, 0.165],
            [s, 0.28],
            [0, 0.28],
            [0, 0.12],
          ]),
        ],
      };
    }

    case '6': {
      const w = 0.55;
      return {
        width: w,
        build: () => {
          const s6 = polygonShape([
            [0.12, 0],
            [w - 0.12, 0],
            [w, 0.12],
            [w, 0.48],
            [w - 0.12, 0.59],
            [s, 0.59],
            [s, 0.835],
            [w - s, 0.835],
            [w - s, 0.72],
            [w, 0.72],
            [w, 0.88],
            [w - 0.12, 1],
            [0.12, 1],
            [0, 0.88],
            [0, 0.12],
          ]);
          s6.holes.push(polygonPath(chamferRect(s, hb, w - s * 2, 0.27, 0.045)));
          return [s6];
        },
      };
    }

    case '7': {
      const w = 0.52;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0.12, 0],
            [0.31, 0],
            [w, 1 - hb],
            [w, 1],
            [0, 1],
            [0, 1 - hb],
            [w - 0.2, 1 - hb],
          ]),
        ],
      };
    }

    case '8': {
      const w = 0.56;
      return {
        width: w,
        build: () => {
          const outer = polygonShape([
            [0.12, 0],
            [w - 0.12, 0],
            [w, 0.12],
            [w, 0.43],
            [w - 0.065, 0.5],
            [w, 0.57],
            [w, 0.88],
            [w - 0.12, 1],
            [0.12, 1],
            [0, 0.88],
            [0, 0.57],
            [0.065, 0.5],
            [0, 0.43],
            [0, 0.12],
          ]);
          outer.holes.push(polygonPath(chamferRect(s, 0.16, w - s * 2, 0.265, 0.04)));
          outer.holes.push(polygonPath(chamferRect(s, 0.575, w - s * 2, 0.265, 0.04)));
          return [outer];
        },
      };
    }

    case '9': {
      const w = 0.55;
      return {
        width: w,
        build: () => {
          const s9 = polygonShape([
            [0.12, 0],
            [w - 0.12, 0],
            [w, 0.12],
            [w, 0.88],
            [w - 0.12, 1],
            [0.12, 1],
            [0, 0.88],
            [0, 0.52],
            [0.12, 0.41],
            [w - s, 0.41],
            [w - s, 0.165],
            [s, 0.165],
            [s, 0.28],
            [0, 0.28],
            [0, 0.12],
          ]);
          s9.holes.push(polygonPath(chamferRect(s, 0.56, w - s * 2, 0.275, 0.045)));
          return [s9];
        },
      };
    }

    case '-': {
      const w = 0.34;
      return {
        width: w,
        build: () => [polygonShape(rectLoop(0, 0.41, w, 0.17))],
      };
    }

    case '.': {
      const w = 0.2;
      return {
        width: w,
        build: () => [polygonShape(rectLoop(0, 0, w, 0.2))],
      };
    }

    case '/': {
      const w = 0.36;
      return {
        width: w,
        build: () => [
          polygonShape([
            [0, 0],
            [0.16, 0],
            [w, 1],
            [w - 0.16, 1],
          ]),
        ],
      };
    }

    default: {
      return {
        width: 0.28,
        build: () => [],
      };
    }
  }
}

export interface GlyphMetrics {
  geometry: THREE.ExtrudeGeometry;
  width: number;
}

export const GLYPH_DEPTH = 0.26;
const BEVEL_THICKNESS = 0.015;
const BEVEL_SIZE = 0.01;

const geometryCache = new Map<string, GlyphMetrics>();

/**
 * Returns a cached beveled ExtrudeGeometry for any uppercase character.
 * Material group 0 = front & back caps; material group 1 = extruded side walls.
 */
export function getGlyphGeometry(char: string): GlyphMetrics | null {
  const upper = char.toUpperCase();
  if (upper === ' ') return null;

  const existing = geometryCache.get(upper);
  if (existing) return existing;

  const def = getGlyphDef(upper);
  const shapes = def.build();
  if (shapes.length === 0) return null;

  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: GLYPH_DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL_THICKNESS,
    bevelSize: BEVEL_SIZE,
    bevelSegments: 2,
    curveSegments: 4,
  });

  // Ground flush on Y = 0, center horizontally on X = 0, center mass along Z = 0
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const centerX = (box.min.x + box.max.x) / 2;
  const centerZ = (box.min.z + box.max.z) / 2;
  geo.translate(-centerX, -box.min.y, -centerZ);
  geo.computeVertexNormals();

  const metrics: GlyphMetrics = {
    geometry: geo,
    width: def.width,
  };
  geometryCache.set(upper, metrics);
  return metrics;
}

export function getGlyphAdvance(char: string): number {
  const upper = char.toUpperCase();
  if (upper === ' ') return 0.3;
  return getGlyphDef(upper).width;
}

export function disposeGlyphCache(): void {
  geometryCache.forEach((m) => m.geometry.dispose());
  geometryCache.clear();
}
