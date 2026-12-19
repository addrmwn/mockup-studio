import { AlignCenter, AlignLeft, AlignRight, Copy, Plus, Trash2, Type } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import {
  FONT_FAMILIES,
  FONT_WEIGHTS,
  TEXT_PRESETS,
  type TextAlign,
  type TextPreset,
} from '../../types';

const ALIGNS: { value: TextAlign; Icon: typeof AlignLeft }[] = [
  { value: 'left', Icon: AlignLeft },
  { value: 'center', Icon: AlignCenter },
  { value: 'right', Icon: AlignRight },
];

const PRESETS: TextPreset[] = ['eyebrow', 'heading', 'sub'];

export function TextPanel() {
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const addText = useEditorStore((s) => s.addText);
  const updateText = useEditorStore((s) => s.updateText);
  const deleteText = useEditorStore((s) => s.deleteText);
  const duplicateText = useEditorStore((s) => s.duplicateText);
  const selectedId = useEditorStore((s) => s.selectedTextId);
  const selectText = useEditorStore((s) => s.selectText);

  const frame = frames.find((f) => f.id === activeFrameId) ?? frames[0];
  const texts = frame?.texts ?? [];

  const selected = texts.find((t) => t.id === selectedId) ?? null;

  const handleAdd = () => {
    const before = new Set(frame.texts.map((t) => t.id));
    addText();
    // pick up the freshly added layer id from the store after the mutation
    const after = useEditorStore.getState().frames.find((f) => f.id === activeFrameId)?.texts ?? [];
    const added = after.find((t) => !before.has(t.id));
    if (added) selectText(added.id);
  };

  const handleCenter = (axis: 'x' | 'y') => {
    if (!selected) return;
    if (axis === 'x') updateText(selected.id, { left: 50 });
    else updateText(selected.id, { top: 50 });
  };

  const applyPreset = (preset: TextPreset) => {
    if (!selected) return;
    const p = TEXT_PRESETS[preset];
    updateText(selected.id, {
      preset,
      fontSize: p.fontSize,
      fontWeight: p.fontWeight,
      letterSpacing: p.letterSpacing,
    });
  };

  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Text
      </h3>

      {texts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-800 py-6 text-center">
          <Type className="mx-auto mb-2 h-5 w-5 text-neutral-600" />
          <p className="text-sm text-neutral-500">No text yet.</p>
        </div>
      ) : (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {texts.map((t, i) => {
            const active = t.id === selectedId;
            return (
              <button
                key={t.id}
                onClick={() => selectText(t.id)}
                className={`max-w-[140px] truncate rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-500 text-white'
                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                }`}
              >
                {t.text.trim() || `Text ${i + 1}`}
              </button>
            );
          })}
        </div>
      )}

      <button
        onClick={handleAdd}
        
        className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-700 py-2 text-sm text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-40"
      >
        <Plus className="h-4 w-4" />
        Add Text
      </button>

      {selected && (
        <div className="space-y-3">
          <textarea
            value={selected.text}
            onChange={(e) => updateText(selected.id, { text: e.target.value })}
            placeholder="Add a headline..."
            rows={2}
            className="w-full resize-none rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-indigo-500 focus:outline-none"
          />

          {/* style presets */}
          <div>
            <span className="mb-1 block text-[11px] uppercase text-neutral-500">Preset</span>
            <div className="flex gap-1 rounded-lg bg-neutral-800/60 p-1">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => applyPreset(p)}
                  className={`h-7 flex-1 rounded-md text-xs font-medium capitalize transition-colors ${
                    selected.preset === p
                      ? 'bg-indigo-600 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {TEXT_PRESETS[p].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] uppercase text-neutral-500">Font</span>
              <select
                value={selected.fontFamily}
                onChange={(e) => updateText(selected.id, { fontFamily: e.target.value })}
                className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-200 focus:border-indigo-500 focus:outline-none"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] uppercase text-neutral-500">Weight</span>
              <select
                value={selected.fontWeight}
                onChange={(e) => updateText(selected.id, { fontWeight: Number(e.target.value) })}
                className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-200 focus:border-indigo-500 focus:outline-none"
              >
                {FONT_WEIGHTS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <span className="mb-1 block text-[11px] uppercase text-neutral-500">Align</span>
            <div className="flex gap-1 rounded-lg bg-neutral-800/60 p-1">
              {ALIGNS.map(({ value, Icon }) => (
                <button
                  key={value}
                  onClick={() => updateText(selected.id, { align: value })}
                  aria-pressed={selected.align === value}
                  className={`flex h-7 flex-1 items-center justify-center rounded-md transition-colors ${
                    selected.align === value
                      ? 'bg-indigo-600 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Font size</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={8}
                  max={400}
                  value={selected.fontSize}
                  onChange={(e) => updateText(selected.id, { fontSize: Number(e.target.value) })}
                  className="w-16 rounded border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 text-right text-xs tabular-nums text-neutral-200 focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-neutral-500">px</span>
              </div>
            </div>
            <input
              type="range"
              min={16}
              max={200}
              step={1}
              value={Math.min(Math.max(selected.fontSize, 16), 200)}
              onChange={(e) => updateText(selected.id, { fontSize: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Letter spacing</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={-10}
                  max={40}
                  value={selected.letterSpacing ?? 0}
                  onChange={(e) => updateText(selected.id, { letterSpacing: Number(e.target.value) })}
                  className="w-16 rounded border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 text-right text-xs tabular-nums text-neutral-200 focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-neutral-500">px</span>
              </div>
            </div>
            <input
              type="range"
              min={-5}
              max={30}
              step={0.5}
              value={selected.letterSpacing ?? 0}
              onChange={(e) => updateText(selected.id, { letterSpacing: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Line height</span>
              <span className="tabular-nums text-neutral-300">
                {(selected.lineHeight ?? 1.2).toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.8}
              max={3}
              step={0.05}
              value={selected.lineHeight ?? 1.2}
              onChange={(e) => updateText(selected.id, { lineHeight: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Opacity</span>
              <span className="tabular-nums text-neutral-300">
                {Math.round((selected.opacity ?? 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((selected.opacity ?? 1) * 100)}
              onChange={(e) => updateText(selected.id, { opacity: Number(e.target.value) / 100 })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Rotation</span>
              <span className="tabular-nums text-neutral-300">{selected.rotation ?? 0}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              value={selected.rotation ?? 0}
              onChange={(e) => updateText(selected.id, { rotation: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Position (top)</span>
              <span className="tabular-nums text-neutral-300">{selected.top}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={selected.top}
              onChange={(e) => updateText(selected.id, { top: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-neutral-400">Position (left)</span>
              <span className="tabular-nums text-neutral-300">{selected.left}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={selected.left}
              onChange={(e) => updateText(selected.id, { left: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500"
            />
          </div>

          <div>
            <span className="mb-1 block text-[11px] uppercase text-neutral-500">Center</span>
            <div className="flex gap-1 rounded-lg bg-neutral-800/60 p-1">
              <button
                onClick={() => handleCenter('x')}
                className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-neutral-400 transition-colors hover:text-neutral-200"
              >
                <AlignCenter className="h-4 w-4" />
                Horizontal
              </button>
              <button
                onClick={() => handleCenter('y')}
                className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-neutral-400 transition-colors hover:text-neutral-200"
              >
                <AlignCenter className="h-4 w-4 rotate-90" />
                Vertical
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2">
            <span className="text-xs text-neutral-400">Color</span>
            <input
              type="color"
              value={selected.color}
              onChange={(e) => updateText(selected.id, { color: e.target.value })}
              className="h-8 w-full cursor-pointer rounded-md border border-neutral-800 bg-neutral-900"
            />
          </label>

          <div className="flex gap-2">
            <button
              onClick={() => duplicateText(selected.id)}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-neutral-700 py-2 text-sm font-medium text-neutral-300 transition-colors hover:bg-neutral-800"
            >
              <Copy className="h-4 w-4" />
              Duplicate
            </button>
            <button
              onClick={() => {
                deleteText(selected.id);
                selectText(null);
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
