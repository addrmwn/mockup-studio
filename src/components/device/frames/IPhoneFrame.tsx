import type { DeviceSpec, DeviceInstance } from '../../../types';
import { ScreenshotSlot } from '../ScreenshotSlot';
import { StatusBar, statusBarTime, statusBarHeight } from '../StatusBar';

interface Props {
  spec: DeviceSpec;
  device: DeviceInstance;
}

export function IPhoneFrame({ spec, device }: Props) {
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
          insetTop={device.showStatusBar ? statusBarHeight(spec.screenWidth, 14) : 0}
        />
        {device.showStatusBar && (
          <StatusBar width={spec.screenWidth} topInset={14} time={statusBarTime(device.id)} />
        )}
      </div>

      {spec.hasNotch && (
        <div
          className="absolute left-1/2 top-[14px] z-10 -translate-x-1/2 rounded-full bg-neutral-900"
          style={{ width: outerW * 0.32, height: 30 }}
        />
      )}

      {spec.hasHomeIndicator && (
        <div
          className="absolute bottom-[8px] left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/70"
          style={{ width: outerW * 0.34, height: 4 }}
        />
      )}
    </div>
  );
}
