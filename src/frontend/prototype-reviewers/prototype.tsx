"use client";
// PROTOTYPE, throw away.
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PREFER, recommend, type Options } from "./recommend";
import { VariantA, VariantB, VariantC, VariantD } from "./variants";

const VARIANTS = {
  A: { name: "List and map", Variant: VariantA },
  B: { name: "Map first", Variant: VariantB },
  C: { name: "By article", Variant: VariantC },
  D: { name: "Closeness", Variant: VariantD },
};
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

function go(from: Key, by: number) {
  const next = KEYS[(KEYS.indexOf(from) + by + KEYS.length) % KEYS.length];
  window.history.replaceState(null, "", `?variant=${next}`);
}

export function Prototype() {
  const asked = useSearchParams().get("variant") as Key;
  const current: Key = KEYS.includes(asked) ? asked : "A";
  const [options, setOptions] = useState<Options>({ articles: 10, perArticle: 1, prefer: "position" });
  const [selected, setSelected] = useState<string>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(current, -1);
      if (e.key === "ArrowRight") go(current, 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [current]);

  const controls = (
    <div className="pr-controls">
      <label>
        Articles
        <select className="pm-input" value={options.articles} onChange={(e) => setOptions({ ...options, articles: Number(e.target.value) })}>
          {[3, 5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      <label>
        Reviewers per article
        <select className="pm-input" value={options.perArticle} onChange={(e) => setOptions({ ...options, perArticle: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      <label>
        Choose authors by
        <select className="pm-input" value={options.prefer} onChange={(e) => setOptions({ ...options, prefer: e.target.value as Options["prefer"] })}>
          {Object.entries(PREFER).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
    </div>
  );

  const { name, Variant } = VARIANTS[current];
  return (
    <>
      <Variant
        reviewers={recommend(options)}
        selected={selected}
        select={setSelected}
        controls={controls}
        mapKey={Object.values(options).join()}
      />
      <div className="pr-switcher">
        <button type="button" aria-label="Previous layout" onClick={() => go(current, -1)}>←</button>
        <span>{current} ({name})</span>
        <button type="button" aria-label="Next layout" onClick={() => go(current, 1)}>→</button>
      </div>
    </>
  );
}
