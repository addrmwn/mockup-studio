import type { DeviceSpec, DeviceType } from '../types';

export const DEVICE_SPECS: Record<DeviceType, DeviceSpec> = {
  iphone: {
    type: 'iphone',
    label: 'iPhone',
    sublabel: '16 Pro Max',
    screenWidth: 320,
    screenHeight: 692,
    bezel: 12,
    frameRadius: 56,
    screenRadius: 44,
    hasNotch: true,
    hasHomeIndicator: true,
  },
  android: {
    type: 'android',
    label: 'Android',
    sublabel: 'S25 Ultra',
    screenWidth: 320,
    screenHeight: 700,
    bezel: 9,
    frameRadius: 40,
    screenRadius: 32,
    hasNotch: false,
    hasHomeIndicator: false,
  },
  tablet: {
    type: 'tablet',
    label: 'Tablet',
    sublabel: 'iPad Pro',
    screenWidth: 520,
    screenHeight: 692,
    bezel: 16,
    frameRadius: 40,
    screenRadius: 24,
    hasNotch: false,
    hasHomeIndicator: true,
  },
  desktop: {
    type: 'desktop',
    label: 'Desktop',
    sublabel: 'MacBook',
    screenWidth: 760,
    screenHeight: 476,
    bezel: 14,
    frameRadius: 20,
    screenRadius: 8,
    hasNotch: true,
    hasHomeIndicator: false,
  },
};

export const DEVICE_ORDER: DeviceType[] = [
  'iphone',
  'android',
  'tablet',
  'desktop',
];
