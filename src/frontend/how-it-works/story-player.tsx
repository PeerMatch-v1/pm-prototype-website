"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { FEATURE, PR, QUESTIONS, SPEC } from "./story";
import {
  AskScreen,
  GatesScreen,
  GrillScreen,
  ImplementScreen,
  MergeScreen,
  PrScreen,
  SpecScreen,
  TicketsScreen,
} from "./story-screens";

const TICK = 700;

type Who = "you" | "agent" | "ci";
const WHO: Record<Who, string> = { you: "🧑 You", agent: "🤖 Agents", ci: "⚙️ CI" };

const CHAPTERS: { id: string; title: string; who: Who[]; screen: string; length: number }[] = [
  { id: "ask", title: "You bring an idea", who: ["you"], screen: "Claude Code · grill-with-docs", length: 5 },
  { id: "grill", title: "The agent grills you", who: ["agent", "you"], screen: "Claude Code · grill-with-docs", length: 6 },
  { id: "spec", title: "It becomes a spec", who: ["agent"], screen: `github.com · Issue #${SPEC.number}`, length: 7 },
  { id: "tickets", title: "The spec becomes tickets", who: ["agent"], screen: `github.com · Milestone: ${SPEC.milestone}`, length: 6 },
  { id: "implement", title: "The orchestrator builds them", who: ["agent"], screen: "Claude Code · implement-spec", length: 13 },
  { id: "pr", title: "A pull request, reviewed by you", who: ["agent", "you"], screen: `github.com · Pull request #${PR.number}`, length: 8 },
  { id: "gates", title: "Quality gates", who: ["ci", "agent"], screen: `github.com · Checks for #${PR.number}`, length: 12 },
  { id: "merge", title: "You merge, it ships", who: ["you"], screen: `github.com · Pull request #${PR.number}`, length: 6 },
];

/**
 * One made-up feature told chapter by chapter in a mock app window: you answer the questions, the spec
 * quotes your answers, agents build the tickets, a check fails and is fixed, and you review and merge.
 */
export function StoryPlayer() {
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
    <div className="hw-story">
      <ol className="hw-story-rail" aria-label="Chapters">
        {CHAPTERS.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={index === chapter ? "step" : undefined}
              className={index < chapter ? "is-done" : undefined}
              onClick={() => go(index)}
            >
              <span className="hw-story-rail__dot">{index < chapter ? "✓" : index + 1}</span>
              <span>
                <b>{item.title}</b>
                <small>{item.who.map((who) => WHO[who]).join(" · ")}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="hw-story-stage">
        <p className="hw-story-feature">
          The feature in this story: <b>{FEATURE}</b>
        </p>
        <div className="hw-story-window">
          <div className="hw-story-window__bar">
            <i />
            <i />
            <i />
            <span>{current.screen}</span>
          </div>
          <div className="hw-story-window__body" key={current.id}>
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

        <div className="hw-story-controls">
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
          <div className="hw-story-progress" aria-hidden="true">
            <i style={{ width: `${((chapter + Math.min(1, t / (current.length + 2))) / CHAPTERS.length) * 100}%` }} />
          </div>
          {current.id === "grill" && answers.length < QUESTIONS.length && (
            <span className="hw-story-yourturn">Your turn: pick an answer</span>
          )}
        </div>
      </div>
    </div>
  );
}
