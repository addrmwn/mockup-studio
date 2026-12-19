import { CHIP_PRESETS, type ChipStyle, type ShapeLayer } from '../types';

/** Convert #RRGGBB (or #RGB) + alpha 0–1 into a css color string. */
export function hexWithAlpha(hex: string, alpha: number): string {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** CSS background value for a chip style (solid or gradient, with alpha). */
export function cssChipBackground(style: ChipStyle): string {
  if (style.gradient) {
    const c1 = hexWithAlpha(style.bg, style.bgOpacity);
    const c2 = hexWithAlpha(style.bg2, style.bgOpacity);
    const dir =
      style.gradientDir === 'horizontal'
        ? '90deg'
        : style.gradientDir === 'vertical'
          ? '180deg'
          : '135deg';
    return `linear-gradient(${dir}, ${c1}, ${c2})`;
  }
  return hexWithAlpha(style.bg, style.bgOpacity);
}

/** CSS border shorthand, or undefined when the border is off. */
export function cssChipBorder(style: ChipStyle): string | undefined {
  if (!style.border) return undefined;
  return `${style.borderWidth}px solid ${hexWithAlpha(style.borderColor, style.borderColorAlpha)}`;
}

/** CSS shadow, or undefined when off. */
export function cssChipShadow(style: ChipStyle): string | undefined {
  if (!style.shadow) return undefined;
  return `0 ${style.shadowY}px ${style.shadowBlur}px ${hexWithAlpha('#000000', style.shadowAlpha)}`;
}

/** Apply a named preset to a style, returning a new style object. */
export function applyChipPreset(style: ChipStyle, preset: string): ChipStyle {
  const patch = CHIP_PRESETS[preset];
  if (!patch) return style;
  return { ...style, ...patch };
}

/**
 * Build the canvas2d fill for a chip/shape background. Returns null when the
 * background is fully transparent (nothing to paint).
 */
export function paintBackground(
  ctx: CanvasRenderingContext2D,
  style: ChipStyle,
  x: number,
  y: number,
  w: number,
  h: number,
): string | CanvasGradient | null {
  if (style.gradient) {
    const g =
      style.gradientDir === 'horizontal'
        ? ctx.createLinearGradient(x, y, x + w, y)
        : style.gradientDir === 'vertical'
          ? ctx.createLinearGradient(x, y, x, y + h)
          : ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, hexWithAlpha(style.bg, style.bgOpacity));
    g.addColorStop(1, hexWithAlpha(style.bg2, style.bgOpacity));
    return g;
  }
  if (style.bgOpacity <= 0) return null;
  return hexWithAlpha(style.bg, style.bgOpacity);
}

/** Rounded-rect path helper (radius = half height gives the full pill). */
export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Paint the shadow behind a pill/shape before its fill. */
export function paintShadow(
  ctx: CanvasRenderingContext2D,
  style: Pick<ChipStyle, 'shadow' | 'shadowBlur' | 'shadowY' | 'shadowAlpha'>,
) {
  if (!style.shadow) return;
  ctx.shadowColor = hexWithAlpha('#000000', style.shadowAlpha);
  ctx.shadowBlur = style.shadowBlur;
  ctx.shadowOffsetY = style.shadowY;
}

export function resetShadow(ctx: CanvasRenderingContext2D) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

/** Shape radius in px for a given kind and box. */
export function shapeRadius(kind: ShapeLayer['kind'], w: number, h: number): number {
  if (kind === 'circle') return Math.max(w, h) / 2;
  if (kind === 'capsule') return Math.min(w, h) / 2;
  return Math.min(12, w / 2, h / 2); // rect keeps a soft 12px corner
}
