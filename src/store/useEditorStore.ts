import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Background,
  CanvasConfig,
  ChipLayer,
  ChipRowLayer,
  ChipStyle,
  DeviceInstance,
  DeviceType,
  Frame,
  ImageLayer,
  LayerType,
  ShapeLayer,
  TextLayer,
  TitleConfig,
  Transform3D,
} from '../types';
import { DEFAULT_CHIP_STYLE, DEFAULT_TRANSFORM } from '../types';
import { AUTO_PRESET } from '../data/canvasPresets';

let idCounter = 0;
// Monotonic counter guarantees no collision within a session; the random suffix
// avoids clashes across reloads/persisted docs.
const uid = () =>
  `${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function makeDevice(type: DeviceType): DeviceInstance {
  return {
    id: uid(),
    type,
    screenshot: null,
    transform: { ...DEFAULT_TRANSFORM },
    showFrame: true,
    showStatusBar: false,
  };
}

function makeTextLayer(text = ''): TextLayer {
  return {
    id: uid(),
    text,
    color: '#ffffff',
    fontSize: 44,
    top: 8,
    left: 50,
    fontFamily: 'Inter',
    fontWeight: 700,
    align: 'center',
  };
}

function makeFrame(): Frame {
  return {
    id: uid(),
    background: { type: 'solid', value: '#4f46e5' },
    texts: [],
    devices: [],
    images: [],
    chips: [],
    chipRows: [],
    shapes: [],
  };
}

/** The currently-selected canvas object (everything except devices). */
export interface Selection {
  kind: LayerType;
  id: string;
}

function makeImageLayer(src: string): ImageLayer {
  return {
    id: uid(),
    src,
    left: 50,
    top: 30,
    width: 30,
    height: 30,
    rotation: 0,
    opacity: 1,
    fit: 'contain',
  };
}

function makeChipLayer(text = 'Chip'): ChipLayer {
  return {
    id: uid(),
    text,
    style: { ...DEFAULT_CHIP_STYLE },
    left: 50,
    top: 20,
    scale: 1,
    rotation: 0,
    opacity: 1,
  };
}

function makeChipRow(texts: string[]): ChipRowLayer {
  return {
    id: uid(),
    chips: texts.map((t) => t.trim()),
    style: { ...DEFAULT_CHIP_STYLE },
    gap: 24,
    left: 50,
    top: 20,
    scale: 1,
    rotation: 0,
    opacity: 1,
  };
}

function makeShapeLayer(kind: ShapeLayer['kind']): ShapeLayer {
  return {
    id: uid(),
    kind,
    color: '#ffffff',
    colorAlpha: 0.35,
    glow: false,
    blur: 120,
    backdropBlur: 0,
    border: false,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    borderColorAlpha: 0.25,
    shadow: false,
    shadowBlur: 24,
    shadowY: 8,
    shadowAlpha: 0.25,
    left: 50,
    top: 50,
    width: 40,
    height: 40,
    rotation: 0,
    opacity: 0.35,
  };
}

/**
 * Migrate a legacy flat chip/chip-row object into the nested `style` model,
 * backfilling any missing ChipStyle fields with defaults.
 */
function normalizeChipStyle(l: Record<string, unknown>): ChipStyle {
  return {
    ...DEFAULT_CHIP_STYLE,
    ...(l as Partial<ChipStyle>),
    // legacy flat fields folded in
    ...(('color' in l ? { color: l.color } : {}) as Partial<ChipStyle>),
    ...(('bg' in l ? { bg: l.bg } : {}) as Partial<ChipStyle>),
    ...(('bgOpacity' in l ? { bgOpacity: l.bgOpacity } : {}) as Partial<ChipStyle>),
    ...(('fontSize' in l ? { fontSize: l.fontSize } : {}) as Partial<ChipStyle>),
    ...(('paddingX' in l ? { paddingX: l.paddingX } : {}) as Partial<ChipStyle>),
    ...(('paddingY' in l ? { paddingY: l.paddingY } : {}) as Partial<ChipStyle>),
    ...(('border' in l ? { border: l.border } : {}) as Partial<ChipStyle>),
    ...(('borderColor' in l ? { borderColor: l.borderColor } : {}) as Partial<ChipStyle>),
  };
}

/**
 * Bring a frame from any historical shape up to the current model: migrate the
 * legacy single `title` into a `texts[]` layer, and backfill any missing text
 * layer fields with defaults so old documents keep working.
 */
function normalizeFrame(f: Frame & { title?: TitleConfig }): Frame {
  const devices = Array.isArray(f.devices) ? f.devices : [];
  let texts: TextLayer[];
  if (Array.isArray(f.texts)) {
    texts = f.texts.map((t) => ({ ...makeTextLayer(), ...t }));
  } else if (f.title && typeof f.title === 'object') {
    // legacy: promote the single title (only if it had text worth keeping)
    const base = makeTextLayer(f.title.text ?? '');
    texts = [
      {
        ...base,
        color: f.title.color ?? base.color,
        fontSize: f.title.fontSize ?? base.fontSize,
        top: f.title.top ?? base.top,
      },
    ];
  } else {
    texts = [];
  }
  const background = f.background ?? { type: 'solid', value: '#4f46e5' };
  const legacyShapes = Array.isArray(f.shapes) ? f.shapes : [];
  const shapes = legacyShapes.map((l) => ({
    ...l,
    glow: l.glow ?? false,
    blur: l.blur ?? 120,
    backdropBlur: l.backdropBlur ?? 0,
    border: l.border ?? false,
    borderWidth: l.borderWidth ?? 1.5,
    borderColor: l.borderColor ?? '#ffffff',
    borderColorAlpha: l.borderColorAlpha ?? 0.25,
    shadow: l.shadow ?? false,
    shadowBlur: l.shadowBlur ?? 24,
    shadowY: l.shadowY ?? 8,
    shadowAlpha: l.shadowAlpha ?? 0.25,
    colorAlpha: l.colorAlpha ?? (l.glow ? 0.35 : 1),
  }));
  const legacyChips = Array.isArray(f.chips) ? f.chips : [];
  const chips = legacyChips.map((l) => {
    const flat = l as unknown as Record<string, unknown>;
    const style = l.style
      ? { ...DEFAULT_CHIP_STYLE, ...l.style }
      : normalizeChipStyle(flat);
    return { ...l, style } as ChipLayer;
  });
  const legacyRows = Array.isArray(f.chipRows) ? f.chipRows : [];
  const chipRows = legacyRows.map((l) => {
    // legacy rows held full chip objects; new rows hold plain strings
    const texts = (l.chips ?? []).map((c) =>
      typeof c === 'string' ? c : String((c as { text?: string }).text ?? ''),
    );
    const flat = l as unknown as Record<string, unknown>;
    const style = l.style
      ? { ...DEFAULT_CHIP_STYLE, ...l.style }
      : normalizeChipStyle(flat);
    return { ...l, chips: texts, style } as ChipRowLayer;
  });
  return {
    id: f.id,
    background,
    texts,
    devices,
    images: Array.isArray(f.images) ? f.images : [],
    chips,
    chipRows,
    shapes,
  };
}

type ViewMode = 'grid' | 'single';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const MAX_HISTORY = 50;
const COALESCE_WINDOW_MS = 600;

/** The persistable editor document — what gets stored per project. */
export interface EditorDocument {
  frames: Frame[];
  canvas: CanvasConfig;
  activeFrameId: string;
}

interface EditorState {
  frames: Frame[];
  activeFrameId: string;
  canvas: CanvasConfig;
  selectedDeviceId: string | null;
  selectedTextId: string | null;
  /** generic selection for image/chip/chipRow/shape layers */
  selection: Selection | null;
  viewMode: ViewMode;
  showGuides: boolean;
  showSafeArea: boolean;
  /** magnet snapping while dragging (toggleable) */
  snapEnabled: boolean;
  toggleSnap: () => void;
  /** live snap guide lines while dragging (canvas % coords) */
  snapLines: { v: number[]; h: number[] };
  toggleSafeArea: () => void;
  setSnapLines: (lines: { v: number[]; h: number[] }) => void;
  selectObject: (sel: Selection | null) => void;

  // project binding
  projectId: number | null;
  projectName: string;
  saveStatus: SaveStatus;
  setSaveStatus: (status: SaveStatus) => void;

  // history
  past: EditorDocument[];
  future: EditorDocument[];
  canUndo: () => boolean;
  canRedo: () => boolean;
  undo: () => void;
  redo: () => void;

  // project document actions
  getDocument: () => EditorDocument;
  loadDocument: (doc: EditorDocument, meta: { id: number; name: string }) => void;
  newDocument: () => void;

  // frame actions
  addFrame: () => void;
  deleteFrame: (id: string) => void;
  duplicateFrame: (id: string) => void;
  setActiveFrame: (id: string) => void;

  // view actions
  setViewMode: (mode: ViewMode) => void;
  toggleGuides: () => void;
  /** true while an export is running — canvas hides selection/active chrome */
  isExporting: boolean;
  setExporting: (v: boolean) => void;

  // device actions
  addDevice: (type: DeviceType) => void;
  deleteDevice: (id: string) => void;
  duplicateDevice: (id: string) => void;
  moveDeviceToFrame: (deviceId: string, targetFrameId: string) => void;
  moveTextToFrame: (textId: string, targetFrameId: string) => void;
  moveLayerToFrame: (
    kind: 'image' | 'chip' | 'chipRow' | 'shape',
    id: string,
    targetFrameId: string,
  ) => void;
  selectDevice: (id: string | null) => void;
  selectText: (id: string | null) => void;
  updateDeviceTransform: (id: string, patch: Partial<Transform3D>) => void;
  setDeviceScreenshot: (id: string, dataUrl: string | null) => void;
  toggleDeviceFrame: (id: string, show: boolean) => void;
  toggleDeviceStatusBar: (id: string, show: boolean) => void;

  // object layer actions (image / chip / chipRow / shape)
  addImage: (src: string) => void;
  addChip: () => void;
  addChipRow: (texts: string[]) => void;
  addShape: (kind: ShapeLayer['kind']) => void;
  updateLayer: (kind: 'image' | 'chip' | 'chipRow' | 'shape', id: string, patch: Record<string, unknown>) => void;
  deleteLayer: (kind: LayerType, id: string) => void;
  duplicateLayer: (kind: LayerType, id: string) => void;
  /** move a layer within its array; delta +1 = forward, -1 = backward */
  reorderLayer: (kind: LayerType, id: string, delta: number) => void;
  /** move a layer to a specific index in its array (drag in layer panel) */
  moveLayerToIndex: (kind: LayerType, id: string, index: number) => void;
  toggleLayerLock: (kind: LayerType, id: string) => void;
  toggleLayerVisibility: (kind: LayerType, id: string) => void;

  // frame content
  setBackground: (bg: Background) => void;
  addText: () => void;
  updateText: (id: string, patch: Partial<TextLayer>) => void;
  deleteText: (id: string) => void;
  duplicateText: (id: string) => void;

  // canvas
  setCanvas: (patch: Partial<CanvasConfig>) => void;

  // helpers
  activeFrame: () => Frame;
  selectedDevice: () => DeviceInstance | null;
  selectedObject: () => unknown;
}

const firstFrame = makeFrame();

let lastCoalesceKey: string | undefined;
let lastCoalesceTime = 0;

export const useEditorStore = create<EditorState>()(
  persist(
    (set, get) => {
      const commitHistory = (coalesceKey?: string) => {
        const now = Date.now();
        if (
          coalesceKey &&
          coalesceKey === lastCoalesceKey &&
          now - lastCoalesceTime < COALESCE_WINDOW_MS
        ) {
          lastCoalesceTime = now;
          return;
        }
        lastCoalesceKey = coalesceKey;
        lastCoalesceTime = now;

        const s = get();
        const snapshot = s.getDocument();
        const newPast = [...s.past, snapshot];
        if (newPast.length > MAX_HISTORY) newPast.shift();
        set({ past: newPast, future: [] });
      };

      return {
  frames: [firstFrame],
  activeFrameId: firstFrame.id,
  canvas: { presetName: 'App Store', width: 1290, height: 2796 },
  selectedDeviceId: null,
  selectedTextId: null,
  selection: null,
  viewMode: 'grid',
  showGuides: true,
  showSafeArea: false,
  snapEnabled: true,

  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),
  snapLines: { v: [], h: [] },

  toggleSafeArea: () => set((s) => ({ showSafeArea: !s.showSafeArea })),
  setSnapLines: (snapLines) => set({ snapLines }),
  selectObject: (sel) =>
    set((s) => {
      if (sel === null) return { selection: null };
      // selecting an object also activates its owning frame
      const key = `${sel.kind}s` as keyof Frame;
      const owner = s.frames.find((f) =>
        (Array.isArray(f[key]) ? (f[key] as { id: string }[]) : []).some((l) => l.id === sel.id),
      );
      return { selection: sel, activeFrameId: owner ? owner.id : s.activeFrameId };
    }),

  projectId: null,
  projectName: 'Untitled',
  saveStatus: 'idle',
  setSaveStatus: (status) => set({ saveStatus: status }),

  past: [],
  future: [],

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,

  undo: () => {
    const s = get();
    if (s.past.length === 0) return;
    const snapshot = s.past[s.past.length - 1];
    const newPast = s.past.slice(0, -1);
    const currentDoc = s.getDocument();
    set({
      ...snapshot,
      past: newPast,
      future: [currentDoc, ...s.future],
      selectedDeviceId: null,
      selectedTextId: null,
      selection: null,
    });
  },

  redo: () => {
    const s = get();
    if (s.future.length === 0) return;
    const snapshot = s.future[0];
    const newFuture = s.future.slice(1);
    const currentDoc = s.getDocument();
    set({
      ...snapshot,
      past: [...s.past, currentDoc],
      future: newFuture,
      selectedDeviceId: null,
      selectedTextId: null,
      selection: null,
    });
  },

  getDocument: () => {
    const s = get();
    return { frames: s.frames, canvas: s.canvas, activeFrameId: s.activeFrameId };
  },

  loadDocument: (doc, meta) => {
    const loaded = (doc.frames ?? []).filter((f) => f != null).map((f) => normalizeFrame(f));
    const frames = loaded.length > 0 ? loaded : [makeFrame()];
    const activeFrameId = frames.some((f) => f.id === doc.activeFrameId)
      ? doc.activeFrameId
      : frames[0].id;
    set({
      frames,
      canvas: doc.canvas ?? { presetName: 'App Store', width: 1290, height: 2796 },
      activeFrameId,
      projectId: meta.id,
      projectName: meta.name,
      selectedDeviceId: null,
      selectedTextId: null,
      selection: null,
      saveStatus: 'saved',
      past: [],
      future: [],
    });
  },

  newDocument: () => {
    const f = makeFrame();
    set({
      frames: [f],
      activeFrameId: f.id,
      canvas: { presetName: 'App Store', width: 1290, height: 2796 },
      projectId: null,
      projectName: 'Untitled',
      selectedDeviceId: null,
      selectedTextId: null,
      selection: null,
      saveStatus: 'idle',
      past: [],
      future: [],
    });
  },

  addFrame: () =>
    set((s) => {
      commitHistory();
      const active = s.frames.find((f) => f.id === s.activeFrameId);
      const f = makeFrame();
      // inherit the current frame's background so the canvas reads as continuous
      if (active) {
        f.background = { ...active.background };
      }
      return { frames: [...s.frames, f], activeFrameId: f.id };
    }),

  deleteFrame: (id) =>
    set((s) => {
      if (s.frames.length === 1) return s; // keep at least one
      commitHistory();
      const frames = s.frames.filter((f) => f.id !== id);
      const activeFrameId =
        s.activeFrameId === id ? frames[0].id : s.activeFrameId;
      return { frames, activeFrameId };
    }),

  duplicateFrame: (id) =>
    set((s) => {
      const index = s.frames.findIndex((f) => f.id === id);
      if (index < 0) return s;
      commitHistory();
      const source = s.frames[index];
      const copy: Frame = {
        id: uid(),
        background: { ...source.background },
        texts: source.texts.map((t) => ({ ...t, id: uid() })),
        devices: source.devices.map((d) => ({
          ...d,
          id: uid(),
          transform: { ...d.transform },
        })),
        images: (source.images ?? []).map((l) => ({ ...l, id: uid() })),
        chips: (source.chips ?? []).map((l) => ({ ...l, id: uid() })),
        chipRows: (source.chipRows ?? []).map((l) => ({
          ...l,
          id: uid(),
          chips: [...l.chips],
        })),
        shapes: (source.shapes ?? []).map((l) => ({ ...l, id: uid() })),
      };
      const frames = [
        ...s.frames.slice(0, index + 1),
        copy,
        ...s.frames.slice(index + 1),
      ];
      return { frames, activeFrameId: copy.id, selectedDeviceId: null };
    }),

  setActiveFrame: (id) =>
    set({ activeFrameId: id, selectedDeviceId: null, selectedTextId: null, selection: null }),

  setViewMode: (mode) => set({ viewMode: mode }),

  toggleGuides: () => set((s) => ({ showGuides: !s.showGuides })),

  isExporting: false,
  setExporting: (v) => set({ isExporting: v }),

  selectText: (id) =>
    set((s) => {
      if (id === null) return { selectedTextId: null };
      // selecting a text also activates its owning frame so panel edits (which
      // are active-frame-scoped) target the right layer
      const owner = s.frames.find((f) => f.texts.some((t) => t.id === id));
      return {
        selectedTextId: id,
        selection: null,
        activeFrameId: owner ? owner.id : s.activeFrameId,
      };
    }),

  addDevice: (type) =>
    set((s) => {
      commitHistory();
      const device = makeDevice(type);
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId
            ? { ...f, devices: [...f.devices, device] }
            : f,
        ),
        selectedDeviceId: device.id,
      };
    }),

  deleteDevice: (id) =>
    set((s) => {
      // Find the frame that actually owns this device, rather than trusting
      // activeFrameId — the two can drift and cause the wrong device to vanish.
      const ownerId = s.frames.find((f) => f.devices.some((d) => d.id === id))?.id;
      if (!ownerId) return s;
      commitHistory();
      return {
        frames: s.frames.map((f) =>
          f.id === ownerId
            ? { ...f, devices: f.devices.filter((d) => d.id !== id) }
            : f,
        ),
        selectedDeviceId: s.selectedDeviceId === id ? null : s.selectedDeviceId,
      };
    }),

  duplicateDevice: (id) =>
    set((s) => {
      const owner = s.frames.find((f) => f.devices.some((d) => d.id === id));
      const index = owner?.devices.findIndex((d) => d.id === id) ?? -1;
      if (!owner || index < 0) return s;
      commitHistory();
      const source = owner.devices[index];
      const copy: DeviceInstance = {
        ...source,
        id: uid(),
        transform: { ...source.transform, x: source.transform.x + 40, y: source.transform.y + 40 },
      };
      return {
        frames: s.frames.map((f) =>
          f.id === owner.id
            ? {
                ...f,
                devices: [
                  ...f.devices.slice(0, index + 1),
                  copy,
                  ...f.devices.slice(index + 1),
                ],
              }
            : f,
        ),
        activeFrameId: owner.id,
        selectedDeviceId: copy.id,
      };
    }),

  moveDeviceToFrame: (deviceId, targetFrameId) =>
    set((s) => {
      let sourceFrame: Frame | null = null;
      let sourceIndex = -1;
      let device: DeviceInstance | null = null;
      for (let i = 0; i < s.frames.length; i++) {
        const d = s.frames[i].devices.find((d) => d.id === deviceId);
        if (d) {
          sourceFrame = s.frames[i];
          sourceIndex = i;
          device = d;
          break;
        }
      }
      if (!device || !sourceFrame || sourceFrame.id === targetFrameId) return s;

      const targetIndex = s.frames.findIndex((f) => f.id === targetFrameId);
      if (targetIndex < 0) return s;

      commitHistory();

      // Adjust transform.x so device stays at the same visual position
      const adjustedDevice: DeviceInstance = {
        ...device,
        transform: {
          ...device.transform,
          x: device.transform.x - (targetIndex - sourceIndex) * s.canvas.width,
        },
      };

      return {
        frames: s.frames.map((f, i) => {
          if (i === sourceIndex) {
            return { ...f, devices: f.devices.filter((d) => d.id !== deviceId) };
          }
          if (f.id === targetFrameId) {
            return { ...f, devices: [...f.devices, adjustedDevice] };
          }
          return f;
        }),
        activeFrameId: targetFrameId,
      };
    }),

  moveTextToFrame: (textId, targetFrameId) =>
    set((s) => {
      let sourceIndex = -1;
      let text: TextLayer | null = null;
      for (let i = 0; i < s.frames.length; i++) {
        const t = s.frames[i].texts.find((t) => t.id === textId);
        if (t) {
          sourceIndex = i;
          text = t;
          break;
        }
      }
      if (!text || sourceIndex < 0) return s;
      const targetIndex = s.frames.findIndex((f) => f.id === targetFrameId);
      if (targetIndex < 0 || targetIndex === sourceIndex) return s;

      commitHistory();

      // left is a % of the owner frame, so shift by one frame-width per frame
      // crossed to keep the text at the same visual spot on the strip
      const adjusted: TextLayer = {
        ...text,
        left: text.left - (targetIndex - sourceIndex) * 100,
      };

      return {
        frames: s.frames.map((f, i) => {
          if (i === sourceIndex) {
            return { ...f, texts: f.texts.filter((t) => t.id !== textId) };
          }
          if (f.id === targetFrameId) {
            return { ...f, texts: [...f.texts, adjusted] };
          }
          return f;
        }),
        activeFrameId: targetFrameId,
      };
    }),

  selectDevice: (id) =>
    set((s) => {
      if (id === null) return { selectedDeviceId: null };
      // selecting a device also activates its owning frame so that
      // active-frame-scoped actions (transform, screenshot, delete) target it
      const owner = s.frames.find((f) => f.devices.some((d) => d.id === id));
      return {
        selectedDeviceId: id,
        selectedTextId: null,
        selection: null,
        activeFrameId: owner ? owner.id : s.activeFrameId,
      };
    }),

  moveLayerToFrame: (kind, id, targetFrameId) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      let sourceIndex = -1;
      let layer: { id: string; left: number } | null = null;
      for (let i = 0; i < s.frames.length; i++) {
        const found = ((s.frames[i][field] ?? []) as { id: string; left: number }[]).find(
          (l) => l.id === id,
        );
        if (found) {
          sourceIndex = i;
          layer = found;
          break;
        }
      }
      if (!layer || sourceIndex < 0) return s;
      const targetIndex = s.frames.findIndex((f) => f.id === targetFrameId);
      if (targetIndex < 0 || targetIndex === sourceIndex) return s;

      commitHistory();

      const adjusted = {
        ...layer,
        // left is a % of the owner frame, so shift by one frame-width per
        // frame crossed to keep the object at the same visual spot
        left: layer.left - (targetIndex - sourceIndex) * 100,
      };

      return {
        frames: s.frames.map((f, i) => {
          if (i === sourceIndex) {
            return {
              ...f,
              [field]: ((f[field] ?? []) as { id: string }[]).filter((l) => l.id !== id),
            } as Frame;
          }
          if (f.id === targetFrameId) {
            return {
              ...f,
              [field]: [...((f[field] ?? []) as { id: string }[]), adjusted],
            } as Frame;
          }
          return f;
        }),
        activeFrameId: targetFrameId,
      };
    }),

  updateDeviceTransform: (id, patch) =>
    set((s) => {
      const field = Object.keys(patch)[0];
      commitHistory(`transform:${id}:${field}`);
      return {
        frames: s.frames.map((f) => ({
          ...f,
          devices: f.devices.map((d) =>
            d.id === id ? { ...d, transform: { ...d.transform, ...patch } } : d,
          ),
        })),
      };
    }),

  setDeviceScreenshot: (id, dataUrl) =>
    set((s) => {
      commitHistory();
      return {
        frames: s.frames.map((f) => ({
          ...f,
          devices: f.devices.map((d) =>
            d.id === id ? { ...d, screenshot: dataUrl } : d,
          ),
        })),
      };
    }),

  toggleDeviceFrame: (id, show) =>
    set((s) => {
      commitHistory();
      return {
        frames: s.frames.map((f) => ({
          ...f,
          devices: f.devices.map((d) =>
            d.id === id ? { ...d, showFrame: show } : d,
          ),
        })),
      };
    }),

  toggleDeviceStatusBar: (id, show) =>
    set((s) => {
      commitHistory();
      return {
        frames: s.frames.map((f) => ({
          ...f,
          devices: f.devices.map((d) =>
            d.id === id ? { ...d, showStatusBar: show } : d,
          ),
        })),
      };
    }),

  setBackground: (bg) =>
    set((s) => {
      commitHistory();
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId ? { ...f, background: bg } : f,
        ),
      };
    }),

  addText: () =>
    set((s) => {
      commitHistory();
      const layer = makeTextLayer('Headline');
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId
            ? { ...f, texts: [...f.texts, layer] }
            : f,
        ),
      };
    }),

  updateText: (id, patch) =>
    set((s) => {
      const field = Object.keys(patch)[0];
      commitHistory(`text:${id}:${field}`);
      return {
        frames: s.frames.map((f) => ({
          ...f,
          texts: f.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),
      };
    }),

  deleteText: (id) =>
    set((s) => {
      const ownerId = s.frames.find((f) => f.texts.some((t) => t.id === id))?.id;
      if (!ownerId) return s;
      commitHistory();
      return {
        frames: s.frames.map((f) =>
          f.id === ownerId
            ? { ...f, texts: f.texts.filter((t) => t.id !== id) }
            : f,
        ),
      };
    }),

  addImage: (src) =>
    set((s) => {
      commitHistory();
      const layer = makeImageLayer(src);
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId ? { ...f, images: [...(f.images ?? []), layer] } : f,
        ),
        selection: { kind: 'image', id: layer.id },
        selectedDeviceId: null,
        selectedTextId: null,
      };
    }),

  addChip: () =>
    set((s) => {
      commitHistory();
      const layer = makeChipLayer('Chip');
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId ? { ...f, chips: [...(f.chips ?? []), layer] } : f,
        ),
        selection: { kind: 'chip', id: layer.id },
        selectedDeviceId: null,
        selectedTextId: null,
      };
    }),

  addChipRow: (texts) =>
    set((s) => {
      commitHistory();
      const layer = makeChipRow(texts);
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId ? { ...f, chipRows: [...(f.chipRows ?? []), layer] } : f,
        ),
        selection: { kind: 'chipRow', id: layer.id },
        selectedDeviceId: null,
        selectedTextId: null,
      };
    }),

  addShape: (kind) =>
    set((s) => {
      commitHistory();
      const layer = makeShapeLayer(kind);
      return {
        frames: s.frames.map((f) =>
          f.id === s.activeFrameId ? { ...f, shapes: [...(f.shapes ?? []), layer] } : f,
        ),
        selection: { kind: 'shape', id: layer.id },
        selectedDeviceId: null,
        selectedTextId: null,
      };
    }),

  updateLayer: (kind, id, patch) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      const first = Object.keys(patch)[0];
      commitHistory(`${kind}:${id}:${first}`);
      return {
        frames: s.frames.map((f) => ({
          ...f,
          [field]: ((f[field] ?? []) as { id: string }[]).map((l) =>
            l.id === id ? { ...l, ...patch } : l,
          ),
        })),
      };
    }),

  deleteLayer: (kind, id) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      const ownerId = s.frames.find((f) =>
        ((f[field] ?? []) as { id: string }[]).some((l) => l.id === id),
      )?.id;
      if (!ownerId) return s;
      commitHistory();
      return {
        frames: s.frames.map((f) =>
          f.id === ownerId
            ? { ...f, [field]: ((f[field] ?? []) as { id: string }[]).filter((l) => l.id !== id) }
            : f,
        ),
        selection: s.selection?.id === id ? null : s.selection,
      };
    }),

  duplicateLayer: (kind, id) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      const owner = s.frames.find((f) =>
        ((f[field] ?? []) as { id: string }[]).some((l) => l.id === id),
      );
      if (!owner) return s;
      const arr = (owner[field] ?? []) as { id: string }[];
      const index = arr.findIndex((l) => l.id === id);
      if (index < 0) return s;
      commitHistory();
      const source = arr[index];
      // shift the copy a little so it's visibly separate from the original
      const offset =
        kind === 'image' || kind === 'shape'
          ? { left: (source as ImageLayer).left + 3, top: (source as ImageLayer).top + 3 }
          : { left: (source as ChipLayer).left + 3, top: (source as ChipLayer).top + 3 };
      const copy = { ...source, id: uid(), ...offset };
      return {
        frames: s.frames.map((f) =>
          f.id === owner.id
            ? {
                ...f,
                [field]: [
                  ...arr.slice(0, index + 1),
                  copy,
                  ...arr.slice(index + 1),
                ] as typeof arr,
              }
            : f,
        ),
        selection: { kind, id: copy.id },
        activeFrameId: owner.id,
      };
    }),

  reorderLayer: (kind, id, delta) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      const ownerId = s.frames.find((f) =>
        ((f[field] ?? []) as { id: string }[]).some((l) => l.id === id),
      )?.id;
      if (!ownerId) return s;
      commitHistory();
      return {
        frames: s.frames.map((f) => {
          if (f.id !== ownerId) return f;
          const arr = [...((f[field] ?? []) as { id: string }[])];
          const i = arr.findIndex((l) => l.id === id);
          const j = Math.max(0, Math.min(arr.length - 1, i + delta));
          if (i === j) return f;
          const [item] = arr.splice(i, 1);
          arr.splice(j, 0, item);
          return { ...f, [field]: arr } as Frame;
        }),
      };
    }),

  moveLayerToIndex: (kind, id, index) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      const ownerId = s.frames.find((f) =>
        ((f[field] ?? []) as { id: string }[]).some((l) => l.id === id),
      )?.id;
      if (!ownerId) return s;
      commitHistory();
      return {
        frames: s.frames.map((f) => {
          if (f.id !== ownerId) return f;
          const arr = [...((f[field] ?? []) as { id: string }[])];
          const i = arr.findIndex((l) => l.id === id);
          if (i < 0) return f;
          const [item] = arr.splice(i, 1);
          const j = Math.max(0, Math.min(arr.length, index > i ? index - 1 : index));
          arr.splice(j, 0, item);
          return { ...f, [field]: arr } as Frame;
        }),
      };
    }),

  toggleLayerLock: (kind, id) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      commitHistory();
      return {
        frames: s.frames.map((f) => ({
          ...f,
          [field]: ((f[field] ?? []) as { id: string; locked?: boolean }[]).map((l) =>
            l.id === id ? { ...l, locked: !l.locked } : l,
          ),
        })),
      };
    }),

  toggleLayerVisibility: (kind, id) =>
    set((s) => {
      const field = `${kind}s` as keyof Frame;
      commitHistory();
      return {
        frames: s.frames.map((f) => ({
          ...f,
          [field]: ((f[field] ?? []) as { id: string; hidden?: boolean }[]).map((l) =>
            l.id === id ? { ...l, hidden: !l.hidden } : l,
          ),
        })),
      };
    }),

  duplicateText: (id) =>
    set((s) => {
      const owner = s.frames.find((f) => f.texts.some((t) => t.id === id));
      if (!owner) return s;
      const index = owner.texts.findIndex((t) => t.id === id);
      if (index < 0) return s;
      commitHistory();
      const source = owner.texts[index];
      const copy: TextLayer = {
        ...source,
        id: uid(),
        left: source.left + 2,
        top: source.top + 2,
      };
      return {
        frames: s.frames.map((f) =>
          f.id === owner.id
            ? {
                ...f,
                texts: [...f.texts.slice(0, index + 1), copy, ...f.texts.slice(index + 1)],
              }
            : f,
        ),
        selectedTextId: copy.id,
        activeFrameId: owner.id,
      };
    }),

  setCanvas: (patch) =>
    set((s) => {
      commitHistory();
      return { canvas: { ...s.canvas, ...patch } };
    }),

  activeFrame: () => {
    const s = get();
    return s.frames.find((f) => f.id === s.activeFrameId) ?? s.frames[0];
  },

  selectedDevice: () => {
    const s = get();
    if (!s.selectedDeviceId) return null;
    for (const f of s.frames) {
      const d = f.devices.find((d) => d.id === s.selectedDeviceId);
      if (d) return d;
    }
    return null;
  },

  /** Resolve the current generic selection to a live layer object. */
  selectedObject: () => {
    const s = get();
    if (!s.selection) return null;
    const field = `${s.selection.kind}s` as keyof Frame;
    for (const f of s.frames) {
      const l = ((f[field] ?? []) as { id: string }[]).find((l) => l.id === s.selection!.id);
      if (l) return l;
    }
    return null;
  },
      };
    },
    {
      name: 'mockup-studio',
      // only persist the document; UI/transient state resets on load
      partialize: (s) => ({
        frames: s.frames,
        activeFrameId: s.activeFrameId,
        canvas: s.canvas,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<EditorState> | undefined;
        if (!p) return current;
        const raw = Array.isArray(p.frames) ? p.frames : [];
        const frames = raw
          .filter((f): f is Frame => f != null && typeof f === 'object' && typeof f.id === 'string')
          .map((f) => normalizeFrame(f));
        if (frames.length === 0) return current;
        return { ...current, ...p, frames, past: [], future: [] };
      },
    },
  ),
);

export { AUTO_PRESET };
