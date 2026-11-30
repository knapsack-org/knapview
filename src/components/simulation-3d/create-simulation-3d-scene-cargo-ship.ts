/**
 * The cargo loading scene of W-11 and W-14 (ADR 0031, amended by ADR 0032): a Panamax at anchor top right, the yard
 * bottom left with one box per 25 waiting containers, a parked reach stacker bottom right, and a sea, clouds and sun
 * that move. Plain three.js and no DOM: `simulation-3d-view` owns the renderer, the loop and the resize, and loads this
 * module (with three) only when the block comes into view. Units are metres, y up; the camera stands on land and looks
 * out to sea; the quay wall is the plane z = 0, water at z < 0.
 */
import * as THREE from 'three';
import { MAX_ITEMS } from '@/api/types';

// For the view, so its one import() brings only the parts of three in use.
export { PCFShadowMap, WebGLRenderer } from 'three';

/** The yard draws one box per this many waiting containers, rounded up (81 to 120 boxes for 2,001 to 3,000). */
export const PER_BOX = 25;
const MAX_BOXES = Math.ceil(MAX_ITEMS / PER_BOX);

export interface ShipSpec {
  length: number;
  beam: number;
  depth: number;
  draught: number;
  /** Share of the length that tapers to the stem. */
  bow: number;
  /** Shares of the length from the bow; width a share of the beam; heights in metres above the deck. */
  houses: { from: number; to: number; width: number; height: number; bridge: number }[];
  funnel: { from: number; to: number; width: number; height: number };
  /** Spans of 40 ft bays, as shares of the length from the bow. */
  bays: [number, number][];
  tiers: number;
  bob: number;
  roll: number;
  period: number;
}

/** A Panamax at the old lock limits (length and beam: Wikipedia, Panamax); depth (0.08 × length) and draught are estimates. */
export const SHIP: ShipSpec = {
  length: 289.6,
  beam: 32.3,
  depth: 23.2,
  draught: 12,
  bow: 0.16,
  houses: [{ from: 0.76, to: 0.83, width: 0.9, height: 23, bridge: 3 }],
  funnel: { from: 0.835, to: 0.87, width: 0.25, height: 24 },
  bays: [
    [0.09, 0.755],
    [0.88, 0.975],
  ],
  tiers: 6,
  bob: 0.18,
  roll: 0.35,
  period: 9,
};

const BOX = { l: 12.19, h: 2.59, w: 2.44 }; // ISO 668 40 ft container
const ROW = 2.46; // box width plus lashing gap
const TIER = 2.61;
const BAY = 13.0; // 40 ft bay plus lashing gap
const COAMING = 1.2; // hatch covers above the deck
export const LAND_Y = 2; // quay top above still water
const CAM_Z = 333;
const HFOV = 56; // degrees, the same at every aspect so the left-to-right layout holds
const FRAMES = { wide: { y: 45, pitch: 3.7 }, narrow: { y: 124, pitch: 12.8 } }; // 3:1 and 4:3 (prototype v2)
const SHIP_STERN_X = 415;
const SHIP_Z = -550;
const SHIP_YAW = 0.08;
export const YARD = { x0: -100, z0: 70, rows: 6, tiers: 4, gapX: 1.0, gapZ: 0.35 };
/** Drawn at twice its size, so it reads as a loader beside the stacks (backlog T9); all the rest is to scale. */
export const TRUCK = { x: 74, z: 82, scale: 2 };
const SUN = { elevation: 4.2, azimuth: -21, distance: 7000, size: 260 };

const COLORS = {
  horizon: '#dcebf4',
  zenith: '#6ea8d8',
  skyLight: '#dbeeff',
  groundLight: '#a59a86',
  sunLight: '#fff2dc',
  sea: '#2d7aa1',
  seaNear: '#3c8ca6',
  foam: '#f2f7f9',
  asphalt: '#9d9d98',
  quayWall: '#8c8982',
  capping: '#cdc9bf',
  lane: '#e1b52c',
  fender: '#2a2c2f',
  bollard: '#3b3e43',
  hull: '#2d3843',
  boot: '#9b3526',
  white: '#efeee9',
  glass: '#34424f',
  dark: '#2a2c30',
  truck: '#e2a81e',
  tyre: '#1f2124',
  cloud: '#ffffff',
  cloudGlow: '#c7d8e9',
  sun: '#fff6df',
  halo: '#ffe3a1',
};
// Neutral industrial colours: no shipping-line livery (ADR 0031).
const BOX_COLORS = ['#b23b2e', '#2c5d9a', '#3c7a4c', '#8c949b', '#d4822f', '#e7e4dc'].map(
  (c) => new THREE.Color(c),
);

/** A small seeded generator, so the deck load and the clouds look the same every time. */
function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wrap = (x: number, min: number, max: number) =>
  ((((x - min) % (max - min)) + (max - min)) % (max - min)) + min;

/** Half the hull's width at u (share of the length from the bow): an elliptic bow, parallel sides, a taper aft. */
function halfBeam(s: ShipSpec, u: number): number {
  const b = s.beam / 2;
  if (u <= 0) return 0;
  if (u < s.bow) {
    const k = 1 - u / s.bow;
    return b * Math.sqrt(1 - k * k);
  }
  if (u > 0.94) {
    const k = (u - 0.94) / 0.06;
    return b * (1 - 0.3 * k * k);
  }
  return b;
}

function hullShape(s: ShipSpec, grow = 1): THREE.Shape {
  const us = Array.from({ length: 12 }, (_, i) => (s.bow * (i + 1)) / 12).concat([0.5, 0.94, 0.97, 1]);
  const pts = us.map((u) => [(u - 0.5) * s.length * grow, halfBeam(s, u) * grow] as const);
  const shape = new THREE.Shape();
  shape.moveTo(-0.5 * s.length * grow, 0);
  for (const [x, v] of pts) shape.lineTo(x, v);
  for (const [x, v] of [...pts].reverse()) shape.lineTo(x, -v);
  return shape;
}

/** The plan-view shape extruded upwards from y0 (ship length along x). */
const extrudeHull = (shape: THREE.Shape, height: number, y0: number) =>
  new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, y0, 0);

/** A box by its size, its centre in x and z, and its bottom in y. */
const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

/** One geometry with vertex colours from [geometry, colour] parts, so a model is one draw call. */
function mergeParts(parts: [THREE.BufferGeometry, string][]): THREE.BufferGeometry {
  const flat = parts.map(([geo, color]) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    return [g, new THREE.Color(color)] as const;
  });
  const count = flat.reduce((n, [g]) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  let o = 0;
  for (const [g, c] of flat) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    for (let i = 0; i < n; i++) c.toArray(col, (o + i) * 3);
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeVertexNormals();
  return out;
}

/** Container rows across a width of 2 × halfB (lashing margin 0.5 m). */
export const rowsAcross = (s: ShipSpec, halfB = s.beam / 2) => Math.floor((2 * halfB - 0.5) / 2.44);

/** Deck boxes of a ship in service: 40 ft bays, stacks lower towards the bow, some short or empty (fixed seed). */
export function deckSlots(
  s: ShipSpec,
  rand: () => number,
): { x: number; y: number; z: number; color: number }[] {
  const out: { x: number; y: number; z: number; color: number }[] = [];
  const deckY = s.depth - s.draught;
  for (const [a, b] of s.bays) {
    const n = Math.floor(((b - a) * s.length) / BAY);
    for (let k = 0; k < n; k++) {
      const u0 = a + (k * BAY) / s.length;
      const u1 = u0 + BOX.l / s.length;
      const uc = (u0 + u1) / 2;
      const rows = Math.min(rowsAcross(s), rowsAcross(s, Math.min(halfBeam(s, u0), halfBeam(s, u1))));
      const bowCut = u0 < s.bow ? Math.round((1 - u0 / s.bow) * s.tiers * 0.6) : 0;
      for (let r = 0; r < rows; r++) {
        if (rand() < 0.08) continue;
        let tiers = s.tiers - bowCut - (r === 0 || r === rows - 1 ? 1 : 0);
        if (rand() < 0.3) tiers -= 1 + Math.floor(rand() * 2);
        const z = (r - (rows - 1) / 2) * ROW;
        for (let t = 0; t < tiers; t++) {
          out.push({
            x: (uc - 0.5) * s.length,
            y: deckY + COAMING + t * TIER,
            z,
            color: Math.floor(rand() * 6),
          });
        }
      }
    }
  }
  return out;
}

/** Yard slot i: stacks of 4 filled one after another, 6 rows a bay, bays growing to the right. Slot i never moves. */
export function yardSlots(n: number): { x: number; y: number; z: number; tier: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const tier = i % YARD.tiers;
    const stack = Math.floor(i / YARD.tiers);
    return {
      x: YARD.x0 + Math.floor(stack / YARD.rows) * (BOX.l + YARD.gapX) + BOX.l / 2,
      y: LAND_Y + tier * BOX.h,
      z: YARD.z0 + (stack % YARD.rows) * (BOX.w + YARD.gapZ) + BOX.w / 2,
      tier,
    };
  });
}
const yardColor = (i: number) => ((i * 2654435761) >>> 0) % BOX_COLORS.length;

/** Sea height in metres: a slow swell everywhere plus ripples that grow towards the quay wall (z = 0). */
export function waveHeight(x: number, z: number, t: number): number {
  const swell =
    0.42 * Math.sin(0.055 * x - 0.031 * z + 0.62 * t) +
    0.3 * Math.sin(-0.041 * x - 0.06 * z + 0.47 * t + 1.7) +
    0.16 * Math.sin(0.093 * x + 0.024 * z + 0.95 * t + 4.1);
  const d = Math.max(0, -z);
  const ripple =
    Math.exp(-d / 38) *
    (0.5 * Math.sin(0.32 * d + 2.3 * t) + 0.16 * Math.sin(0.11 * x + 0.21 * d + 1.6 * t + 0.8));
  return swell + ripple;
}

/** A white square texture whose alpha falls off with r (0 at the centre, 1 at the edge). */
function radialTexture(size: number, alphaAt: (r: number) => number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(((x + 0.5) / size) * 2 - 1, ((y + 0.5) / size) * 2 - 1);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, alphaAt(r))));
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildSky(): THREE.Mesh {
  const g = new THREE.SphereGeometry(10000, 32, 64);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const horizon = new THREE.Color(COLORS.horizon);
  const zenith = new THREE.Color(COLORS.zenith);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const k = Math.min(1, Math.max(0, pos.getY(i) / 10000) / 0.25); // sine of the elevation, full blue from 14.5°
    c.lerpColors(horizon, zenith, k * k * (3 - 2 * k)).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  sky.renderOrder = -1;
  return sky;
}

/** The sea: rows packed towards the quay, vertices moved by waveHeight, a foam band along the wall. */
function buildSea(): { mesh: THREE.Mesh; update: (t: number) => void } {
  const N = 64;
  const M = 160;
  const X = 8000;
  const Z = 8000;
  const rows = Array.from({ length: N + 1 }, (_, i) => -Z * Math.pow(i / N, 2.6));
  const cols = Array.from({ length: M + 1 }, (_, j) => {
    const s = (j / M) * 2 - 1;
    return Math.sign(s) * X * s * s;
  });
  const count = (N + 1) * (M + 1);
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const base = new Float32Array(count * 3);
  const near = new THREE.Color(COLORS.seaNear);
  const far = new THREE.Color(COLORS.sea);
  const c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= M; j++) {
      const v = (i * (M + 1) + j) * 3;
      pos[v] = cols[j];
      pos[v + 2] = rows[i];
      nor[v + 1] = 1;
      c.lerpColors(near, far, Math.min(1, -rows[i] / 500)).toArray(base, v);
    }
  }
  const col = base.slice();
  const index: number[] = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const b = a + 1;
      const cc = a + M + 1;
      index.push(a, b, cc, b, cc + 1, cc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  // Flat shading takes each facet's normal from the moved vertices, so no normal maths per frame.
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5, metalness: 0 }),
  );
  mesh.name = 'sea';
  mesh.frustumCulled = false;
  const animRows = rows.findIndex((z) => z < -2600); // farther rows stay flat under the fog
  const FOAM_M = 14;
  const foam = new THREE.Color(COLORS.foam).toArray();
  function update(t: number) {
    for (let i = 0; i < animRows; i++) {
      const edge = Math.max(0, 1 + rows[i] / FOAM_M);
      for (let j = 0; j <= M; j++) {
        const v = (i * (M + 1) + j) * 3;
        const h = waveHeight(cols[j], rows[i], t);
        pos[v + 1] = h;
        const shade = 1 + 0.16 * h; // crests lighter, troughs darker, so the swell reads at any size
        const f = edge * (0.55 + 0.45 * Math.sin(2.3 * t + 0.035 * cols[j] + 0.6));
        for (let k = 0; k < 3; k++) col[v + k] = base[v + k] * shade * (1 - f) + foam[k] * f;
      }
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  }
  return { mesh, update };
}

function buildLand(): THREE.Mesh {
  const parts: [THREE.BufferGeometry, string][] = [
    [box(3000, 10, 1400, 0, -8, 701.2), COLORS.asphalt],
    [box(3000, 10, 1.2, 0, -8, 0.6), COLORS.quayWall],
    [box(3000, 0.3, 1.8, 0, LAND_Y, 0.9), COLORS.capping],
    [box(3000, 0.04, 1.0, 0, LAND_Y, 28), COLORS.lane],
    [box(3000, 0.04, 1.0, 0, LAND_Y, 52), COLORS.lane],
    [box(3000, 0.04, 1.0, 0, LAND_Y, 104), COLORS.lane],
  ];
  for (let x = -360; x <= 360; x += 18) parts.push([box(1.4, 2.8, 0.7, x, -1.1, -0.35), COLORS.fender]);
  for (let x = -348; x <= 348; x += 24) {
    parts.push([
      new THREE.CylinderGeometry(0.32, 0.4, 0.9, 8).translate(x, LAND_Y + 0.75, 1.0),
      COLORS.bollard,
    ]);
  }
  const land = new THREE.Mesh(
    mergeParts(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }),
  );
  land.receiveShadow = true;
  return land;
}

/** A 45 t reach stacker (Kalmar DRG450-60S5 proportions), front and spreader towards -x, parked with the boom down. */
function buildTruck(): THREE.Mesh {
  const wheel = (x: number, z: number, r = 0.82): [THREE.BufferGeometry, string] => [
    new THREE.CylinderGeometry(r, r, 0.55, 12).rotateX(Math.PI / 2).translate(x, r, z),
    COLORS.tyre,
  ];
  const parts: [THREE.BufferGeometry, string][] = [
    wheel(-2.6, 1.84),
    wheel(-2.6, 1.24),
    wheel(-2.6, -1.24),
    wheel(-2.6, -1.84),
    wheel(3.4, 1.3),
    wheel(3.4, -1.3),
    [box(7.8, 1.0, 2.3, 0.3, 0.75, 0), COLORS.dark], // frame
    [box(1.3, 1.9, 2.9, 4.6, 0.55, 0), COLORS.dark], // counterweight
    [box(2.0, 1.2, 2.2, 3.0, 1.75, 0), COLORS.truck], // engine hood
    [box(2.0, 1.5, 1.7, 0.5, 1.75, 0.95), COLORS.truck], // cab
    [box(1.9, 1.2, 1.6, 0.5, 3.25, 0.95), COLORS.glass],
    [box(2.1, 0.2, 1.8, 0.5, 4.45, 0.95), COLORS.truck],
    [new THREE.BoxGeometry(8.6, 0.95, 0.95).rotateZ(-0.03).translate(-1.0, 4.1, -0.35), COLORS.truck], // boom
    [new THREE.BoxGeometry(2.6, 0.32, 0.32).rotateZ(0.65).translate(-0.6, 2.7, -0.35), COLORS.dark], // lift cylinder
    [box(1.1, 1.1, 1.3, -5.6, 3.0, -0.35), COLORS.dark], // boom head
    [box(0.3, 1.6, 0.3, -5.6, 1.4, -0.35), COLORS.dark],
    [box(0.6, 0.5, 6.1, -5.6, 1.0, -0.35), COLORS.truck], // spreader, retracted to 20 ft
    [box(0.9, 0.6, 0.5, -5.6, 0.9, -3.4), COLORS.dark],
    [box(0.9, 0.6, 0.5, -5.6, 0.9, 2.7), COLORS.dark],
  ];
  const truck = new THREE.Mesh(
    mergeParts(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 }),
  );
  truck.name = 'truck';
  truck.position.set(TRUCK.x, LAND_Y, TRUCK.z);
  truck.scale.setScalar(TRUCK.scale); // the wheels stand on y = 0, so it stays on the ground
  truck.castShadow = truck.receiveShadow = true;
  return truck;
}

function buildShipGeometry(s: ShipSpec): THREE.BufferGeometry {
  const L = s.length;
  const deckY = s.depth - s.draught;
  const xAt = (u: number) => (u - 0.5) * L;
  const parts: [THREE.BufferGeometry, string][] = [
    [extrudeHull(hullShape(s), s.depth, -s.draught), COLORS.hull],
    [extrudeHull(hullShape(s, 1.004), 1.1, -0.5), COLORS.boot], // boot-top stripe at the waterline
  ];
  for (const h of s.houses) {
    const len = (h.to - h.from) * L;
    const x = xAt((h.from + h.to) / 2);
    parts.push([box(len, h.height, h.width * s.beam, x, deckY, 0), COLORS.white]);
    parts.push([box(len * 0.9, h.bridge, s.beam, x, deckY + h.height, 0), COLORS.glass]);
    parts.push([box(len * 0.96, 0.6, s.beam + 0.4, x, deckY + h.height + h.bridge, 0), COLORS.white]);
  }
  const f = s.funnel;
  const fl = (f.to - f.from) * L;
  const fx = xAt((f.from + f.to) / 2);
  const fw = f.width * s.beam;
  parts.push([box(fl, f.height * 0.86, fw, fx, deckY, 0), COLORS.white]);
  parts.push([box(fl + 0.3, f.height * 0.14, fw + 0.3, fx, deckY + f.height * 0.86, 0), COLORS.dark]);
  return mergeParts(parts);
}

export interface Simulation3dScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** The largest simulation's container count: the yard shows one box per PER_BOX, rounded up. */
  setMaxItems: (n: number) => void;
  /** Moves everything to scene time t in seconds, so the same t always gives the same picture. */
  tick: (t: number) => void;
  /** Framing for a drawing area of width × height CSS pixels: 3:1, 4:3 or a blend; shadows from 640 px wide. */
  resize: (width: number, height: number) => void;
  /** Frees every geometry, material and texture of the scene; the counts, for tests. */
  dispose: () => { geometries: number; materials: number };
}

export function createSimulation3dSceneCargoShip({ maxItems }: { maxItems: number }): Simulation3dScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(COLORS.horizon, 900, 7000);
  const camera = new THREE.PerspectiveCamera(20, 3, 5, 12000);

  const target = new THREE.Object3D();
  target.position.set(-20, LAND_Y, 82);
  const sunLight = new THREE.DirectionalLight(COLORS.sunLight, 2.4);
  sunLight.target = target;
  sunLight.position.copy(target.position).add(new THREE.Vector3(-420, 760, 380).setLength(700));
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunLight.shadow.camera, {
    left: -150,
    right: 150,
    top: 90,
    bottom: -90,
    near: 300,
    far: 1100,
  });
  sunLight.shadow.camera.updateProjectionMatrix();
  sunLight.shadow.bias = -0.0004;
  scene.add(new THREE.HemisphereLight(COLORS.skyLight, COLORS.groundLight, 1.8), sunLight, target);

  const sky = buildSky();
  const sea = buildSea();
  const truck = buildTruck();
  scene.add(sky, sea.mesh, buildLand(), truck);

  const el = THREE.MathUtils.degToRad(SUN.elevation);
  const az = THREE.MathUtils.degToRad(SUN.azimuth);
  const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTexture(64, (r) => Math.pow(Math.max(0, 1 - r), 2.4)),
      color: COLORS.halo,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  const disc = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTexture(64, (r) => (0.97 - r) * 24),
      color: COLORS.sun,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  halo.renderOrder = 1;
  disc.renderOrder = 2;
  disc.scale.setScalar(SUN.size);
  const sun = new THREE.Group();
  sun.add(halo, disc);
  scene.add(sun);

  const boxGeo = new THREE.BoxGeometry(BOX.l, BOX.h, BOX.w).translate(0, BOX.h / 2, 0);
  const m4 = new THREE.Matrix4();

  const yard = new THREE.InstancedMesh(
    boxGeo,
    new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.8 }),
    MAX_BOXES,
  );
  yard.name = 'yard';
  yardSlots(MAX_BOXES).forEach((p, i) => {
    yard.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    yard.setColorAt(i, BOX_COLORS[yardColor(i)]);
  });
  yard.castShadow = yard.receiveShadow = true;
  yard.frustumCulled = false;
  scene.add(yard);

  const PUFFS = [
    [0, 0, 0, 1],
    [0.95, -0.12, 0.15, 0.78],
    [-0.9, -0.15, -0.1, 0.74],
    [0.35, 0.32, -0.2, 0.7],
    [-0.4, 0.22, 0.25, 0.62],
  ] as const;
  const cloudRand = mulberry32(7);
  const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
    x0: -2400 + i * 820 + cloudRand() * 300,
    z: CAM_Z - (1900 + cloudRand() * 1500),
    dy: 80 + cloudRand() * 110,
    speed: 8 + cloudRand() * 8,
    size: 46 + cloudRand() * 26,
  }));
  const clouds = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({
      color: COLORS.cloud,
      flatShading: true,
      roughness: 1,
      emissive: COLORS.cloudGlow,
      emissiveIntensity: 0.45,
    }),
    CLOUDS.length * PUFFS.length,
  );
  clouds.name = 'clouds';
  clouds.frustumCulled = false;
  scene.add(clouds);
  let cloudBaseY = FRAMES.wide.y;

  const slots = deckSlots(SHIP, mulberry32(23));
  const deckBoxes = new THREE.InstancedMesh(
    boxGeo,
    new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.8 }),
    slots.length,
  );
  slots.forEach((p, i) => {
    deckBoxes.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    deckBoxes.setColorAt(i, BOX_COLORS[p.color]);
  });
  deckBoxes.frustumCulled = false;
  const hull = new THREE.Mesh(
    buildShipGeometry(SHIP),
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 }),
  );
  hull.name = 'ship-hull';
  const bobber = new THREE.Group();
  bobber.add(hull, deckBoxes);
  const ship = new THREE.Group();
  ship.add(bobber);
  ship.position.set(SHIP_STERN_X - SHIP.length / 2, 0, SHIP_Z);
  ship.rotation.y = SHIP_YAW;
  scene.add(ship);

  function setMaxItems(n: number) {
    yard.count = Math.ceil(Math.min(MAX_ITEMS, Math.max(0, Math.round(n))) / PER_BOX);
  }

  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  function tick(t: number) {
    sea.update(t);
    CLOUDS.forEach((c, ci) => {
      const x = wrap(c.x0 + c.speed * t, -2800, 2800);
      PUFFS.forEach(([ox, oy, oz, r], pi) => {
        p.set(x + ox * c.size * 1.3, cloudBaseY + c.dy + oy * c.size, c.z + oz * c.size);
        sc.set(r * c.size, r * c.size * 0.72, r * c.size);
        clouds.setMatrixAt(ci * PUFFS.length + pi, m4.compose(p, q, sc));
      });
    });
    clouds.instanceMatrix.needsUpdate = true;
    const pulse = Math.sin((2 * Math.PI * t) / 6); // the sun's glow: a 6 s breath of the halo
    halo.scale.setScalar(SUN.size * 4 * (1 + 0.08 * pulse));
    halo.material.opacity = 0.675 + 0.125 * pulse;
    const s = SHIP;
    bobber.position.y = s.bob * Math.sin((2 * Math.PI * t) / s.period);
    bobber.rotation.x =
      THREE.MathUtils.degToRad(s.roll) * Math.sin((2 * Math.PI * t) / (s.period * 1.3) + 0.7);
    bobber.rotation.z =
      THREE.MathUtils.degToRad(s.roll * 0.25) * Math.sin((2 * Math.PI * t) / (s.period * 1.7) + 1.9);
  }

  function resize(width: number, height: number) {
    const aspect = width / Math.max(1, height);
    const k = Math.min(1, Math.max(0, (3 - aspect) / (3 - 4 / 3)));
    const y = FRAMES.wide.y + (FRAMES.narrow.y - FRAMES.wide.y) * k;
    const pitch = THREE.MathUtils.degToRad(FRAMES.wide.pitch + (FRAMES.narrow.pitch - FRAMES.wide.pitch) * k);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(HFOV) / 2) / aspect),
    );
    camera.position.set(0, y, CAM_Z);
    camera.lookAt(0, y - Math.tan(pitch) * 1000, CAM_Z - 1000);
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    sun.position.copy(camera.position).addScaledVector(sunDir, SUN.distance);
    cloudBaseY = y;
    sunLight.castShadow = width >= 640;
  }

  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) geometries.add(o.geometry); // Sprites share one geometry: left alone
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
        for (const m of ([] as THREE.Material[]).concat(o.material)) materials.add(m);
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    for (const m of materials) {
      if (m instanceof THREE.SpriteMaterial) m.map?.dispose();
      m.dispose();
    }
    for (const g of geometries) g.dispose();
    sunLight.shadow.dispose();
    return { geometries: geometries.size, materials: materials.size };
  }

  setMaxItems(maxItems);
  resize(1200, 400);
  tick(0);
  return { scene, camera, setMaxItems, tick, resize, dispose };
}
