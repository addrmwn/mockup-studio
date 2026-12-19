import type { DeviceSpec, DeviceInstance } from '../../../types';
import { ScreenshotSlot } from '../ScreenshotSlot';

interface Props {
  spec: DeviceSpec;
  device: DeviceInstance;
}

export function DesktopFrame({ spec, device }: Props) {
  const outerW = spec.screenWidth + spec.bezel * 2;
  const outerH = spec.screenHeight + spec.bezel * 2;

  return (
    <div className="relative flex flex-col items-center">
      {/* lid / screen */}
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
          style={{ inset: spec.bezel, borderRadius: spec.screenRadius }}
        >
          <ScreenshotSlot
            deviceId={device.id}
            screenshot={device.screenshot}
            radius={spec.screenRadius}
          />
        </div>
        {spec.hasNotch && (
          <div
            className="absolute left-1/2 top-[3px] z-10 -translate-x-1/2 rounded-b-md bg-neutral-900"
            style={{ width: outerW * 0.16, height: 8 }}
          />
        )}
      </div>

      {/* base / hinge */}
      <div
        className="relative -mt-[2px] bg-gradient-to-b from-neutral-700 to-neutral-800"
        style={{ width: outerW * 1.12, height: 14, borderRadius: '0 0 12px 12px' }}
      >
        <div className="absolute left-1/2 top-0 h-[6px] w-[16%] -translate-x-1/2 rounded-b-lg bg-neutral-900" />
      </div>
    </div>
  );
}
