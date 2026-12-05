"use client";

// One mock screen per chapter of the story player.

import { Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import type { CSSProperties, ReactNode } from "react";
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
} from "./story";

/** Shows the first `count` characters, as if typed. */
function typed(text: string, t: number, perTick = 18) {
  return text.slice(0, Math.max(0, t) * perTick);
}

function Bubble({ from, children }: { from: "you" | "agent"; children: ReactNode }) {
  return (
    <div className={`hw-story-bubble is-${from}`}>
      <span>{from === "you" ? "🧑" : "🤖"}</span>
      <div>{children}</div>
    </div>
  );
}

export function AskScreen({ t }: { t: number }) {
  return (
    <div className="hw-story-chat">
      <p className="hw-story-system">/grill-with-docs</p>
      <Bubble from="you">
        {typed(OPENING, t)}
        {typed(OPENING, t).length < OPENING.length && <i className="hw-story-caret" />}
      </Bubble>
    </div>
  );
}

export function GrillScreen({ answers, onAnswer }: { answers: number[]; onAnswer: (choice: number) => void }) {
  return (
    <div className="hw-story-chat">
      <Bubble from="you">{OPENING}</Bubble>
      {QUESTIONS.slice(0, answers.length + 1).map((question, index) => (
        <div key={question.ask} className="hw-story-turn">
          <Bubble from="agent">
            <small>Question {index + 1} of {QUESTIONS.length}</small>
            {question.ask}
            {answers[index] === undefined && (
              <div className="hw-story-options" role="group" aria-label="Your answer">
                {question.options.map((option, choice) => (
                  <button key={option} type="button" onClick={() => onAnswer(choice)}>
                    {option}
                    {choice === question.answer && <em>recommended</em>}
                  </button>
                ))}
              </div>
            )}
          </Bubble>
          {answers[index] !== undefined && <Bubble from="you">{question.options[answers[index]]}</Bubble>}
        </div>
      ))}
      {answers.length === QUESTIONS.length && (
        <Bubble from="agent">
          <span className="hw-story-note">📘 {GLOSSARY_NOTE}</span> I have what I need. Writing the spec.
        </Bubble>
      )}
    </div>
  );
}

export function SpecScreen({ t, answers }: { t: number; answers: number[] }) {
  return (
    <article className="hw-story-issue">
      <header>
        <span className="hw-story-open">● Open</span>
        <h4>
          {SPEC.title} <span>#{SPEC.number}</span>
        </h4>
        <small>
          Milestone <b>{SPEC.milestone}</b> · Execution <code>{SPEC.mode}</code>
        </small>
      </header>
      {t >= 1 && (
        <section>
          <h5>Problem</h5>
          <p>{SPEC.problem}</p>
        </section>
      )}
      {t >= 3 && (
        <section>
          <h5>Decisions (from your answers)</h5>
          <ul>
            {QUESTIONS.map((question, index) => (
              <li key={question.ask} className="hw-story-pop">
                {question.options[answers[index] ?? question.answer]}
              </li>
            ))}
          </ul>
        </section>
      )}
      {t >= 5 && (
        <section>
          <h5>User stories</h5>
          <ul>
            {SPEC.stories.map((story) => (
              <li key={story} className="hw-story-pop">
                {story}
              </li>
            ))}
          </ul>
          <p className="hw-story-muted">Out of scope: {SPEC.outOfScope}</p>
        </section>
      )}
    </article>
  );
}

const WAVE_COLORS = ["#E5EDFD", "#FFF1C7", "#E2F3EB"];

function TicketNode({ data }: NodeProps<Node<{ number: number; title: string; wave: number; shown: boolean }>>) {
  return (
    <div
      className={data.shown ? "hw-story-ticket is-shown" : "hw-story-ticket"}
      style={{ background: WAVE_COLORS[data.wave - 1] }}
    >
      <Handle type="target" position={Position.Left} />
      <small>
        #{data.number} · wave {data.wave}
      </small>
      <b>{data.title}</b>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export function TicketsScreen({ t }: { t: number }) {
  const rows: Record<number, number> = { 42: 1, 43: 0, 44: 2, 45: 1 };
  const nodes: Node[] = TICKETS.map((ticket, index) => ({
    id: String(ticket.number),
    type: "ticket",
    position: { x: (ticket.wave - 1) * 280, y: rows[ticket.number] * 100 },
    data: { ...ticket, shown: t > index },
  }));
  const edges: Edge[] = TICKETS.flatMap((ticket) =>
    ticket.blockedBy.map((blocker) => ({
      id: `${blocker}-${ticket.number}`,
      source: String(blocker),
      target: String(ticket.number),
      animated: t > 4,
      label: "blocks",
      markerEnd: { type: MarkerType.ArrowClosed, color: "#14213A" },
      hidden: t <= TICKETS.findIndex(({ number }) => number === ticket.number),
    })),
  );
  return (
    <div className="hw-story-tickets">
      <p className="hw-story-muted">Four vertical slices. An arrow means “can&apos;t start until this is done”.</p>
      <div className="hw-story-tickets__flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={{ ticket: TicketNode }}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
        />
      </div>
    </div>
  );
}

export function ImplementScreen({ t }: { t: number }) {
  // Wave 1 runs ticks 0-3, wave 2 ticks 3-6, wave 3 ticks 6-9, the review after that.
  const progress = (wave: number) => Math.min(3, Math.max(0, t - (wave - 1) * 3));
  return (
    <div className="hw-story-orchestrator">
      <div className="hw-story-waves">
        {[1, 2, 3].map((wave) => (
          <div key={wave} className="hw-story-wave">
            <small>
              Wave {wave} {wave === 2 && "· 2 agents in parallel"}
            </small>
            {TICKETS.filter((ticket) => ticket.wave === wave).map((ticket) => {
              const done = progress(wave);
              return (
                <div key={ticket.number} className={done === 3 ? "hw-story-agent is-done" : done ? "hw-story-agent is-busy" : "hw-story-agent"}>
                  <b>
                    #{ticket.number} {ticket.title}
                  </b>
                  <i style={{ "--w": `${(done / 3) * 100}%` } as CSSProperties} />
                  <ul>
                    {AGENT_LOGS[ticket.number].slice(0, done).map((line) => (
                      <li key={line} className={line.startsWith("✗") ? "is-red" : line.startsWith("✓") ? "is-green" : undefined}>
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {t >= 10 && (
        <div className="hw-story-review hw-story-pop">
          <b>code-review</b>
          {REVIEW_FINDINGS.map((finding) => (
            <p key={finding.axis}>
              <span className={`hw-story-chip is-${finding.result}`}>
                {finding.axis}: {finding.result === "pass" ? "✓ pass" : "fixed"}
              </span>
              {finding.text}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrScreen({ t }: { t: number }) {
  return (
    <div className="hw-story-pr">
      <header>
        <h4>
          {PR.title} <span>#{PR.number}</span>
        </h4>
        <small>
          <span className="hw-story-open">● Open</span> <code>{PR.branch}</code> → <code>main</code> ·{" "}
          <span className="is-green">+{PR.added}</span> <span className="is-red">−{PR.removed}</span>
        </small>
      </header>
      <div className="hw-story-pr__body">
        <ul className="hw-story-files">
          {PR.files.slice(0, Math.max(1, t)).map((file) => (
            <li key={file.path}>
              <code>{file.path}</code>
              <span className="is-green">+{file.added}</span>
            </li>
          ))}
        </ul>
        <pre className="hw-story-diff">
          {PR.diff.map((line, index) => (
            <span key={index} className={line.kind === "+" ? "is-add" : line.kind === "-" ? "is-del" : undefined}>
              {line.kind} {line.text}
              {"\n"}
            </span>
          ))}
        </pre>
      </div>
      {t >= 4 && (
        <div className="hw-story-comments">
          <Bubble from="you">
            <small>on {HUMAN_REVIEW.comment.file}</small>
            {HUMAN_REVIEW.comment.text}
          </Bubble>
          {t >= 6 && <Bubble from="agent">{HUMAN_REVIEW.reply.text}</Bubble>}
          {t >= 7 && <p className="hw-story-approved hw-story-pop">✓ You approved these changes</p>}
        </div>
      )}
    </div>
  );
}

export function GatesScreen({ t }: { t: number }) {
  // Checks start one tick apart. Tests fail at tick 4, the agent fixes them at 6, and they rerun at 8.
  function state(index: number, failsFirst: boolean) {
    const start = index;
    if (t < start) return "queued";
    if (t < start + 2) return "running";
    if (!failsFirst) return "passed";
    if (t < 6) return "failed";
    if (t < 8) return "fixing";
    if (t < 10) return "running";
    return "passed";
  }
  return (
    <div className="hw-story-gates">
      {GATES.map((gate, index) => {
        const status = state(index, !!gate.failsFirst);
        return (
          <div key={gate.id} className={`hw-story-gate is-${status}`}>
            <span className="hw-story-gate__icon" aria-hidden="true" />
            <b>{gate.name}</b>
            <small>{gate.tool}</small>
            <span className="hw-story-gate__detail">
              {status === "passed" && gate.detail}
              {status === "failed" && gate.failsFirst?.log}
              {status === "fixing" && gate.failsFirst?.fix}
              {status === "running" && "Running…"}
              {status === "queued" && "Queued"}
            </span>
          </div>
        );
      })}
      {t >= 10 && <p className="hw-story-approved hw-story-pop">✓ All checks have passed</p>}
    </div>
  );
}

export function MergeScreen({ merged, onMerge }: { merged: boolean; onMerge: () => void }) {
  return (
    <div className="hw-story-merge">
      {!merged ? (
        <>
          <p className="hw-story-approved">✓ Approved · ✓ All checks passed · No conflicts</p>
          <button type="button" className="pm-btn pm-btn--hard hw-story-merge__button" onClick={onMerge}>
            {MERGE.how}
          </button>
          <p className="hw-story-muted">Only a person merges. Go on, press it.</p>
        </>
      ) : (
        <div className="hw-story-merged hw-story-pop">
          <span className="hw-story-merged__badge">⮑ Merged</span>
          <p>Closes {MERGE.closes.join(", ")}</p>
          <p>🚀 {MERGE.deploy}</p>
          <p className="hw-story-muted">From one sentence to production: 3 answers, 1 review comment and 1 click from you.</p>
        </div>
      )}
    </div>
  );
}

