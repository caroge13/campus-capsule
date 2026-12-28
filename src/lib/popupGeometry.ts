/**
 * Pure positioning helpers for selected-place previews.
 * Keeps the whole popup inside the visible map while leaving the geographic
 * location visible whenever there is enough space beside or above it.
 */
export type PreviewPlacement = 'left' | 'right' | 'above' | 'below';
export type PreviewSize = { width: number; side: 'left' | 'right'; verticalFallback: boolean };
export type PreviewLayout = {
  left: number;
  top: number;
  placement: PreviewPlacement;
  connector: { left: number; top: number; length: number; angleRadians: number };
};
const EDGE = 12;
const GAP = 22;

export function choosePreviewSize(viewWidth: number, pinX: number): PreviewSize {
  const availableRight = viewWidth - pinX - GAP - EDGE;
  const availableLeft = pinX - GAP - EDGE;
  const side = availableRight >= availableLeft ? 'right' : 'left';
  const sideRoom = Math.max(availableRight, availableLeft);
  const verticalFallback = sideRoom < 190;
  const width = verticalFallback
    ? Math.min(318, viewWidth - EDGE * 2)
    : Math.min(320, sideRoom);
  return { width: Math.max(0, width), side, verticalFallback };
}

export function layoutPreview(
  viewWidth: number,
  viewHeight: number,
  pinX: number,
  pinY: number,
  cardWidth: number,
  cardHeight: number,
  sizing: PreviewSize,
): PreviewLayout {
  let left: number;
  let top: number;
  let placement: PreviewPlacement;
  if (sizing.verticalFallback) {
    left = Math.max(EDGE, Math.min(pinX - cardWidth / 2, viewWidth - cardWidth - EDGE));
    const fitsBelow = viewHeight - pinY - GAP - EDGE >= cardHeight;
    const fitsAbove = pinY - GAP - EDGE >= cardHeight;
    if (fitsBelow || (!fitsAbove && viewHeight - pinY >= pinY)) {
      top = Math.min(pinY + GAP, viewHeight - cardHeight - EDGE);
      placement = 'below';
    } else {
      top = Math.max(EDGE, pinY - GAP - cardHeight);
      placement = 'above';
    }
  } else {
    left = sizing.side === 'right' ? pinX + GAP : pinX - GAP - cardWidth;
    top = Math.max(EDGE, Math.min(pinY - cardHeight / 2, viewHeight - cardHeight - EDGE));
    placement = sizing.side;
  }
  // Final safety clamp also handles browsers whose font rendering changes the
  // popup height between measurements.
  left = Math.max(EDGE, Math.min(left, viewWidth - cardWidth - EDGE));
  top = Math.max(EDGE, Math.min(top, viewHeight - cardHeight - EDGE));
  const nearX = Math.max(left + 14, Math.min(pinX, left + cardWidth - 14));
  const nearY = Math.max(top + 15, Math.min(pinY, top + cardHeight - 15));
  const targetX = placement === 'right' ? left : placement === 'left' ? left + cardWidth : nearX;
  const targetY = placement === 'above' ? top + cardHeight : placement === 'below' ? top : nearY;
  const dx = targetX - pinX;
  const dy = targetY - pinY;
  return {
    left, top, placement,
    connector: { left: pinX, top: pinY, length: Math.hypot(dx, dy), angleRadians: Math.atan2(dy, dx) },
  };
}
