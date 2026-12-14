/**
 * The scene of every use case without its own (Custom; ADR 0040), laid out like the port: solid cubes bottom left, one
 * per item, and a glass cube top right for the knapsack, on a plain gradient. Nothing moves by itself.
 */
import * as THREE from 'three';
import { LIMITS } from '@/api/types';
import {
  box,
  createStage,
  disposeScene,
  LAND_Y,
  mergeParts,
  mulberry32,
  radialTexture,
  type SceneInput,
  type Simulation3dScene,
} from './scene-common';

export const MAX_CUBES = LIMITS.maxItems;
const CUBE = 7.6; // side of the heaviest item
const PILE = { x0: -100, z0: 64, rows: 5, gap: 1.1, tiers: 4 };
const GLASS = { x: 150, z: -170, yaw: 0.62, min: 35, max: 100 };
const GRADIENT = ['#b9cdf6', '#dfe8fb', '#f7f8fa']; // top to bottom
const LOW = new THREE.Color('#a6c8ff'); // value 0
const HIGH = new THREE.Color('#0a36c2'); // the highest value

/** One simulation: weights as shares of the heaviest, and a draw for the value. They never change with the settings. */
function drawItems(): { weight: number; draw: number }[] {
  const rand = mulberry32(11);
  const items = Array.from({ length: MAX_CUBES }, () => ({ weight: 0.04 + 0.96 * rand(), draw: rand() }));
  // The heaviest at the bottom of each stack.
  return Array.from({ length: MAX_CUBES / PILE.tiers }, (_, s) =>
    items.slice(s * PILE.tiers, (s + 1) * PILE.tiers).sort((a, b) => b.weight - a.weight),
  ).flat();
}

/** An item's value from 0 to 1, by the family's rule (the generator's, see W-11 Families). */
function valueOf(item: { weight: number; draw: number }, { family, noise, offset }: SceneInput): number {
  if (family === 'strongly_correlated') return (item.weight + offset) / (1 + offset);
  if (family === 'weakly_correlated') return item.weight + (item.draw * 2 - 1) * noise;
  return item.draw;
}

/**
 * Side of the glass cube in metres: grows with items × capacity ratio. Much softer than a true volume (a cube root), so
 * the cube stays large for a small run.
 */
export function glassSide(items: number, ratio: number): number {
  const share = Math.min(1, Math.max(0, (items * ratio) / MAX_CUBES));
  return Math.max(GLASS.min, GLASS.max * Math.pow(share, 0.14));
}

function gradientTexture(): THREE.DataTexture {
  const H = 256;
  const data = new Uint8Array(H * 4);
  const stops = GRADIENT.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  for (let y = 0; y < H; y++) {
    const at = (1 - y / (H - 1)) * (stops.length - 1); // row 0 is the bottom
    const i = Math.min(stops.length - 2, Math.floor(at));
    for (let k = 0; k < 3; k++)
      data[y * 4 + k] = Math.round(stops[i][k] + (stops[i + 1][k] - stops[i][k]) * (at - i));
    data[y * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 1, H);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildGlass(): THREE.Group {
  const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const front = new THREE.Mesh(
    cube,
    new THREE.MeshPhysicalMaterial({
      color: '#d5f0f5',
      transparent: true,
      opacity: 0.2,
      roughness: 0.04,
      clearcoat: 1,
      depthWrite: false,
    }),
  );
  const back = new THREE.Mesh(
    cube,
    new THREE.MeshBasicMaterial({
      color: '#7cc7dc',
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  // The edges are thin bars: WebGL draws lines 1 px wide.
  const E = 0.016;
  const bars: [THREE.BufferGeometry, string][] = [];
  for (const a of [-0.5, 0.5])
    for (const b of [-0.5, 0.5])
      bars.push(
        [box(1 + E, E, E, 0, a + 0.5 - E / 2, b), '#ffffff'],
        [box(E, E, 1 + E, b, a + 0.5 - E / 2, 0), '#ffffff'],
        [box(E, 1, E, a, 0, b), '#ffffff'],
      );
  const edges = new THREE.Mesh(
    mergeParts(bars),
    new THREE.MeshStandardMaterial({ color: '#4d93a6', roughness: 0.3, transparent: true, opacity: 0.95 }),
  );
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2).translate(0.1, -0.002, 0),
    new THREE.MeshBasicMaterial({
      map: radialTexture(64, (r) => 0.5 * Math.pow(Math.max(0, 1 - r), 1.4)),
      color: '#2c4a78',
      transparent: true,
      depthWrite: false,
    }),
  );
  // See-through parts, drawn from the back to the front.
  [shade, back, edges, front].forEach((m, i) => (m.renderOrder = i + 1));
  front.name = 'glass-front';
  const glass = new THREE.Group();
  glass.name = 'glass';
  glass.add(shade, back, edges, front);
  glass.position.set(GLASS.x, LAND_Y, GLASS.z);
  glass.rotation.y = GLASS.yaw;
  return glass;
}

export function createSimulation3dSceneCustom(input: SceneInput): Simulation3dScene {
  const { scene, camera, frame } = createStage();
  scene.background = gradientTexture();
  // It only catches the cubes' shadows, so the gradient runs through.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 400).rotateX(-Math.PI / 2).translate(0, LAND_Y, 100),
    new THREE.ShadowMaterial({ color: '#1b2a4a', opacity: 0.22, depthWrite: false }),
  );
  ground.receiveShadow = true;

  const items = drawItems();
  const cubes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({
      roughness: 0.6,
      flatShading: true,
      emissive: '#1a3f9a',
      emissiveIntensity: 0.28,
    }),
    MAX_CUBES,
  );
  cubes.name = 'items';
  cubes.castShadow = cubes.receiveShadow = true;
  cubes.frustumCulled = false;
  const m4 = new THREE.Matrix4();
  let y = LAND_Y;
  items.forEach(({ weight }, i) => {
    if (i % PILE.tiers === 0) y = LAND_Y;
    const stack = Math.floor(i / PILE.tiers);
    const side = CUBE * Math.cbrt(weight); // volume = weight
    const pitch = CUBE + PILE.gap;
    const x = PILE.x0 + Math.floor(stack / PILE.rows) * pitch + CUBE / 2;
    const z = PILE.z0 + (stack % PILE.rows) * pitch + CUBE / 2;
    cubes.setMatrixAt(i, m4.makeScale(side, side, side).setPosition(x, y, z));
    y += side;
  });
  const glass = buildGlass();
  scene.add(ground, cubes, glass);

  let side = GLASS.max;
  let fit = 1;
  const color = new THREE.Color();
  function set(v: SceneInput) {
    cubes.count = Math.min(MAX_CUBES, Math.max(0, Math.round(v.items)));
    items.forEach((item, i) =>
      cubes.setColorAt(i, color.lerpColors(LOW, HIGH, Math.min(1, Math.max(0, valueOf(item, v))))),
    );
    cubes.instanceColor!.needsUpdate = true;
    side = glassSide(v.items, v.ratio);
    glass.scale.setScalar(side * fit);
  }
  function resize(width: number, height: number) {
    frame(width, height);
    fit = width / height > 2 ? 0.88 : 1; // a wide view is lower: the largest cube would leave it at the top
    glass.scale.setScalar(side * fit);
  }

  set(input);
  resize(1200, 400);
  return {
    scene,
    camera,
    animated: false,
    set,
    tick: () => {},
    resize,
    dispose: () => disposeScene(scene),
  };
}
