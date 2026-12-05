"use client";

// PROTOTYPE: throwaway. Variant B: an illustrated map in the landing page's look (ink edges, hard shadows,
// paper). Press play to follow a submission through the system; hover a tool to see where it lives.

import {
  BaseEdge,
  Handle,
  Panel,
  Position,
  ReactFlow,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DECISIONS, JOURNEY, PARTS, REPO, STACK, WORKFLOW, WORKFLOW_FILE, type PartId } from "./content";

const INK = "#14213A";

/** Small drawings, one per part, in the style of the landing page scenes. */
const ART: Record<PartId, ReactNode> = {
  browser: (
    <>
      <rect x="6" y="6" width="68" height="46" rx="5" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M6 16H74" stroke={INK} strokeWidth="2" />
      <circle cx="12" cy="11" r="2" fill="#FF5F57" />
      <circle cx="18" cy="11" r="2" fill="#FEBC2E" />
      <circle cx="24" cy="11" r="2" fill="#28C840" />
      <rect x="14" y="23" width="24" height="22" rx="2" fill="#A9C8FF" />
      <path d="M44 26H66M44 33H66M44 40H58" stroke="#C3CCD9" strokeWidth="3" />
    </>
  ),
  contract: (
    <>
      <path d="M18 6H62V52H18Z" fill="#FFF7DB" stroke={INK} strokeWidth="2" />
      <path d="M26 16H54M26 24H54M26 32H46" stroke="#C3CCD9" strokeWidth="3" />
      <circle cx="52" cy="42" r="8" fill="#FFD466" stroke={INK} strokeWidth="2" />
      <path d="M48 42l3 3 5-6" fill="none" stroke={INK} strokeWidth="2" />
    </>
  ),
  api: (
    <>
      <path d="M8 29H28M52 29H72" stroke={INK} strokeWidth="3" />
      <rect x="26" y="14" width="16" height="30" rx="4" fill="#1F5BD8" stroke={INK} strokeWidth="2" />
      <path d="M42 20H50M42 38H50" stroke={INK} strokeWidth="3" />
      <rect x="50" y="16" width="6" height="26" rx="2" fill="#8DB8FF" stroke={INK} strokeWidth="2" />
    </>
  ),
  recommendations: (
    <>
      <circle cx="40" cy="29" r="23" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="40" cy="29" r="15" fill="#FCEBE3" stroke={INK} strokeWidth="2" />
      <circle cx="40" cy="29" r="7" fill="#B23A0B" stroke={INK} strokeWidth="2" />
      <path d="M40 29L66 8" stroke={INK} strokeWidth="2.5" />
      <path d="M62 6l6 0 -1 6" fill="none" stroke={INK} strokeWidth="2" />
    </>
  ),
  corpus: (
    <>
      <rect x="12" y="10" width="12" height="42" fill="#1F4FD0" stroke={INK} strokeWidth="2" />
      <rect x="24" y="16" width="12" height="36" fill="#E0A030" stroke={INK} strokeWidth="2" />
      <rect x="36" y="8" width="12" height="44" fill="#1E5A46" stroke={INK} strokeWidth="2" />
      <rect x="50" y="14" width="12" height="38" fill="#7B2D3B" stroke={INK} strokeWidth="2" transform="rotate(10 56 33)" />
      <path d="M6 52H74" stroke={INK} strokeWidth="2" />
    </>
  ),
  assistant: (
    <>
      <path d="M8 10H56V38H26L16 48V38H8Z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 20H48M16 28H38" stroke="#C3CCD9" strokeWidth="3" />
      <path d="M40 24H72V48H66V56L58 48H40Z" fill="#E6E2F8" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="50" cy="36" r="2" fill={INK} />
      <circle cx="56" cy="36" r="2" fill={INK} />
      <circle cx="62" cy="36" r="2" fill={INK} />
    </>
  ),
  kernel: (
    <>
      <circle cx="32" cy="30" r="15" fill="#FFD466" stroke={INK} strokeWidth="2" strokeDasharray="6 3" />
      <circle cx="32" cy="30" r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="56" cy="20" r="10" fill="#8DB8FF" stroke={INK} strokeWidth="2" strokeDasharray="4 3" />
      <circle cx="56" cy="20" r="3" fill="#fff" stroke={INK} strokeWidth="2" />
    </>
  ),
  neon: (
    <>
      <ellipse cx="40" cy="12" rx="22" ry="7" fill="#9BE8C9" stroke={INK} strokeWidth="2" />
      <path d="M18 12V46C18 50 28 53 40 53C52 53 62 50 62 46V12" fill="#E2F3EB" stroke={INK} strokeWidth="2" />
      <path d="M18 24C18 28 28 31 40 31C52 31 62 28 62 24M18 35C18 39 28 42 40 42C52 42 62 39 62 35" fill="none" stroke={INK} strokeWidth="2" />
      <ellipse cx="40" cy="12" rx="22" ry="7" fill="#9BE8C9" stroke={INK} strokeWidth="2" />
    </>
  ),
  auth: (
    <>
      <circle cx="26" cy="29" r="13" fill="#FFD466" stroke={INK} strokeWidth="2" />
      <circle cx="26" cy="29" r="5" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M39 29H70V38M60 29V36" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  openrouter: (
    <>
      <circle cx="40" cy="29" r="20" fill="#E6E2F8" stroke={INK} strokeWidth="2" />
      <path d="M40 9V49M20 29H60M26 15L54 43M54 15L26 43" stroke="#5B4BB0" strokeWidth="2" />
      <circle cx="40" cy="29" r="7" fill="#5B4BB0" stroke={INK} strokeWidth="2" />
      <path d="M66 8l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFD466" stroke={INK} strokeWidth="1.5" />
    </>
  ),
};

const PLACES: Record<PartId, { x: number; y: number }> = {
  browser: { x: 0, y: 70 },
  contract: { x: 150, y: 330 },
  api: { x: 340, y: 70 },
  recommendations: { x: 640, y: -40 },
  corpus: { x: 640, y: 150 },
  assistant: { x: 640, y: 340 },
  kernel: { x: 930, y: 150 },
  neon: { x: 1250, y: -40 },
  auth: { x: 1250, y: 150 },
  openrouter: { x: 1250, y: 340 },
};

const ZONES = [
  { id: "z-browser", label: "In your browser", x: -40, y: -100, w: 290, h: 410, color: "#E5EDFD" },
  { id: "z-server", label: "Next.js on Vercel", x: 300, y: -100, w: 890, h: 600, color: "#FFF4D6" },
  { id: "z-services", label: "Managed services", x: 1210, y: -100, w: 290, h: 600, color: "#E2F3EB" },
];

const LINKS: [string, PartId, PartId, string, string][] = [
  ["b-api", "browser", "api", "r", "l"],
  ["c-b", "contract", "browser", "t-out", "b"],
  ["c-api", "contract", "api", "r", "b"],
  ["api-rec", "api", "recommendations", "r", "l"],
  ["api-corpus", "api", "corpus", "r", "l"],
  ["api-asst", "api", "assistant", "r", "l"],
  ["rec-corpus", "recommendations", "corpus", "b-out", "t"],
  ["rec-k", "recommendations", "kernel", "r", "l"],
  ["corpus-k", "corpus", "kernel", "r", "l"],
  ["asst-k", "assistant", "kernel", "r", "l"],
  ["k-neon", "kernel", "neon", "r", "l"],
  ["k-auth", "kernel", "auth", "r", "l"],
  ["k-or", "kernel", "openrouter", "r", "l"],
];

const FOCUS: Record<(typeof JOURNEY)[number]["id"], { nodes: PartId[]; edges: string[]; back?: boolean }> = {
  submit: { nodes: ["browser", "contract", "api"], edges: ["b-api", "c-api"] },
  embed: { nodes: ["api", "recommendations", "kernel", "openrouter"], edges: ["api-rec", "rec-k", "k-or"] },
  search: { nodes: ["recommendations", "corpus", "kernel", "neon"], edges: ["rec-corpus", "corpus-k", "k-neon"] },
  score: { nodes: ["recommendations"], edges: [] },
  filter: { nodes: ["recommendations", "corpus"], edges: ["rec-corpus"] },
  shortlist: { nodes: ["browser", "api", "recommendations"], edges: ["b-api", "api-rec"], back: true },
};

type PartData = { part: PartId; lit: boolean; dim: boolean; picked: boolean };
type ZoneData = { label: string; w: number; h: number; color: string };
type FlowData = { active: boolean; back?: boolean };

function PartCard({ data }: NodeProps<Node<PartData, "part">>) {
  const part = PARTS[data.part];
  return (
    <div
      className={["hwb-node", data.lit && "is-lit", data.dim && "is-dim", data.picked && "is-picked"]
        .filter(Boolean)
        .join(" ")}
    >
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="target" position={Position.Top} id="t" />
      <Handle type="target" position={Position.Bottom} id="b" />
      <svg viewBox="0 0 80 58" aria-hidden="true">
        {ART[data.part]}
      </svg>
      <b>{part.title}</b>
      <small>{part.where}</small>
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="source" position={Position.Top} id="t-out" />
      <Handle type="source" position={Position.Bottom} id="b-out" />
    </div>
  );
}

function Zone({ data }: NodeProps<Node<ZoneData, "zone">>) {
  return (
    <div className="hwb-zone" style={{ width: data.w, height: data.h, background: data.color }}>
      <span>{data.label}</span>
    </div>
  );
}

function Wire({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps<Edge<FlowData>>) {
  const [path] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 16 });
  return (
    <>
      <BaseEdge id={id} path={path} className={data?.active ? "hwb-wire is-active" : "hwb-wire"} />
      {data?.active && (
        <g className="hwb-paper">
          <rect x="-9" y="-11" width="18" height="22" rx="2" />
          <path d="M-5 -5H5M-5 0H5M-5 5H2" />
          <animateMotion
            dur="1.4s"
            repeatCount="indefinite"
            path={path}
            keyPoints={data.back ? "1;0" : "0;1"}
            keyTimes="0;1"
            calcMode="linear"
          />
        </g>
      )}
    </>
  );
}

const nodeTypes = { part: PartCard, zone: Zone };
const edgeTypes = { wire: Wire };

function Board() {
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [tool, setTool] = useState<string | null>(null);
  const [picked, setPicked] = useState<PartId | null>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStep((current) => {
        const next = (current ?? -1) + 1;
        if (next >= JOURNEY.length) {
          setPlaying(false);
          return current;
        }
        return next;
      });
    }, 2800);
    return () => clearInterval(timer);
  }, [playing]);

  const focus = step === null ? null : FOCUS[JOURNEY[step].id];
  const toolParts = tool ? STACK.find(({ name }) => name === tool)!.parts : null;
  const lit = toolParts ?? focus?.nodes ?? null;

  const nodes = useMemo<Node[]>(
    () => [
      ...ZONES.map(
        (zone): Node<ZoneData, "zone"> => ({
          id: zone.id,
          type: "zone",
          position: { x: zone.x, y: zone.y },
          data: zone,
          selectable: false,
          zIndex: -1,
        }),
      ),
      ...(Object.keys(PARTS) as PartId[]).map(
        (part): Node<PartData, "part"> => ({
          id: part,
          type: "part",
          position: PLACES[part],
          data: { part, lit: !!lit?.includes(part), dim: !!lit && !lit.includes(part), picked: picked === part },
        }),
      ),
    ],
    [lit, picked],
  );
  const edges = useMemo<Edge<FlowData>[]>(
    () =>
      LINKS.map(([id, source, target, sourceHandle, targetHandle]) => ({
        id,
        source,
        target,
        sourceHandle,
        targetHandle,
        type: "wire",
        data: { active: !tool && !!focus?.edges.includes(id), back: focus?.back },
      })),
    [focus, tool],
  );

  function play() {
    setTool(null);
    setStep(0);
    setPlaying(true);
  }

  return (
    <div className="hwb-board">
      <div className="hwb-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.06 }}
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => node.type === "part" && setPicked(node.id as PartId)}
          onPaneClick={() => setPicked(null)}
          aria-label="Map of the system"
        >
          <Panel position="top-left" className="hwb-controls">
            <button type="button" className="pm-btn pm-btn--hard pm-btn--yellow" onClick={play} disabled={playing}>
              {playing ? "Playing…" : step === null ? "▶ Follow a submission" : "↻ Play again"}
            </button>
            <div className="hwb-steps" role="group" aria-label="Steps">
              {JOURNEY.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={step === index}
                  aria-label={item.title}
                  title={item.title}
                  onClick={() => {
                    setPlaying(false);
                    setTool(null);
                    setStep(index);
                  }}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </Panel>
          {step !== null && !tool && (
            <Panel position="bottom-center" className="hwb-caption" aria-live="polite">
              <span>{JOURNEY[step].icon}</span>
              <div>
                <b>
                  {step + 1}. {JOURNEY[step].title}
                </b>
                <p>{JOURNEY[step].text}</p>
              </div>
            </Panel>
          )}
          {picked && (
            <Panel position="top-right" className="hwb-detail">
              <button type="button" aria-label="Close" onClick={() => setPicked(null)}>
                ✕
              </button>
              <svg viewBox="0 0 80 58" aria-hidden="true">
                {ART[picked]}
              </svg>
              <b>{PARTS[picked].title}</b>
              <p>{PARTS[picked].text}</p>
              <code>{PARTS[picked].files}</code>
            </Panel>
          )}
        </ReactFlow>
      </div>
      <div className="hwb-tools" onMouseLeave={() => setTool(null)}>
        <p>
          <b>Tech stack.</b> Point at a tool to see where it lives.
        </p>
        <ul>
          {STACK.map(({ name, use }) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={tool === name}
                onMouseEnter={() => setTool(name)}
                onFocus={() => setTool(name)}
                onBlur={() => setTool(null)}
              >
                {name}
              </button>
              {tool === name && <span role="tooltip">{use}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The workflow as a loop of colored phases. */
function WorkflowFlow() {
  const nodes: Node[] = WORKFLOW.map((phase, index) => ({
    id: phase.id,
    position: { x: index * 210, y: index % 2 ? 40 : 0 },
    data: { label: phase.title },
    type: "phase",
  }));
  const edges: Edge[] = WORKFLOW.slice(1).map((phase, index) => ({
    id: `w-${index}`,
    source: WORKFLOW[index].id,
    target: phase.id,
    animated: true,
    className: "hwb-loop",
  }));
  return (
    <div className="hwb-workflow">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={{ phase: Phase }}
        fitView
        fitViewOptions={{ padding: 0.1 }}
        nodesDraggable={false}
        nodesConnectable={false}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
        aria-label="Development workflow"
      />
    </div>
  );
}

function Phase({ id }: NodeProps) {
  const phase = WORKFLOW.find((item) => item.id === id)!;
  return (
    <div className="hwb-phase" style={{ background: phase.color, color: phase.ink }}>
      <Handle type="target" position={Position.Left} />
      <b>{phase.title}</b>
      <small>{phase.text}</small>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export function VariantB() {
  return (
    <div className="hwb">
      <header className="hwb-hero">
        <h1>
          How <mark>PeerMatch</mark> works
        </h1>
        <p>One Next.js app, a handful of managed services, and a few decisions that hold it together.</p>
      </header>

      <section aria-labelledby="hwb-map">
        <h2 id="hwb-map" className="hwb-title">
          The system, on one map
        </h2>
        <Board />
      </section>

      <section aria-labelledby="hwb-adrs">
        <h2 id="hwb-adrs" className="hwb-title">
          Decisions we made
        </h2>
        <div className="hwb-adrs">
          {DECISIONS.map((adr) => (
            <article key={adr.number}>
              <header>
                <span>ADR {adr.number}</span>
                {adr.refs.map((ref) => (
                  <em key={ref}>builds on {ref}</em>
                ))}
              </header>
              <h3>{adr.title}</h3>
              <p>{adr.decision}</p>
              <p className="hwb-why">{adr.why}</p>
              <a href={`${REPO}/${adr.file}`}>Read it on GitHub ↗</a>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="hwb-build">
        <h2 id="hwb-build" className="hwb-title">
          How we build it
        </h2>
        <p className="hwb-lede">
          Agents interview us, write the spec, cut tickets, build test-first and document. People decide at every step.{" "}
          <a href={`${REPO}/${WORKFLOW_FILE}`}>The full workflow ↗</a>
        </p>
        <WorkflowFlow />
      </section>
    </div>
  );
}
