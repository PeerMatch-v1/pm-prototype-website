"use client";

// PROTOTYPE: throwaway. Workflow variant 1: a story player. One mock screen per chapter (the chat, the
// issue, the ticket graph, the orchestrator, the pull request, the checks, the merge), played like a video.
// You answer the grilling questions yourself, and the spec quotes your answers.

import { Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { useEffect, useEffectEvent, useState, type CSSProperties, type ReactNode } from "react";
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

const TICK = 700;

type Who = "you" | "agent" | "ci";
const WHO: Record<Who, string> = { you: "🧑 You", agent: "🤖 Agents", ci: "⚙️ CI" };

const CHAPTERS: { id: string; title: string; who: Who[]; screen: string; length: number }[] = [
  { id: "ask", title: "You bring an idea", who: ["you"], screen: "Claude Code · grill-with-docs", length: 5 },
  { id: "grill", title: "The agent grills you", who: ["agent", "you"], screen: "Claude Code · grill-with-docs", length: 6 },
  { id: "spec", title: "It becomes a spec", who: ["agent"], screen: `github.com · Issue #${SPEC.number}`, length: 7 },
  { id: "tickets", title: "The spec becomes tickets", who: ["agent"], screen: "github.com · Milestone: Reviewer exclusions", length: 6 },
  { id: "implement", title: "The orchestrator builds them", who: ["agent"], screen: "Claude Code · implement-spec", length: 13 },
  { id: "pr", title: "A pull request, reviewed by you", who: ["agent", "you"], screen: `github.com · Pull request #${PR.number}`, length: 8 },
  { id: "gates", title: "Quality gates", who: ["ci", "agent"], screen: `github.com · Checks for #${PR.number}`, length: 12 },
  { id: "merge", title: "You merge, it ships", who: ["you"], screen: `github.com · Pull request #${PR.number}`, length: 6 },
];

/** Shows the first `count` characters, as if typed. */
function typed(text: string, t: number, perTick = 18) {
  return text.slice(0, Math.max(0, t) * perTick);
}

function Bubble({ from, children }: { from: "you" | "agent"; children: ReactNode }) {
  return (
    <div className={`hwf1-bubble is-${from}`}>
      <span>{from === "you" ? "🧑" : "🤖"}</span>
      <div>{children}</div>
    </div>
  );
}

function AskScreen({ t }: { t: number }) {
  return (
    <div className="hwf1-chat">
      <p className="hwf1-system">/grill-with-docs</p>
      <Bubble from="you">
        {typed(OPENING, t)}
        {typed(OPENING, t).length < OPENING.length && <i className="hwf1-caret" />}
      </Bubble>
    </div>
  );
}

function GrillScreen({ answers, onAnswer }: { answers: number[]; onAnswer: (choice: number) => void }) {
  return (
    <div className="hwf1-chat">
      <Bubble from="you">{OPENING}</Bubble>
      {QUESTIONS.slice(0, answers.length + 1).map((question, index) => (
        <div key={question.ask} className="hwf1-turn">
          <Bubble from="agent">
            <small>Question {index + 1} of {QUESTIONS.length}</small>
            {question.ask}
            {answers[index] === undefined && (
              <div className="hwf1-options" role="group" aria-label="Your answer">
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
          <span className="hwf1-note">📘 {GLOSSARY_NOTE}</span> I have what I need. Writing the spec.
        </Bubble>
      )}
    </div>
  );
}

function SpecScreen({ t, answers }: { t: number; answers: number[] }) {
  return (
    <article className="hwf1-issue">
      <header>
        <span className="hwf1-open">● Open</span>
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
              <li key={question.ask} className="hwf1-pop">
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
              <li key={story} className="hwf1-pop">
                {story}
              </li>
            ))}
          </ul>
          <p className="hwf1-muted">Out of scope: {SPEC.outOfScope}</p>
        </section>
      )}
    </article>
  );
}

const WAVE_COLORS = ["#E5EDFD", "#FFF1C7", "#E2F3EB"];

function TicketNode({ data }: NodeProps<Node<{ number: number; title: string; wave: number; shown: boolean }>>) {
  return (
    <div
      className={data.shown ? "hwf1-ticket is-shown" : "hwf1-ticket"}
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

function TicketsScreen({ t }: { t: number }) {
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
    <div className="hwf1-tickets">
      <p className="hwf1-muted">Four vertical slices. An arrow means “can&apos;t start until this is done”.</p>
      <div className="hwf1-tickets__flow">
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

function ImplementScreen({ t }: { t: number }) {
  // Wave 1 runs ticks 0-3, wave 2 ticks 3-6, wave 3 ticks 6-9, the review after that.
  const progress = (wave: number) => Math.min(3, Math.max(0, t - (wave - 1) * 3));
  return (
    <div className="hwf1-orchestrator">
      <div className="hwf1-waves">
        {[1, 2, 3].map((wave) => (
          <div key={wave} className="hwf1-wave">
            <small>
              Wave {wave} {wave === 2 && "· 2 agents in parallel"}
            </small>
            {TICKETS.filter((ticket) => ticket.wave === wave).map((ticket) => {
              const done = progress(wave);
              return (
                <div key={ticket.number} className={done === 3 ? "hwf1-agent is-done" : done ? "hwf1-agent is-busy" : "hwf1-agent"}>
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
        <div className="hwf1-review hwf1-pop">
          <b>code-review</b>
          {REVIEW_FINDINGS.map((finding) => (
            <p key={finding.axis}>
              <span className={`hwf1-chip is-${finding.result}`}>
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

function PrScreen({ t }: { t: number }) {
  return (
    <div className="hwf1-pr">
      <header>
        <h4>
          {PR.title} <span>#{PR.number}</span>
        </h4>
        <small>
          <span className="hwf1-open">● Open</span> <code>{PR.branch}</code> → <code>main</code> ·{" "}
          <span className="is-green">+{PR.added}</span> <span className="is-red">−{PR.removed}</span>
        </small>
      </header>
      <div className="hwf1-pr__body">
        <ul className="hwf1-files">
          {PR.files.slice(0, Math.max(1, t)).map((file) => (
            <li key={file.path}>
              <code>{file.path}</code>
              <span className="is-green">+{file.added}</span>
            </li>
          ))}
        </ul>
        <pre className="hwf1-diff">
          {PR.diff.map((line, index) => (
            <span key={index} className={line.kind === "+" ? "is-add" : line.kind === "-" ? "is-del" : undefined}>
              {line.kind} {line.text}
              {"\n"}
            </span>
          ))}
        </pre>
      </div>
      {t >= 4 && (
        <div className="hwf1-comments">
          <Bubble from="you">
            <small>on {HUMAN_REVIEW.comment.file}</small>
            {HUMAN_REVIEW.comment.text}
          </Bubble>
          {t >= 6 && <Bubble from="agent">{HUMAN_REVIEW.reply.text}</Bubble>}
          {t >= 7 && <p className="hwf1-approved hwf1-pop">✓ You approved these changes</p>}
        </div>
      )}
    </div>
  );
}

function GatesScreen({ t }: { t: number }) {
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
    <div className="hwf1-gates">
      {GATES.map((gate, index) => {
        const status = state(index, !!gate.failsFirst);
        return (
          <div key={gate.id} className={`hwf1-gate is-${status}`}>
            <span className="hwf1-gate__icon" aria-hidden="true" />
            <b>{gate.name}</b>
            <small>{gate.tool}</small>
            <span className="hwf1-gate__detail">
              {status === "passed" && gate.detail}
              {status === "failed" && gate.failsFirst?.log}
              {status === "fixing" && gate.failsFirst?.fix}
              {status === "running" && "Running…"}
              {status === "queued" && "Queued"}
            </span>
          </div>
        );
      })}
      {t >= 10 && <p className="hwf1-approved hwf1-pop">✓ All checks have passed</p>}
    </div>
  );
}

function MergeScreen({ merged, onMerge }: { merged: boolean; onMerge: () => void }) {
  return (
    <div className="hwf1-merge">
      {!merged ? (
        <>
          <p className="hwf1-approved">✓ Approved · ✓ All checks passed · No conflicts</p>
          <button type="button" className="pm-btn pm-btn--hard hwf1-merge__button" onClick={onMerge}>
            {MERGE.how}
          </button>
          <p className="hwf1-muted">Only a person merges. Go on, press it.</p>
        </>
      ) : (
        <div className="hwf1-merged hwf1-pop">
          <span className="hwf1-merged__badge">⮑ Merged</span>
          <p>Closes {MERGE.closes.join(", ")}</p>
          <p>🚀 {MERGE.deploy}</p>
          <p className="hwf1-muted">From one sentence to production: 3 answers, 1 review comment and 1 click from you.</p>
        </div>
      )}
    </div>
  );
}

export function WorkflowStoryPlayer() {
  const [chapter, setChapter] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [merged, setMerged] = useState(false);
  const current = CHAPTERS[chapter];

  function go(index: number) {
    setChapter(index);
    setT(0);
    if (CHAPTERS[index].id !== "merge") setMerged(false);
  }

  // Each tick: the grill answers for you if you wait, the merge presses itself, then the next chapter starts.
  const onTick = useEffectEvent(() => {
    const next = t + 1;
    let answered = answers.length;
    if (current.id === "grill" && answered < QUESTIONS.length && next % 4 === 0) {
      setAnswers((list) => [...list, QUESTIONS[list.length].answer]);
      answered += 1;
    }
    if (current.id === "merge" && next >= current.length && !merged) setMerged(true);
    const waiting = current.id === "grill" && answered < QUESTIONS.length;
    if (!waiting && next >= current.length + 2) {
      if (chapter < CHAPTERS.length - 1) go(chapter + 1);
      else setPlaying(false);
      return;
    }
    setT(next);
  });

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(onTick, TICK);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <div className="hwf1">
      <ol className="hwf1-rail" aria-label="Chapters">
        {CHAPTERS.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={index === chapter ? "step" : undefined}
              className={index < chapter ? "is-done" : undefined}
              onClick={() => go(index)}
            >
              <span className="hwf1-rail__dot">{index < chapter ? "✓" : index + 1}</span>
              <span>
                <b>{item.title}</b>
                <small>{item.who.map((who) => WHO[who]).join(" · ")}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="hwf1-stage">
        <div className="hwf1-window">
          <div className="hwf1-window__bar">
            <i />
            <i />
            <i />
            <span>{current.screen}</span>
          </div>
          <div className="hwf1-window__body" key={current.id}>
            {current.id === "ask" && <AskScreen t={playing ? t : 99} />}
            {current.id === "grill" && (
              <GrillScreen answers={answers} onAnswer={(choice) => setAnswers((list) => [...list, choice])} />
            )}
            {current.id === "spec" && <SpecScreen t={playing ? t : 99} answers={answers} />}
            {current.id === "tickets" && <TicketsScreen t={playing ? t : 99} />}
            {current.id === "implement" && <ImplementScreen t={playing ? t : 99} />}
            {current.id === "pr" && <PrScreen t={playing ? t : 99} />}
            {current.id === "gates" && <GatesScreen t={playing ? t : 99} />}
            {current.id === "merge" && <MergeScreen merged={merged} onMerge={() => setMerged(true)} />}
          </div>
        </div>

        <div className="hwf1-controls">
          <button type="button" aria-label="Previous chapter" onClick={() => go(Math.max(0, chapter - 1))}>
            ←
          </button>
          <button
            type="button"
            className="pm-btn pm-btn--hard pm-btn--yellow pm-btn--small"
            onClick={() => {
              if (!playing && chapter === CHAPTERS.length - 1 && merged) {
                setAnswers([]);
                go(0);
              } else if (!playing) setT(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "❚❚ Pause" : "▶ Play the story"}
          </button>
          <button
            type="button"
            aria-label="Next chapter"
            onClick={() => go(Math.min(CHAPTERS.length - 1, chapter + 1))}
          >
            →
          </button>
          <div className="hwf1-progress" aria-hidden="true">
            <i style={{ width: `${((chapter + Math.min(1, t / (current.length + 2))) / CHAPTERS.length) * 100}%` }} />
          </div>
          {current.id === "grill" && answers.length < QUESTIONS.length && (
            <span className="hwf1-yourturn">Your turn: pick an answer</span>
          )}
        </div>
      </div>
    </div>
  );
}
