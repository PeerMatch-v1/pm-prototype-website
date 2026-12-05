"use client";
// PROTOTYPE: the corpus on the world, from map variants C and F. It reuses the world map of the articles page.
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { articlesResponse, similarArticlesResponse } from "@/contract/articles";
import { linksOf, similarLinksOf, spotsOf, type Link, type Spot } from "@/frontend/articles/geo";
import type { State } from "@/frontend/articles/world-map";
import { useApi } from "@/frontend/use-api";
import { Reveal } from "./reveal";

const WorldMap = dynamic(() => import("@/frontend/articles/world-map"), { ssr: false });

const MODES = {
  together: { name: "Who writes together", color: "#5B4BB0" },
  similar: { name: "Who works on similar topics", color: "#138A5B" },
};
type Mode = keyof typeof MODES;

/** Every institution of the corpus on the world, joined by co-authorship or by similar work. */
export function WorldSection() {
  const articles = useApi("/api/v1/articles", articlesResponse);
  const similar = useApi("/api/v1/articles/similar", similarArticlesResponse);
  const [mode, setMode] = useState<Mode>("together");
  const [hovered, setHovered] = useState<string>();

  const loaded = articles.result.status === "loaded" ? articles.result.body : undefined;
  const pairs = similar.result.status === "loaded" ? similar.result.body.pairs : undefined;
  const spots = useMemo(() => (loaded ? spotsOf(loaded.articles, loaded.places) : []), [loaded]);
  const together = useMemo(() => (loaded ? linksOf(loaded.articles, spots, 500) : []), [loaded, spots]);
  const countries = new Set(spots.map(({ countryCode }) => countryCode).filter(Boolean)).size;

  // Without a pointer on the map, similar work is shown for the institution with the most articles.
  const busiest = spots.toSorted((a, b) => b.articleIds.length - a.articleIds.length)[0];
  const focus = spots.find(({ name }) => name === hovered) ?? (mode === "similar" ? busiest : undefined);
  const similarLinks = useMemo(
    () => (mode === "similar" && focus && pairs ? similarLinksOf(focus, spots, pairs) : []),
    [mode, focus, spots, pairs],
  );

  const links = mode === "together" ? together : similarLinks;
  const touches = (link: Link, name: string) => link.from.name === name || link.to.name === name;
  const partners = focus && new Set(links.filter((link) => touches(link, focus.name)).flatMap(({ from, to }) => [from.name, to.name]));
  const linkStateOf = (link: Link): State => (!focus ? "normal" : touches(link, focus.name) ? "lit" : "dim");
  const stateOf = (spot: Spot): State => (!focus ? "normal" : partners?.has(spot.name) || spot.name === focus.name ? "lit" : "dim");

  const caption = !focus
    ? "Point at an institution to see who it writes with."
    : mode === "together"
      ? `${focus.name} wrote with ${Math.max(0, (partners?.size ?? 1) - 1)} institutions`
      : `Work similar to ${focus.name}'s is written at ${similarLinks.length} institutions`;

  return (
    <section className="lp-world" id="corpus">
      <Reveal className="lp-head">
        <h2>
          Research from <mark>everywhere</mark>, connected
        </h2>
        <p className="lp-lede">
          Reviewers are found among the authors of real articles, wherever they work. Point at an institution to see
          its connections.
        </p>
      </Reveal>
      <div className="lp-world__stats">
        <span>
          <b>{loaded ? loaded.articles.length.toLocaleString("en") : "…"}</b> articles
        </span>
        <span>
          <b>{loaded ? spots.length.toLocaleString("en") : "…"}</b> institutions
        </span>
        <span>
          <b>{loaded ? countries : "…"}</b> countries
        </span>
      </div>
      <div className="lp-world__frame">
        <div className="lp-world__modes" role="group" aria-label="Connections">
          {(Object.keys(MODES) as Mode[]).map((key) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>
              <i style={{ background: MODES[key].color }} />
              {MODES[key].name}
            </button>
          ))}
        </div>
        {loaded && (
          <WorldMap
            spots={spots}
            links={links}
            linkColor={MODES[mode].color}
            stateOf={stateOf}
            linkStateOf={linkStateOf}
            selected={focus?.name}
            onHover={setHovered}
            scrollZoom={false}
            fitPadding={{ top: 80, bottom: 40, left: 40, right: 40 }}
          />
        )}
        <p className="lp-world__caption" aria-live="polite">
          {caption}
        </p>
      </div>
    </section>
  );
}
