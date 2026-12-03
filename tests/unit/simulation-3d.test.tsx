import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createSimulation3dSceneCargoShip,
  deckSlots,
  LAND_Y,
  MAX_BOXES,
  SHIP,
  waveHeight,
  YARD,
  yardSlots,
} from '@/components/simulation-3d/create-simulation-3d-scene-cargo-ship';
import { Simulation3dView } from '@/components/simulation-3d/simulation-3d-view';
import { LanguageProvider } from '@/i18n/useT';

// three's scene graph runs in Node; only the renderer needs WebGL (checked in the browser).
const get = <T extends THREE.Object3D>(s: THREE.Scene, name: string) => s.getObjectByName(name) as T;

describe('cargo ship scene', () => {
  it('draws one yard box per container, within 0 to 100 (ADR 0035)', () => {
    const view = createSimulation3dSceneCargoShip({ maxItems: 100 });
    const yard = get<THREE.InstancedMesh>(view.scene, 'yard');
    expect(yard.count).toBe(100);
    for (const [n, boxes] of [
      [80, 80],
      [90.4, 90],
      [0, 0],
      [-5, 0],
      [3000, 100], // an older cargo run (ADR 0032)
    ]) {
      view.setMaxItems(n);
      expect(yard.count).toBe(boxes);
    }
    expect(MAX_BOXES).toBe(100);
  });

  it('builds a Panamax of the table length, its deck load inside the beam', () => {
    const view = createSimulation3dSceneCargoShip({ maxItems: 2500 });
    const hull = get<THREE.Mesh>(view.scene, 'ship-hull');
    hull.geometry.computeBoundingBox();
    const size = hull.geometry.boundingBox!.getSize(new THREE.Vector3());
    expect(Math.abs(size.x - SHIP.length) / SHIP.length).toBeLessThan(0.01);
    expect(size.z).toBeLessThan(SHIP.beam * 1.05);
    const slots = deckSlots(SHIP, () => 0.5);
    expect(slots.length).toBeGreaterThan(500);
    expect(slots.every((p) => Math.abs(p.z) + 2.44 / 2 <= SHIP.beam / 2)).toBe(true);
    expect(slots.every((p) => Math.abs(p.x) <= SHIP.length / 2)).toBe(true);
  });

  it('draws the truck at twice its size: on the quay, clear of a full yard, whole in both frames', () => {
    const view = createSimulation3dSceneCargoShip({ maxItems: 3000 });
    const truck = get<THREE.Mesh>(view.scene, 'truck');
    expect(truck.scale.toArray()).toEqual([2, 2, 2]);
    view.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(truck);
    expect(box.min.y).toBeCloseTo(LAND_Y, 3); // wheels on the ground
    // 120 boxes (3,000 containers): the 40 ft boxes (12.19 m) end before the truck begins.
    const yardEnd = Math.max(...yardSlots(120).map((p) => p.x)) + 12.19 / 2;
    expect(yardEnd).toBeLessThan(box.min.x - 5);
    for (const [w, h] of [
      [1200, 400],
      [400, 300],
    ]) {
      view.resize(w, h);
      view.camera.updateMatrixWorld(true);
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            const p = new THREE.Vector3(x, y, z).project(view.camera);
            expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `${w}x${h} (${x}, ${y}, ${z})`).toBeLessThan(1);
          }
    }
    view.dispose();
  });

  it('moves the sea and the clouds, not the truck, and the same time gives the same picture', () => {
    const view = createSimulation3dSceneCargoShip({ maxItems: 3000 });
    const sea = get<THREE.Mesh>(view.scene, 'sea');
    const clouds = get<THREE.InstancedMesh>(view.scene, 'clouds');
    const truck = get<THREE.Mesh>(view.scene, 'truck');
    const snap = () => ({
      sea: Array.from(sea.geometry.attributes.position.array as Float32Array),
      clouds: Array.from(clouds.instanceMatrix.array),
      truck: truck.matrixWorld.clone().toArray().concat(truck.position.toArray()),
    });
    view.tick(0);
    const a = snap();
    view.tick(3);
    const b = snap();
    expect(b.sea).not.toEqual(a.sea);
    expect(b.clouds).not.toEqual(a.clouds);
    expect(b.truck).toEqual(a.truck);
    view.tick(0);
    expect(snap()).toEqual(a);
  });

  it('frames 3:1 and 4:3 with the same horizontal field of view', () => {
    const view = createSimulation3dSceneCargoShip({ maxItems: 3000 });
    const hfov = () => {
      const c = view.camera;
      return 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * c.aspect);
    };
    view.resize(1200, 400);
    const wide = hfov();
    const wideY = view.camera.position.y;
    view.resize(400, 300);
    expect(hfov()).toBeCloseTo(wide, 6);
    expect(view.camera.position.y).toBeGreaterThan(wideY); // 4:3 looks down from higher up
  });

  it('dispose frees every geometry and material of the scene', () => {
    const view = createSimulation3dSceneCargoShip({ maxItems: 3000 });
    const pending = new Set<THREE.EventDispatcher<{ dispose: object }>>();
    view.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) pending.add(o.geometry);
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
        for (const m of ([] as THREE.Material[]).concat(o.material)) pending.add(m);
      }
    });
    for (const d of pending) d.addEventListener('dispose', () => pending.delete(d));
    const total = pending.size;
    const freed = view.dispose();
    expect(pending.size).toBe(0);
    expect(freed.geometries + freed.materials).toBe(total);
  });
});

describe('waveHeight', () => {
  it('is bounded, higher near the quay than offshore, and continuous in time', () => {
    const spread = (z: number) => {
      const hs = Array.from({ length: 400 }, (_, i) => waveHeight(37, z, i * 0.05));
      return Math.max(...hs) - Math.min(...hs);
    };
    for (let i = 0; i < 2000; i++) {
      const h = waveHeight(i * 7.3 - 4000, -i * 3.1, i * 0.37);
      expect(Math.abs(h)).toBeLessThan(1.6);
    }
    expect(spread(-2)).toBeGreaterThan(spread(-600) * 1.3);
    for (let t = 0; t < 20; t += 0.5) {
      expect(Math.abs(waveHeight(10, -5, t + 0.001) - waveHeight(10, -5, t))).toBeLessThan(0.01);
    }
  });
});

describe('yardSlots', () => {
  it('gives n distinct slots of at most 4 tiers, and slot i stays put as n grows', () => {
    const slots = yardSlots(120);
    expect(new Set(slots.map((p) => `${p.x},${p.y},${p.z}`)).size).toBe(120);
    expect(Math.max(...slots.map((p) => p.tier))).toBe(YARD.tiers - 1);
    expect(yardSlots(81)).toEqual(slots.slice(0, 81));
    expect(slots.every((p) => p.x >= YARD.x0 && p.z >= YARD.z0)).toBe(true);
  });
});

describe('Simulation3dView', () => {
  const render = (el: ReactNode) =>
    renderToStaticMarkup(<LanguageProvider initial="en">{el}</LanguageProvider>);

  it('keeps the dashed block for Custom and for an item maximum not typed yet', () => {
    for (const html of [
      render(<Simulation3dView useCase={null} maxItems={100} />),
      render(<Simulation3dView useCase="cutting_stock" maxItems={30} />),
      render(<Simulation3dView useCase="cargo_loading" maxItems={null} />),
    ]) {
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('border-dashed');
      expect(html).not.toContain('<canvas');
    }
    expect(render(<Simulation3dView useCase={null} maxItems={100} />)).toContain('data-use-case="custom"');
  });

  it('draws cargo on a canvas named for screen readers, the dashed block until the first frame', () => {
    const html = render(<Simulation3dView useCase="cargo_loading" maxItems={90.4} />);
    expect(html).toContain('data-use-case="cargo_loading"');
    expect(html).toMatch(
      /<canvas role="img" aria-label="Port scene: a Panamax container ship at anchor that takes 50 containers, 90 containers waiting in the yard and a parked reach stacker\."/,
    );
    expect(html).toContain('border-dashed');
    expect(html).not.toContain('<button'); // no pause button: reduced motion stills the scene
    const fr = renderToStaticMarkup(
      <LanguageProvider initial="fr">
        <Simulation3dView useCase="cargo_loading" maxItems={3000} />
      </LanguageProvider>,
    );
    expect(fr).toMatch(/aria-label="Scène portuaire : [^"]*100 conteneurs en attente/); // an older run, capped
  });
});
