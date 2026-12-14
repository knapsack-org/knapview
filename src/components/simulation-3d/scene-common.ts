/**
 * What the simulation-3d scenes share: the fixed camera, the lights and small builders. Units are metres, y up; the
 * camera stands on land and looks towards -z.
 */
import * as THREE from 'three';

export const LAND_Y = 2; // ground above y = 0 (the cargo scene's still water)
export const CAM_Z = 333;
const HFOV = 56; // degrees, the same at every aspect so the left-to-right layout holds
const FRAMES = { wide: { y: 45, pitch: 3.7 }, narrow: { y: 124, pitch: 12.8 } }; // 3:1 and 4:3 (prototype v2)

/** The run settings a scene draws, all valid numbers. */
export interface SceneInput {
  /** Items of the largest simulation. */
  items: number;
  /** Capacity ratio. */
  ratio: number;
  family: string;
  /** The correlation ratios. */
  noise: number;
  offset: number;
}

export interface Simulation3dScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** False when nothing moves by itself: the view then draws only on a change. */
  animated: boolean;
  set: (input: SceneInput) => void;
  /** Moves everything to scene time t in seconds, so the same t always gives the same picture. */
  tick: (t: number) => void;
  /** Framing for a drawing area of width × height CSS pixels: 3:1, 4:3 or a blend; shadows from 640 px wide. */
  resize: (width: number, height: number) => void;
  /** Frees every geometry, material and texture of the scene; the counts, for tests. */
  dispose: () => { geometries: number; materials: number };
}

/** A small seeded generator, so the deck load and the clouds look the same every time. */
export function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A box by its size, its centre in x and z, and its bottom in y. */
export const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

/** One geometry with vertex colours from [geometry, colour] parts, so a model is one draw call. */
export function mergeParts(parts: [THREE.BufferGeometry, string][]): THREE.BufferGeometry {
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

/** A white square texture whose alpha falls off with r (0 at the centre, 1 at the edge). */
export function radialTexture(size: number, alphaAt: (r: number) => number): THREE.DataTexture {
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

/** The empty scene: camera and lights. `frame` sets the camera for a drawing area: 3:1, 4:3 or a blend. */
export function createStage() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 3, 5, 12000);

  const target = new THREE.Object3D();
  target.position.set(-20, LAND_Y, 82);
  const sunLight = new THREE.DirectionalLight('#fff2dc', 2.4);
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
  scene.add(new THREE.HemisphereLight('#dbeeff', '#a59a86', 1.8), sunLight, target);

  function frame(width: number, height: number) {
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
    sunLight.castShadow = width >= 640;
  }
  return { scene, camera, frame };
}

/** Frees every geometry, material and texture of a scene; the counts, for tests. */
export function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) geometries.add(o.geometry); // Sprites share one geometry: left alone
    if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
      for (const m of ([] as THREE.Material[]).concat(o.material)) materials.add(m);
    }
    if (o instanceof THREE.InstancedMesh || o instanceof THREE.DirectionalLight) o.dispose();
  });
  for (const m of materials) {
    if (m instanceof THREE.SpriteMaterial || m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
    m.dispose();
  }
  for (const g of geometries) g.dispose();
  if (scene.background instanceof THREE.Texture) scene.background.dispose();
  return { geometries: geometries.size, materials: materials.size };
}
