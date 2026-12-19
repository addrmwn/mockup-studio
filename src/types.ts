export type DeviceType = 'iphone' | 'android' | 'tablet' | 'desktop';

export interface DeviceSpec {
  type: DeviceType;
  label: string;
  sublabel: string;
  /** logical screen size in px (portrait) */
  screenWidth: number;
  screenHeight: number;
  /** outer bezel thickness in px */
  bezel: number;
  /** outer frame corner radius in px */
  frameRadius: number;
  /** inner screen corner radius in px */
  screenRadius: number;
  hasNotch: boolean;
  hasHomeIndicator: boolean;
}

export interface Transform3D {
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
  x: number;
  y: number;
}

export interface DeviceInstance {
  id: string;
  type: DeviceType;
  screenshot: string | null; // dataURL
  transform: Transform3D;
  showFrame: boolean;
  /** draw our synthetic status bar (clock/wifi/battery). Off by default because
   * most uploaded screenshots already include their own status bar. */
  showStatusBar: boolean;
  locked?: boolean;
  hidden?: boolean;
}

export type BackgroundType = 'solid' | 'gradient';

export interface Background {
  type: BackgroundType;
  /** solid color OR css gradient string */
  value: string;
}

export type TextAlign = 'left' | 'center' | 'right';

export type TextPreset = 'eyebrow' | 'heading' | 'sub';

export interface TextLayer {
  id: string;
  text: string;
  color: string;
  fontSize: number;
  top: number; // % from top of canvas
  left: number; // % from left of canvas
  fontFamily: string;
  fontWeight: number;
  align: TextAlign;
  letterSpacing?: number; // px
  lineHeight?: number; // unitless multiplier
  opacity?: number; // 0–1
  rotation?: number; // deg
  preset?: TextPreset;
  width?: number | null; // px box width (null = max-content)
  locked?: boolean;
  hidden?: boolean;
}

export type ImageFit = 'contain' | 'cover' | 'stretch';

export interface ImageLayer {
  id: string;
  src: string; // dataURL
  /** % of canvas: centre position */
  left: number;
  top: number;
  /** % of canvas: box size */
  width: number;
  height: number;
  rotation: number; // deg
  opacity: number; // 0–1
  fit: ImageFit;
  locked?: boolean;
  hidden?: boolean;
}

export type ShapeKind = 'circle' | 'capsule' | 'rect';

export interface ShapeLayer {
  id: string;
  kind: ShapeKind;
  color: string;
  colorAlpha: number; // 0–1 applied to solid colour
  glow: boolean; // render as blurred glow
  blur: number; // px, when glow
  backdropBlur: number; // px glass blur behind the shape
  border: boolean;
  borderWidth: number;
  borderColor: string;
  borderColorAlpha: number;
  shadow: boolean;
  shadowBlur: number;
  shadowY: number;
  shadowAlpha: number;
  left: number; // % of canvas (centre)
  top: number;
  width: number; // % of canvas
  height: number; // % of canvas
  rotation: number;
  opacity: number; // 0–1
  locked?: boolean;
  hidden?: boolean;
}

/** Shared visual style for chips, chip rows and (partially) shapes. */
export interface ChipStyle {
  color: string; // text colour
  bg: string; // hex solid OR gradient stop 1
  bgOpacity: number; // 0–1 alpha applied to bg (solid and gradient)
  gradient: boolean;
  bg2: string; // gradient stop 2
  gradientDir: 'horizontal' | 'vertical' | 'diagonal';
  fontSize: number;
  paddingX: number;
  paddingY: number;
  border: boolean;
  borderWidth: number;
  borderColor: string;
  borderColorAlpha: number;
  backdropBlur: number; // px, 0 = off
  shadow: boolean;
  shadowBlur: number;
  shadowY: number;
  shadowAlpha: number; // 0–1
}

export const DEFAULT_CHIP_STYLE: ChipStyle = {
  color: '#ffffff',
  bg: '#111827',
  bgOpacity: 0.85,
  gradient: false,
  bg2: '#4f46e5',
  gradientDir: 'diagonal',
  fontSize: 36,
  paddingX: 36,
  paddingY: 18,
  border: false,
  borderWidth: 1.5,
  borderColor: '#ffffff',
  borderColorAlpha: 0.25,
  backdropBlur: 0,
  shadow: false,
  shadowBlur: 24,
  shadowY: 8,
  shadowAlpha: 0.25,
};

/** One-click chip style presets. */
export const CHIP_PRESETS: Record<string, Partial<ChipStyle>> = {
  Glass: {
    bg: '#ffffff',
    bgOpacity: 0.18,
    gradient: false,
    backdropBlur: 12,
    border: true,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    borderColorAlpha: 0.25,
    color: '#ffffff',
    shadow: false,
  },
  Solid: {
    bg: '#111827',
    bgOpacity: 1,
    gradient: false,
    backdropBlur: 0,
    border: false,
    shadow: false,
    color: '#ffffff',
  },
  Outline: {
    bg: '#ffffff',
    bgOpacity: 0,
    gradient: false,
    backdropBlur: 0,
    border: true,
    borderWidth: 2,
    borderColor: '#ffffff',
    borderColorAlpha: 1,
    color: '#ffffff',
    shadow: false,
  },
  Shadow: {
    bg: '#ffffff',
    bgOpacity: 0.9,
    gradient: false,
    backdropBlur: 0,
    border: false,
    shadow: true,
    shadowBlur: 24,
    shadowY: 8,
    shadowAlpha: 0.25,
    color: '#111827',
  },
};

export interface ChipLayer {
  id: string;
  text: string;
  style: ChipStyle;
  /** % of canvas: centre position of the chip */
  left: number;
  top: number;
  /** scale multiplier applied by resize handles (text stays crisp) */
  scale: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
}

/** A horizontal row of chips that drags as one group; one shared style. */
export interface ChipRowLayer {
  id: string;
  chips: string[]; // per-chip text
  style: ChipStyle;
  gap: number; // px between chips
  left: number; // % of canvas (centre of the whole row)
  top: number;
  scale: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
}

/** Any object on a frame that the layer panel / canvas selection can target. */
export type LayerType = 'image' | 'chip' | 'chipRow' | 'shape' | 'text' | 'device';

/** Discriminated union of all free-floating objects (everything but devices). */
export type CanvasObject =
  | { kind: 'image'; layer: ImageLayer }
  | { kind: 'chip'; layer: ChipLayer }
  | { kind: 'chipRow'; layer: ChipRowLayer }
  | { kind: 'shape'; layer: ShapeLayer }
  | { kind: 'text'; layer: TextLayer };

/** Legacy single-title shape kept for migrating old documents. */
export interface TitleConfig {
  text: string;
  color: string;
  fontSize: number;
  top: number;
}

export interface Frame {
  id: string;
  background: Background;
  texts: TextLayer[];
  devices: DeviceInstance[];
  images?: ImageLayer[];
  chips?: ChipLayer[];
  chipRows?: ChipRowLayer[];
  shapes?: ShapeLayer[];
}

export const FONT_FAMILIES = [
  'Inter',
  'Poppins',
  'Montserrat',
  'Roboto',
  'Playfair Display',
  'Oswald',
] as const;

export const FONT_WEIGHTS: { label: string; value: number }[] = [
  { label: 'Regular', value: 400 },
  { label: 'Semibold', value: 600 },
  { label: 'Bold', value: 700 },
  { label: 'Extrabold', value: 800 },
];

export interface CanvasPreset {
  name: string;
  width: number;
  height: number;
}

export interface CanvasConfig {
  presetName: string; // matches CanvasPreset.name or 'Auto (Device)'
  width: number;
  height: number;
}

export const DEFAULT_TRANSFORM: Transform3D = {
  rotateX: 0,
  rotateY: 0,
  rotateZ: 0,
  scale: 1,
  x: 0,
  y: 0,
};

/** Palette shared by background, chip and shape pickers. */
export const COLOR_PALETTE = [
  '#4f46e5',
  '#4338ca',
  '#7c3aed',
  '#db2777',
  '#dc2626',
  '#ea580c',
  '#16a34a',
  '#0891b2',
  '#0f172a',
  '#111827',
  '#f8fafc',
  '#e2e8f0',
];

export const TEXT_PRESETS: Record<
  TextPreset,
  { label: string; fontSize: number; fontWeight: number; letterSpacing: number; uppercase: boolean }
> = {
  eyebrow: { label: 'Eyebrow', fontSize: 24, fontWeight: 600, letterSpacing: 8, uppercase: true },
  heading: { label: 'Heading', fontSize: 88, fontWeight: 800, letterSpacing: 0, uppercase: false },
  sub: { label: 'Sub', fontSize: 44, fontWeight: 400, letterSpacing: 0, uppercase: false },
};
