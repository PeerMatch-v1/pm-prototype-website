"use client";

// PROTOTYPE: throwaway. Variant A: a guided tour. One dark blueprint diagram stays on screen while the
// story scrolls beside it; each step lights up the parts it talks about and zooms to them.

import {
  BaseEdge,
  Handle,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getBezierPath,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { siGithub } from "simple-icons";
import { JOURNEY, PARTS, REPO_HOME, type PartId } from "./content";
import { BuildSection, DecisionsSection, StackSection } from "./variant-a-sections";

type PartData = { part: PartId; icon: string; active: boolean; dim: boolean };
type PartNode = Node<PartData, "part">;
type FlowData = { active: boolean; back?: boolean; dashed?: boolean; label?: string };
type FlowEdge = Edge<FlowData, "flow">;

const ICONS: Record<PartId, string> = {
  browser: "🖥️",
  contract: "📜",
  api: "🔌",
  recommendations: "🎯",
  corpus: "📚",
  assistant: "💬",
  kernel: "⚙️",
  neon: "🐘",
  auth: "🔑",
  openrouter: "🧠",
};

const PLACES: Record<PartId, { x: number; y: number }> = {
  browser: { x: 0, y: 150 },
  contract: { x: 150, y: 330 },
  api: { x: 300, y: 150 },
  recommendations: { x: 600, y: 20 },
  corpus: { x: 600, y: 150 },
  assistant: { x: 600, y: 280 },
  kernel: { x: 900, y: 150 },
  neon: { x: 1200, y: 20 },
  auth: { x: 1200, y: 150 },
  openrouter: { x: 1200, y: 280 },
};

// [id, source, target, sourceHandle, targetHandle, extra]
const LINKS: [string, PartId, PartId, string, string, Partial<FlowData>?][] = [
  ["b-api", "browser", "api", "r", "l", { label: "/api/v1" }],
  ["c-b", "contract", "browser", "t", "b", { dashed: true }],
  ["c-api", "contract", "api", "t", "b", { dashed: true }],
  ["api-rec", "api", "recommendations", "r", "l"],
  ["api-corpus", "api", "corpus", "r", "l"],
  ["api-asst", "api", "assistant", "r", "l"],
  ["rec-corpus", "recommendations", "corpus", "b-out", "t-in"],
  ["asst-corpus", "assistant", "corpus", "t", "b"],
  ["rec-k", "recommendations", "kernel", "r", "l"],
  ["corpus-k", "corpus", "kernel", "r", "l"],
  ["asst-k", "assistant", "kernel", "r", "l"],
  ["k-neon", "kernel", "neon", "r", "l", { label: "Drizzle" }],
  ["k-auth", "kernel", "auth", "r", "l"],
  ["k-or", "kernel", "openrouter", "r", "l", { label: "LangChain" }],
];

type Stop = { id: string; chapter: string; title: string; text: string; nodes: PartId[]; edges: string[]; back?: boolean };

const ALL = Object.keys(PARTS) as PartId[];

const TOUR: Stop[] = [
  {
    id: "overview",
    chapter: "The big picture",
    title: "One app, two halves",
    text: "PeerMatch is a single Next.js app with its own database. Inside, a frontend and a backend only talk over HTTP, so the backend could serve another frontend tomorrow.",
    nodes: ALL,
    edges: [],
  },
  {
    id: "frontend",
    chapter: "The big picture",
    title: "The frontend asks, the endpoints answer",
    text: "Pages in the browser call /api/v1. Both sides agree on every request and response through one shared contract written in Zod.",
    nodes: ["browser", "contract", "api"],
    edges: ["b-api", "c-b", "c-api"],
  },
  {
    id: "domains",
    chapter: "The big picture",
    title: "The backend is split by domain",
    text: "Recommendations, corpus and the assistant each own their tables and expose one entry point. They call each other, never each other's tables.",
    nodes: ["api", "recommendations", "corpus", "assistant"],
    edges: ["api-rec", "api-corpus", "api-asst", "rec-corpus", "asst-corpus"],
  },
  {
    id: "outside",
    chapter: "The big picture",
    title: "A kernel reaches the outside world",
    text: "One shared kernel holds the database connection, sign-in and the AI clients. Neon stores the data and the users, OpenRouter runs the models.",
    nodes: ["kernel", "neon", "auth", "openrouter"],
    edges: ["rec-k", "corpus-k", "asst-k", "k-neon", "k-auth", "k-or"],
  },
  ...JOURNEY.map((step): Stop => {
    const focus: Record<(typeof JOURNEY)[number]["id"], Pick<Stop, "nodes" | "edges" | "back">> = {
      submit: { nodes: ["browser", "contract", "api"], edges: ["b-api", "c-api"] },
      embed: { nodes: ["api", "recommendations", "kernel", "openrouter"], edges: ["api-rec", "rec-k", "k-or"] },
      search: { nodes: ["recommendations", "corpus", "kernel", "neon"], edges: ["rec-corpus", "corpus-k", "k-neon"] },
      score: { nodes: ["recommendations"], edges: [] },
      filter: { nodes: ["recommendations", "corpus"], edges: ["rec-corpus"] },
      shortlist: { nodes: ["browser", "api", "recommendations"], edges: ["b-api", "api-rec"], back: true },
    };
    return { id: step.id, chapter: "Follow a submission", title: step.title, text: step.text, ...focus[step.id] };
  }),
];

function PartCard({ data }: NodeProps<PartNode>) {
  const part = PARTS[data.part];
  return (
    <div className={["hwa-node", data.active && "is-active", data.dim && "is-dim"].filter(Boolean).join(" ")}>
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="target" position={Position.Bottom} id="b" />
      <Handle type="target" position={Position.Top} id="t-in" />
      <span className="hwa-node__icon" aria-hidden="true">
        {data.icon}
      </span>
      <span>
        <small>{part.where}</small>
        <b>{part.title}</b>
      </span>
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="source" position={Position.Top} id="t" />
      <Handle type="source" position={Position.Bottom} id="b-out" />
    </div>
  );
}

function Flow({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps<FlowEdge>) {
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const active = data?.active;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        className={["hwa-edge", active && "is-active", data?.dashed && "is-dashed"].filter(Boolean).join(" ")}
      />
      {active && (
        <circle r="5" className="hwa-packet">
          <animateMotion
            dur="1.6s"
            repeatCount="indefinite"
            path={path}
            keyPoints={data?.back ? "1;0" : "0;1"}
            keyTimes="0;1"
            calcMode="linear"
          />
        </circle>
      )}
      {data?.label && (
        <text x={labelX} y={labelY - 8} className={active ? "hwa-label is-active" : "hwa-label"} textAnchor="middle">
          {data.label}
        </text>
      )}
    </>
  );
}

const nodeTypes = { part: PartCard };
const edgeTypes = { flow: Flow };

function Diagram({ stop }: { stop: Stop }) {
  const { fitView } = useReactFlow();
  const [picked, setPicked] = useState<PartId | null>(null);

  const nodes = useMemo<PartNode[]>(
    () =>
      ALL.map((part) => ({
        id: part,
        type: "part",
        position: PLACES[part],
        data: {
          part,
          icon: ICONS[part],
          active: stop.nodes.includes(part) && stop.nodes.length < ALL.length,
          dim: !stop.nodes.includes(part),
        },
      })),
    [stop],
  );
  const edges = useMemo<FlowEdge[]>(
    () =>
      LINKS.map(([id, source, target, sourceHandle, targetHandle, extra]) => ({
        id,
        source,
        target,
        sourceHandle,
        targetHandle,
        type: "flow",
        data: { ...extra, active: stop.edges.includes(id), back: stop.back },
      })),
    [stop],
  );

  useEffect(() => {
    fitView({ nodes: stop.nodes.map((id) => ({ id })), duration: 800, padding: 0.3, maxZoom: 1.2 });
  }, [stop, fitView]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
      nodesDraggable={false}
      nodesConnectable={false}
      zoomOnScroll={false}
      preventScrolling={false}
      proOptions={{ hideAttribution: true }}
      onNodeClick={(_, node) => setPicked(node.id as PartId)}
      onPaneClick={() => setPicked(null)}
      aria-label="Architecture diagram"
    >
      <Panel position="top-left" className="hwa-chapter">
        {stop.chapter}
      </Panel>
      {picked && (
        <Panel position="bottom-left" className="hwa-detail">
          <button type="button" aria-label="Close" onClick={() => setPicked(null)}>
            ✕
          </button>
          <small>{PARTS[picked].where}</small>
          <b>{PARTS[picked].title}</b>
          <p>{PARTS[picked].text}</p>
          <code>{PARTS[picked].files}</code>
        </Panel>
      )}
    </ReactFlow>
  );
}

function Tour() {
  const [current, setCurrent] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(items.indexOf(entry.target));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="hwa-tour" aria-label="Tour of the architecture">
      <div className="hwa-stage">
        <ReactFlowProvider>
          <Diagram stop={TOUR[current]} />
        </ReactFlowProvider>
        <p className="hwa-hint">Click any part to read what it does.</p>
      </div>
      <ol ref={list} className="hwa-steps">
        {TOUR.map((stop, index) => (
          <li key={stop.id} className={index === current ? "is-current" : undefined}>
            {(index === 0 || TOUR[index - 1].chapter !== stop.chapter) && <p className="hwa-kicker">{stop.chapter}</p>}
            <h3>{stop.title}</h3>
            <p>{stop.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function VariantA() {
  return (
    <div className="hwa">
      <header className="hwa-hero">
        <p className="hwa-kicker">How it works</p>
        <h1>
          From a manuscript to a <mark>ranked shortlist</mark>, and the system in between
        </h1>
        <p>Scroll to take the tour. The diagram follows you.</p>
        <a className="pm-btn pm-btn--hard hwa-github" href={REPO_HOME}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d={siGithub.path} fill="currentColor" />
          </svg>
          See the code on GitHub
        </a>
      </header>

      <Tour />
      <StackSection />
      <DecisionsSection />
      <BuildSection />
    </div>
  );
}
