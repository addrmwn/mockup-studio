interface Props {
  /** screen width in px, used to scale the bar proportionally */
  width: number;
  /** extra top padding so the bar clears a notch/punch-hole */
  topInset?: number;
  /** foreground colour of text + icons */
  color?: string;
  /** clock text; defaults to the iconic 9:41 */
  time?: string;
}

/**
 * Total vertical space the status bar occupies (notch inset + bar height), in px.
 * Frames use this to reserve a strip so the uploaded screenshot sits *below* the
 * status bar instead of colliding with it. Must mirror the sizing math below.
 */
export function statusBarHeight(width: number, topInset = 0): number {
  return topInset + Math.round(28 * (width / 320));
}

/**
 * A stable, plausible clock time derived from a seed (e.g. a device id). Same seed
 * always yields the same time, so it doesn't flicker between renders or shift on
 * export — but different devices show different times instead of all reading 9:41.
 */
export function statusBarTime(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const hour = 7 + (h % 15); // 7..21, waking hours
  const minute = (h >> 4) % 60;
  return `${hour}:${minute.toString().padStart(2, '0')}`;
}

/** iOS-style status bar: time on the left, signal dots + wifi + battery on the right. */
export function StatusBar({ width, topInset = 0, color = '#0b0b0f', time = '9:41' }: Props) {
  // scale everything off the screen width so it reads right on any device size
  const s = width / 320;
  const font = Math.round(14 * s);
  const padX = Math.round(22 * s);
  const barH = Math.round(28 * s);
  const dot = Math.max(2, Math.round(3 * s));
  const gap = Math.max(1, Math.round(2 * s));

  return (
    <div
      className="pointer-events-none absolute left-0 right-0 z-20 flex items-center justify-between"
      style={{
        top: topInset,
        height: barH,
        paddingLeft: padX,
        paddingRight: padX,
        color,
      }}
    >
      <span style={{ fontSize: font, fontWeight: 600, letterSpacing: 0.2 }}>
        {time}
      </span>

      <div className="flex items-center" style={{ gap: Math.round(6 * s) }}>
        {/* empty signal — four dots */}
        <div className="flex items-center" style={{ gap }}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              style={{
                width: dot,
                height: dot,
                borderRadius: '50%',
                border: `${Math.max(1, Math.round(s))}px solid currentColor`,
                background: 'transparent',
              }}
            />
          ))}
        </div>

        <WifiIcon size={Math.round(16 * s)} />
        <BatteryIcon size={Math.round(24 * s)} />
      </div>
    </div>
  );
}

function WifiIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 18.5a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2z" />
      <path d="M12 13.2c1.7 0 3.3.66 4.5 1.85l-1.6 1.6A4.1 4.1 0 0012 16.4c-1.1 0-2.13.44-2.9 1.25l-1.6-1.6A6.36 6.36 0 0112 13.2z" />
      <path d="M12 8.4c3 0 5.83 1.17 7.95 3.28l-1.6 1.6A9.06 9.06 0 0012 11.2c-2.5 0-4.85.97-6.35 2.48l-1.6-1.6A11.31 11.31 0 0112 8.4z" />
    </svg>
  );
}

function BatteryIcon({ size }: { size: number }) {
  const w = size;
  const h = size * 0.5;
  return (
    <svg width={w} height={h} viewBox="0 0 26 13" fill="none">
      <rect
        x="0.5"
        y="0.5"
        width="22"
        height="12"
        rx="3"
        stroke="currentColor"
        strokeOpacity="0.4"
      />
      <rect x="2" y="2" width="15" height="9" rx="1.5" fill="currentColor" />
      <path
        d="M24 4.5v4a1.8 1.8 0 000-4z"
        fill="currentColor"
        fillOpacity="0.4"
      />
    </svg>
  );
}
