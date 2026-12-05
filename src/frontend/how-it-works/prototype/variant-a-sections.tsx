"use client";

// PROTOTYPE: throwaway. Variant A's sections after the tour: the stack, the decisions and how we build it.

import { useState } from "react";
import * as icons from "simple-icons";
import type { SimpleIcon } from "simple-icons";
import { PrototypeSwitcher, useVariant } from "@/frontend/prototype/prototype-switcher";
import { DECISIONS, REPO, STACK, WORKFLOW_FILE, type Tool } from "./content";
import { WorkflowStoryPlayer } from "./workflow-1";
import { WorkflowCanvas } from "./workflow-2";
import { WorkflowLanes } from "./workflow-3";

function logo(slug: string): SimpleIcon {
  const key = `si${slug[0].toUpperCase()}${slug.slice(1)}` as keyof typeof icons;
  return icons[key] as SimpleIcon;
}

/** A light color needs a dark tile behind it. */
function isLight(hex: string) {
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55;
}

export function Logo({ slug, size = 26 }: { slug: string; size?: number }) {
  const icon = logo(slug);
  const light = isLight(icon.hex);
  return (
    <span
      className="hwa-logo"
      title={icon.title}
      style={{ background: light ? "#0A1830" : `color-mix(in srgb, #${icon.hex} 13%, white)` }}
    >
      <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={icon.title}>
        <path d={icon.path} fill={`#${icon.hex}`} />
      </svg>
    </span>
  );
}

/* ---------------- tech stack ---------------- */

const LAYERS = [
  { id: "frontend", name: "Frontend", text: "What runs in your browser." },
  { id: "backend", name: "Backend", text: "The endpoints and the matching." },
  { id: "data", name: "Data and sign-in", text: "Where everything is stored." },
  { id: "tooling", name: "Language, tests and hosting", text: "What holds it all together." },
] as const;

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <article className="hwa-tool">
      <header>
        <div className="hwa-tool__logos">
          {tool.logos.map((slug) => (
            <Logo key={slug} slug={slug} />
          ))}
        </div>
        <div>
          <h4>{tool.name}</h4>
          {tool.version && <span className="hwa-tool__version">v{tool.version}</span>}
        </div>
      </header>
      <p>{tool.use}</p>
      <p className="hwa-tool__why">
        <b>Why</b> {tool.why}
      </p>
      <footer>
        <code>{tool.where}</code>
      </footer>
    </article>
  );
}

export function StackSection() {
  const [layer, setLayer] = useState<string>("all");
  const shown = LAYERS.filter(({ id }) => layer === "all" || id === layer);

  return (
    <section className="hwa-section" id="stack" aria-labelledby="hwa-stack-title">
      <div className="hwa-section__head">
        <div>
          <p className="hwa-kicker">Tech stack</p>
          <h2 id="hwa-stack-title">Twelve tools, and why each one is here</h2>
        </div>
        <div className="pm-tabs" role="tablist" aria-label="Filter the stack">
          {[{ id: "all", name: "All" }, ...LAYERS].map(({ id, name }) => (
            <button key={id} type="button" role="tab" aria-selected={layer === id} onClick={() => setLayer(id)}>
              {name.split(" ")[0].replace(",", "")}
            </button>
          ))}
        </div>
      </div>
      <div className="hwa-layers">
        {shown.map((group) => (
          <div key={group.id} className="hwa-layer">
            <h3>
              {group.name} <small>{group.text}</small>
            </h3>
            <div className="hwa-tools">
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

/* ---------------- decisions ---------------- */

export function DecisionsSection() {
  return (
    <section className="hwa-band" id="decisions" aria-labelledby="hwa-adr-title">
      <div className="hwa-band__in">
        <div className="hwa-band__intro">
          <p className="hwa-kicker">Architectural decisions</p>
          <h2 id="hwa-adr-title">The choices that are hard to undo</h2>
          <p>
            Each one is written down as an ADR: a short record of what we decided and why, kept next to the code. When a
            decision changes, a new ADR replaces the old one.
          </p>
          <a className="hwa-band__link" href={`${REPO.replace("/blob/main", "/tree/main")}/docs/adr`}>
            All ADRs on GitHub ↗
          </a>
        </div>
        <ol className="hwa-adrs">
          {DECISIONS.map((adr) => (
            <li key={adr.number}>
              <header>
                <span className="hwa-adrs__number">ADR {adr.number}</span>
                {adr.refs.map((ref) => (
                  <span key={ref} className="hwa-adrs__ref">
                    builds on {ref}
                  </span>
                ))}
              </header>
              <h3>{adr.title}</h3>
              <p>{adr.decision}</p>
              <p className="hwa-why">
                <b>Why</b> {adr.why}
              </p>
              <a href={`${REPO}/${adr.file}`}>Read the ADR ↗</a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- how we build it ---------------- */

const WORKFLOW_VARIANTS = {
  "1": "Story player, mock screens",
  "2": "Growing canvas",
  "3": "Swimlanes, you play the person",
};

export function BuildSection() {
  const workflow = useVariant("workflow", WORKFLOW_VARIANTS);
  return (
    <section className="hwa-section" id="workflow" aria-labelledby="hwa-build-title">
      <div className="hwa-section__head">
        <div>
          <p className="hwa-kicker">How we build it</p>
          <h2 id="hwa-build-title">One feature, from a question to production</h2>
          <p className="hwa-lede">
            Agents interview us, write the spec, cut tickets, build them test-first and open the pull request. People
            answer, review and merge, and quality gates check every change. Here is one feature, start to finish.
          </p>
        </div>
        <a className="pm-btn pm-btn--second" href={`${REPO}/${WORKFLOW_FILE}`}>
          Read the workflow ↗
        </a>
      </div>
      {workflow === "1" && <WorkflowStoryPlayer />}
      {workflow === "2" && <WorkflowCanvas />}
      {workflow === "3" && <WorkflowLanes />}
      <PrototypeSwitcher param="workflow" label="Workflow" variants={WORKFLOW_VARIANTS} shift level={1} />
    </section>
  );
}
