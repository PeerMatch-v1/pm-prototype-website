"use client";

import { useState } from "react";
import type { SimpleIcon } from "simple-icons";
import { LAYERS, STACK, type Layer, type Tool } from "./stack";

/** A light brand color needs a dark tile behind it. */
function isLight(hex: string) {
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55;
}

function Logo({ icon }: { icon: SimpleIcon }) {
  return (
    <span
      className="hw-logo"
      style={{ background: isLight(icon.hex) ? "var(--pm-ink)" : `color-mix(in srgb, #${icon.hex} 13%, white)` }}
    >
      <svg viewBox="0 0 24 24" width="26" height="26" role="img" aria-label={icon.title}>
        <path d={icon.path} fill={`#${icon.hex}`} />
      </svg>
    </span>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <article className="hw-tool">
      <header>
        <div className="hw-tool__logos">
          {tool.logos.map((icon) => (
            <Logo key={icon.slug} icon={icon} />
          ))}
        </div>
        <div>
          <h4>{tool.name}</h4>
          {tool.version && <span className="hw-tool__version">v{tool.version}</span>}
        </div>
      </header>
      <p>{tool.use}</p>
      <p className="hw-tool__why">
        <b>Why</b> {tool.why}
      </p>
      <footer>
        <code>{tool.where}</code>
      </footer>
    </article>
  );
}

export function StackSection() {
  const [layer, setLayer] = useState<Layer | "all">("all");
  const shown = LAYERS.filter(({ id }) => layer === "all" || id === layer);

  return (
    <section className="hw-section" id="stack" aria-labelledby="hw-stack-title">
      <div className="hw-section__head">
        <div>
          <p className="hw-kicker">Tech stack</p>
          <h2 id="hw-stack-title">The tools, and why each one is here</h2>
        </div>
        <div className="pm-tabs" role="group" aria-label="Show tools for">
          {[{ id: "all" as const, short: "All" }, ...LAYERS].map(({ id, short }) => (
            <button key={id} type="button" aria-pressed={layer === id} onClick={() => setLayer(id)}>
              {short}
            </button>
          ))}
        </div>
      </div>
      <div className="hw-layers">
        {shown.map((group) => (
          <div key={group.id}>
            <h3 className="hw-layer">
              {group.name} <small>{group.text}</small>
            </h3>
            <div className="hw-tools">
              {STACK.filter((tool) => tool.layer === group.id).map((tool) => (
                <ToolCard key={tool.name} tool={tool} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
