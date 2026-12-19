import { useRef } from 'react';
import type { DeviceInstance } from '../../types';
import { DEVICE_SPECS } from '../../data/devices';
import { useEditorStore } from '../../store/useEditorStore';
import { IPhoneFrame } from './frames/IPhoneFrame';
import { AndroidFrame } from './frames/AndroidFrame';
import { TabletFrame } from './frames/TabletFrame';
import { DesktopFrame } from './frames/DesktopFrame';
import { ScreenshotSlot } from './ScreenshotSlot';

interface Props {
  device: DeviceInstance;
  /** index of the frame this device currently belongs to */
  frameIndex: number;
  selected: boolean;
  /** preview scale of the strip, so drag deltas map screen px → canvas px */
  scale: number;
}

export function DeviceFrame({ device, frameIndex, selected, scale }: Props) {
  const spec = DEVICE_SPECS[device.type];
  const selectDevice = useEditorStore((s) => s.selectDevice);
  const updateDeviceTransform = useEditorStore((s) => s.updateDeviceTransform);
  const moveDeviceToFrame = useEditorStore((s) => s.moveDeviceToFrame);
  const canvas = useEditorStore((s) => s.canvas);
  const frames = useEditorStore((s) => s.frames);
  const t = device.transform;

  // drag state kept in a ref so the move handler reads live values
  const drag = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (device.locked) return;
    e.stopPropagation();
    selectDevice(device.id);
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: t.x,
      baseY: t.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / scale;
    const dy = (e.clientY - d.startY) / scale;
    if (!d.moved && Math.hypot(dx, dy) < 2) return;
    d.moved = true;
    updateDeviceTransform(device.id, { x: d.baseX + dx, y: d.baseY + dy });
  };

  const endDrag = (e: React.PointerEvent) => {
    if (drag.current) {
      try {
        (e.target as Element).releasePointerCapture(e.pointerId);
      } catch {
        /* pointer already released */
      }

      // Detect if device crossed frame boundary during drag.
      // t.x is relative to THIS frame's centre, so convert to an absolute
      // position across the whole strip before deciding the target frame.
      if (drag.current.moved) {
        const absoluteX = frameIndex * canvas.width + canvas.width / 2 + t.x;
        const targetFrameIndex = Math.floor(absoluteX / canvas.width);
        const clampedIndex = Math.max(0, Math.min(targetFrameIndex, frames.length - 1));

        if (clampedIndex !== frameIndex) {
          moveDeviceToFrame(device.id, frames[clampedIndex].id);
        }
      }

      drag.current = null;
    }
  };

  const transform = [
    `translate(${t.x}px, ${t.y}px)`,
    `perspective(1600px)`,
    `rotateX(${t.rotateX}deg)`,
    `rotateY(${t.rotateY}deg)`,
    `rotateZ(${t.rotateZ}deg)`,
    `scale(${t.scale})`,
  ].join(' ');

  const inner = device.showFrame ? (
    routeFrame(device)
  ) : (
    <div
      className="overflow-hidden"
      style={{
        width: spec.screenWidth,
        height: spec.screenHeight,
        borderRadius: spec.screenRadius,
        boxShadow: '0 0 0 2px rgba(255,255,255,0.06)',
        filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.45))',
      }}
    >
      <ScreenshotSlot
        deviceId={device.id}
        screenshot={device.screenshot}
        radius={spec.screenRadius}
      />
    </div>
  );

  return (
    <div
      data-device-transform
      className="pointer-events-auto absolute left-1/2 top-1/2 cursor-grab touch-none active:cursor-grabbing"
      style={{
        transform: `translate(-50%, -50%) ${transform}`,
        transformStyle: 'preserve-3d',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div
        style={{
          outline: selected ? '2px solid #6366f1' : 'none',
          outlineOffset: 8,
          borderRadius: spec.frameRadius,
        }}
      >
        {inner}
      </div>
    </div>
  );
}

function routeFrame(device: DeviceInstance) {
  const spec = DEVICE_SPECS[device.type];
  switch (device.type) {
    case 'iphone':
      return <IPhoneFrame spec={spec} device={device} />;
    case 'android':
      return <AndroidFrame spec={spec} device={device} />;
    case 'tablet':
      return <TabletFrame spec={spec} device={device} />;
    case 'desktop':
      return <DesktopFrame spec={spec} device={device} />;
  }
}
