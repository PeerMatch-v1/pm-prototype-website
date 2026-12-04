import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { LABEL_SIZE, MAP, type Point } from "./map-layout";
import { inside, MAX_ZOOM, revealing, zoomed, type View } from "./map-view";

/** A shorter move is a click, not a drag. */
const DRAG = 4;

type Props = {
  label: string;
  /** The map moves to show this point when it changes. */
  focus?: Point;
  tooltip?: ReactNode;
  /** Receive the `data-id` of a mark. */
  onHover: (id?: string) => void;
  onPick: (id: string) => void;
  children: ReactNode;
};

/** A drawing to zoom and drag. */
export function MapCanvas({ label, focus, tooltip, onHover, onPick, children }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ start: Point; last: Point; moved: boolean }>(undefined);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [pointer, setPointer] = useState<Point>({ x: 0, y: 0 });
  const [shown, setShown] = useState<Point>();

  if (focus !== shown) {
    setShown(focus);
    if (focus) setView(revealing(view, focus));
    // Undoes the move that made room for the open article.
    else if (view.zoom === 1) setView({ x: 0, y: 0, zoom: 1 });
  }

  // React can't stop the page from scrolling, because it listens passively.
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const around = toMap(element!, { x: event.clientX, y: event.clientY });
      setView((old) => zoomed(old, Math.exp(-event.deltaY * 0.002), around));
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    // Following a second finger too would make the map jump between them.
    if (!event.isPrimary) return;
    const here = { x: event.clientX, y: event.clientY };
    const { left, top } = event.currentTarget.getBoundingClientRect();
    setPointer({ x: here.x - left, y: here.y - top });

    const dragging = drag.current;
    if (!dragging || event.buttons === 0) return onHover(idOf(event.target));
    if (!dragging.moved && Math.hypot(here.x - dragging.start.x, here.y - dragging.start.y) < DRAG) return;
    if (!dragging.moved) event.currentTarget.setPointerCapture(event.pointerId);
    const from = toMap(event.currentTarget, dragging.last);
    const to = toMap(event.currentTarget, here);
    setView((old) => inside({ ...old, x: old.x + from.x - to.x, y: old.y + from.y - to.y }));
    drag.current = { ...dragging, last: here, moved: true };
  }

  const zoomCenter = (by: number) =>
    setView((old) =>
      zoomed(old, by, { x: old.x + MAP.width / old.zoom / 2, y: old.y + MAP.height / old.zoom / 2 }),
    );

  return (
    <div className="ar-canvas">
      <svg
        ref={svg}
        role="img"
        aria-label={label}
        viewBox={`${view.x} ${view.y} ${MAP.width / view.zoom} ${MAP.height / view.zoom}`}
        style={{ "--zoom": view.zoom, "--label-size": `${LABEL_SIZE}px` } as CSSProperties}
        onPointerDown={(event) => {
          if (!event.isPrimary) return;
          const start = { x: event.clientX, y: event.clientY };
          drag.current = { start, last: start, moved: false };
        }}
        onPointerMove={onPointerMove}
        onPointerLeave={() => onHover(undefined)}
        onClick={(event) => {
          const id = idOf(event.target);
          if (id && !drag.current?.moved) onPick(id);
        }}
      >
        {children}
      </svg>
      {tooltip && (
        <div className="ar-tooltip" style={{ left: pointer.x, top: pointer.y }}>
          {tooltip}
        </div>
      )}
      <div className="ar-zoom">
        <button type="button" aria-label="Zoom in" disabled={view.zoom === MAX_ZOOM} onClick={() => zoomCenter(1.6)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" disabled={view.zoom === 1} onClick={() => zoomCenter(1 / 1.6)}>
          −
        </button>
      </div>
    </div>
  );
}

const idOf = (target: EventTarget) => (target instanceof SVGElement ? target.dataset.id : undefined);

function toMap(svg: SVGSVGElement, { x, y }: Point): Point {
  return new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()?.inverse());
}
