import { FieldZone, ImageDimensions, Rect } from '../models/VersionPageModel';

// Same stray-click / too-small guard used by the coordinate-extraction POC
// this was ported from - a drag shorter than this on either axis is treated
// as an accidental click, not a real region.
export const MIN_ZONE_DIMENSION_PX = 8;

export const ZONE_PADDING_RATIO = 0.08;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

export function getPaddedZoneFraction(zone: FieldZone): Rect {
  const fracX = zone.x / zone.originalWidth;
  const fracY = zone.y / zone.originalHeight;
  const fracWidth = zone.width / zone.originalWidth;
  const fracHeight = zone.height / zone.originalHeight;

  const padX = fracWidth * ZONE_PADDING_RATIO;
  const padY = fracHeight * ZONE_PADDING_RATIO;

  const x = clamp(fracX - padX, 0, 1);
  const y = clamp(fracY - padY, 0, 1);
  const width = clamp(fracWidth + 2 * padX, 0, 1 - x);
  const height = clamp(fracHeight + 2 * padY, 0, 1 - y);

  return { x, y, width, height };
}

/**
 * Converts a rectangle expressed as FRACTIONS (0..1) of the rendered image
 * box into pixel coordinates on the ORIGINAL image.
 *
 * Working in fractions - rather than raw displayed pixels like the POC this
 * was ported from - means the caller only needs `img.getBoundingClientRect()`
 * at drag time (which reflects PageImageViewer's `transform: scale()` zoom)
 * to turn a mouse position into a fraction; the zoom factor cancels out
 * automatically instead of needing to be tracked separately.
 */
export function fractionRectToOriginal(fractionRect: Rect, original: ImageDimensions): Rect {
  const rawX = fractionRect.x * original.width;
  const rawY = fractionRect.y * original.height;
  const rawWidth = fractionRect.width * original.width;
  const rawHeight = fractionRect.height * original.height;

  return clampRectToBounds(
    {
      x: Math.round(rawX),
      y: Math.round(rawY),
      width: Math.round(rawWidth),
      height: Math.round(rawHeight),
    },
    original
  );
}

// Fixed, high-contrast palette so drawn zones stay visually distinguishable
// from each other (border on the canvas, label chip, and the matching row in
// PageZonesPanel all use the same color for a given zone index). Cycles once
// there are more zones than colors rather than growing unbounded.
const ZONE_COLORS = ['#1976d2', '#d81b60', '#2e7d32', '#f57c00', '#6a1b9a', '#00838f', '#c62828', '#5d4037'];

export function getZoneColor(index: number): string {
  return ZONE_COLORS[index % ZONE_COLORS.length];
}

export function clampRectToBounds(rect: Rect, bounds: ImageDimensions): Rect {
  const x = Math.max(0, Math.min(rect.x, bounds.width - 1));
  const y = Math.max(0, Math.min(rect.y, bounds.height - 1));
  const width = Math.max(1, Math.min(rect.width, bounds.width - x));
  const height = Math.max(1, Math.min(rect.height, bounds.height - y));

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}
