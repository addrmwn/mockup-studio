import { toCanvas } from 'html-to-image';

// A 1x1 fully transparent PNG. When an image fails to fetch (missing object,
// 403, CORS), html-to-image swaps in this placeholder instead of throwing —
// which keeps the canvas untainted so toDataURL() still works. Hand-built
// (filter 0, RGBA all zero): a malformed base64 here decodes as an OPAQUE
// pixel in Chrome and failed exports show a solid box instead of a hole.
const TRANSPARENT_PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=';

function download(dataUrl: string, fileName: string) {
  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  link.click();
}

/**
 * Count images inside `root` that finished loading but have no pixels — i.e.
 * broken sources (missing storage object, 403, CORS). A loaded-but-empty image
 * has complete === true and naturalWidth === 0.
 */
export function countBrokenImages(root: HTMLElement): number {
  return Array.from(root.querySelectorAll('img')).filter(
    (img) => img.complete && img.naturalWidth === 0,
  ).length;
}

/* ------------------------------------------------------------------ */
/*  Backdrop blur export (pre-render strategy)                         */
/* ------------------------------------------------------------------ */

/**
 * Show/hide every backdrop-blurred chip. Returns the previous display values
 * so the caller can restore them (chips without blur stay untouched — they
 * don't affect the plate).
 */
function hideBlurredChips(
  root: HTMLElement,
  hide: boolean,
  prev?: { el: HTMLElement; display: string }[],
): { el: HTMLElement; display: string }[] {
  if (!hide) {
    prev?.forEach(({ el, display }) => {
      el.style.display = display;
    });
    return [];
  }
  const hidden: { el: HTMLElement; display: string }[] = [];
  root.querySelectorAll<HTMLElement>('[data-chip-render]').forEach((el) => {
    const bf = el.style.backdropFilter || (el.style as unknown as Record<string, string>).webkitBackdropFilter;
    if (!/blur\(([1-9][\d.]*)px\)/.test(bf ?? '')) return; // no real blur → keep
    hidden.push({ el, display: el.style.display });
    el.style.display = 'none';
  });
  return hidden;
}

interface BlurPatch {
  /** chip rect in export-canvas px */
  x: number;
  y: number;
  w: number;
  h: number;
  /** corner radius for the pill clip */
  radius: number;
  /** backdrop blur radius in export px */
  blur: number;
  /** chip fill alpha (1 - alpha = how much backdrop shows through) */
  bgOpacity: number;
}

/**
 * Find every rendered glass chip and return its geometry in export pixels.
 * `scale` converts canvas px → export px.
 */
function collectBackdropBlurPatches(root: HTMLElement, scale: number): BlurPatch[] {
  const patches: BlurPatch[] = [];
  root.querySelectorAll<HTMLElement>('[data-chip-render]').forEach((el) => {
    const bf = el.style.backdropFilter || (el.style as unknown as Record<string, string>).webkitBackdropFilter;
    const m = /blur\(([\d.]+)px\)/.exec(bf ?? '');
    if (!m || parseFloat(m[1]) <= 0) return;
    const blur = parseFloat(m[1]);
    const bgOpacity = parseFloat(el.dataset.chipBgOpacity ?? '1');
    const r = el.getBoundingClientRect();
    const rootR = root.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    patches.push({
      x: (r.left - rootR.left) * scale,
      y: (r.top - rootR.top) * scale,
      w: r.width * scale,
      h: r.height * scale,
      radius: (r.height * scale) / 2, // full pill
      blur: blur * scale,
      bgOpacity,
    });
  });
  return patches;
}

/**
 * Composite the blurred backdrop under each glass chip's translucent fill.
 *
 * html-to-image serialises through SVG foreignObject which DROPS
 * backdrop-filter, so in the full render the chip fill is composited over the
 * UN-blurred backdrop. With fill alpha f: full = f·fill + (1-f)·plate, while
 * the preview wants out = f·fill + (1-f)·blur(plate). Rearranged:
 * out = full + (1-f)·(blur − plate) — a per-pixel correction that keeps the
 * chip's border, text and shadow (opaque in both renders) exactly intact.
 */
function applyBackdropBlur(
  canvas: HTMLCanvasElement,
  plate: HTMLCanvasElement,
  patches: BlurPatch[],
) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pctx = plate.getContext('2d', { willReadFrequently: true });
  if (!ctx || !pctx) return;

  for (const p of patches) {
    const x0 = Math.max(0, Math.floor(p.x));
    const y0 = Math.max(0, Math.floor(p.y));
    const x1 = Math.min(canvas.width, Math.ceil(p.x + p.w));
    const y1 = Math.min(canvas.height, Math.ceil(p.y + p.h));
    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) continue;

    // blurred backdrop sample from the chip-free plate, with overscan so the
    // blur near the pill edge sees surrounding pixels instead of clamping
    const ov = Math.ceil(p.blur * 2);
    const sx = Math.max(0, x0 - ov);
    const sy = Math.max(0, y0 - ov);
    const sw = Math.min(plate.width - sx, w + ov * 2);
    const sh = Math.min(plate.height - sy, h + ov * 2);
    const scratch = document.createElement('canvas');
    scratch.width = w;
    scratch.height = h;
    const sctx = scratch.getContext('2d')!;
    sctx.filter = `blur(${p.blur}px)`;
    sctx.drawImage(plate, sx, sy, sw, sh, -(x0 - sx), -(y0 - sy), sw, sh);

    const fullData = ctx.getImageData(x0, y0, w, h);
    const plateData = pctx.getImageData(x0, y0, w, h);
    const blurData = sctx.getImageData(0, 0, w, h);

    const k = 1 - p.bgOpacity;
    const fd = fullData.data;
    const pd = plateData.data;
    const bd = blurData.data;
    for (let i = 0; i < fd.length; i += 4) {
      fd[i] = clamp255(fd[i] + k * (bd[i] - pd[i]));
      fd[i + 1] = clamp255(fd[i + 1] + k * (bd[i + 1] - pd[i + 1]));
      fd[i + 2] = clamp255(fd[i + 2] + k * (bd[i + 2] - pd[i + 2]));
    }

    // clip the correction to the pill shape with a soft mask
    const mask = document.createElement('canvas');
    mask.width = w;
    mask.height = h;
    const mctx = mask.getContext('2d')!;
    mctx.fillStyle = '#fff';
    const rad = Math.min(p.radius, p.w / 2, p.h / 2);
    mctx.beginPath();
    mctx.moveTo(p.x - x0 + rad, p.y - y0);
    mctx.arcTo(p.x - x0 + p.w, p.y - y0, p.x - x0 + p.w, p.y - y0 + p.h, rad);
    mctx.arcTo(p.x - x0 + p.w, p.y - y0 + p.h, p.x - x0, p.y - y0 + p.h, rad);
    mctx.arcTo(p.x - x0, p.y - y0 + p.h, p.x - x0, p.y - y0, rad);
    mctx.arcTo(p.x - x0, p.y - y0, p.x - x0 + p.w, p.y - y0, rad);
    mctx.closePath();
    mctx.fill();
    const md = mctx.getImageData(0, 0, w, h).data;
    // snapshot the corrected pixels so we can blend corrected↔original by mask
    const corrected = new Uint8ClampedArray(fd);
    for (let i = 0; i < fd.length; i += 4) {
      const a = md[i + 3] / 255; // 1 inside the pill, 0 outside
      fd[i] = corrected[i] * a + fd[i] * (1 - a);
      fd[i + 1] = corrected[i + 1] * a + fd[i + 1] * (1 - a);
      fd[i + 2] = corrected[i + 2] * a + fd[i + 2] * (1 - a);
    }

    ctx.putImageData(fullData, x0, y0);
  }
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

interface StripExportOptions {
  /** number of frames laid out left-to-right in the strip */
  frameCount: number;
  /** unscaled css width of a single frame (true canvas px) */
  frameWidth: number;
  /** unscaled css height of the strip (true canvas px) */
  frameHeight: number;
  /** filename for a given frame index */
  fileName: (index: number) => string;
  /** export only this frame; omit to export all */
  onlyIndex?: number;
  /** upscale factor for crisper output */
  pixelRatio?: number;
}

/**
 * Renders the whole side-by-side strip once, then crops each frame's slice out
 * of it. Because the render covers the full strip, a device that spills across
 * a cut is captured in both the frame it starts in and the one it bleeds into.
 */
export async function exportStripToFrames(
  strip: HTMLElement,
  opts: StripExportOptions,
): Promise<{ brokenImages: number; exported: number; failed: number }> {
  // Ensure web fonts are loaded before rendering, otherwise html-to-image
  // embeds a fallback system font and the export text looks wrong.
  if (document.fonts?.ready) await document.fonts.ready;

  // Give React one animation frame to flush the state changes made right
  // before export (selection outlines removed, active-frame outline hidden).
  // html-to-image clones the DOM as soon as it resumes, and that clone can run
  // before React commits scheduled updates — the wait makes the chrome-hiding
  // deterministic instead of racy.
  await new Promise((resolve) => requestAnimationFrame(resolve));

  // Detect broken images before render so we can warn the user afterwards.
  const brokenImages = countBrokenImages(strip);

  // Prewarm every image through a CORS fetch that bypasses the HTTP cache
  // (cache: 'reload'). A CDN edge may hold a cached copy WITHOUT CORS headers
  // (poisoned before the bucket CORS was fixed); html-to-image re-fetches each
  // <img> src and would silently get that stale entry, swap in the placeholder,
  // and the layer exports as an opaque box. 'reload' forces revalidation and
  // stores a CORS-clean copy under the same cache key.
  await Promise.allSettled(
    Array.from(strip.querySelectorAll('img'))
      .map((img) => img.currentSrc || img.src)
      .filter((src) => /^https?:/i.test(src))
      .map((src) => fetch(src, { mode: 'cors', cache: 'reload' })),
  );

  // Bake every 3D-transformed device node into a flat matrix3d() before
  // render. html-to-image serialises transforms through SVG foreignObject,
  // which cannot correctly flatten perspective + preserve-3d chains — devices
  // get ghosted/offset duplicates in the output. getComputedStyle().transform
  // resolves the full chain into a single matrix, and for one node the visual
  // result is identical. Nodes are restored in a finally block.
  const patched: { el: HTMLElement; original: string; originalStyle: string }[] = [];
  strip.querySelectorAll<HTMLElement>('[data-device-transform]').forEach((el) => {
    const computed = getComputedStyle(el).transform;
    if (!computed || computed === 'none') return;
    patched.push({
      el,
      original: el.style.transform,
      originalStyle: el.style.transformStyle,
    });
    el.style.transform = computed;
    el.style.transformStyle = 'flat';
  });
  try {
    return await renderStrip(strip, opts, brokenImages);
  } finally {
    patched.forEach(({ el, original, originalStyle }) => {
      el.style.transform = original;
      el.style.transformStyle = originalStyle;
    });
  }
}

async function renderStrip(
  strip: HTMLElement,
  {
    frameCount,
    frameWidth,
    frameHeight,
    fileName,
    onlyIndex,
    pixelRatio = 1,
  }: StripExportOptions,
  brokenImages: number,
): Promise<{ brokenImages: number; exported: number; failed: number }> {
  // NO cacheBust: it appends a query param (?t=…) to every image URL, which
  // changes what the browser fetches. Screenshots use unique UUID keys, so
  // there's nothing to bust anyway.
  // Backdrop blur export (strategy b, two-pass): html-to-image serialises
  // through SVG foreignObject which DROPS backdrop-filter, so glass chips
  // would export as plain translucent boxes. Pass 1 renders the strip with
  // blurred chips hidden → a clean backdrop plate. Pass 2 renders normally.
  // For each blurred chip we then apply the per-pixel correction derived from
  // the plate so the composited fill sits over the BLURRED backdrop, matching
  // the preview.
  const hasBlurredChips = strip.querySelectorAll('[data-chip-render]').length > 0;
  let plate: HTMLCanvasElement | null = null;
  if (hasBlurredChips) {
    const hidden = hideBlurredChips(strip, true);
    try {
      plate = await toCanvas(strip, {
        pixelRatio,
        imagePlaceholder: TRANSPARENT_PIXEL,
      });
    } finally {
      hideBlurredChips(strip, false, hidden);
    }
  }

  const full = await toCanvas(strip, {
    pixelRatio,
    imagePlaceholder: TRANSPARENT_PIXEL,
  });

  // composite the pre-blurred backdrop under each blurred chip
  if (plate) {
    const exportScale = full.width / (frameWidth * frameCount);
    const patches = collectBackdropBlurPatches(strip, exportScale);
    applyBackdropBlur(full, plate, patches);
  }

  // map the rendered canvas back onto strip layout coordinates (dividers are
  // zero-width in layout, so total layout width is frameWidth * frameCount)
  const scaleX = full.width / (frameWidth * frameCount);
  const scaleY = full.height / frameHeight;
  const outW = Math.round(frameWidth * scaleX);
  const outH = Math.round(frameHeight * scaleY);

  const indices =
    onlyIndex != null ? [onlyIndex] : Array.from({ length: frameCount }, (_, i) => i);

  // Export each frame independently so one bad frame (e.g. a tainted-canvas
  // SecurityError from toDataURL) can't abort the whole batch. If every frame
  // fails, rethrow the first error so the caller can show the CORS/taint hint.
  let exported = 0;
  let firstError: unknown = null;
  for (const i of indices) {
    try {
      const out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      const ctx = out.getContext('2d');
      if (!ctx) continue;
      ctx.drawImage(full, Math.round(i * frameWidth * scaleX), 0, outW, outH, 0, 0, outW, outH);
      download(out.toDataURL('image/png'), fileName(i));
      exported++;
    } catch (err) {
      if (firstError == null) firstError = err;
    }
  }

  const failed = indices.length - exported;
  if (exported === 0 && firstError != null) throw firstError;

  return { brokenImages, exported, failed };
}
