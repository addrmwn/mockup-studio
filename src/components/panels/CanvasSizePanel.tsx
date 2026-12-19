import { useEditorStore } from '../../store/useEditorStore';
import {
  CANVAS_PRESETS,
  AUTO_PRESET,
  APP_STORE_VARIANTS,
} from '../../data/canvasPresets';
import { DEVICE_SPECS } from '../../data/devices';
import { useState } from 'react';

export function CanvasSizePanel() {
  const canvas = useEditorStore((s) => s.canvas);
  const setCanvas = useEditorStore((s) => s.setCanvas);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const frames = useEditorStore((s) => s.frames);
  const [appStoreOpen, setAppStoreOpen] = useState(false);
  const [activeVariant, setActiveVariant] = useState<string | null>(null);

  const applyPreset = (name: string, width: number, height: number) => {
    setCanvas({ presetName: name, width, height });
  };

  const applyAuto = () => {
    const frame = frames.find((f) => f.id === activeFrameId);
    const first = frame?.devices[0];
    if (first) {
      const spec = DEVICE_SPECS[first.type];
      const w = spec.screenWidth + spec.bezel * 2;
      const h = spec.screenHeight + spec.bezel * 2;
      applyPreset(AUTO_PRESET, w + 240, h + 240);
    } else {
      applyPreset(AUTO_PRESET, 1200, 1200);
    }
  };

  const appStoreActive = canvas.presetName.startsWith('App Store');

  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Canvas Size
      </h3>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setAppStoreOpen((v) => !v)}
          className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
            appStoreActive
              ? 'bg-indigo-600 text-white'
              : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
          }`}
        >
          App Store
        </button>
        {CANVAS_PRESETS.map((p) => {
          const active = canvas.presetName === p.name;
          return (
            <button
              key={p.name}
              onClick={() => applyPreset(p.name, p.width, p.height)}
              className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
              }`}
            >
              {p.name}
            </button>
          );
        })}
        <button
          onClick={applyAuto}
          className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
            canvas.presetName === AUTO_PRESET
              ? 'bg-indigo-600 text-white'
              : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
          }`}
        >
          {AUTO_PRESET}
        </button>
      </div>

      {appStoreOpen && (
        <div className="mt-2 rounded-md border border-neutral-800 bg-neutral-900/60 p-2">
          {APP_STORE_VARIANTS.map((v) => {
            const variantOpen = activeVariant === v.name;
            return (
              <div key={v.name} className="border-b border-neutral-800/60 last:border-b-0">
                <button
                  onClick={() => {
                    setActiveVariant(variantOpen ? null : v.name);
                    // Apply the first (largest) supported size by default
                    const [first] = v.sizes;
                    applyPreset(`App Store — ${v.name}`, first.width, first.height);
                  }}
                  className="flex w-full items-center justify-between px-2 py-2 text-xs text-neutral-200 hover:text-white"
                >
                  <span>{v.name}</span>
                  <span className="text-neutral-500">{variantOpen ? '▾' : '▸'}</span>
                </button>
                {variantOpen && (
                  <div className="px-2 pb-2">
                    <div className="flex flex-wrap gap-1.5">
                      {v.sizes.map((s) => {
                        const label = `${s.width} × ${s.height}`;
                        const active = canvas.presetName === `App Store — ${v.name}` && canvas.width === s.width && canvas.height === s.height;
                        return (
                          <button
                            key={label}
                            onClick={() => applyPreset(`App Store — ${v.name}`, s.width, s.height)}
                            className={`rounded border px-2 py-1 text-[11px] font-mono transition-colors ${
                              active
                                ? 'border-indigo-500 bg-indigo-600 text-white'
                                : 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:border-neutral-500'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-neutral-500">
                      {v.hint}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase text-neutral-500">
            Width
          </span>
          <input
            type="number"
            value={canvas.width}
            onChange={(e) =>
              setCanvas({ presetName: 'Custom', width: Number(e.target.value) })
            }
            className="w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-200 outline-none focus:border-indigo-500"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase text-neutral-500">
            Height
          </span>
          <input
            type="number"
            value={canvas.height}
            onChange={(e) =>
              setCanvas({ presetName: 'Custom', height: Number(e.target.value) })
            }
            className="w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-200 outline-none focus:border-indigo-500"
          />
        </label>
      </div>
    </section>
  );
}
