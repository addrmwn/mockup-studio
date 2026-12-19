import { useEffect, useRef, useState } from 'react';
import type { DeviceInstance, Transform3D } from '../types';
import { useEditorStore } from '../store/useEditorStore';
import { DEFAULT_TRANSFORM } from '../types';

interface Props {
  device: DeviceInstance;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Read-only value that turns into a number input on double-click. Commits on
 * Enter/blur (clamped to [min,max]); Escape cancels. Lets users type an exact
 * value instead of nudging the slider.
 */
function EditableValue({
  value,
  min,
  max,
  step,
  unit,
  onCommit,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onCommit: (n: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const display = step < 1 ? value.toFixed(2) : String(Math.round(value));

  const commit = () => {
    const n = Number(draft);
    if (draft.trim() !== '' && Number.isFinite(n)) onCommit(clamp(n, min, max));
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          else if (e.key === 'Escape') setEditing(false);
        }}
        className="w-16 rounded bg-neutral-800 px-1 py-0.5 text-right text-xs tabular-nums text-neutral-100 outline-none ring-1 ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
    );
  }

  return (
    <span
      onDoubleClick={() => {
        setDraft(display);
        setEditing(true);
      }}
      title="Double-click to type a value"
      className="cursor-text select-none tabular-nums text-neutral-300"
    >
      {display}
      {unit}
    </span>
  );
}

interface SliderDef {
  key: keyof Transform3D;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

const SLIDERS: SliderDef[] = [
  { key: 'rotateX', label: 'Rotate X', min: -60, max: 60, step: 1, unit: '°' },
  { key: 'rotateY', label: 'Rotate Y', min: -60, max: 60, step: 1, unit: '°' },
  { key: 'rotateZ', label: 'Rotate Z', min: -45, max: 45, step: 1, unit: '°' },
  { key: 'scale', label: 'Scale', min: 0.3, max: 4, step: 0.01, unit: '×' },
  { key: 'x', label: 'Offset X', min: -400, max: 400, step: 1, unit: 'px' },
  { key: 'y', label: 'Offset Y', min: -400, max: 400, step: 1, unit: 'px' },
];

/** Quick-angle presets that mimic common promo layouts. */
const ANGLE_PRESETS: { label: string; patch: Partial<Transform3D> }[] = [
  { label: 'Flat', patch: { rotateX: 0, rotateY: 0, rotateZ: 0 } },
  { label: 'Left', patch: { rotateX: 6, rotateY: 22, rotateZ: -6 } },
  { label: 'Right', patch: { rotateX: 6, rotateY: -22, rotateZ: 6 } },
  { label: 'Tilt', patch: { rotateX: 18, rotateY: 0, rotateZ: 0 } },
];

export function Transform3DControls({ device }: Props) {
  const updateDeviceTransform = useEditorStore((s) => s.updateDeviceTransform);
  const t = device.transform;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {ANGLE_PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => updateDeviceTransform(device.id, p.patch)}
            className="rounded-md bg-neutral-800 px-2.5 py-1 text-xs text-neutral-300 transition-colors hover:bg-neutral-700"
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={() => updateDeviceTransform(device.id, DEFAULT_TRANSFORM)}
          className="rounded-md bg-neutral-800 px-2.5 py-1 text-xs text-neutral-400 transition-colors hover:bg-neutral-700"
        >
          Reset
        </button>
      </div>

      <div className="space-y-3">
        {SLIDERS.map((s) => (
          <div key={s.key}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">{s.label}</span>
              <EditableValue
                value={t[s.key]}
                min={s.min}
                max={s.max}
                step={s.step}
                unit={s.unit}
                onCommit={(n) => updateDeviceTransform(device.id, { [s.key]: n })}
              />
            </div>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step}
              value={t[s.key]}
              onChange={(e) =>
                updateDeviceTransform(device.id, {
                  [s.key]: Number(e.target.value),
                })
              }
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
