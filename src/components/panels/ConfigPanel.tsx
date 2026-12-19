import { Copy, Monitor } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { DEVICE_SPECS } from '../../data/devices';
import { Transform3DControls } from '../Transform3DControls';

export function ConfigPanel() {
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const selectedDeviceId = useEditorStore((s) => s.selectedDeviceId);
  const selectDevice = useEditorStore((s) => s.selectDevice);
  const deleteDevice = useEditorStore((s) => s.deleteDevice);
  const duplicateDevice = useEditorStore((s) => s.duplicateDevice);
  const toggleDeviceFrame = useEditorStore((s) => s.toggleDeviceFrame);
  const toggleDeviceStatusBar = useEditorStore((s) => s.toggleDeviceStatusBar);

  const frame = frames.find((f) => f.id === activeFrameId) ?? frames[0];
  const devices = frame?.devices ?? [];
  const selected = devices.find((d) => d.id === selectedDeviceId) ?? null;

  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Configuration
      </h3>

      {devices.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-800 py-6 text-center">
          <Monitor className="mx-auto mb-2 h-5 w-5 text-neutral-600" />
          <p className="text-sm text-neutral-500">No devices yet.</p>
          <p className="text-xs text-neutral-600">
            Add one above to start editing.
          </p>
        </div>
      ) : (
        <>
          {/* device chips */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {devices.map((d, i) => {
              const spec = DEVICE_SPECS[d.type];
              const active = d.id === selectedDeviceId;
              return (
                <button
                  key={d.id}
                  onClick={() => selectDevice(d.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-indigo-500 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {spec.label} {devices.filter((x) => x.type === d.type).length > 1 ? i + 1 : ''}
                </button>
              );
            })}
          </div>

          {selected ? (
            <div className="space-y-4">
              <label className="flex items-center justify-between">
                <span className="text-sm text-neutral-300">Show Device</span>
                <button
                  onClick={() =>
                    toggleDeviceFrame(selected.id, !selected.showFrame)
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    selected.showFrame ? 'bg-indigo-500' : 'bg-neutral-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                      selected.showFrame ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>

              {(selected.type === 'iphone' || selected.type === 'android') && (
                <label className="flex items-center justify-between">
                  <span className="text-sm text-neutral-300">Status Bar</span>
                  <button
                    onClick={() =>
                      toggleDeviceStatusBar(selected.id, !selected.showStatusBar)
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      selected.showStatusBar ? 'bg-indigo-500' : 'bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                        selected.showStatusBar ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </label>
              )}

              <Transform3DControls device={selected} />

              <button
                onClick={() => duplicateDevice(selected.id)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-700 py-2 text-sm font-medium text-neutral-300 transition-colors hover:bg-neutral-800"
              >
                <Copy className="h-4 w-4" />
                Duplicate Device
              </button>

              <button
                onClick={() => deleteDevice(selected.id)}
                className="w-full rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20"
              >
                Delete Device
              </button>
            </div>
          ) : (
            <p className="text-center text-sm text-neutral-500">
              Select a device to edit it.
            </p>
          )}
        </>
      )}
    </section>
  );
}
