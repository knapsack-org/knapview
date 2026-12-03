import { useEffect, useRef, useState } from 'react';
import { USE_CASES, type UseCaseId } from '@/api/types';
import { Icon } from '@/components/Icon';
import { useT } from '@/i18n/useT';

const SHIP_ITEMS = USE_CASES.cargo_loading.preset.capacity_items ?? 0;
// Older cargo runs (ADR 0032, up to 3,000 containers) show the largest simulation of today.
const MAX_CONTAINERS = USE_CASES.cargo_loading.preset.max_items;

/**
 * The use-case scene under the instance settings of W-11 and W-14 (ADR 0031). Cargo loading draws the port scene;
 * Custom, the other use cases and an item maximum not typed yet keep the empty dashed block.
 */
export function Simulation3dView({
  useCase,
  maxItems,
}: {
  useCase: UseCaseId | null;
  maxItems: number | null;
}) {
  if (useCase !== 'cargo_loading' || maxItems === null) {
    return (
      <div
        aria-hidden="true"
        data-use-case={useCase ?? 'custom'}
        className="border-input bg-muted mt-2 aspect-[3/1] w-full rounded-xl border border-dashed"
      />
    );
  }
  return <CargoScene items={Math.min(MAX_CONTAINERS, Math.max(0, Math.round(maxItems)))} />;
}

/**
 * three and the scene load when the block nears the viewport. The dashed block shows until the first frame, and again
 * for good when WebGL is missing or its context is lost. The loop runs only while the block is on screen, the tab is
 * visible, the animation is not paused and the reader allows motion; otherwise one still frame shows the input.
 */
function CargoScene({ items }: { items: number }) {
  const { t, f } = useT();
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'drawn' | 'failed'>('loading');
  const [paused, setPaused] = useState(false);
  // What the loop reads; `changed` is the running scene's hook, a no-op until it exists.
  const input = useRef({ items, paused, changed: () => {} });

  useEffect(() => {
    Object.assign(input.current, { items, paused });
    input.current.changed();
  }, [items, paused]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    let unmounted = false;
    let onScreen = false;
    let update = () => {};
    let teardown = () => {};

    async function start(box: HTMLDivElement, canvas: HTMLCanvasElement) {
      const { createSimulation3dSceneCargoShip, PCFShadowMap, WebGLRenderer } =
        await import('./create-simulation-3d-scene-cargo-ship');
      if (unmounted) return;
      let renderer: InstanceType<typeof WebGLRenderer>;
      try {
        renderer = new WebGLRenderer({ canvas, antialias: true });
      } catch {
        setStatus('failed'); // no WebGL 2
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = PCFShadowMap;
      const view = createSimulation3dSceneCargoShip({ maxItems: input.current.items });
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let running = false;
      let drawn = false;
      let sceneT = 0; // seconds of animation, so a pause or a hidden tab never makes it jump
      let last: number | null = null;
      let lastDraw = 0;

      const draw = () => {
        view.tick(sceneT);
        renderer.render(view.scene, view.camera);
        if (!drawn) setStatus('drawn');
        drawn = true;
      };
      const frame = (now: number) => {
        if (now - lastDraw < 1000 / 62) return; // 120 Hz screens draw about 60 frames a second
        lastDraw = now;
        if (last !== null) sceneT += Math.min((now - last) / 1000, 0.1);
        last = now;
        draw();
      };
      update = () => {
        const run =
          !input.current.paused && !reduced.matches && onScreen && document.visibilityState === 'visible';
        if (run !== running) {
          running = run;
          last = null;
          renderer.setAnimationLoop(run ? frame : null);
        }
        if (!run) draw();
      };
      const fit = () => {
        if (!box.clientWidth || !box.clientHeight) return;
        renderer.setSize(box.clientWidth, box.clientHeight, false);
        view.resize(box.clientWidth, box.clientHeight);
        update();
      };
      const lost = (e: Event) => {
        e.preventDefault();
        teardown();
        setStatus('failed');
      };
      const resizer = new ResizeObserver(fit);
      resizer.observe(box);
      reduced.addEventListener('change', update);
      document.addEventListener('visibilitychange', update);
      canvas.addEventListener('webglcontextlost', lost);
      input.current.changed = () => {
        view.setMaxItems(input.current.items);
        update();
      };
      teardown = () => {
        resizer.disconnect();
        reduced.removeEventListener('change', update);
        document.removeEventListener('visibilitychange', update);
        canvas.removeEventListener('webglcontextlost', lost);
        renderer.setAnimationLoop(null);
        view.dispose();
        renderer.dispose();
        teardown = update = input.current.changed = () => {};
      };
      fit();
    }

    let started = false;
    const watcher = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen && !started) {
          started = true;
          start(box, canvas).catch(() => setStatus('failed')); // the chunk did not load (offline, or a new deploy)
        }
        update();
      },
      { rootMargin: '200px' },
    );
    watcher.observe(box);
    return () => {
      unmounted = true;
      watcher.disconnect();
      teardown();
    };
  }, []);

  return (
    <div className="@container mt-2" data-use-case="cargo_loading">
      <div
        ref={boxRef}
        className="bg-muted relative aspect-[4/3] w-full overflow-hidden rounded-xl @[40rem]:aspect-[3/1]"
      >
        {status !== 'failed' && (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={t('scene3d.alt', { ship: f.int(SHIP_ITEMS), n: f.int(items) })}
            className="absolute inset-0 block size-full"
          />
        )}
        {status !== 'drawn' && (
          <div
            aria-hidden="true"
            className="border-input bg-muted absolute inset-0 rounded-xl border border-dashed"
          />
        )}
        {status === 'drawn' && (
          <button
            type="button"
            aria-pressed={paused}
            aria-label={t('scene3d.pause')}
            title={t('scene3d.pause')}
            onClick={() => setPaused((p) => !p)}
            className="absolute top-2 right-2 inline-flex size-10 items-center justify-center rounded-md border border-zinc-900/15 bg-white/90 text-zinc-900 hover:bg-white md:size-8"
          >
            <Icon name={paused ? 'run' : 'pause'} size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
