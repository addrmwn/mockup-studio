import { useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Lock,
  Monitor,
  Shapes,
  Tag,
  Tags,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { frameObjects } from '../layout/Canvas';
import type { ChipRowLayer, LayerType } from '../../types';

const ICONS: Record<string, typeof ImageIcon> = {
  image: ImageIcon,
  shape: Shapes,
  chip: Tag,
  chipRow: Tags,
  text: Type,
  device: Monitor,
};

const LABELS: Record<string, string> = {
  image: 'Image',
  shape: 'Shape',
  chip: 'Chip',
  chipRow: 'Chip Row',
  text: 'Text',
  device: 'Device',
};

interface Entry {
  kind: LayerType;
  id: string;
  label: string;
  locked: boolean;
  hidden: boolean;
}

/**
 * List of every object on the active frame. Paint order is bottom → top;
 * the panel shows top of the stack first (like design tools). Drag rows to
 * reorder z-index, toggle lock/visibility, or delete.
 */
export function LayerPanel() {
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const selectedDeviceId = useEditorStore((s) => s.selectedDeviceId);
  const selectedTextId = useEditorStore((s) => s.selectedTextId);
  const selection = useEditorStore((s) => s.selection);
  const selectDevice = useEditorStore((s) => s.selectDevice);
  const selectText = useEditorStore((s) => s.selectText);
  const selectObject = useEditorStore((s) => s.selectObject);
  const reorderLayer = useEditorStore((s) => s.reorderLayer);
  const moveLayerToIndex = useEditorStore((s) => s.moveLayerToIndex);
  const toggleLayerLock = useEditorStore((s) => s.toggleLayerLock);
  const toggleLayerVisibility = useEditorStore((s) => s.toggleLayerVisibility);
  const deleteLayer = useEditorStore((s) => s.deleteLayer);
  const deleteDevice = useEditorStore((s) => s.deleteDevice);
  const toggleDeviceFrame = useEditorStore((s) => s.toggleDeviceFrame);
  const duplicateDevice = useEditorStore((s) => s.duplicateDevice);

  const frame = frames.find((f) => f.id === activeFrameId) ?? frames[0];
  const dragId = useRef<string | null>(null);

  // build entries in paint order, then reverse so the top of the stack is first
  const entries: Entry[] = [
    ...frameObjects(frame).map(({ kind, layer }) => ({
      kind,
      id: layer.id,
      label:
        kind === 'text'
          ? String((layer as { text?: string }).text ?? '').trim() || 'Text'
          : kind === 'chip' || kind === 'chipRow'
            ? String((layer as { text?: string }).text ?? '') ||
              (kind === 'chipRow' && Array.isArray((layer as unknown as ChipRowLayer).chips)
                ? (layer as unknown as ChipRowLayer).chips.join(', ')
                : '') ||
              'Chip'
            : LABELS[kind],
      locked: Boolean((layer as { locked?: boolean }).locked),
      hidden: Boolean((layer as { hidden?: boolean }).hidden),
    })),
    ...frame.devices.map((d) => ({
      kind: 'device' as const,
      id: d.id,
      label: d.type,
      locked: Boolean(d.locked),
      hidden: false,
    })),
  ].reverse();

  const isSelected = (e: Entry) =>
    (e.kind === 'device' && e.id === selectedDeviceId) ||
    (e.kind === 'text' && e.id === selectedTextId) ||
    (selection != null && selection.kind === e.kind && selection.id === e.id);

  const handleSelect = (e: Entry) => {
    if (e.kind === 'device') selectDevice(e.id);
    else if (e.kind === 'text') selectText(e.id);
    else selectObject({ kind: e.kind, id: e.id });
  };

  const handleReorder = (targetEntry: Entry) => {
    const dragged = dragId.current;
    dragId.current = null;
    if (!dragged || dragged === targetEntry.id) return;
    // devices always sit on top; skip reordering them via drag
    if (dragged === selectedDeviceId) return;
    // find dragged + target in paint order (bottom → top index)
    const order = [...entries].reverse();
    const from = order.findIndex((e) => e.id === dragged);
    const to = order.findIndex((e) => e.id === targetEntry.id);
    if (from < 0 || to < 0) return;
    const kind: LayerType =
      dragged === selectedTextId
        ? 'text'
        : (order[from]?.kind === 'device' ? 'text' : (order[from]?.kind ?? 'image'));
    moveLayerToIndex(kind, dragged, to > from ? to + 1 : to);
  };

  if (entries.length === 0) {
    return (
      <section>
        <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
          <Layers className="h-3.5 w-3.5" />
          Layers
        </h3>
        <div className="rounded-lg border border-dashed border-neutral-800 py-4 text-center">
          <p className="text-xs text-neutral-600">Belum ada objek di frame ini.</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        <Layers className="h-3.5 w-3.5" />
        Layers
      </h3>

      <div className="space-y-1">
        {entries.map((e, visualIndex) => {
          const Icon = ICONS[e.kind];
          const selected = isSelected(e);
          return (
            <div
              key={e.id}
              draggable={true}
              onDragStart={() => {
                dragId.current = e.id;
              }}
              onDragOver={(ev) => ev.preventDefault()}
              onDrop={() => handleReorder(e)}
              onClick={() => handleSelect(e)}
              className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                selected
                  ? 'bg-indigo-600/20 text-neutral-100 ring-1 ring-indigo-500'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              } ${e.hidden ? 'opacity-50' : ''}`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
              <span className="min-w-0 flex-1 truncate">{e.label}</span>

              <div className="flex shrink-0 items-center gap-0.5">
                {/* z-order nudge buttons (not for devices — devices always top) */}
                {e.kind !== 'device' && (
                  <>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation();
                        reorderLayer(e.kind, e.id, 1);
                      }}
                      title="Bawa ke depan"
                      className="rounded p-0.5 text-neutral-500 hover:bg-neutral-700 hover:text-neutral-200"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation();
                        reorderLayer(e.kind, e.id, -1);
                      }}
                      title="Bawa ke belakang"
                      className="rounded p-0.5 text-neutral-500 hover:bg-neutral-700 hover:text-neutral-200"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </>
                )}
                {e.kind !== 'device' && (
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      toggleLayerVisibility(e.kind, e.id);
                    }}
                    title={e.hidden ? 'Tampilkan' : 'Sembunyikan'}
                    className="rounded p-0.5 text-neutral-500 hover:bg-neutral-700 hover:text-neutral-200"
                  >
                    {e.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                )}
                {e.kind === 'device' && (
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      toggleDeviceFrame(e.id, !frame.devices.find((d) => d.id === e.id)?.showFrame);
                    }}
                    title="Toggle device frame"
                    className="rounded p-0.5 text-neutral-500 hover:bg-neutral-700 hover:text-neutral-200"
                  >
                    <Monitor className="h-3 w-3" />
                  </button>
                )}
                <button
                  onClick={(ev) => {
                    ev.stopPropagation();
                    if (e.kind === 'device') {
                      // devices lock via their transform (drag freeze) — reuse the
                      // generic locked flag on the device instance
                      const d = frame.devices.find((d) => d.id === e.id);
                      if (d) {
                        useEditorStore.setState((st) => ({
                          frames: st.frames.map((f) => ({
                            ...f,
                            devices: f.devices.map((dev) =>
                              dev.id === e.id ? { ...dev, locked: !dev.locked } : dev,
                            ),
                          })),
                        }));
                      }
                    } else {
                      toggleLayerLock(e.kind, e.id);
                    }
                  }}
                  title={e.locked ? 'Unlock' : 'Lock'}
                  className={`rounded p-0.5 hover:bg-neutral-700 ${
                    e.locked ? 'text-amber-400' : 'text-neutral-500 hover:text-neutral-200'
                  }`}
                >
                  {e.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                </button>
                {(
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (e.kind === 'device') duplicateDevice(e.id);
                      else if (e.kind === 'text') useEditorStore.getState().duplicateText(e.id);
                      else useEditorStore.getState().duplicateLayer(e.kind, e.id);
                    }}
                    title="Duplicate"
                    className="rounded p-0.5 text-neutral-500 hover:bg-neutral-700 hover:text-neutral-200"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                )}
                {(
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (e.kind === 'device') deleteDevice(e.id);
                      else deleteLayer(e.kind, e.id);
                    }}
                    title="Hapus"
                    className="rounded p-0.5 text-neutral-500 hover:bg-red-500/20 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              {/* drag affordance */}
              <span className="text-[10px] tabular-nums text-neutral-600">
                {visualIndex + 1}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
