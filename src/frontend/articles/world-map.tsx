"use client";
import {
  GeoJSONSource,
  LngLatBounds,
  Map as MapLibre,
  NavigationControl,
  prewarm,
  setWorkerUrl,
  type ExpressionSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./world-map.css";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { arc, type Link, type Spot } from "./geo";

// Turbopack can't bundle MapLibre's worker, so public/ serves a copy of it, made on install.
setWorkerUrl("/maplibre-worker.mjs");
// Keeps the workers when a map is removed, as React does once in development.
prewarm();

const KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;
const STYLE = KEY
  ? `https://api.maptiler.com/maps/dataviz-light/style.json?key=${KEY}`
  : "https://demotiles.maplibre.org/style.json";
const FONT = KEY ? ["Noto Sans Bold"] : ["Open Sans Semibold"];

/** The color, almost see-through. */
function faint(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${r},${g},${b},0.25)`;
}

/** How a spot or a link is drawn: brought forward, normal, or faded. */
export type State = "lit" | "normal" | "dim";

type Props = {
  spots: Spot[];
  stateOf?: (spot: Spot) => State;
  links?: Link[];
  linkStateOf?: (link: Link) => State;
  /** Groups close spots into one circle with their total. */
  cluster?: boolean;
  selected?: string;
  onHover?: (name?: string) => void;
  onPick?: (name: string) => void;
  /** Places to draw as a glow of density, under everything else. */
  heat?: { longitude: number; latitude: number; weight: number }[];
  heatColor?: string;
  /** The color of links that are not lit. */
  linkColor?: string;
  /** The size a spot is drawn at, its number of articles by default. */
  sizeOf?: (spot: Spot) => number;
  /** False where the wheel should scroll the page instead. */
  scrollZoom?: boolean;
  /** Padding when fitting every spot at the start. */
  fitPadding?: { top: number; bottom: number; left: number; right: number };
};

const radius: ExpressionSpecification = [
  "+",
  3.5,
  ["*", 2.1, ["sqrt", ["get", "count"]]],
];
const byState = (
  lit: number,
  normal: number,
  dim: number,
): ExpressionSpecification => [
  "match",
  ["get", "state"],
  "lit",
  lit,
  "dim",
  dim,
  normal,
];

export default function WorldMap({
  spots,
  stateOf,
  links = [],
  linkStateOf,
  cluster,
  selected,
  onHover,
  onPick,
  heat,
  heatColor = "#C8446A",
  linkColor = "#5B4BB0",
  scrollZoom = true,
  sizeOf = (spot) => spot.articleIds.length,
  fitPadding = { top: 60, bottom: 60, left: 280, right: 60 },
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre>(null);
  const [ready, setReady] = useState(false);
  const hover = useEffectEvent((name?: string) => onHover?.(name));
  const pick = useEffectEvent((name: string) => onPick?.(name));
  const fitted = useRef(false);

  useEffect(() => {
    const created = new MapLibre({
      container: box.current!,
      style: STYLE,
      center: [0, 25],
      zoom: 1.2,
      attributionControl: { compact: true },
      renderWorldCopies: false,
      scrollZoom,
    });
    created.addControl(
      new NavigationControl({ showCompass: false }),
      "bottom-right",
    );
    created.on("load", () => {
      created.addSource("heat", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      created.addLayer({
        id: "heat",
        type: "heatmap",
        source: "heat",
        paint: {
          "heatmap-weight": ["get", "weight"],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 0, 18, 6, 50],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 0.6, 6, 1.6],
          "heatmap-opacity": 0.75,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(255,255,255,0)",
            0.2,
            faint(heatColor),
            1,
            heatColor,
          ],
        },
      });
      created.addSource("links", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      created.addLayer({
        id: "links",
        type: "line",
        source: "links",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": [
            "match",
            ["get", "state"],
            "lit",
            "#1B2A4A",
            linkColor,
          ],
          "line-width": ["+", 0.8, ["*", 0.9, ["sqrt", ["get", "count"]]]],
          "line-opacity": byState(0.85, 0.18, 0.04),
        },
      });

      created.addSource("spots", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: Boolean(cluster),
        clusterRadius: 38,
        clusterMaxZoom: 6,
        clusterProperties: { count: ["+", ["get", "count"]] },
      });
      created.addLayer({
        id: "clusters",
        type: "circle",
        source: "spots",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#1B2A4A",
          "circle-opacity": 0.88,
          "circle-radius": ["+", 12, ["*", 1.6, ["sqrt", ["get", "count"]]]],
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 2,
        },
      });
      created.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "spots",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["to-string", ["get", "count"]],
          "text-font": FONT,
          "text-size": 12,
        },
        paint: { "text-color": "#fff" },
      });
      created.addLayer({
        id: "spots",
        type: "circle",
        source: "spots",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": radius,
          "circle-opacity": byState(1, 0.85, 0.12),
          "circle-stroke-color": [
            "case",
            ["get", "selected"],
            "#1B2A4A",
            "#fff",
          ],
          "circle-stroke-width": [
            "case",
            ["get", "selected"],
            3,
            byState(2, 1.2, 0),
          ],
          "circle-stroke-opacity": byState(1, 1, 0.2),
        },
      });

      created.on("mousemove", "spots", (event) => {
        created.getCanvas().style.cursor = "pointer";
        hover(event.features?.[0]?.properties.name);
      });
      created.on("mouseleave", "spots", () => {
        created.getCanvas().style.cursor = "";
        hover(undefined);
      });
      created.on("click", "spots", (event) => {
        const name = event.features?.[0]?.properties.name;
        if (name) pick(name);
      });
      created.on(
        "mouseenter",
        "clusters",
        () => (created.getCanvas().style.cursor = "pointer"),
      );
      created.on(
        "mouseleave",
        "clusters",
        () => (created.getCanvas().style.cursor = ""),
      );
      created.on("click", "clusters", async (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const zoom = await created
          .getSource<GeoJSONSource>("spots")!
          .getClusterExpansionZoom(feature.properties.cluster_id);
        created.easeTo({
          center: (feature.geometry as GeoJSON.Point).coordinates as [
            number,
            number,
          ],
          zoom,
        });
      });
      created.resize();
      setReady(true);
    });
    // The map is created before its box has a height, and the box changes with the window.
    const observer = new ResizeObserver(() => created.resize());
    observer.observe(box.current!);
    map.current = created;
    return () => {
      observer.disconnect();
      created.remove();
      setReady(false);
    };
    // The colors change without a new map, below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cluster, scrollZoom]);

  useEffect(() => {
    if (!ready) return;
    map.current?.setPaintProperty("links", "line-color", linkColor);
    map.current?.setPaintProperty("heat", "heatmap-color", [
      "interpolate",
      ["linear"],
      ["heatmap-density"],
      0,
      "rgba(255,255,255,0)",
      0.2,
      faint(heatColor),
      1,
      heatColor,
    ]);
  }, [ready, linkColor, heatColor]);

  useEffect(() => {
    const shown = map.current;
    // A map that is being rebuilt has no sources yet.
    if (!ready || !shown?.getSource("heat")) return;
    shown.getSource<GeoJSONSource>("spots")!.setData({
      type: "FeatureCollection",
      // Larger spots first, so small ones stay on top and can be reached.
      features: spots
        .toSorted((a, b) => b.articleIds.length - a.articleIds.length)
        .map((spot) => ({
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [spot.longitude, spot.latitude],
          },
          properties: {
            name: spot.name,
            color: spot.color,
            count: sizeOf(spot),
            state: stateOf?.(spot) ?? "normal",
            selected: spot.name === selected,
          },
        })),
    });
    shown.getSource<GeoJSONSource>("heat")!.setData({
      type: "FeatureCollection",
      features: (heat ?? []).map(({ longitude, latitude, weight }) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [longitude, latitude] },
        properties: { weight },
      })),
    });
    shown.getSource<GeoJSONSource>("links")!.setData({
      type: "FeatureCollection",
      features: links
        .map((link) => ({ link, state: linkStateOf?.(link) ?? "normal" }))
        // Lit links last, so they are drawn on top.
        .sort((a, b) => Number(a.state === "lit") - Number(b.state === "lit"))
        .map(({ link, state }) => ({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: arc(link.from, link.to),
          },
          properties: { count: link.articleIds.length, state },
        })),
    });
    if (!fitted.current && spots.length > 0) {
      fitted.current = true;
      const bounds = new LngLatBounds();
      for (const spot of spots) bounds.extend([spot.longitude, spot.latitude]);
      shown.fitBounds(bounds, {
        padding: fitPadding,
        maxZoom: 5,
        animate: false,
      });
    }
  });

  return (
    <div className="world-map">
      <div ref={box} className="world-map__canvas" />
      {KEY && (
        <a className="world-map__logo" href="https://www.maptiler.com">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://api.maptiler.com/resources/logo.svg"
            alt="MapTiler"
          />
        </a>
      )}
    </div>
  );
}
