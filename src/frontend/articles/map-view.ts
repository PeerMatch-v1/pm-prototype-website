import { MAP, type Point } from "./map-layout";

export const MAX_ZOOM = 8;

/** The part of the map on the screen, from its top left corner. */
export type View = Point & { zoom: number };

/** Keeps the middle of the screen on the map, so the map can't be lost. */
export function inside(view: View): View {
  const within = (start: number, size: number) => {
    const half = size / view.zoom / 2;
    return Math.min(size - half, Math.max(-half, start));
  };
  return { ...view, x: within(view.x, MAP.width), y: within(view.y, MAP.height) };
}

/** Zooms while the given point of the map stays where it is on the screen. */
export function zoomed(view: View, by: number, around: Point): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * by));
  if (zoom === 1) return { x: 0, y: 0, zoom };
  const ratio = view.zoom / zoom;
  return inside({ x: around.x - (around.x - view.x) * ratio, y: around.y - (around.y - view.y) * ratio, zoom });
}

/** Moves only as much as needed to show the point left of the open article. */
export function revealing(view: View, point: Point): View {
  const within = (start: number, value: number, size: number, from: number, to: number) =>
    Math.min(value - size * from, Math.max(value - size * to, start));
  return {
    ...view,
    x: within(view.x, point.x, MAP.width / view.zoom, 0.05, 0.6),
    y: within(view.y, point.y, MAP.height / view.zoom, 0.08, 0.92),
  };
}
