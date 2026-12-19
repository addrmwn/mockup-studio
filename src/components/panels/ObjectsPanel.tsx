import { useRef, useState } from 'react';
import { Image as ImageIcon, Shapes, Tag, Tags, Trash2, Copy } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { uploadImage } from '../../lib/uploadImage';
import {
  CHIP_PRESETS,
  COLOR_PALETTE,
  type ChipStyle,
  type ImageFit,
  type ShapeLayer,
} from '../../types';

const SHAPE_KINDS: { kind: ShapeLayer['kind']; label: string }[] = [
  { kind: 'circle', label: 'Circle' },
  { kind: 'capsule', label: 'Capsule' },
  { kind: 'rect', label: 'Rect' },
];

const FITS: { value: ImageFit; label: string }[] = [
  { value: 'contain', label: 'Contain' },
  { value: 'cover', label: 'Cover' },
  { value: 'stretch', label: 'Stretch' },
];

const PRESET_NAMES = Object.keys(CHIP_PRESETS);

const GRADIENT_DIRS: { value: ChipStyle['gradientDir']; label: string }[] = [
  { value: 'horizontal', label: '←→' },
  { value: 'vertical', label: '↑↓' },
  { value: 'diagonal', label: '↘' },
];

export function ObjectsPanel() {
  const addImage = useEditorStore((s) => s.addImage);
  const addChip = useEditorStore((s) => s.addChip);
  const addChipRow = useEditorStore((s) => s.addChipRow);
  const addShape = useEditorStore((s) => s.addShape);
  const selection = useEditorStore((s) => s.selection);

  const fileRef = useRef<HTMLInputElement>(null);
  const [chipRowText, setChipRowText] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/image\/(png|jpe?g|webp)/i.test(file.type)) {
      alert('Format harus PNG, JPG, atau WebP.');
      return;
    }
    try {
      // Upload to the local storage folder instead of embedding a dataURL: a
      // dataURL lives inside the project JSON, so any reasonably sized image
      // blows past the API's body limit and autosave starts failing with 413.
      const url = await uploadImage(file);
      addImage(url);
    } catch (err) {
      console.error(err);
      alert('Upload gambar gagal. Coba lagi atau gunakan file yang lebih kecil.');
    }
    e.target.value = '';
  };

  const handleAddChipRow = () => {
    const texts = chipRowText.split(',').map((t) => t.trim()).filter(Boolean);
    if (texts.length === 0) return;
    addChipRow(texts);
    setChipRowText('');
  };


  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Objects
      </h3>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-700 py-2 text-sm text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-40"
        >
          <ImageIcon className="h-4 w-4" />
          Add Image
        </button>
        <button
          onClick={addChip}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-700 py-2 text-sm text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-40"
        >
          <Tag className="h-4 w-4" />
          Add Chip
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFile}
      />

      {/* chip row shortcut */}
      <div className="mt-2 space-y-1.5">
        <div className="flex gap-1.5">
          <input
            value={chipRowText}
            onChange={(e) => setChipRowText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              handleAddChipRow();
            }}
            placeholder="Pulsa, Voucher Game, Tagihan"
            className="min-w-0 flex-1 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-indigo-500 focus:outline-none"
          />
          <button
            onClick={handleAddChipRow}
            disabled={!chipRowText.trim()}
            title="Add Chip Row"
            className="flex w-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-neutral-700 text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-40"
          >
            <Tags className="h-4 w-4" />
          </button>
        </div>
        <p className="text-[11px] text-neutral-600">
          Chip Row: pisahkan dengan koma → jadi deretan chip rata tengah.
        </p>
      </div>

      {/* shapes */}
      <div className="mt-2 flex gap-1.5">
        {SHAPE_KINDS.map(({ kind, label }) => (
          <button
            key={kind}
            onClick={() => addShape(kind)}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-dashed border-neutral-700 py-2 text-xs text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-40"
          >
            <Shapes className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {selection && <ObjectInspector />}
    </section>
  );
}

/** Property editor for whichever generic object is selected. */
function ObjectInspector() {
  const selection = useEditorStore((s) => s.selection)!;
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const deleteLayer = useEditorStore((s) => s.deleteLayer);
  const duplicateLayer = useEditorStore((s) => s.duplicateLayer);
  const frames = useEditorStore((s) => s.frames);

  const field = `${selection.kind}s` as 'images' | 'chips' | 'chipRows' | 'shapes';
  let layer: Record<string, unknown> | null = null;
  for (const f of frames) {
    const found = ((f[field] ?? []) as { id: string }[]).find((l) => l.id === selection.id);
    if (found) {
      layer = found as unknown as Record<string, unknown>;
      break;
    }
  }
  if (!layer) return null;
  const l = layer as Record<string, unknown> & { id: string };
  const kind = selection.kind as 'image' | 'chip' | 'chipRow' | 'shape';
  const up = (patch: Record<string, unknown>) => updateLayer(kind, selection.id, patch);

  // for chips / chip rows the style lives in `layer.style`
  const st = (l.style ?? {}) as ChipStyle;
  const upStyle = (patch: Partial<ChipStyle>) =>
    up({ style: { ...st, ...patch } });

  return (
    <div className="mt-4 space-y-3 border-t border-neutral-800 pt-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
        {selection.kind} properties
      </p>

      {/* chip style presets */}
      {(selection.kind === 'chip' || selection.kind === 'chipRow') && (
        <div>
          <span className="mb-1 block text-[11px] uppercase text-neutral-500">Preset</span>
          <div className="grid grid-cols-4 gap-1">
            {PRESET_NAMES.map((name) => (
              <button
                key={name}
                onClick={() => upStyle(CHIP_PRESETS[name])}
                className="rounded-md bg-neutral-800 py-1.5 text-xs font-medium text-neutral-300 transition-colors hover:bg-indigo-600 hover:text-white"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {(selection.kind === 'chip' || selection.kind === 'chipRow') && (
        <>
          {selection.kind === 'chip' && (
            <input
              value={String(l.text ?? '')}
              onChange={(e) => up({ text: e.target.value })}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 focus:border-indigo-500 focus:outline-none"
            />
          )}
          {selection.kind === 'chipRow' && (
            <>
              <p className="text-xs text-neutral-500">
                {(l.chips as string[])?.length ?? 0} chip dalam deretan — style berlaku ke semua.
              </p>
              <NumberRow
                label="Gap"
                value={Number(l.gap ?? 24)}
                min={0}
                max={200}
                onChange={(v) => up({ gap: v })}
              />
            </>
          )}
          <NumberRow
            label="Font size"
            value={st.fontSize ?? 36}
            min={8}
            max={200}
            onChange={(v) => upStyle({ fontSize: v })}
          />
          <ColorRow
            label="Text color"
            value={st.color ?? '#ffffff'}
            onChange={(v) => upStyle({ color: v })}
          />
          <NumberRow
            label="Padding X"
            value={st.paddingX ?? 36}
            min={0}
            max={200}
            onChange={(v) => upStyle({ paddingX: v })}
          />
          <NumberRow
            label="Padding Y"
            value={st.paddingY ?? 18}
            min={0}
            max={200}
            onChange={(v) => upStyle({ paddingY: v })}
          />
        </>
      )}

      {selection.kind === 'image' && (
        <div>
          <span className="mb-1 block text-[11px] uppercase text-neutral-500">Fit mode</span>
          <div className="flex gap-1 rounded-lg bg-neutral-800/60 p-1">
            {FITS.map((f) => (
              <button
                key={f.value}
                onClick={() => up({ fit: f.value })}
                className={`h-7 flex-1 rounded-md text-xs font-medium transition-colors ${
                  l.fit === f.value
                    ? 'bg-indigo-600 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {selection.kind === 'shape' && (
        <>
          <div>
            <span className="mb-1 block text-[11px] uppercase text-neutral-500">Kind</span>
            <div className="flex gap-1 rounded-lg bg-neutral-800/60 p-1">
              {SHAPE_KINDS.map((k) => (
                <button
                  key={k.kind}
                  onClick={() => up({ kind: k.kind })}
                  className={`h-7 flex-1 rounded-md text-xs font-medium transition-colors ${
                    l.kind === k.kind
                      ? 'bg-indigo-600 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>
          <PaletteRow
            label="Color"
            value={String(l.color ?? '#ffffff')}
            onChange={(v) => up({ color: v })}
          />
          <NumberRow
            label="Alpha warna"
            value={Math.round(Number(l.colorAlpha ?? 1) * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => up({ colorAlpha: v / 100 })}
          />
          <label className="flex items-center justify-between text-sm text-neutral-300">
            Glow (blur)
            <input
              type="checkbox"
              checked={Boolean(l.glow)}
              onChange={(e) => up({ glow: e.target.checked })}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>
          {Boolean(l.glow) && (
            <NumberRow
              label="Blur"
              value={Number(l.blur ?? 120)}
              min={0}
              max={400}
              onChange={(v) => up({ blur: v })}
            />
          )}
        </>
      )}

      {/* ---- backdrop blur (chip + shape) ---- */}
      {(selection.kind === 'chip' || selection.kind === 'chipRow' || selection.kind === 'shape') && (
        <>
          <label className="flex items-center justify-between text-sm text-neutral-300">
            Backdrop blur
            <input
              type="checkbox"
              checked={
                selection.kind === 'shape'
                  ? Number(l.backdropBlur ?? 0) > 0
                  : (st.backdropBlur ?? 0) > 0
              }
              onChange={(e) => {
                const on = e.target.checked;
                if (selection.kind === 'shape') up({ backdropBlur: on ? 12 : 0 });
                else upStyle({ backdropBlur: on ? 12 : 0 });
              }}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>
          {(selection.kind === 'shape'
            ? Number(l.backdropBlur ?? 0) > 0
            : (st.backdropBlur ?? 0) > 0) && (
            <NumberRow
              label="Blur radius"
              value={
                selection.kind === 'shape' ? Number(l.backdropBlur) : (st.backdropBlur ?? 0)
              }
              min={1}
              max={40}
              unit="px"
              onChange={(v) =>
                selection.kind === 'shape' ? up({ backdropBlur: v }) : upStyle({ backdropBlur: v })
              }
            />
          )}
        </>
      )}

      {/* ---- background alpha / gradient (chip only) ---- */}
      {(selection.kind === 'chip' || selection.kind === 'chipRow') && (
        <>
          <PaletteRow
            label={st.gradient ? 'Gradient stop 1' : 'Background'}
            value={st.bg ?? '#111827'}
            onChange={(v) => upStyle({ bg: v })}
          />
          <NumberRow
            label="Alpha latar"
            value={Math.round((st.bgOpacity ?? 1) * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => upStyle({ bgOpacity: v / 100 })}
          />
          <label className="flex items-center justify-between text-sm text-neutral-300">
            Gradient
            <input
              type="checkbox"
              checked={Boolean(st.gradient)}
              onChange={(e) => upStyle({ gradient: e.target.checked })}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>
          {Boolean(st.gradient) && (
            <>
              <PaletteRow
                label="Gradient stop 2"
                value={st.bg2 ?? '#4f46e5'}
                onChange={(v) => upStyle({ bg2: v })}
              />
              <div>
                <span className="mb-1 block text-[11px] uppercase text-neutral-500">Arah</span>
                <div className="flex gap-1 rounded-lg bg-neutral-800/60 p-1">
                  {GRADIENT_DIRS.map((d) => (
                    <button
                      key={d.value}
                      onClick={() => upStyle({ gradientDir: d.value })}
                      className={`h-7 flex-1 rounded-md text-xs transition-colors ${
                        st.gradientDir === d.value
                          ? 'bg-indigo-600 text-white'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ---- border (chip + shape) ---- */}
      {(selection.kind === 'chip' || selection.kind === 'chipRow' || selection.kind === 'shape') && (
        <>
          <label className="flex items-center justify-between text-sm text-neutral-300">
            Border
            <input
              type="checkbox"
              checked={selection.kind === 'shape' ? Boolean(l.border) : Boolean(st.border)}
              onChange={(e) => {
                const on = e.target.checked;
                if (selection.kind === 'shape') up({ border: on });
                else upStyle({ border: on });
              }}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>
          {(selection.kind === 'shape' ? Boolean(l.border) : Boolean(st.border)) && (
            <>
              <NumberRow
                label="Ketebalan"
                value={selection.kind === 'shape' ? Number(l.borderWidth ?? 1.5) : (st.borderWidth ?? 1.5)}
                min={0.5}
                max={10}
                step={0.5}
                unit="px"
                onChange={(v) =>
                  selection.kind === 'shape' ? up({ borderWidth: v }) : upStyle({ borderWidth: v })
                }
              />
              <ColorRow
                label="Warna border"
                value={
                  selection.kind === 'shape'
                    ? String(l.borderColor ?? '#ffffff')
                    : (st.borderColor ?? '#ffffff')
                }
                onChange={(v) =>
                  selection.kind === 'shape' ? up({ borderColor: v }) : upStyle({ borderColor: v })
                }
              />
              <NumberRow
                label="Alpha border"
                value={Math.round(
                  (selection.kind === 'shape'
                    ? Number(l.borderColorAlpha ?? 1)
                    : (st.borderColorAlpha ?? 1)) * 100,
                )}
                min={0}
                max={100}
                unit="%"
                onChange={(v) =>
                  selection.kind === 'shape'
                    ? up({ borderColorAlpha: v / 100 })
                    : upStyle({ borderColorAlpha: v / 100 })
                }
              />
            </>
          )}
        </>
      )}

      {/* ---- shadow (chip + shape) ---- */}
      {(selection.kind === 'chip' || selection.kind === 'chipRow' || selection.kind === 'shape') && (
        <>
          <label className="flex items-center justify-between text-sm text-neutral-300">
            Shadow
            <input
              type="checkbox"
              checked={selection.kind === 'shape' ? Boolean(l.shadow) : Boolean(st.shadow)}
              onChange={(e) => {
                const on = e.target.checked;
                if (selection.kind === 'shape') up({ shadow: on });
                else upStyle({ shadow: on });
              }}
              className="h-4 w-4 accent-indigo-500"
            />
          </label>
          {(selection.kind === 'shape' ? Boolean(l.shadow) : Boolean(st.shadow)) && (
            <>
              <NumberRow
                label="Blur shadow"
                value={selection.kind === 'shape' ? Number(l.shadowBlur ?? 24) : (st.shadowBlur ?? 24)}
                min={0}
                max={100}
                onChange={(v) =>
                  selection.kind === 'shape' ? up({ shadowBlur: v }) : upStyle({ shadowBlur: v })
                }
              />
              <NumberRow
                label="Offset Y"
                value={selection.kind === 'shape' ? Number(l.shadowY ?? 8) : (st.shadowY ?? 8)}
                min={-40}
                max={60}
                onChange={(v) =>
                  selection.kind === 'shape' ? up({ shadowY: v }) : upStyle({ shadowY: v })
                }
              />
              <NumberRow
                label="Alpha shadow"
                value={Math.round(
                  (selection.kind === 'shape'
                    ? Number(l.shadowAlpha ?? 0.25)
                    : (st.shadowAlpha ?? 0.25)) * 100,
                )}
                min={0}
                max={100}
                unit="%"
                onChange={(v) =>
                  selection.kind === 'shape'
                    ? up({ shadowAlpha: v / 100 })
                    : upStyle({ shadowAlpha: v / 100 })
                }
              />
            </>
          )}
        </>
      )}

      {/* ---- opacity (all) ---- */}
      {selection.kind !== 'chipRow' && (
        <NumberRow
          label="Opacity"
          value={Math.round(Number(l.opacity ?? 1) * 100)}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => up({ opacity: v / 100 })}
        />
      )}

      {selection.kind !== 'chip' && (
        <NumberRow
          label="Rotation"
          value={Number(l.rotation ?? 0)}
          min={-180}
          max={180}
          unit="°"
          onChange={(v) => up({ rotation: v })}
        />
      )}

      <div className="flex gap-2">
        <button
          onClick={() => duplicateLayer(selection.kind, selection.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-700 py-2 text-sm font-medium text-neutral-300 transition-colors hover:bg-neutral-800"
        >
          <Copy className="h-4 w-4" />
          Duplicate
        </button>
        <button
          onClick={() => deleteLayer(selection.kind, selection.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </button>
      </div>
    </div>
  );
}

function NumberRow({
  label,
  value,
  min,
  max,
  unit,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  step?: number;
  onChange: (v: number) => void;
}) {
  // Local mirror so the slider tracks the pointer 1:1. Committing to the
  // store on every `input` event would re-render the panel mid-drag (the
  // thumb loses the pointer, feels broken) and flood the undo stack.
  const [local, setLocal] = useState<number | null>(null);
  const shown = local ?? Math.min(Math.max(value, min), max);
  const commit = (v: number) => {
    const c = Math.min(Math.max(v, min), max);
    setLocal(c);
    onChange(c);
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-neutral-400">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={shown}
            min={min}
            max={max}
            step={step ?? 1}
            onChange={(e) => commit(Number(e.target.value))}
            className="w-16 rounded border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 text-right text-xs tabular-nums text-neutral-200 focus:border-indigo-500 focus:outline-none"
          />
          {unit && <span className="text-neutral-500">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={shown}
        onChange={(e) => commit(Number(e.target.value))}
        onPointerUp={() => setLocal(null)} // re-sync with the store
        onBlur={() => setLocal(null)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setLocal(null);
        }}
        className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
      />
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-xs text-neutral-400">{label}</span>
      <input
        type="color"
        value={/^#([0-9a-f]{6})$/i.test(value) ? value : '#ffffff'}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full cursor-pointer rounded-md border border-neutral-800 bg-neutral-900"
      />
    </label>
  );
}

function PaletteRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] uppercase text-neutral-500">{label}</span>
        <input
          type="color"
          value={/^#([0-9a-f]{6})$/i.test(value) ? value : '#111827'}
          onChange={(e) => onChange(e.target.value)}
          className="h-6 w-10 cursor-pointer rounded border border-neutral-800 bg-neutral-900"
          title="Custom"
        />
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {COLOR_PALETTE.map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            className={`aspect-square rounded-md border transition-transform hover:scale-105 ${
              value === c ? 'border-white' : 'border-transparent'
            }`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}
