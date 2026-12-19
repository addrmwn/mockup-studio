import { useEditorStore } from '../../store/useEditorStore';

const SOLIDS = [
  '#4f46e5',
  '#4338ca',
  '#7c3aed',
  '#db2777',
  '#dc2626',
  '#ea580c',
  '#16a34a',
  '#0891b2',
  '#0f172a',
  '#111827',
  '#f8fafc',
  '#e2e8f0',
];

const GRADIENTS = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #6366f1, #a855f7)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
  'linear-gradient(135deg, #30cfd0, #330867)',
  'linear-gradient(135deg, #0f172a, #334155)',
];

export function BackgroundPanel() {
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const setBackground = useEditorStore((s) => s.setBackground);

  const frame = frames.find((f) => f.id === activeFrameId) ?? frames[0];
  const current = frame.background.value;

  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Background
      </h3>

      <p className="mb-1.5 text-[11px] uppercase text-neutral-500">Solid</p>
      <div className="mb-3 grid grid-cols-6 gap-1.5">
        {SOLIDS.map((c) => (
          <button
            key={c}
            onClick={() => setBackground({ type: 'solid', value: c })}
            className={`aspect-square rounded-md border transition-transform hover:scale-105 ${
              current === c ? 'border-white' : 'border-transparent'
            }`}
            style={{ background: c }}
          />
        ))}
      </div>

      <p className="mb-1.5 text-[11px] uppercase text-neutral-500">Gradient</p>
      <div className="mb-3 grid grid-cols-4 gap-1.5">
        {GRADIENTS.map((g) => (
          <button
            key={g}
            onClick={() => setBackground({ type: 'gradient', value: g })}
            className={`aspect-square rounded-md border transition-transform hover:scale-105 ${
              current === g ? 'border-white' : 'border-transparent'
            }`}
            style={{ background: g }}
          />
        ))}
      </div>

      <label className="flex items-center gap-2">
        <span className="text-[11px] uppercase text-neutral-500">Custom</span>
        <input
          type="color"
          value={/^#/.test(current) ? current : '#4f46e5'}
          onChange={(e) => setBackground({ type: 'solid', value: e.target.value })}
          className="h-8 w-full cursor-pointer rounded-md border border-neutral-800 bg-neutral-900"
        />
      </label>
    </section>
  );
}
