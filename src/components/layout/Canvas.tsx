import { useLayoutEffect, useRef, useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import { DeviceFrame } from '../device/DeviceFrame';
import type {
  ChipLayer,
  ChipRowLayer,
  Frame,
  ImageLayer,
  ShapeLayer,
  TextLayer,
} from '../../types';
import { TEXT_PRESETS } from '../../types';
import { cssChipBackground, cssChipBorder, cssChipShadow, hexWithAlpha } from '../../lib/chipStyle';

/** The single node export renders — the strip at true resolution. */
export const STRIP_ID = 'canvas-strip';

/** Collect all objects of a frame in paint order for the layer panel. */
export function frameObjects(frame: Frame) {
  return [
    ...(frame.images ?? []).map((layer) => ({ kind: 'image' as const, layer })),
    ...(frame.shapes ?? []).map((layer) => ({ kind: 'shape' as const, layer })),
    ...(frame.chipRows ?? []).map((layer) => ({ kind: 'chipRow' as const, layer })),
    ...(frame.chips ?? []).map((layer) => ({ kind: 'chip' as const, layer })),
    ...(frame.texts ?? []).map((layer) => ({ kind: 'text' as const, layer })),
  ];
}

/** The workspace that holds every frame laid out side by side in one canvas. */
export function Canvas() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvas = useEditorStore((s) => s.canvas);
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const selectedDeviceId = useEditorStore((s) => s.selectedDeviceId);
  const selectDevice = useEditorStore((s) => s.selectDevice);
  const selectText = useEditorStore((s) => s.selectText);
  const selectObject = useEditorStore((s) => s.selectObject);
  const setActiveFrame = useEditorStore((s) => s.setActiveFrame);
  const viewMode = useEditorStore((s) => s.viewMode);
  const showGuides = useEditorStore((s) => s.showGuides);
  const showSafeArea = useEditorStore((s) => s.showSafeArea);
  const snapLines = useEditorStore((s) => s.snapLines);

  const totalWidth = canvas.width * frames.length;
  const activeIndex = Math.max(
    0,
    frames.findIndex((f) => f.id === activeFrameId),
  );

  // in single mode the viewport frames just one frame; in grid it frames the
  // whole strip. the strip DOM itself always holds every frame so export is
  // unaffected — single mode only changes fit + which slice is scrolled into view.
  const single = viewMode === 'single';
  const fitWidth = single ? canvas.width : totalWidth;
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const compute = () => {
      const pad = 64;
      const availW = el.clientWidth - pad * 2;
      const availH = el.clientHeight - pad * 2;
      const s = Math.min(availW / fitWidth, availH / canvas.height, 1);
      setScale(s > 0 ? s : 0.1);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitWidth, canvas.height]);

  // shift the strip left so the active frame sits in the framed area
  const offsetX = single ? activeIndex * canvas.width * scale : 0;

  // once any frame holds a device the "add a device" hint is no longer useful
  const totalDevices = frames.reduce((n, f) => n + (f?.devices?.length ?? 0), 0);

  const clearSelection = () => {
    selectDevice(null);
    selectText(null);
    selectObject(null);
  };

  return (
    <div
      ref={viewportRef}
      className="workspace-grid relative flex h-full w-full items-center justify-center overflow-auto"
      onPointerDown={clearSelection}
    >
      {/* sizing wrapper takes the *scaled* box so flex centering & scroll use
          the visual size, not the unscaled layout size. in single mode it is
          one frame wide and clips the rest of the strip. */}
      <div
        className="relative"
        style={{
          width: fitWidth * scale,
          height: canvas.height * scale,
          flexShrink: 0,
          overflow: single ? 'hidden' : 'visible',
        }}
      >
        {/* scale wrapper carries the preview transform, so the export target
            (STRIP_ID) itself stays at true resolution with no transform for
            html-to-image to misread. in single mode we also translate the
            strip so the active frame lands in the clipped window. */}
        <div
          className="relative"
          style={{
            width: totalWidth,
            height: canvas.height,
            transform: `translateX(${-offsetX}px) scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {/* strip at true resolution — the export target */}
          <div
            id={STRIP_ID}
            className="absolute inset-0"
            style={{ width: totalWidth, height: canvas.height }}
          >
            {/* background layer: each frame clipped to its own box */}
            <div className="absolute inset-0 flex">
              {frames.map((frame) => (
                <FrameBackground
                  key={frame.id}
                  frame={frame}
                  width={canvas.width}
                  height={canvas.height}
                  active={frame.id === activeFrameId}
                  showHint={totalDevices === 0}
                  onSelect={() => setActiveFrame(frame.id)}
                />
              ))}
            </div>

            {/* object layer: UN-clipped, one overlay per frame positioned at its
                frame origin — mirrors how devices render so objects can straddle
                a cut and appear on both frames. */}
            {frames.map((frame, i) => (
              <div
                key={frame.id}
                className="pointer-events-none absolute top-0"
                style={{
                  left: i * canvas.width,
                  width: canvas.width,
                  height: canvas.height,
                }}
              >
                {frameObjects(frame).map(({ kind, layer }) => {
                  if (layer.hidden) return null;
                  if (kind === 'image')
                    return (
                      <ImageObject
                        key={layer.id}
                        layer={layer as ImageLayer}
                        frameIndex={i}
                        canvasWidth={canvas.width}
                        canvasHeight={canvas.height}
                        scale={scale}
                      />
                    );
                  if (kind === 'shape')
                    return (
                      <ShapeObject
                        key={layer.id}
                        layer={layer as ShapeLayer}
                        frameIndex={i}
                        canvasWidth={canvas.width}
                        canvasHeight={canvas.height}
                        scale={scale}
                      />
                    );
                  if (kind === 'chip')
                    return (
                      <ChipObject
                        key={layer.id}
                        layer={layer as ChipLayer}
                        frameIndex={i}
                        canvasWidth={canvas.width}
                        canvasHeight={canvas.height}
                        scale={scale}
                      />
                    );
                  if (kind === 'chipRow')
                    return (
                      <ChipRowObject
                        key={layer.id}
                        layer={layer as ChipRowLayer}
                        frameIndex={i}
                        canvasWidth={canvas.width}
                        canvasHeight={canvas.height}
                        scale={scale}
                      />
                    );
                  return null;
                })}
                {(frame.texts ?? []).map((tx) => (
                  <TextLayerView
                    key={tx.id}
                    text={tx}
                    frameIndex={i}
                    canvasWidth={canvas.width}
                    canvasHeight={canvas.height}
                    scale={scale}
                  />
                ))}
              </div>
            ))}

            {/* device layer on top of loose objects */}
            {frames.map((frame, i) => (
              <div
                key={frame.id}
                className="pointer-events-none absolute top-0"
                style={{
                  left: i * canvas.width,
                  width: canvas.width,
                  height: canvas.height,
                }}
              >
                {(frame.devices ?? []).map((d) => (
                  <DeviceFrame
                    key={d.id}
                    device={d}
                    frameIndex={i}
                    selected={d.id === selectedDeviceId}
                    scale={scale}
                  />
                ))}
              </div>
            ))}

            {/* safe-area overlay: central ~60% of the active frame, editor-only */}
            {showSafeArea && (
              <div
                className="pointer-events-none absolute top-0"
                style={{
                  left: activeIndex * canvas.width,
                  width: canvas.width,
                  height: canvas.height,
                }}
              >
                <div
                  className="absolute border-2 border-dashed border-amber-400/70 bg-amber-400/5"
                  style={{
                    left: '20%',
                    top: '5%',
                    width: '60%',
                    height: '90%',
                  }}
                />
              </div>
            )}

            {/* snap guides — thin red lines at snapped positions */}
            {snapLines.v.map((x) => (
              <div
                key={`v${x}`}
                className="pointer-events-none absolute top-0 z-30 w-px bg-red-500"
                style={{ left: `${x}%`, height: '100%' }}
              />
            ))}
            {snapLines.h.map((y) => (
              <div
                key={`h${y}`}
                className="pointer-events-none absolute left-0 z-30 h-px bg-red-500"
                style={{ top: `${y}%`, width: '100%' }}
              />
            ))}
          </div>
        </div>

        {/* dashed cut lines — overlaid on the sizing wrapper (outside the scale
            transform) so the CUT label and dot keep a fixed, legible size at any
            zoom. never part of STRIP_ID, so they stay out of the export. hidden
            in single mode (only one frame is visible) and when guides are off. */}
        {!single &&
          showGuides &&
          frames.slice(0, -1).map((frame, i) => (
            <FrameDivider
              key={frame.id}
              left={(i + 1) * canvas.width * scale}
              height={canvas.height * scale}
            />
          ))}
      </div>
    </div>
  );
}

/** Solid coloured backdrop + title for one frame, clipped to its own box. */
function FrameBackground({
  frame,
  width,
  height,
  active,
  showHint,
  onSelect,
}: {
  frame: Frame;
  width: number;
  height: number;
  active: boolean;
  showHint: boolean;
  onSelect: () => void;
}) {
  const selectText = useEditorStore((s) => s.selectText);
  const selectObject = useEditorStore((s) => s.selectObject);
  // the active-frame outline is editor chrome — never part of the export
  const isExporting = useEditorStore((s) => s.isExporting);

  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width,
        height,
        background: frame.background.value,
        outline: active && !isExporting ? '3px solid #6366f1' : 'none',
        outlineOffset: -3,
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        selectText(null);
        selectObject(null);
        onSelect();
      }}
    >
      {showHint && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-center text-2xl font-medium text-white/40">
            Add a device to get started
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Generic object interactions: drag with snapping, resize, rotate    */
/* ------------------------------------------------------------------ */

/** A measured object box in % of the owning frame (for snap targets). */
interface SnapBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Measure real DOM rects of every interactive object in `overlay` (excluding
 * the dragged element and its descendants/ancestors) plus the dragged element
 * itself. Measuring from the DOM — instead of guessing sizes from state — is
 * what keeps snapping correct for content-sized objects like chips, whose
 * width depends on their text.
 */
function measureSnapBoxes(
  overlay: HTMLElement,
  self: HTMLElement,
): { boxes: SnapBox[]; self: SnapBox } {
  const or = overlay.getBoundingClientRect();
  if (or.width === 0 || or.height === 0) return { boxes: [], self: { left: 0, top: 0, width: 0, height: 0 } };
  const toPct = (r: DOMRect): SnapBox => ({
    left: ((r.left - or.left) / or.width) * 100,
    top: ((r.top - or.top) / or.height) * 100,
    width: (r.width / or.width) * 100,
    height: (r.height / or.height) * 100,
  });
  const boxes: SnapBox[] = [];
  overlay.querySelectorAll<HTMLElement>('.pointer-events-auto').forEach((el) => {
    if (el === self || el.contains(self) || self.contains(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    boxes.push(toPct(r));
  });
  return { boxes, self: toPct(self.getBoundingClientRect()) };
}

/**
 * Snap the dragged box to the nearest edge/centre among `boxes` (plus the
 * canvas frame itself). Thresholds are per axis in canvas %, derived from a
 * screen-space tolerance — dividing by the right axis dimension matters on
 * very wide canvases (App Store header) or the x-threshold balloons and the
 * object yanks across half the frame.
 */
function computeSnap(
  self: SnapBox,
  boxes: SnapBox[],
  thrX: number,
  thrY: number,
): { dx: number; dy: number; v: number[]; h: number[] } {
  const vTargets = [self.left, self.left + self.width / 2, self.left + self.width];
  const hTargets = [self.top, self.top + self.height / 2, self.top + self.height];
  // the canvas frame itself is always a snap target
  const all = [...boxes, { left: 0, top: 0, width: 100, height: 100 }];
  let bestX = thrX;
  let bestY = thrY;
  let dx = 0;
  let dy = 0;
  const v: number[] = [];
  const h: number[] = [];
  for (const b of all) {
    const vt = [b.left, b.left + b.width / 2, b.left + b.width];
    const ht = [b.top, b.top + b.height / 2, b.top + b.height];
    for (const t of vTargets) {
      for (const o of vt) {
        const d = Math.abs(t - o);
        if (d < bestX) {
          bestX = d;
          dx = o - t;
          v.length = 0;
          v.push(o);
        }
      }
    }
    for (const t of hTargets) {
      for (const o of ht) {
        const d = Math.abs(t - o);
        if (d < bestY) {
          bestY = d;
          dy = o - t;
          h.length = 0;
          h.push(o);
        }
      }
    }
  }
  return { dx, dy, v, h };
}

/**
 * Shared drag wiring for free objects. Positions are stored as % of the
 * owning frame (centre-anchored). Snapping is delta-based: we measure real
 * DOM rects, find the best alignment, and apply a small correction delta —
 * so the object follows the pointer 1:1 unless a snap is actually active.
 */
function useObjectDrag(opts: {
  left: number;
  top: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
  locked?: boolean;
  selected: boolean;
  onSelect: () => void;
  onMove: (left: number, top: number) => void;
}) {
  const { left, top, canvasWidth, canvasHeight, scale, locked, selected, onSelect, onMove } = opts;
  const setSnapLines = useEditorStore((s) => s.setSnapLines);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);

  const drag = useRef<{
    startX: number;
    startY: number;
    baseLeft: number;
    baseTop: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (locked) return;
    e.stopPropagation();
    onSelect();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseLeft: left,
      baseTop: top,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dxPct = ((e.clientX - d.startX) / scale / canvasWidth) * 100;
    const dyPct = ((e.clientY - d.startY) / scale / canvasHeight) * 100;
    if (!d.moved && Math.hypot(dxPct * canvasWidth, dyPct * canvasHeight) < 2) return;
    d.moved = true;

    let nl = d.baseLeft + dxPct;
    let nt = d.baseTop + dyPct;

    if (selected && snapEnabled) {
      // measure real rects from the DOM: the overlay for this frame is the
      // dragged element's offset parent (positioned at the frame origin)
      const el = e.currentTarget as HTMLElement;
      const overlay = el.offsetParent as HTMLElement | null;
      if (overlay) {
        const { boxes, self } = measureSnapBoxes(overlay, el);
        // 8 screen px tolerance → per-axis canvas % (this is the fix: x was
        // previously divided by min(w,h), ballooning the x-threshold on
        // wide canvases and yanking objects across the frame)
        const thrX = (8 / scale / canvasWidth) * 100;
        const thrY = (8 / scale / canvasHeight) * 100;
        const snap = computeSnap(self, boxes, thrX, thrY);
        nl += snap.dx;
        nt += snap.dy;
        setSnapLines({ v: snap.v, h: snap.h });
      }
    } else if (!snapEnabled) {
      setSnapLines({ v: [], h: [] });
    }

    onMove(
      Math.max(-100, Math.min(200, nl)),
      Math.max(-50, Math.min(150, nt)),
    );
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!drag.current) return;
    try {
      (e.target as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* pointer already released */
    }
    setSnapLines({ v: [], h: [] });
    drag.current = null;
  };

  return { handlePointerDown, handlePointerMove, endDrag };
}

/**
 * Wrapper for a generic draggable object (image / chip / chipRow / shape).
 * Renders the object at its (left, top) centre position with rotation,
 * wires shared drag behaviour with snapping, and transfers frame ownership
 * after a drag crosses a cut.
 */
function DraggableObject({
  kind,
  layer,
  frameIndex,
  canvasWidth,
  canvasHeight,
  scale,
  boxWidth,
  boxHeight,
  children,
}: {
  kind: 'image' | 'chip' | 'chipRow' | 'shape';
  layer: ImageLayer | ChipLayer | ChipRowLayer | ShapeLayer;
  frameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
  /** explicit box size in canvas px — required for sized objects (image/shape);
      content-sized objects (chip) omit it and shrink-wrap their content */
  boxWidth?: number;
  boxHeight?: number;
  children: React.ReactNode;
}) {
  const selection = useEditorStore((s) => s.selection);
  const selectObject = useEditorStore((s) => s.selectObject);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const moveLayerToFrame = useEditorStore((s) => s.moveLayerToFrame);
  const frames = useEditorStore((s) => s.frames);
  const isExporting = useEditorStore((s) => s.isExporting);
  const selected = selection?.kind === kind && selection?.id === layer.id;
  const l = layer as ImageLayer;

  const { handlePointerDown, handlePointerMove, endDrag } = useObjectDrag({
    left: l.left,
    top: l.top,
    canvasWidth,
    canvasHeight,
    scale,
    locked: l.locked,
    selected,
    onSelect: () => {
      selectObject({ kind, id: l.id });
      useEditorStore.setState({ selectedDeviceId: null, selectedTextId: null });
    },
    onMove: (left, top) => updateLayer(kind, l.id, { left, top }),
  });

  // after a drag ends, transfer ownership if the object crossed a frame cut
  const handlePointerUp = (e: React.PointerEvent) => {
    endDrag(e);
    const absoluteLeft = frameIndex * 100 + l.left;
    const targetIndex = Math.floor(absoluteLeft / 100);
    const clamped = Math.max(0, Math.min(targetIndex, frames.length - 1));
    if (clamped !== frameIndex && frames[clamped]) {
      moveLayerToFrame(kind, l.id, frames[clamped].id);
    }
  };

  return (
    <div
      className="pointer-events-auto absolute cursor-grab touch-none active:cursor-grabbing"
      style={{
        top: `${l.top}%`,
        left: `${l.left}%`,
        width: boxWidth != null ? boxWidth : 'max-content',
        height: boxHeight != null ? boxHeight : undefined,
        transform: `translate(-50%, -50%) rotate(${l.rotation ?? 0}deg)`,
        opacity: l.opacity ?? 1,
        outline: selected && !isExporting ? '2px solid #6366f1' : 'none',
        outlineOffset: 4,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={endDrag}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Individual object renderers                                        */
/* ------------------------------------------------------------------ */

function ImageObject({
  layer,
  frameIndex,
  canvasWidth,
  canvasHeight,
  scale,
}: {
  layer: ImageLayer;
  frameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}) {
  const selection = useEditorStore((s) => s.selection);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const selected = selection?.kind === 'image' && selection.id === layer.id;

  return (
    <DraggableObject
      kind="image"
      layer={layer}
      frameIndex={frameIndex}
      canvasWidth={canvasWidth}
      canvasHeight={canvasHeight}
      scale={scale}
      boxWidth={(layer.width / 100) * canvasWidth}
      boxHeight={(layer.height / 100) * canvasHeight}
    >
      <div className="relative h-full w-full">
        <img
          src={layer.src}
          draggable={false}
          className="absolute inset-0 h-full w-full select-none"
          style={{
            objectFit:
              layer.fit === 'stretch' ? 'fill' : layer.fit,
          }}
        />
        {selected && (
          <ResizeHandles
            kind="image"
            layer={layer}
            scale={scale}
            onResize={(width, height, left, top) =>
              updateLayer('image', layer.id, { width, height, left, top })
            }
          />
        )}
      </div>
    </DraggableObject>
  );
}

function ShapeObject({
  layer,
  frameIndex,
  canvasWidth,
  canvasHeight,
  scale,
}: {
  layer: ShapeLayer;
  frameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}) {
  const selection = useEditorStore((s) => s.selection);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const selected = selection?.kind === 'shape' && selection.id === layer.id;

  const radius = layer.kind === 'circle' ? '50%' : layer.kind === 'capsule' ? '9999px' : '12px';

  return (
    <DraggableObject
      kind="shape"
      layer={layer}
      frameIndex={frameIndex}
      canvasWidth={canvasWidth}
      canvasHeight={canvasHeight}
      scale={scale}
      boxWidth={(layer.width / 100) * canvasWidth}
      boxHeight={(layer.height / 100) * canvasHeight}
    >
      <div
        className="h-full w-full"
        style={{
          borderRadius: radius,
          background: hexWithAlpha(layer.color, layer.colorAlpha ?? 1),
          filter: layer.glow ? `blur(${layer.blur}px)` : undefined,
          backdropFilter: layer.backdropBlur > 0 ? `blur(${layer.backdropBlur}px)` : undefined,
          WebkitBackdropFilter: layer.backdropBlur > 0 ? `blur(${layer.backdropBlur}px)` : undefined,
          border: layer.border
            ? `${layer.borderWidth}px solid ${hexWithAlpha(layer.borderColor, layer.borderColorAlpha ?? 1)}`
            : undefined,
          boxShadow: layer.shadow
            ? `0 ${layer.shadowY}px ${layer.shadowBlur}px ${hexWithAlpha('#000000', layer.shadowAlpha)}`
            : undefined,
        }}
      >
        {selected && (
          <ResizeHandles
            kind="shape"
            layer={layer}
            scale={scale}
            onResize={(width, height, left, top) =>
              updateLayer('shape', layer.id, { width, height, left, top })
            }
          />
        )}
      </div>
    </DraggableObject>
  );
}

function ChipObject({
  layer,
  frameIndex,
  canvasWidth,
  canvasHeight,
  scale,
}: {
  layer: ChipLayer;
  frameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}) {
  const selection = useEditorStore((s) => s.selection);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const selected = selection?.kind === 'chip' && selection.id === layer.id;
  const st = layer.style;

  return (
    <DraggableObject
      kind="chip"
      layer={layer}
      frameIndex={frameIndex}
      canvasWidth={canvasWidth}
      canvasHeight={canvasHeight}
      scale={scale}
    >
      <div
        data-chip-render
        data-chip-bg-opacity={st.bgOpacity}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          borderRadius: 9999,
          background: cssChipBackground(st),
          backdropFilter: st.backdropBlur > 0 ? `blur(${st.backdropBlur}px)` : undefined,
          WebkitBackdropFilter: st.backdropBlur > 0 ? `blur(${st.backdropBlur}px)` : undefined,
          border: cssChipBorder(st),
          boxShadow: cssChipShadow(st),
          padding: `${st.paddingY}px ${st.paddingX}px`,
          transform: `scale(${layer.scale})`,
          transformOrigin: 'center',
        }}
      >
        <span
          style={{
            color: st.color,
            fontSize: st.fontSize,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            lineHeight: 1.1,
          }}
        >
          {layer.text}
        </span>
        {selected && (
          <ResizeHandles
            kind="chip"
            layer={layer}
            scale={scale}
            onResize={(_w, _h, _l, _t, scaleFactor) =>
              updateLayer('chip', layer.id, { scale: Math.max(0.2, (layer.scale ?? 1) * (scaleFactor ?? 1)) })
            }
          />
        )}
      </div>
    </DraggableObject>
  );
}

function ChipRowObject({
  layer,
  frameIndex,
  canvasWidth,
  canvasHeight,
  scale,
}: {
  layer: ChipRowLayer;
  frameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}) {
  const selection = useEditorStore((s) => s.selection);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const selected = selection?.kind === 'chipRow' && selection.id === layer.id;
  const st = layer.style;

  return (
    <DraggableObject
      kind="chipRow"
      layer={layer}
      frameIndex={frameIndex}
      canvasWidth={canvasWidth}
      canvasHeight={canvasHeight}
      scale={scale}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: layer.gap,
        transform: `scale(${layer.scale})`,
        transformOrigin: 'center',
      }}
    >
      {layer.chips.map((text, i) => (
        <span
          key={i}
          data-chip-render
          data-chip-bg-opacity={st.bgOpacity}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            borderRadius: 9999,
            background: cssChipBackground(st),
            backdropFilter: st.backdropBlur > 0 ? `blur(${st.backdropBlur}px)` : undefined,
            WebkitBackdropFilter: st.backdropBlur > 0 ? `blur(${st.backdropBlur}px)` : undefined,
            border: cssChipBorder(st),
            boxShadow: cssChipShadow(st),
            padding: `${st.paddingY}px ${st.paddingX}px`,
          }}
        >
          <span
            style={{
              color: st.color,
              fontSize: st.fontSize,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              lineHeight: 1.1,
            }}
          >
            {text}
          </span>
        </span>
      ))}
      {selected && (
        <ResizeHandles
          kind="chipRow"
          layer={layer}
          scale={scale}
          onResize={(_w, _h, _l, _t, scaleFactor) =>
            updateLayer('chipRow', layer.id, { scale: Math.max(0.2, (layer.scale ?? 1) * (scaleFactor ?? 1)) })
          }
        />
      )}
      </div>
    </DraggableObject>
  );
}

/* ------------------------------------------------------------------ */
/*  Resize handles                                                     */
/* ------------------------------------------------------------------ */

function ResizeHandles({
  kind,
  layer,
  scale,
  onResize,
}: {
  kind: 'image' | 'chip' | 'chipRow' | 'shape';
  layer: ImageLayer | ChipLayer | ChipRowLayer | ShapeLayer;
  scale: number;
  onResize: (width: number, height: number, left: number, top: number, scaleFactor?: number) => void;
}) {
  const canvas = useEditorStore((s) => s.canvas);
  const resize = useRef<{
    corner: 'nw' | 'ne' | 'sw' | 'se';
    startX: number;
    startY: number;
    baseW: number;
    baseH: number;
    baseLeft: number;
    baseTop: number;
  } | null>(null);

  const startResize = (corner: 'nw' | 'ne' | 'sw' | 'se') => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    const l = layer as ImageLayer;
    resize.current = {
      corner,
      startX: e.clientX,
      startY: e.clientY,
      baseW: (l as ImageLayer).width,
      baseH: (l as ImageLayer).height,
      baseLeft: l.left,
      baseTop: l.top,
    };
  };

  const moveResize = (e: React.PointerEvent) => {
    const d = resize.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / scale;
    const dy = (e.clientY - d.startY) / scale;
    const wPct = (d.baseW * canvas.width) / 100;
    const hPct = (d.baseH * canvas.height) / 100;
    const sign = d.corner === 'se' || d.corner === 'ne' ? 1 : -1;
    const signY = d.corner === 'se' || d.corner === 'sw' ? 1 : -1;

    if (kind === 'chip' || kind === 'chipRow') {
      // resize = uniform scale of the pill; text stays crisp
      const factor = Math.max(0.1, Math.max((wPct + dx * 2 * sign) / wPct, (hPct + dy * 2 * signY) / hPct));
      onResize(0, 0, 0, 0, factor);
      return;
    }

    // keep aspect ratio: use the larger relative change, driven by the corner
    const ratio = wPct / hPct;
    let nw = wPct + dx * 2 * sign;
    let nh = nw / ratio;
    // if the vertical drag dominates, scale from height instead
    if (dy * signY * (hPct / hPct) > 0 && Math.abs(dy) > Math.abs(dx) * (hPct / wPct)) {
      nh = hPct + dy * 2 * signY;
      nw = nh * ratio;
    }
    nw = Math.max(2, nw);
    nh = Math.max(2, nh);
    // centre-anchored: growing shifts the centre half the size change,
    // and only along the axis the corner is being pulled toward
    const leftShift = (sign > 0 ? 1 : -1) * (nw - wPct) / 2;
    const topShift = (signY > 0 ? 1 : -1) * (nh - hPct) / 2;
    onResize(
      (nw / canvas.width) * 100,
      (nh / canvas.height) * 100,
      d.baseLeft + (leftShift / canvas.width) * 100,
      d.baseTop + (topShift / canvas.height) * 100,
    );
  };

  const endResize = (e: React.PointerEvent) => {
    if (!resize.current) return;
    try {
      (e.target as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    resize.current = null;
  };

  const handleStyle: React.CSSProperties = {
    position: 'absolute',
    width: 12,
    height: 12,
    background: '#6366f1',
    border: '2px solid white',
    borderRadius: 3,
  };

  const handles: { corner: 'nw' | 'ne' | 'sw' | 'se'; style: React.CSSProperties }[] = [
    { corner: 'nw', style: { top: -7, left: -7, cursor: 'nwse-resize' } },
    { corner: 'ne', style: { top: -7, right: -7, cursor: 'nesw-resize' } },
    { corner: 'sw', style: { bottom: -7, left: -7, cursor: 'nesw-resize' } },
    { corner: 'se', style: { bottom: -7, right: -7, cursor: 'nwse-resize' } },
  ];

  return (
    <>
      {handles.map(({ corner, style }) => (
        <div
          key={corner}
          style={{ ...handleStyle, ...style }}
          className="z-10 touch-none"
          onPointerDown={startResize(corner)}
          onPointerMove={moveResize}
          onPointerUp={endResize}
          onPointerCancel={endResize}
        />
      ))}
    </>
  );
}

/**
 * One text layer, rendered on the un-clipped overlay so it can straddle a cut
 * and appear on both frames — mirroring how DeviceFrame spills across cuts.
 * Dragging past a frame boundary transfers ownership via moveTextToFrame, which
 * re-bases `left` so the text stays at the same visual spot on the strip.
 */
function TextLayerView({
  text,
  frameIndex,
  canvasWidth,
  canvasHeight,
  scale,
}: {
  text: TextLayer;
  frameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}) {
  const selectedTextId = useEditorStore((s) => s.selectedTextId);
  const selectText = useEditorStore((s) => s.selectText);
  const updateText = useEditorStore((s) => s.updateText);
  const moveTextToFrame = useEditorStore((s) => s.moveTextToFrame);
  const frames = useEditorStore((s) => s.frames);
  const setSnapLines = useEditorStore((s) => s.setSnapLines);
  const selected = text.id === selectedTextId;
  const isExporting = useEditorStore((s) => s.isExporting);

  // drag state kept in a ref so the move handler reads live values
  const drag = useRef<{
    startX: number;
    startY: number;
    baseTop: number;
    baseLeft: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (text.locked) return;
    e.stopPropagation();
    selectText(text.id);
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseTop: text.top,
      baseLeft: text.left,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    // screen px → % of the owning frame (element sits inside the scaled strip)
    const dxPct = ((e.clientX - d.startX) / scale / canvasWidth) * 100;
    const dyPct = ((e.clientY - d.startY) / scale / canvasHeight) * 100;
    if (!d.moved && Math.hypot(dxPct * canvasWidth, dyPct * canvasHeight) < 2) return;
    d.moved = true;

    let nl = d.baseLeft + dxPct;
    let nt = d.baseTop + dyPct;

    if (selected && useEditorStore.getState().snapEnabled) {
      // snap text centre to the canvas centre lines (small correction, not a
      // hard set — the object follows the pointer 1:1 unless a snap is active)
      const thrX = (8 / scale / canvasWidth) * 100;
      const thrY = (8 / scale / canvasHeight) * 100;
      const snapV: number[] = [];
      const snapH: number[] = [];
      if (Math.abs(nl - 50) < thrX) {
        nl = 50;
        snapV.push(50);
      }
      if (Math.abs(nt - 50) < thrY) {
        nt = 50;
        snapH.push(50);
      }
      setSnapLines({ v: snapV, h: snapH });
    }

    updateText(text.id, {
      left: Math.max(-100, Math.min(200, nl)),
      top: Math.max(0, Math.min(100, nt)),
    });
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!drag.current) return;
    try {
      (e.target as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* pointer already released */
    }
    setSnapLines({ v: [], h: [] });
    if (drag.current.moved) {
      // left is relative to the owning frame; find which frame holds the
      // text centre now and transfer ownership there if it changed
      const absoluteLeft = frameIndex * 100 + text.left; // % of the strip width
      const targetIndex = Math.floor(absoluteLeft / 100);
      const clamped = Math.max(0, Math.min(targetIndex, frames.length - 1));
      const owner = frames[frameIndex];
      if (clamped !== frameIndex && owner) {
        moveTextToFrame(text.id, frames[clamped].id);
      }
    }
    drag.current = null;
  };

  if (!text.text) return null;

  const preset = text.preset ? TEXT_PRESETS[text.preset] : null;

  return (
    <div
      className="pointer-events-auto absolute cursor-grab touch-none active:cursor-grabbing"
      style={{
        top: `${text.top}%`,
        left: `${text.left}%`,
        // (left, top) is the visual CENTER of the text box, matching how
        // devices are anchored — so left:50/top:50 = perfectly centered.
        // max-content keeps wrapping stable while dragging (a shrink-to-fit
        // box would re-wrap jarringly as it moves), capped at 80% of the frame.
        transform: `translate(-50%, -50%) rotate(${text.rotation ?? 0}deg)`,
        width: text.width ? `${text.width}px` : 'max-content',
        maxWidth: '80%',
        whiteSpace: 'pre-wrap',
        color: text.color,
        fontSize: text.fontSize,
        fontFamily: `'${text.fontFamily}', sans-serif`,
        fontWeight: text.fontWeight,
        textAlign: text.align,
        letterSpacing: text.letterSpacing ? `${text.letterSpacing}px` : undefined,
        lineHeight: text.lineHeight ?? 1.2,
        opacity: text.opacity ?? 1,
        textTransform: preset?.uppercase ? 'uppercase' : undefined,
        outline: selected && !isExporting ? '2px solid #6366f1' : 'none',
        outlineOffset: 6,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {text.text}
    </div>
  );
}

/** Dashed cut line between two frames, with a labelled marker at the top. */
function FrameDivider({ left, height }: { left: number; height: number }) {
  return (
    <div
      className="pointer-events-none absolute top-0 z-20 -translate-x-1/2"
      style={{ left, height }}
    >
      <div className="relative flex h-full flex-col items-center">
        <div className="absolute -top-9 flex flex-col items-center">
          <span className="mb-1.5 rounded bg-black/40 px-1.5 py-0.5 text-xs font-bold tracking-[0.2em] text-white/80">
            CUT
          </span>
          <div className="h-3.5 w-3.5 rounded-full border-2 border-white bg-white/90 shadow" />
        </div>
        <div className="h-full w-0.5 bg-transparent [border-left:2px_dashed_rgba(255,255,255,0.7)]" />
      </div>
    </div>
  );
}
