import { useEffect, useRef, useState } from 'react';
import { DEFAULT_CORRELATION, DEFAULT_INSTANCE_CONFIG, LIMITS, USE_CASES, type UseCaseId } from '@/api/types';
import { numberOrNull } from '@/data/normalize';
import { useT } from '@/i18n/useT';
import type { SceneInput, Simulation3dScene } from './scene-common';

const SHIP_ITEMS = USE_CASES.cargo_loading.preset.capacity_items ?? 0;
// Older cargo runs (ADR 0032, up to 3,000 containers) show the largest simulation of today.
const MAX_CONTAINERS = USE_CASES.cargo_loading.preset.max_items;

const DEFAULTS: SceneInput = {
  items: DEFAULT_INSTANCE_CONFIG.max_items,
  ratio: DEFAULT_INSTANCE_CONFIG.capacity_ratio,
  family: DEFAULT_CORRELATION.families[0],
  noise: DEFAULT_CORRELATION.weak_noise_ratio,
  offset: DEFAULT_CORRELATION.strong_offset_ratio,
};

/**
 * The 3D scene of the instance settings in W-11 and W-14 (ADR 0031, 0040): the port for cargo loading, solid cubes and
 * a glass cube for Custom and the other use cases. A setting that is not a number yet keeps its last picture.
 *
 * three and the scenes load when the block nears the viewport. The dashed block shows until the first frame, and again
 * for good when WebGL is missing or its context is lost. The loop runs only while the block is on screen, the tab is
 * visible, the scene moves and the reader allows motion; otherwise one still frame shows the input.
 */
export function Simulation3dView({
  useCase,
  values,
  correlation,
  fill = false,
}: {
  useCase: UseCaseId | null;
  /** As typed (W-11) or stored (W-14). */
  values: { max_items: string | number; capacity_ratio?: string | number };
  correlation: {
    families: string[];
    weak_noise_ratio: string | number;
    strong_offset_ratio: string | number;
  };
  /**
   * W-11: shares a wrapping row with the settings panel and fills its height, instead of keeping 3:1. 514 px is the
   * height of the open panel (Custom), so closing it keeps the height of the block (ADR 0041).
   */
  fill?: boolean;
}) {
  const { t, f } = useT();
  const cargo = useCase === 'cargo_loading';
  const [shown, setShown] = useState(DEFAULTS);
  const valid = (v: string | number | undefined, last: number) => {
    const n = v === undefined ? null : numberOrNull(v);
    return n === null || n < 0 ? last : n;
  };
  const items = Math.min(
    cargo ? MAX_CONTAINERS : LIMITS.maxItems,
    Math.round(valid(values.max_items, shown.items)),
  );
  const ratio = valid(values.capacity_ratio, shown.ratio);
  const family = correlation.families[0] ?? shown.family;
  const noise = valid(correlation.weak_noise_ratio, shown.noise);
  const offset = valid(correlation.strong_offset_ratio, shown.offset);
  if (
    items !== shown.items ||
    ratio !== shown.ratio ||
    family !== shown.family ||
    noise !== shown.noise ||
    offset !== shown.offset
  )
    setShown({ items, ratio, family, noise, offset });

  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'drawn' | 'failed'>('loading');
  // What the loop reads; `changed` is the running scene's hook, a no-op until it exists.
  const input = useRef({ cargo, shown, changed: () => {} });

  useEffect(() => {
    Object.assign(input.current, { cargo, shown });
    input.current.changed();
  }, [cargo, shown]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    let unmounted = false;
    let onScreen = false;
    let update = () => {};
    let teardown = () => {};

    async function start(box: HTMLDivElement, canvas: HTMLCanvasElement) {
      const { createSimulation3dSceneCargoShip, createSimulation3dSceneCustom, PCFShadowMap, WebGLRenderer } =
        await import('./scenes');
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
      const build = (): Simulation3dScene =>
        (input.current.cargo ? createSimulation3dSceneCargoShip : createSimulation3dSceneCustom)(
          input.current.shown,
        );
      let view = build();
      let viewIsCargo = input.current.cargo;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let running = false;
      let drawn = false;
      let sceneT = 0; // seconds of animation, so a hidden tab never makes it jump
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
        const run = view.animated && !reduced.matches && onScreen && document.visibilityState === 'visible';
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
        if (viewIsCargo === input.current.cargo) {
          view.set(input.current.shown);
          update();
          return;
        }
        // Another use case: its scene takes over the same renderer.
        view.dispose();
        view = build();
        viewIsCargo = input.current.cargo;
        fit();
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
    <div
      className={`@container relative ${fill ? 'bg-card flex min-w-0 grow-999 basis-133 flex-col' : 'mt-2'}`}
      data-use-case={useCase ?? 'custom'}
    >
      <div
        ref={boxRef}
        className={`bg-muted relative w-full overflow-hidden ${fill ? 'min-h-[min(514px,75cqw)] grow' : 'aspect-[4/3] rounded-xl @[40rem]:aspect-[3/1]'}`}
      >
        {status !== 'failed' && (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              cargo
                ? t('scene3d.alt', { ship: f.int(SHIP_ITEMS), n: f.int(items) })
                : t('scene3d.altCustom', { n: f.int(items) })
            }
            className="absolute inset-0 block size-full"
          />
        )}
        {status !== 'drawn' && (
          <div
            aria-hidden="true"
            className={`border-input bg-muted absolute inset-0 border-dashed ${fill ? '' : 'rounded-xl border'}`}
          />
        )}
      </div>
      {status !== 'failed' && (
        <p className="text-muted-foreground @[30rem]:bg-background px-4 py-2 text-sm @[30rem]:absolute @[30rem]:right-3 @[30rem]:bottom-3 @[30rem]:max-w-[50%] @[30rem]:rounded-lg @[30rem]:px-3 @[30rem]:py-1.5">
          {t(cargo ? 'scene3d.noteCargo' : 'scene3d.noteCustom')}
        </p>
      )}
    </div>
  );
}
