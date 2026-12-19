import type { CanvasPreset } from '../types';

export const AUTO_PRESET = 'Auto (Device)';

export interface CanvasSize {
  width: number;
  height: number;
}

export interface AppStoreVariant {
  name: string;
  hint: string;
  sizes: CanvasSize[];
}

export const APP_STORE_VARIANTS: AppStoreVariant[] = [
  {
    name: 'Header',
    hint: 'Drag and drop to add assets or choose from your Asset Library. Supported sizes include 5244 × 2950px and 3840 × 1646px.',
    sizes: [
      { width: 5244, height: 2950 },
      { width: 3840, height: 1646 },
    ],
  },
  {
    name: 'Search Results',
    hint: 'Drag and drop to add assets or choose from your Asset Library. Supported sizes include 5244 × 2950px, 3840 × 2560px and 1920 × 1280px.',
    sizes: [
      { width: 5244, height: 2950 },
      { width: 3840, height: 2560 },
      { width: 1920, height: 1280 },
    ],
  },
  {
    name: 'App Previews & Screenshots',
    hint: 'For app previews, supported sizes include 1920 × 886px and 886 × 1920px. For app screenshots, supported sizes include 2556 × 1179px, 1179 × 2556px, 2622 × 1206px and 1206 × 2622px.',
    sizes: [
      { width: 1920, height: 886 },
      { width: 886, height: 1920 },
      { width: 2556, height: 1179 },
      { width: 1179, height: 2556 },
      { width: 2622, height: 1206 },
      { width: 1206, height: 2622 },
    ],
  },
];

export const CANVAS_PRESETS: CanvasPreset[] = [
  { name: 'Play Store', width: 1080, height: 1920 },
  { name: 'IG Post', width: 1080, height: 1080 },
  { name: 'IG Story/Reels', width: 1080, height: 1920 },
  { name: 'TikTok', width: 1080, height: 1920 },
  { name: 'Facebook Post', width: 1200, height: 630 },
  { name: 'Twitter/X', width: 1600, height: 900 },
  { name: 'IG Carousel', width: 1080, height: 1350 },
];
