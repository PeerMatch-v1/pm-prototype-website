"use client";
// PROTOTYPE, throw away. A small tile map, to avoid choosing a map library yet.
import { useEffect, useRef, useState } from "react";
import { percent, stepOf, type Reviewer } from "./recommend";

const TILE = 256;
const worldX = (lon: number, zoom: number) => ((lon + 180) / 360) * TILE * 2 ** zoom;
const worldY = (lat: number, zoom: number) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * TILE * 2 ** zoom;
};

type Inset = { top: number; right: number; bottom: number; left: number };
const INSET: Inset = { top: 40, right: 40, bottom: 40, left: 40 };
type Props = {
  reviewers: Reviewer[];
  selected?: string;
  onSelect: (id: string) => void;
  inset?: Inset;
  colorOf?: (match: number) => { color: string; text: string };
};

export function ReviewerMap({ reviewers, selected, onSelect, inset = INSET, colorOf = stepOf }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // Null while the map fits every reviewer. x and y go from 0 to 1 across the world.
  const [moved, setMoved] = useState<{ x: number; y: number; zoom: number } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const located = reviewers.flatMap((r) =>
    r.place ? [{ ...r, x: worldX(r.place.lon, 0) / TILE, y: worldY(r.place.lat, 0) / TILE }] : [],
  );

  function fit() {
    if (located.length === 0) return { x: 0.37, y: 0.54, zoom: 3 };
    const xs = located.map((p) => p.x);
    const ys = located.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const w = Math.max(50, size.w - inset.left - inset.right);
    const h = Math.max(50, size.h - inset.top - inset.bottom);
    let zoom = 7;
    while (zoom > 1 && ((x1 - x0) * TILE * 2 ** zoom > w || (y1 - y0) * TILE * 2 ** zoom > h)) zoom--;
    const world = TILE * 2 ** zoom;
    return {
      x: (x0 + x1) / 2 + (inset.right - inset.left) / 2 / world,
      y: (y0 + y1) / 2 + (inset.bottom - inset.top) / 2 / world,
      zoom,
    };
  }

  const view = moved ?? fit();
  const world = TILE * 2 ** view.zoom;
  const left = view.x * world - size.w / 2;
  const top = view.y * world - size.h / 2;

  const tiles = [];
  if (size.w > 0) {
    for (let x = Math.floor(left / TILE); x <= (left + size.w) / TILE; x++)
      for (let y = Math.max(0, Math.floor(top / TILE)); y <= Math.min(2 ** view.zoom - 1, (top + size.h) / TILE); y++)
        tiles.push({ x, y });
  }

  // Pins that would overlap push each other apart.
  const pins = located.map((person, i) => ({
    person,
    x: person.x * world - left + Math.cos(i) * 0.5,
    y: person.y * world - top + Math.sin(i) * 0.5,
  }));
  for (let round = 0; round < 60; round++)
    for (const [i, a] of pins.entries())
      for (const b of pins.slice(i + 1)) {
        const distance = Math.hypot(b.x - a.x, b.y - a.y) || 0.01;
        if (distance >= 27) continue;
        const push = (27 - distance) / 2 / distance;
        const [dx, dy] = [(b.x - a.x) * push, (b.y - a.y) * push];
        a.x -= dx;
        a.y -= dy;
        b.x += dx;
        b.y += dy;
      }

  const zoomBy = (by: number) => setMoved({ ...view, zoom: Math.min(12, Math.max(1, view.zoom + by)) });

  return (
    <div
      ref={box}
      className="pr-map"
      onPointerDown={(e) => {
        if ((e.target as Element).closest("button, a")) return;
        drag.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        setMoved({
          ...view,
          x: view.x - (e.clientX - drag.current.x) / world,
          y: view.y - (e.clientY - drag.current.y) / world,
        });
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      {tiles.map(({ x, y }) => {
        const n = 2 ** view.zoom;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${view.zoom}/${x}/${y}`}
            src={`https://tile.openstreetmap.org/${view.zoom}/${((x % n) + n) % n}/${y}.png`}
            alt=""
            draggable={false}
            style={{ left: Math.round(x * TILE - left), top: Math.round(y * TILE - top) }}
          />
        );
      })}
      {pins.map(({ person: p, x, y }) => {
        const step = colorOf(p.match);
        return (
          <button
            key={p.id}
            type="button"
            className="pr-pin"
            aria-pressed={p.id === selected}
            aria-label={`${p.name}, ${percent(p.match)} match`}
            title={`${p.name} · ${percent(p.match)} · ${p.place?.city ?? ""}`}
            style={{ left: x, top: y, background: step.color, color: step.text }}
            onClick={() => onSelect(p.id)}
          >
            {p.rank}
          </button>
        );
      })}
      <div className="pr-zoom" style={{ right: 12, top: 12 }}>
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-1)}>−</button>
        <button type="button" aria-label="Show every reviewer" title="Show every reviewer" onClick={() => setMoved(null)}>⤢</button>
      </div>
      <a className="pr-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap
      </a>
    </div>
  );
}
