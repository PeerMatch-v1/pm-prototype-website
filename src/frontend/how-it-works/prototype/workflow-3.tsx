"use client";

// PROTOTYPE: throwaway. Workflow variant 3: swimlanes, and you are the person. One lane each for you, the
// agents, GitHub and CI. The work runs by itself until it needs a decision; then it stops and waits for you
// to answer, approve, review or merge. A tally shows how little of the work was yours.

import {
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AGENT_LOGS, GATES, HUMAN_REVIEW, MERGE, OPENING, PR, QUESTIONS, REVIEW_FINDINGS, SPEC, TICKETS } from "./workflow-story";

type Lane = "you" | "agent" | "github" | "ci";
const LANES: { id: Lane; label: string; color: string }[] = [
  { id: "you", label: "🧑 You", color: "#FFF4D6" },
  { id: "agent", label: "🤖 AI agents", color: "#E6E2F8" },
  { id: "github", label: "🐙 GitHub", color: "#E5EDFD" },
  { id: "ci", label: "⚙️ CI and Vercel", color: "#E2F3EB" },
];
const LANE_Y: Record<Lane, number> = { you: 0, agent: 130, github: 260, ci: 390 };
const GAP = 190;

type Event = {
  id: string;
  lane: Lane;
  icon: string;
  title: string;
  detail: ReactNode;
  /** The work stops here until you press this. */
  decision?: { prompt: string; action: string };
  failed?: boolean;
};

const EVENTS: Event[] = [
  { id: "ask", lane: "you", icon: "💬", title: "Bring an idea", detail: <>“{OPENING}”</> },
  {
    id: "grill",
    lane: "agent",
    icon: "❓",
    title: "Grill you",
    detail: (
      <ol>
        {QUESTIONS.map((question) => (
          <li key={question.ask}>{question.ask}</li>
        ))}
      </ol>
    ),
  },
  {
    id: "answer",
    lane: "you",
    icon: "🗳️",
    title: "Answer",
    detail: (
      <ul>
        {QUESTIONS.map((question) => (
          <li key={question.ask}>{question.options[question.answer]}</li>
        ))}
      </ul>
    ),
    decision: { prompt: "The agent asked you 3 questions. It recommends an answer to each.", action: "Accept the recommended answers" },
  },
  { id: "spec", lane: "agent", icon: "✍️", title: "Write the spec", detail: <>{SPEC.problem}</> },
  { id: "issue", lane: "github", icon: "📋", title: `Spec #${SPEC.number}`, detail: <>Milestone “{SPEC.milestone}”, execution {SPEC.mode}.</> },
  {
    id: "approve",
    lane: "you",
    icon: "👍",
    title: "Approve spec",
    detail: <>You read the spec and choose how it runs: {SPEC.mode}.</>,
    decision: { prompt: `Spec #${SPEC.number} is ready: ${SPEC.stories.length} user stories, 1 thing out of scope.`, action: "Approve the spec" },
  },
  { id: "tickets", lane: "agent", icon: "✂️", title: "Cut tickets", detail: <>Vertical slices, each one testable on its own.</> },
  {
    id: "issues",
    lane: "github",
    icon: "🎫",
    title: "#42 – #45",
    detail: (
      <ul>
        {TICKETS.map((ticket) => (
          <li key={ticket.number}>
            #{ticket.number} {ticket.title}
            {ticket.blockedBy.length > 0 && <small> · after {ticket.blockedBy.map((n) => `#${n}`).join(", ")}</small>}
          </li>
        ))}
      </ul>
    ),
  },
  {
    id: "build",
    lane: "agent",
    icon: "🎛️",
    title: "3 waves, 4 agents",
    detail: <pre className="hwf3-log">{TICKETS.map((ticket) => `#${ticket.number}  ${AGENT_LOGS[ticket.number].at(-1)}`).join("\n")}</pre>,
  },
  {
    id: "review",
    lane: "agent",
    icon: "🔍",
    title: "Self-review",
    detail: (
      <ul>
        {REVIEW_FINDINGS.map((finding) => (
          <li key={finding.axis}>
            <b>{finding.axis}:</b> {finding.text}
          </li>
        ))}
      </ul>
    ),
  },
  { id: "pr", lane: "github", icon: "🔀", title: `PR #${PR.number}`, detail: <>{PR.title} · +{PR.added} −{PR.removed}</> },
  {
    id: "ci-fail",
    lane: "ci",
    icon: "✗",
    title: "Tests failed",
    failed: true,
    detail: <pre className="hwf3-log is-red">{GATES.find((gate) => gate.failsFirst)!.failsFirst!.log}</pre>,
  },
  { id: "fix", lane: "agent", icon: "🩹", title: "Fix the test", detail: <>{GATES.find((gate) => gate.failsFirst)!.failsFirst!.fix}</> },
  {
    id: "ci-pass",
    lane: "ci",
    icon: "✓",
    title: "All gates green",
    detail: (
      <ul>
        {GATES.map((gate) => (
          <li key={gate.id}>
            ✓ <b>{gate.name}</b> ({gate.tool}): {gate.detail}
          </li>
        ))}
      </ul>
    ),
  },
  {
    id: "you-review",
    lane: "you",
    icon: "👀",
    title: "Review code",
    detail: <>“{HUMAN_REVIEW.comment.text}”</>,
    decision: { prompt: `PR #${PR.number} is green. Read the diff and leave a comment.`, action: "Comment: “call it note”" },
  },
  { id: "rename", lane: "agent", icon: "✏️", title: "Address it", detail: <>{HUMAN_REVIEW.reply.text}</> },
  {
    id: "merge",
    lane: "you",
    icon: "✅",
    title: "Merge",
    detail: <>{MERGE.how}. Only a person merges.</>,
    decision: { prompt: "Approved, every check green, no conflicts.", action: MERGE.how },
  },
  { id: "closed", lane: "github", icon: "🔒", title: "Issues closed", detail: <>Closes {MERGE.closes.join(", ")}.</> },
  { id: "deploy", lane: "ci", icon: "🚀", title: "In production", detail: <>{MERGE.deploy}.</> },
];

type EventData = { event: Event; state: "ahead" | "now" | "past" | "waiting" };
type LaneData = { label: string; color: string; width: number };

function EventNode({ data }: NodeProps<Node<EventData, "event">>) {
  const { event, state } = data;
  return (
    <div className={["hwf3-event", `is-${state}`, `in-${event.lane}`, event.failed && "is-failed", event.decision && "is-decision"].filter(Boolean).join(" ")}>
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="target" position={Position.Top} id="t" />
      <Handle type="target" position={Position.Bottom} id="b" />
      <span className="hwf3-event__icon">{event.icon}</span>
      <b>{event.title}</b>
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="source" position={Position.Bottom} id="bs" />
      <Handle type="source" position={Position.Top} id="ts" />
    </div>
  );
}

function LaneNode({ data }: NodeProps<Node<LaneData, "lane">>) {
  return (
    <div className="hwf3-lane" style={{ width: data.width, background: data.color }}>
      <span>{data.label}</span>
    </div>
  );
}

const nodeTypes = { event: EventNode, lane: LaneNode };

function Lanes() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const { fitView } = useReactFlow();
  const current = EVENTS[at];
  const waiting = !!current.decision && started;
  const done = at === EVENTS.length - 1;

  useEffect(() => {
    if (!started || waiting || done) return;
    const timer = setTimeout(() => setAt((value) => value + 1), 1300);
    return () => clearTimeout(timer);
  }, [at, started, waiting, done]);

  useEffect(() => {
    const ids = EVENTS.slice(Math.max(0, at - 4), at + 2).map(({ id }) => ({ id }));
    const timer = setTimeout(() => fitView({ nodes: ids, duration: 600, padding: 0.3, maxZoom: 1 }), 50);
    return () => clearTimeout(timer);
  }, [at, fitView]);

  const width = EVENTS.length * GAP + 200;
  const nodes = useMemo<Node[]>(
    () => [
      ...LANES.map(
        (lane): Node<LaneData, "lane"> => ({
          id: `lane-${lane.id}`,
          type: "lane",
          position: { x: -170, y: LANE_Y[lane.id] - 30 },
          data: { label: lane.label, color: lane.color, width },
          selectable: false,
          zIndex: -1,
        }),
      ),
      ...EVENTS.map(
        (event, index): Node<EventData, "event"> => ({
          id: event.id,
          type: "event",
          position: { x: index * GAP, y: LANE_Y[event.lane] },
          data: { event, state: index > at ? "ahead" : index < at ? "past" : waiting ? "waiting" : "now" },
          selected: picked === event.id,
        }),
      ),
    ],
    [at, waiting, picked, width],
  );

  const edges = useMemo<Edge[]>(
    () =>
      EVENTS.slice(1).map((event, index) => {
        const previous = EVENTS[index];
        const dy = LANE_Y[event.lane] - LANE_Y[previous.lane];
        return {
          id: `${previous.id}>${event.id}`,
          source: previous.id,
          target: event.id,
          sourceHandle: dy === 0 ? "r" : dy > 0 ? "bs" : "ts",
          targetHandle: dy === 0 ? "l" : dy > 0 ? "t" : "b",
          type: "smoothstep",
          animated: index + 1 === at,
          className: index + 1 <= at ? "hwf3-edge is-past" : "hwf3-edge",
          markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: index + 1 <= at ? "#14213A" : "#C3CCD9" },
        };
      }),
    [at],
  );

  const reached = EVENTS.slice(0, at + 1);
  const tally = {
    you: reached.filter(({ lane }) => lane === "you").length,
    agent: reached.filter(({ lane }) => lane === "agent").length,
    machine: reached.filter(({ lane }) => lane === "github" || lane === "ci").length,
  };
  const shown = EVENTS.find(({ id }) => id === picked) ?? current;

  return (
    <div className="hwf3">
      <div className="hwf3-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          preventScrolling={false}
          minZoom={0.25}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => node.type === "event" && EVENTS.findIndex(({ id }) => id === node.id) <= at && setPicked(node.id)}
          onPaneClick={() => setPicked(null)}
          aria-label="Who does what, in order"
        >
          <Panel position="bottom-right" className="hwf3-tally">
            <span>
              <b>{tally.you}</b> by you
            </span>
            <span>
              <b>{tally.agent}</b> by agents
            </span>
            <span>
              <b>{tally.machine}</b> by GitHub and CI
            </span>
          </Panel>
        </ReactFlow>
      </div>
      <div className={waiting ? "hwf3-console is-waiting" : "hwf3-console"} aria-live="polite">
        {!started ? (
          <>
            <p>
              <b>You play the person.</b> Agents do the work; it stops whenever a decision is yours.
            </p>
            <button type="button" className="pm-btn pm-btn--hard pm-btn--yellow" onClick={() => setStarted(true)}>
              ▶ Start with an idea
            </button>
          </>
        ) : waiting ? (
          <>
            <div>
              <small>Your turn</small>
              <p>{current.decision!.prompt}</p>
              <div className="hwf3-console__detail">{current.detail}</div>
            </div>
            <button
              type="button"
              className="pm-btn pm-btn--hard pm-btn--yellow"
              onClick={() => setAt((value) => Math.min(EVENTS.length - 1, value + 1))}
            >
              {current.decision!.action}
            </button>
          </>
        ) : (
          <>
            <div>
              <small>
                {LANES.find(({ id }) => id === shown.lane)!.label} · {shown.title}
              </small>
              <div className="hwf3-console__detail">{shown.detail}</div>
            </div>
            {done && (
              <button
                type="button"
                className="pm-btn pm-btn--second"
                onClick={() => {
                  setAt(0);
                  setPicked(null);
                }}
              >
                ↻ Again
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function WorkflowLanes() {
  return (
    <ReactFlowProvider>
      <Lanes />
    </ReactFlowProvider>
  );
}
