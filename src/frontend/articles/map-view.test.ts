import { expect, test } from "vitest";
import { MAP } from "./map-layout";
import { inside, zoomed } from "./map-view";

test("half of the map stays on the screen, however far it is dragged", () => {
  expect(inside({ x: 9999, y: 0, zoom: 1 })).toEqual({ x: MAP.width / 2, y: 0, zoom: 1 });
  expect(inside({ x: 0, y: -9999, zoom: 1 })).toEqual({ x: 0, y: -MAP.height / 2, zoom: 1 });
});

test("zooming out around the edge doesn't leave the map", () => {
  const edge = inside({ x: 9999, y: 400, zoom: 4 });
  const { x, zoom } = zoomed(edge, 1 / 2, { x: edge.x, y: 450 });
  expect(x + MAP.width / zoom / 2).toBeLessThanOrEqual(MAP.width);
});
