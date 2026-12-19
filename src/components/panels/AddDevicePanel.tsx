import { Plus, Smartphone, Tablet as TabletIcon, Monitor } from 'lucide-react';
import type { DeviceType } from '../../types';
import { DEVICE_SPECS } from '../../data/devices';
import { useEditorStore } from '../../store/useEditorStore';

const ICONS: Record<DeviceType, typeof Smartphone> = {
  iphone: Smartphone,
  android: Smartphone,
  tablet: TabletIcon,
  desktop: Monitor,
};

const GRID: DeviceType[] = ['iphone', 'android', 'tablet', 'desktop'];

export function AddDevicePanel() {
  const addDevice = useEditorStore((s) => s.addDevice);
  const addFrame = useEditorStore((s) => s.addFrame);

  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Add Device
      </h3>

      <div className="grid grid-cols-2 gap-2">
        {GRID.map((type) => {
          const spec = DEVICE_SPECS[type];
          const Icon = ICONS[type];
          return (
            <button
              key={type}
              onClick={() => addDevice(type)}
              className="flex flex-col items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-3 text-center transition-colors hover:border-neutral-700 hover:bg-neutral-800"
            >
              <Icon className="h-4 w-4 text-neutral-400" />
              <span className="text-sm font-medium text-neutral-200">
                {spec.label}
              </span>
              <span className="text-[11px] text-neutral-500">
                {spec.sublabel}
              </span>
            </button>
          );
        })}
      </div>

      <button
        onClick={addFrame}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-700 py-2.5 text-sm text-neutral-400 transition-colors enabled:hover:border-neutral-600 enabled:hover:text-neutral-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-4 w-4" />
        Add Empty Frame
      </button>
    </section>
  );
}
