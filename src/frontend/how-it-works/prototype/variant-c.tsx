"use client";

// PROTOTYPE: throwaway. Variant C: chapters. Pick a subsection on the left; each one is its own small
// diagram with its own shape and color (a pipeline, layers, a constellation, a timeline, a loop).

import {
  Background,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { DECISIONS, JOURNEY, PARTS, REPO, STACK, WORKFLOW, WORKFLOW_FILE, type PartId } from "./content";

type ChipData = { title: string; sub?: string; icon?: string; fill: string; ink: string; round?: boolean; lit?: boolean };
type Chip = Node<ChipData, "chip">;

function ChipNode({ data, selected }: NodeProps<Chip>) {
  return (
    <div
      className={["hwc-chip", data.round && "is-round", data.lit && "is-lit", selected && "is-selected"]
        .filter(Boolean)
        .join(" ")}
      style={{ "--fill": data.fill, "--ink": data.ink } as CSSProperties}
    >
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="target" position={Position.Top} id="t" />
      <Handle type="target" position={Position.Top} id="ci" className="hwc-center" />
      {data.icon && <span className="hwc-chip__icon">{data.icon}</span>}
      <b>{data.title}</b>
      {data.sub && <small>{data.sub}</small>}
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="source" position={Position.Bottom} id="b" />
      <Handle type="source" position={Position.Top} id="c" className="hwc-center" />
    </div>
  );
}

const nodeTypes = { chip: ChipNode };

const chip = (id: string, x: number, y: number, data: ChipData): Chip => ({ id, type: "chip", position: { x, y }, data });
const link = (source: string, target: string, extra: Partial<Edge> = {}): Edge => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle: "r",
  targetHandle: "l",
  markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: "#0F1E3D" },
  ...extra,
});

type Chapter = {
  id: string;
  title: string;
  accent: string;
  intro: string;
  nodes: Chip[];
  edges: Edge[];
  /** What the side panel says about a picked node. */
  explain: (id: string) => ReactNode;
  /** Steps lit one after the other, if the chapter plays by itself. */
  autoplay?: string[];
};

const LAYER_COLORS: Record<string, [string, string]> = {
  frontend: ["#E5EDFD", "#1C3F8F"],
  backend: ["#FFF1C7", "#6E4800"],
  data: ["#E2F3EB", "#0B4F33"],
  tooling: ["#E6E2F8", "#43358F"],
};

const ARCH_ROWS: [PartId, number, number, string][] = [
  ["browser", 260, 0, "frontend"],
  ["contract", 0, 130, "frontend"],
  ["api", 260, 130, "backend"],
  ["recommendations", 20, 270, "backend"],
  ["corpus", 260, 270, "backend"],
  ["assistant", 500, 270, "backend"],
  ["kernel", 260, 400, "backend"],
  ["neon", 20, 530, "data"],
  ["auth", 260, 530, "data"],
  ["openrouter", 500, 530, "data"],
];

const down = (source: string, target: string, extra: Partial<Edge> = {}) =>
  link(source, target, { sourceHandle: "b", targetHandle: "t", type: "smoothstep", ...extra });

function Part({ id }: { id: string }) {
  const part = PARTS[id as PartId];
  return (
    <>
      <small>{part.where}</small>
      <h3>{part.title}</h3>
      <p>{part.text}</p>
      <code>{part.files}</code>
    </>
  );
}

const CHAPTERS: Chapter[] = [
  {
    id: "journey",
    title: "From article to shortlist",
    accent: "#1F5BD8",
    intro: "What happens after you press Find reviewers. Click a step, or watch it run.",
    nodes: JOURNEY.map((step, index) =>
      chip(step.id, index * 190, index % 2 ? 70 : 0, {
        title: step.short,
        icon: step.icon,
        fill: "#fff",
        ink: "#1C3F8F",
        round: true,
      }),
    ),
    edges: JOURNEY.slice(1).map((step, index) => link(JOURNEY[index].id, step.id, { animated: true })),
    explain: (id) => {
      const index = JOURNEY.findIndex((step) => step.id === id);
      return (
        <>
          <small>Step {index + 1} of 6</small>
          <h3>{JOURNEY[index].title}</h3>
          <p>{JOURNEY[index].text}</p>
        </>
      );
    },
    autoplay: JOURNEY.map(({ id }) => id),
  },
  {
    id: "architecture",
    title: "Architecture",
    accent: "#B98100",
    intro: "One Next.js app. The frontend reaches the backend only over /api/v1; the backend is split by domain.",
    nodes: ARCH_ROWS.map(([part, x, y, layer]) =>
      chip(part, x, y, {
        title: PARTS[part].title,
        sub: PARTS[part].where,
        fill: LAYER_COLORS[layer][0],
        ink: LAYER_COLORS[layer][1],
      }),
    ),
    edges: [
      down("browser", "api", { label: "/api/v1", animated: true }),
      link("contract", "api", { style: { strokeDasharray: "5 4" }, label: "Zod" }),
      down("api", "recommendations"),
      down("api", "corpus"),
      down("api", "assistant"),
      link("recommendations", "corpus", { type: "straight" }),
      down("recommendations", "kernel"),
      down("corpus", "kernel"),
      down("assistant", "kernel"),
      down("kernel", "neon", { label: "Drizzle" }),
      down("kernel", "auth"),
      down("kernel", "openrouter", { label: "LangChain" }),
    ],
    explain: (id) => <Part id={id} />,
  },
  {
    id: "stack",
    title: "Tech stack",
    accent: "#0F7048",
    intro: "Twelve tools, colored by where they work. Click one for what it does here.",
    nodes: [
      chip("core", 0, 0, { title: "PeerMatch", fill: "#0A1830", ink: "#fff", round: true }),
      ...STACK.map((tool, index) => {
        const angle = (index / STACK.length) * Math.PI * 2 - Math.PI / 2;
        const [fill, ink] = LAYER_COLORS[tool.layer];
        return chip(tool.name, Math.cos(angle) * 330, Math.sin(angle) * 220, { title: tool.name, fill, ink });
      }),
    ],
    edges: STACK.map((tool) =>
      link("core", tool.name, { sourceHandle: "c", targetHandle: "ci", type: "straight", markerEnd: undefined, className: "hwc-spoke" }),
    ),
    explain: (id) => {
      const tool = STACK.find(({ name }) => name === id);
      if (!tool) return <p>Every tool around it is part of this prototype.</p>;
      return (
        <>
          <small>{tool.layer}</small>
          <h3>{tool.name}</h3>
          <p>{tool.use}</p>
          <p className="hwc-muted">Used in: {tool.parts.map((part) => PARTS[part].title).join(", ")}</p>
        </>
      );
    },
  },
  {
    id: "decisions",
    title: "Architectural decisions",
    accent: "#C8446A",
    intro: "Every hard-to-reverse choice is an ADR. Arrows show which decision builds on which.",
    nodes: DECISIONS.map((adr, index) =>
      chip(adr.number, index * 230, index % 2 ? 120 : 0, {
        title: `ADR ${adr.number}`,
        sub: adr.title,
        fill: "#FBE0E7",
        ink: "#8A2141",
      }),
    ),
    edges: DECISIONS.flatMap((adr) =>
      adr.refs.map((ref) =>
        link(adr.number, ref, { sourceHandle: "c", targetHandle: "ci", type: "default", label: "builds on", className: "hwc-ref" }),
      ),
    ),
    explain: (id) => {
      const adr = DECISIONS.find(({ number }) => number === id)!;
      return (
        <>
          <small>ADR {adr.number}</small>
          <h3>{adr.title}</h3>
          <p>{adr.decision}</p>
          <p className="hwc-muted">
            <b>Why:</b> {adr.why}
          </p>
          <a href={`${REPO}/${adr.file}`}>Read it on GitHub ↗</a>
        </>
      );
    },
  },
  {
    id: "workflow",
    title: "How we build it",
    accent: "#5B4BB0",
    intro: "Each feature goes around this loop with AI agents doing the legwork and people deciding.",
    nodes: WORKFLOW.map((phase, index) => {
      const angle = (index / WORKFLOW.length) * Math.PI * 2 - Math.PI / 2;
      return chip(phase.id, Math.cos(angle) * 250, Math.sin(angle) * 170, {
        title: phase.title,
        fill: phase.color,
        ink: phase.ink,
        round: true,
      });
    }),
    edges: WORKFLOW.map((phase, index) =>
      link(phase.id, WORKFLOW[(index + 1) % WORKFLOW.length].id, {
        sourceHandle: "c",
        targetHandle: "ci",
        type: "straight",
        animated: true,
        markerEnd: undefined,
        className: "hwc-spoke",
      }),
    ),
    explain: (id) => {
      const phase = WORKFLOW.find((item) => item.id === id)!;
      return (
        <>
          <small>Phase</small>
          <h3>{phase.title}</h3>
          <p>{phase.text}</p>
          <a href={`${REPO}/${WORKFLOW_FILE}`}>The full workflow on GitHub ↗</a>
        </>
      );
    },
    autoplay: WORKFLOW.map(({ id }) => id),
  },
];

function ChapterView({ chapter }: { chapter: Chapter }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const playing = chapter.autoplay && picked === null;
  const lit = playing ? chapter.autoplay![tick % chapter.autoplay!.length] : picked;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setTick((value) => value + 1), 2200);
    return () => clearInterval(timer);
  }, [playing]);

  const nodes = useMemo(
    () => chapter.nodes.map((node) => ({ ...node, data: { ...node.data, lit: node.id === lit } })),
    [chapter, lit],
  );

  return (
    <div className="hwc-view" style={{ "--accent": chapter.accent } as CSSProperties}>
      <aside className="hwc-text" aria-live="polite">
        <h2>{chapter.title}</h2>
        <p className="hwc-intro">{chapter.intro}</p>
        <div className="hwc-explain">{lit ? chapter.explain(lit) : <p className="hwc-muted">Click a part of the diagram.</p>}</div>
      </aside>
      <div className="hwc-canvas">
        <ReactFlow
          nodes={nodes}
          edges={chapter.edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => setPicked(node.id)}
          onPaneClick={() => setPicked(null)}
          aria-label={`${chapter.title} diagram`}
        >
          <Background gap={22} size={1.5} color="#C9D2E3" />
        </ReactFlow>
      </div>
    </div>
  );
}

export function VariantC() {
  const [current, setCurrent] = useState(CHAPTERS[0].id);
  const chapter = CHAPTERS.find(({ id }) => id === current)!;

  return (
    <div className="hwc">
      <header className="hwc-hero">
        <h1>How it works</h1>
        <p>The PeerMatch prototype in five short chapters.</p>
      </header>
      <div className="hwc-layout">
        <nav className="hwc-chapters" aria-label="Chapters">
          {CHAPTERS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-current={item.id === current ? "true" : undefined}
              style={{ "--accent": item.accent } as CSSProperties}
              onClick={() => setCurrent(item.id)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              {item.title}
            </button>
          ))}
        </nav>
        <ChapterView key={chapter.id} chapter={chapter} />
      </div>
    </div>
  );
}
