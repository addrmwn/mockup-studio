import type { DeviceSpec, DeviceInstance } from '../../../types';
import { ScreenshotSlot } from '../ScreenshotSlot';

interface Props {
  spec: DeviceSpec;
  device: DeviceInstance;
}

export function TabletFrame({ spec, device }: Props) {
  const outerW = spec.screenWidth + spec.bezel * 2;
  const outerH = spec.screenHeight + spec.bezel * 2;

  return (
    <div
      className="relative bg-neutral-900"
      style={{
        width: outerW,
        height: outerH,
        borderRadius: spec.frameRadius,
        filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.45))',
      }}
    >
      {/* edge highlight ring — a bordered div instead of box-shadow spread,
          which html-to-image renders as an unrounded square */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          borderRadius: spec.frameRadius,
          border: '2px solid rgba(255,255,255,0.06)',
        }}
      />
      <div
        className="absolute overflow-hidden"
        style={{
          inset: spec.bezel,
          borderRadius: spec.screenRadius,
        }}
      >
        <ScreenshotSlot
          deviceId={device.id}
          screenshot={device.screenshot}
          radius={spec.screenRadius}
        />
      </div>

      {/* front camera dot */}
      <div
        className="absolute left-1/2 top-[6px] z-10 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-neutral-700"
      />
    </div>
  );
}
