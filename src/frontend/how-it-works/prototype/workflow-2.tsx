"use client";

// PROTOTYPE: throwaway. Workflow variant 2: a canvas that grows. Each step adds the nodes it creates,
// so the shape tells the story: one question fans out into answers, they meet in a spec, the spec fans
// out into tickets, agents work in waves, checks fail and loop back, and everything meets again at the merge.
// Click any node to read what was actually in it.

import {
  BaseEdge,
  Handle,
  MarkerType,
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
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AGENT_LOGS,
  GATES,
  GLOSSARY_NOTE,
  HUMAN_REVIEW,
  MERGE,
  OPENING,
  PR,
  QUESTIONS,
  REVIEW_FINDINGS,
  SPEC,
  TICKETS,
} from "./workflow-story";

type Kind = "you" | "agent" | "github" | "ci" | "ship";
type Status = "idle" | "busy" | "done" | "failed";
type CardData = { kind: Kind; icon: string; title: string; sub?: string; status?: Status; fresh?: boolean };
type Card = Node<CardData, "card">;

function CardNode({ data, selected }: NodeProps<Card>) {
  return (
    <div
      className={["hwf2-card", `is-${data.kind}`, data.status && `is-${data.status}`, data.fresh && "is-fresh", selected && "is-selected"]
        .filter(Boolean)
        .join(" ")}
    >
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="target" position={Position.Bottom} id="b" />
      <span className="hwf2-card__icon">{data.icon}</span>
      <span>
        <b>{data.title}</b>
        {data.sub && <small>{data.sub}</small>}
      </span>
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="source" position={Position.Top} id="t" />
    </div>
  );
}

type WireData = { flowing?: boolean; loop?: boolean; label?: string };
function Wire({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd }: EdgeProps<Edge<WireData>>) {
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: data?.loop ? 0.6 : 0.25 });
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} className={["hwf2-wire", data?.loop && "is-loop", data?.flowing && "is-flowing"].filter(Boolean).join(" ")} />
      {data?.flowing && (
        <circle r="4.5" className={data.loop ? "hwf2-dot is-loop" : "hwf2-dot"}>
          <animateMotion dur="1.3s" repeatCount="indefinite" path={path} />
        </circle>
      )}
      {data?.label && (
        <text x={labelX} y={labelY - 6} textAnchor="middle" className={data.loop ? "hwf2-label is-loop" : "hwf2-label"}>
          {data.label}
        </text>
      )}
    </>
  );
}

const nodeTypes = { card: CardNode };
const edgeTypes = { wire: Wire };

/** One step of the story: the nodes and edges it adds, and how it changes earlier ones. */
type Step = {
  caption: string;
  who: string;
  add: Card[];
  links: Edge<WireData>[];
  status?: Record<string, Status>;
};

const card = (id: string, x: number, y: number, data: CardData): Card => ({ id, type: "card", position: { x, y }, data });
const wire = (source: string, target: string, data: WireData = {}, handles: [string, string] = ["r", "l"]): Edge<WireData> => ({
  id: `${source}>${target}`,
  source,
  target,
  sourceHandle: handles[0],
  targetHandle: handles[1],
  type: "wire",
  data,
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: data.loop ? "#B23A0B" : "#14213A" },
});

const TICKET_Y: Record<number, number> = { 42: -60, 43: -170, 44: 50, 45: -60 };
const TICKET_X: Record<number, number> = { 42: 1000, 43: 1260, 44: 1260, 45: 1520 };

const STEPS: Step[] = [
  {
    caption: "You bring one sentence to the agent.",
    who: "🧑 You",
    add: [card("ask", 0, 0, { kind: "you", icon: "💬", title: "Your idea", sub: "“Exclude a reviewer…”" })],
    links: [],
  },
  {
    caption: "The agent grills you: one question at a time, each with a recommended answer.",
    who: "🤖 Agent · 🧑 You",
    add: QUESTIONS.map((question, index) =>
      card(`q${index}`, 290, (index - 1) * 120, {
        kind: "agent",
        icon: "❓",
        title: `Q${index + 1}: ${question.options[question.answer]}`,
        sub: question.ask.slice(0, 42) + "…",
      }),
    ),
    links: QUESTIONS.map((_, index) => wire("ask", `q${index}`, { flowing: true })),
  },
  {
    caption: "Your answers become a spec on GitHub, inside its own milestone. New terms go to the glossary.",
    who: "🤖 Agent",
    add: [
      card("spec", 640, 0, { kind: "github", icon: "📋", title: `Spec #${SPEC.number}`, sub: SPEC.milestone }),
      card("glossary", 640, 130, { kind: "github", icon: "📘", title: "GLOSSARY.md", sub: "+ Exclusion" }),
    ],
    links: [...QUESTIONS.map((_, index) => wire(`q${index}`, "spec", { flowing: true })), wire("q0", "glossary")],
  },
  {
    caption: "The spec is cut into four tickets. Arrows say which one blocks which.",
    who: "🤖 Agent",
    add: TICKETS.map((ticket) =>
      card(`t${ticket.number}`, TICKET_X[ticket.number], TICKET_Y[ticket.number], {
        kind: "github",
        icon: "🎫",
        title: `#${ticket.number}`,
        sub: ticket.title,
        status: "idle",
      }),
    ),
    links: [
      wire("spec", "t42", { flowing: true }),
      ...TICKETS.flatMap((ticket) => ticket.blockedBy.map((blocker) => wire(`t${blocker}`, `t${ticket.number}`, { label: "blocks" }))),
    ],
  },
  {
    caption: "The orchestrator starts wave 1: one agent, test-first on #42.",
    who: "🤖 Orchestrator",
    add: [card("orch", 1000, -300, { kind: "agent", icon: "🎛️", title: "Orchestrator", sub: "implement-spec" })],
    links: [wire("orch", "t42", { flowing: true }, ["r", "b"])],
    status: { t42: "busy" },
  },
  {
    caption: "#42 is done, which unblocks wave 2: two agents work on #43 and #44 at the same time.",
    who: "🤖 2 agents in parallel",
    add: [],
    links: [wire("orch", "t43", { flowing: true }, ["r", "b"]), wire("orch", "t44", { flowing: true }, ["r", "b"])],
    status: { t42: "done", t43: "busy", t44: "busy" },
  },
  {
    caption: "Wave 3 builds the screen. Then code-review checks the branch against our standards and the spec.",
    who: "🤖 Agents",
    add: [card("review", 1790, -60, { kind: "agent", icon: "🔍", title: "code-review", sub: "1 finding, fixed", status: "done" })],
    links: [wire("t45", "review", { flowing: true })],
    status: { t43: "done", t44: "done", t45: "done" },
  },
  {
    caption: "A pull request opens. CI runs every quality gate on it.",
    who: "🤖 Agent · ⚙️ CI",
    add: [
      card("pr", 2060, -60, { kind: "github", icon: "🔀", title: `PR #${PR.number}`, sub: `+${PR.added} −${PR.removed}` }),
      ...GATES.map((gate, index) =>
        card(`g-${gate.id}`, 2340, (index - 2) * 95 - 60, {
          kind: "ci",
          icon: "⚙️",
          title: gate.name,
          sub: gate.tool,
          status: gate.failsFirst ? "failed" : "done",
        }),
      ),
    ],
    links: [wire("review", "pr", { flowing: true }), ...GATES.map((gate) => wire("pr", `g-${gate.id}`))],
  },
  {
    caption: "A test failed. The agent reads the log, fixes it on the branch, and the checks run again.",
    who: "🤖 Agent · ⚙️ CI",
    add: [card("fix", 2060, 160, { kind: "agent", icon: "🩹", title: "Fix a1b9e02", sub: "take one more article" })],
    links: [wire("g-tests", "fix", { loop: true, flowing: true, label: "failed" }), wire("fix", "pr", { loop: true, label: "push" }, ["t", "b"])],
    status: { "g-tests": "done" },
  },
  {
    caption: "You review the pull request. One comment, one fix by the agent, then you approve.",
    who: "🧑 You · 🤖 Agent",
    add: [card("you-review", 2060, -280, { kind: "you", icon: "👀", title: "Your review", sub: "rename reason → note" })],
    links: [wire("pr", "you-review", { flowing: true }, ["t", "b"])],
  },
  {
    caption: "Approved, all checks green: you merge. The spec and its tickets close, and Vercel ships it.",
    who: "🧑 You · 🚀 Vercel",
    add: [
      card("merge", 2640, -60, { kind: "you", icon: "✅", title: "You merge", sub: MERGE.how }),
      card("deploy", 2900, -60, { kind: "ship", icon: "🚀", title: "In production", sub: `closes ${MERGE.closes.length} issues` }),
    ],
    links: [
      ...GATES.map((gate) => wire(`g-${gate.id}`, "merge")),
      wire("you-review", "merge", {}, ["r", "l"]),
      wire("merge", "deploy", { flowing: true }),
    ],
  },
];

/** What a node held: shown in the side panel when you click it. */
function details(id: string): ReactNode {
  if (id === "ask") return <Quote who="🧑 You">{OPENING}</Quote>;
  if (id.startsWith("q")) {
    const question = QUESTIONS[Number(id.slice(1))];
    return (
      <>
        <Quote who="🤖 Agent">{question.ask}</Quote>
        <p className="hwf2-options">
          {question.options.map((option, index) => (
            <span key={option} className={index === question.answer ? "is-chosen" : undefined}>
              {option}
            </span>
          ))}
        </p>
        <Quote who="🧑 You">
          {question.options[question.answer]}. {question.why}
        </Quote>
      </>
    );
  }
  if (id === "spec")
    return (
      <>
        <h4>
          #{SPEC.number} {SPEC.title}
        </h4>
        <p>{SPEC.problem}</p>
        <ul>
          {SPEC.stories.map((story) => (
            <li key={story}>{story}</li>
          ))}
        </ul>
        <small>
          Execution: <code>{SPEC.mode}</code>
        </small>
      </>
    );
  if (id === "glossary") return <p>{GLOSSARY_NOTE}</p>;
  if (id.startsWith("t")) {
    const ticket = TICKETS.find(({ number }) => `t${number}` === id)!;
    return (
      <>
        <h4>
          #{ticket.number} {ticket.title}
        </h4>
        <small>
          Wave {ticket.wave}
          {ticket.blockedBy.length > 0 && ` · blocked by ${ticket.blockedBy.map((n) => `#${n}`).join(", ")}`}
        </small>
        <pre className="hwf2-log">{AGENT_LOGS[ticket.number].join("\n")}</pre>
      </>
    );
  }
  if (id === "orch")
    return <p>Reads the milestone, starts one agent per unblocked ticket, and waits for each wave before the next.</p>;
  if (id === "review")
    return (
      <ul>
        {REVIEW_FINDINGS.map((finding) => (
          <li key={finding.axis}>
            <b>{finding.axis}:</b> {finding.text}
          </li>
        ))}
      </ul>
    );
  if (id === "pr")
    return (
      <>
        <h4>{PR.title}</h4>
        <pre className="hwf2-log">
          {PR.diff.map((line) => `${line.kind} ${line.text}`).join("\n")}
        </pre>
      </>
    );
  if (id.startsWith("g-")) {
    const gate = GATES.find((item) => `g-${item.id}` === id)!;
    return (
      <>
        <h4>
          {gate.name} · {gate.tool}
        </h4>
        {gate.failsFirst && <pre className="hwf2-log is-red">{gate.failsFirst.log}</pre>}
        <p>✓ {gate.detail}</p>
      </>
    );
  }
  if (id === "fix") return <p>{GATES.find((gate) => gate.failsFirst)!.failsFirst!.fix}</p>;
  if (id === "you-review")
    return (
      <>
        <Quote who="🧑 You">{HUMAN_REVIEW.comment.text}</Quote>
        <Quote who="🤖 Agent">{HUMAN_REVIEW.reply.text}</Quote>
      </>
    );
  if (id === "merge") return <p>Only a person merges. Approved, and every check green.</p>;
  return <p>{MERGE.deploy}. Closes {MERGE.closes.join(", ")}.</p>;
}

function Quote({ who, children }: { who: string; children: ReactNode }) {
  return (
    <blockquote className="hwf2-quote">
      <small>{who}</small>
      {children}
    </blockquote>
  );
}

function Canvas() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const { fitView } = useReactFlow();

  const { nodes, edges } = useMemo(() => {
    const status: Record<string, Status> = {};
    const nodes: Card[] = [];
    const edges: Edge<WireData>[] = [];
    STEPS.slice(0, step + 1).forEach((item, index) => {
      Object.assign(status, item.status);
      nodes.push(...item.add.map((node) => ({ ...node, data: { ...node.data, fresh: index === step } })));
      edges.push(...item.links.map((edge) => ({ ...edge, data: { ...edge.data, flowing: index === step && edge.data?.flowing } })));
    });
    return {
      nodes: nodes.map((node) => ({ ...node, selected: node.id === picked, data: { ...node.data, status: status[node.id] ?? node.data.status } })),
      edges,
    };
  }, [step, picked]);

  useEffect(() => {
    const ids = [...STEPS[step].add.map(({ id }) => id), ...STEPS[step].links.flatMap(({ source, target }) => [source, target])];
    const timer = setTimeout(() => fitView({ nodes: ids.map((id) => ({ id })), duration: 700, padding: 0.35, maxZoom: 1.1 }), 60);
    return () => clearTimeout(timer);
  }, [step, fitView]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStep((value) => {
        if (value >= STEPS.length - 1) {
          setPlaying(false);
          return value;
        }
        return value + 1;
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <div className="hwf2">
      <div className="hwf2-caption" aria-live="polite">
        <small>
          Step {step + 1} of {STEPS.length} · {STEPS[step].who}
        </small>
        <p>{STEPS[step].caption}</p>
      </div>
      <div className="hwf2-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          preventScrolling={false}
          minZoom={0.2}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => setPicked(node.id)}
          onPaneClick={() => setPicked(null)}
          aria-label="The workflow, step by step"
        >
          <Panel position="bottom-left" className="hwf2-controls">
            <button type="button" aria-label="Previous step" disabled={step === 0} onClick={() => setStep(step - 1)}>
              ←
            </button>
            <button
              type="button"
              className="pm-btn pm-btn--hard pm-btn--yellow pm-btn--small"
              onClick={() => {
                if (!playing && step === STEPS.length - 1) setStep(0);
                setPlaying(!playing);
              }}
            >
              {playing ? "❚❚ Pause" : step === STEPS.length - 1 ? "↻ Again" : "▶ Play"}
            </button>
            <button type="button" aria-label="Next step" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}>
              →
            </button>
            <button type="button" className="hwf2-all" onClick={() => fitView({ duration: 700, padding: 0.1 })}>
              See it all
            </button>
          </Panel>
          <Panel position="bottom-right" className="hwf2-legend">
            <span className="is-you">You</span>
            <span className="is-agent">Agents</span>
            <span className="is-github">GitHub</span>
            <span className="is-ci">CI</span>
          </Panel>
        </ReactFlow>
      </div>
      <aside className="hwf2-side">
        {picked && nodes.some(({ id }) => id === picked) ? (
          <>
            <button type="button" className="hwf2-close" aria-label="Close" onClick={() => setPicked(null)}>
              ✕
            </button>
            {details(picked)}
          </>
        ) : (
          <p className="hwf2-empty">Click any box to see what was in it: the questions, the spec, an agent&apos;s log, the diff.</p>
        )}
      </aside>
    </div>
  );
}

export function WorkflowCanvas() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  );
}
