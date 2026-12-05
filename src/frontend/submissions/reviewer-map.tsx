"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useEffectEvent, useRef } from "react";
import { styleOf } from "./match";
import type { RankedReviewer } from "./reviewers";

const PIN_SIZE = 28;
const SMALL_MAP = 600;
const CLOSEST_FIT = 7;
const FARTHEST = 0;
const ZOOM_STEP = 0.5;

const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;
const OSM_CREDIT = '<a href="https://www.openstreetmap.org/copyright">&copy; OpenStreetMap contributors</a>';

/** MapTiler's map, or OpenStreetMap's own when there is no key. */
function addBackground(map: L.Map) {
  if (!MAPTILER_KEY) {
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM_CREDIT }).addTo(map);
    return;
  }
  L.tileLayer(`https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}{r}.png?key=${MAPTILER_KEY}`, {
    maxZoom: 19,
    attribution: `<a href="https://www.maptiler.com/copyright/">&copy; MapTiler</a> ${OSM_CREDIT}`,
  }).addTo(map);

  // MapTiler's free plan requires its logo.
  const logo = new L.Control({ position: "bottomleft" });
  logo.onAdd = () => {
    const link = L.DomUtil.create("a", "su-map__logo");
    link.href = "https://www.maptiler.com";
    link.innerHTML = '<img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler">';
    return link;
  };
  logo.addTo(map);
}

/** The space taken by what lies over the map: the legend, the buttons and, on large maps, the selected reviewer. */
function covered({ x: width }: L.Point) {
  if (width < SMALL_MAP) return { topLeft: L.point(20, 55), bottomRight: L.point(20, 40) };
  return { topLeft: L.point(40, 70), bottomRight: L.point(70, 120) };
}

/** Pushes overlapping pins apart, in pixels. */
function spread(points: L.Point[]) {
  // The small offsets give pins at the same spot a direction to go.
  const pins = points.map(({ x, y }, index) => L.point(x + Math.cos(index) / 2, y + Math.sin(index) / 2));
  for (let round = 0; round < 60; round++) {
    for (const [index, a] of pins.entries()) {
      for (const b of pins.slice(index + 1)) {
        const overlap = PIN_SIZE + 1 - a.distanceTo(b);
        if (overlap <= 0) continue;
        const push = b.subtract(a).multiplyBy(overlap / 2 / Math.max(a.distanceTo(b), 0.01));
        a.x -= push.x;
        a.y -= push.y;
        b.x += push.x;
        b.y += push.y;
      }
    }
  }
  return pins;
}

/** Shows every place, with its pin whole. */
function fitPlaces(map: L.Map, places: L.LatLng[]) {
  if (places.length === 0) return map.setView([10, -20], 2);
  const size = map.getSize();
  const { topLeft, bottomRight } = covered(size);
  const room = size.subtract(topLeft).subtract(bottomRight).subtract([PIN_SIZE, PIN_SIZE]);

  const pinsAt = (zoom: number) => L.bounds(spread(places.map((place) => map.project(place, zoom))));
  let zoom = CLOSEST_FIT;
  while (zoom > FARTHEST && !room.contains(pinsAt(zoom).getSize())) zoom -= ZOOM_STEP;

  const center = pinsAt(zoom).getCenter().add(bottomRight.subtract(topLeft).divideBy(2));
  map.setView(map.unproject(center, zoom), zoom, { animate: false });
}

function createPin(reviewer: RankedReviewer) {
  const { color, text } = styleOf(reviewer.match);
  const html = document.createElement("span");
  html.textContent = String(reviewer.rank);
  Object.assign(html.style, { background: color, color: text });
  const icon = L.divIcon({ className: "su-pin", html, iconSize: [PIN_SIZE, PIN_SIZE] });
  return L.marker([0, 0], { icon, title: `${reviewer.name}, ${reviewer.match.percentage}%` });
}

type Props = { reviewers: RankedReviewer[]; selected: string; onSelect: (id: string) => void };

/** The reviewers with a known location. Starts by fitting all of them. */
export default function ReviewerMap({ reviewers, selected, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const pins = useRef(new Map<string, L.Marker>());
  const places = useRef<L.LatLng[]>([]);
  const select = useEffectEvent(onSelect);

  useEffect(() => {
    // The wheel scrolls the page, which goes on below the map.
    const created = L.map(box.current!, { zoomControl: false, scrollWheelZoom: false, minZoom: FARTHEST, zoomSnap: ZOOM_STEP });
    addBackground(created);
    map.current = created;
    return () => {
      created.remove();
    };
  }, []);

  useEffect(() => {
    const located = reviewers.flatMap((reviewer) => {
      const { latitude, longitude } = reviewer.institution ?? {};
      if (latitude == null || longitude == null) return [];
      return { id: reviewer.id, place: L.latLng(latitude, longitude), pin: createPin(reviewer) };
    });
    const shown = map.current!;

    function arrange() {
      const points = spread(places.current.map((place) => shown.project(place)));
      located.forEach(({ pin }, index) => pin.setLatLng(shown.unproject(points[index])));
    }

    places.current = located.map(({ place }) => place);
    fitPlaces(shown, places.current);
    arrange();
    shown.on("zoomend", arrange);
    for (const { id, pin } of located) {
      pin.addTo(shown).on("click", () => select(id));
      pin.getElement()!.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        select(id);
      });
    }
    pins.current = new Map(located.map(({ id, pin }) => [id, pin]));

    return () => {
      shown.off("zoomend", arrange);
      for (const { pin } of located) pin.remove();
    };
  }, [reviewers]);

  useEffect(() => {
    for (const [id, pin] of pins.current) {
      pin.getElement()!.setAttribute("aria-pressed", String(id === selected));
      pin.setZIndexOffset(id === selected ? 1000 : 0);
    }
    const pin = pins.current.get(selected);
    if (pin) map.current!.panInside(pin.getLatLng(), { padding: [40, 40] });
  }, [reviewers, selected]);

  return (
    <>
      <div ref={box} className="su-map__canvas" />
      <div className="ar-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => map.current!.zoomIn()}>
          +
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => map.current!.zoomOut()}>
          −
        </button>
        <button type="button" aria-label="Show every reviewer" title="Show every reviewer" onClick={() => fitPlaces(map.current!, places.current)}>
          ⤢
        </button>
      </div>
    </>
  );
}
