"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const FORM = {
  title: "Self-supervised graph models for protein–ligand binding affinity",
  abstract:
    "We pretrain graph neural networks on unlabeled protein–ligand complexes to improve affinity prediction on low-data targets.",
  keywords: ["graph neural networks", "binding affinity", "self-supervision", "drug discovery"],
};

const STEPS = [
  "Reading title, abstract and keywords…",
  "Searching publication records…",
  "Checking conflicts of interest…",
  "Locating institutions…",
];

// Invented people in real cities, in the order they appear.
const REVIEWERS = [
  { name: "Dr. Amara Okafor", initials: "AO", city: "Toronto, Canada", lat: 43.7, lon: -79.4, match: 94 },
  { name: "Prof. Tomás Reyes", initials: "TR", city: "Lisbon, Portugal", lat: 38.7, lon: -9.1, match: 91 },
  { name: "Dr. Priya Raman", initials: "PR", city: "Bengaluru, India", lat: 13.0, lon: 77.6, match: 90 },
  { name: "Prof. Kenji Sato", initials: "KS", city: "Kyoto, Japan", lat: 35.0, lon: 135.8, match: 89 },
  { name: "Dr. Lucía Ferreira", initials: "LF", city: "São Paulo, Brazil", lat: -23.5, lon: -46.6, match: 87 },
  { name: "Dr. Jonas Brandt", initials: "JB", city: "Berlin, Germany", lat: 52.5, lon: 13.4, match: 86 },
  { name: "Dr. Mei Lin Zhou", initials: "MZ", city: "Singapore", lat: 1.35, lon: 103.8, match: 88, conflict: "Co-author 2023" },
];

// world-map.svg is 290 by 110 degrees, from 135°W 68°N.
const MAP = { width: 290, height: 110 };
const project = ({ lat, lon }: { lat: number; lon: number }) => ({ x: lon + 135, y: 68 - lat });
const pinStyle = (place: { lat: number; lon: number }) => {
  const { x, y } = project(place);
  return { left: `${(x / MAP.width) * 100}%`, top: `${(y / MAP.height) * 100}%` };
};

const BOSTON = { lat: 42.4, lon: -71.1 };

function arcTo(place: { lat: number; lon: number }) {
  const from = project(BOSTON);
  const to = project(place);
  const bendX = (from.x + to.x) / 2;
  const bendY = Math.min(from.y, to.y) - Math.abs(to.x - from.x) * 0.22 - 4;
  return `M${from.x},${from.y} Q${bendX.toFixed(1)},${bendY.toFixed(1)} ${to.x},${to.y}`;
}

type Field = keyof typeof FORM;

const START = {
  title: "",
  abstract: "",
  keywords: [] as string[],
  /** The keyword being typed. */
  draft: "",
  typing: null as Field | null,
  pressed: false,
  searching: false,
  /** How many of STEPS have started. */
  step: 0,
  /** The form has given way to the results. */
  submitted: false,
  originShown: false,
  /** How many of REVIEWERS are on the map and in the list. */
  shown: 0,
  done: false,
};

const RESULT = {
  ...START,
  ...FORM,
  submitted: true,
  originShown: true,
  shown: REVIEWERS.length,
  done: true,
};

type Wait = (ms: number) => Promise<void>;
type Change = (change: Partial<typeof START>) => void;

/** Plays the demo once: fill in the form, search, and reveal the reviewers. */
async function play(change: Change, wait: Wait) {
  async function type(text: string, speed: number, show: (typed: string) => void) {
    for (let length = 1; length <= text.length; length++) {
      show(text.slice(0, length));
      await wait(speed);
    }
  }

  await wait(500);
  change({ typing: "title" });
  await type(FORM.title, 26, (title) => change({ title }));
  change({ typing: "abstract" });
  await wait(200);
  await type(FORM.abstract, 13, (abstract) => change({ abstract }));
  change({ typing: "keywords" });
  await wait(200);
  for (const [i, keyword] of FORM.keywords.entries()) {
    await type(keyword, 24, (draft) => change({ draft }));
    await wait(120);
    change({ draft: "", keywords: FORM.keywords.slice(0, i + 1) });
  }
  change({ typing: null });
  await wait(350);

  change({ pressed: true });
  await wait(180);
  change({ pressed: false, searching: true });
  for (let step = 1; step <= STEPS.length; step++) {
    change({ step });
    await wait(620);
  }

  change({ searching: false, submitted: true });
  await wait(400);
  change({ originShown: true });
  await wait(300);
  for (let shown = 1; shown <= REVIEWERS.length; shown++) {
    change({ shown });
    await wait(330);
  }
  change({ done: true });
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(REDUCED_MOTION);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

/** The app window in the hero. It loops, or shows only its result when motion is reduced. */
export function Demo() {
  const reducedMotion = usePrefersReducedMotion();
  const [played, setPlayed] = useState(START);
  const [cut, setCut] = useState<"is-fading" | "is-resetting" | null>(null);
  const demo = reducedMotion ? RESULT : played;

  useEffect(() => {
    if (reducedMotion) return;
    // Clearing the timer leaves the loop waiting forever, which ends it.
    let timer: ReturnType<typeof setTimeout>;
    const wait: Wait = (ms) => new Promise((resolve) => (timer = setTimeout(resolve, ms)));

    async function loop() {
      for (;;) {
        await wait(50);
        setCut(null);
        await play((change) => setPlayed((now) => ({ ...now, ...change })), wait);
        await wait(5000);
        setCut("is-fading");
        await wait(450);
        setCut("is-resetting");
        setPlayed(START);
      }
    }
    loop();
    return () => {
      clearTimeout(timer);
      // Next keeps this state while another page is open.
      setPlayed(START);
      setCut(null);
    };
  }, [reducedMotion]);

  const caret = <i className="lp-caret" />;
  const typingClass = (field: Field) => demo.typing === field && "is-typing";

  return (
    <div className="lp-demo">
      <div className="lp-window">
        <div className="lp-window__bar">
          <i />
          <i />
          <i />
          <span>app.peermatch · Submissions · New</span>
        </div>
        <div className="lp-window__body">
          <aside>
            <a className="is-active">Submissions</a>
            <a>Reviewers</a>
            <a>Invitations</a>
            <a>Settings</a>
          </aside>
          <div className={classes("lp-window__main lp-stage", !reducedMotion && cut !== null && cut)}>
            <div className="lp-stage__head">
              <div>
                <small>New submission</small>
                <h3>Find reviewers for a manuscript</h3>
              </div>
              <span className={classes("lp-status", demo.done && "is-on")}>
                {demo.done && "6 recommended · 1 excluded"}
              </span>
            </div>

            <div className={classes("lp-collapse", demo.submitted && "is-collapsed")}>
              <div>
                <div className="lp-form">
                  <div className={classes("lp-field lp-field--title", typingClass("title"))}>
                    <label>Title</label>
                    <p>
                      {demo.title}
                      {caret}
                    </p>
                  </div>
                  <div className={classes("lp-field lp-field--abs", typingClass("abstract"))}>
                    <label>Abstract</label>
                    <p>
                      {demo.abstract}
                      {caret}
                    </p>
                  </div>
                  <div className={classes("lp-field", typingClass("keywords"))}>
                    <label>Keywords</label>
                    <p className="lp-kw">
                      {demo.keywords.map((keyword) => (
                        <i key={keyword} className="lp-keyword">
                          {keyword}
                        </i>
                      ))}
                      <span>{demo.draft}</span>
                      {caret}
                    </p>
                  </div>
                  <div className="lp-form__foot">
                    <span className="lp-toggle">Exclude conflicts</span>
                    <span className="lp-toggle">Geographic diversity</span>
                    <span className={classes("lp-find", demo.pressed && "is-pressed")}>Find reviewers →</span>
                  </div>
                </div>
                <div className={classes("lp-progress", demo.searching && "is-on")}>
                  <div className="lp-progress__bar">
                    <i style={{ width: `${(demo.step / STEPS.length) * 100}%` }} />
                  </div>
                  <span>{STEPS[demo.step - 1]}</span>
                </div>
              </div>
            </div>

            <div className={classes("lp-summary", demo.submitted && "is-in")}>
              <span className="lp-summary__icon">✓</span>
              <div>
                <b>{FORM.title}</b>
                <small>Abstract · 4 keywords · Authors in Boston, USA</small>
              </div>
              <a>Edit</a>
            </div>

            <div className={classes("lp-results", demo.submitted && "is-in")}>
              <div className="lp-map" style={{ aspectRatio: `${MAP.width} / ${MAP.height}` }}>
                <svg
                  className="lp-svg"
                  viewBox={`0 0 ${MAP.width} ${MAP.height}`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <image href="/landing/world-map.svg" {...MAP} />
                  {REVIEWERS.map((reviewer, i) => (
                    <path
                      key={reviewer.name}
                      className={classes("lp-arc", reviewer.conflict && "is-coi", i < demo.shown && "is-in")}
                      pathLength="1"
                      d={arcTo(reviewer)}
                    />
                  ))}
                </svg>
                <div className="lp-pins">
                  <span className={classes("lp-origin", demo.originShown && "is-in")} style={pinStyle(BOSTON)}>
                    <i />
                    <em>Authors · Boston</em>
                  </span>
                  {REVIEWERS.map((reviewer, i) => (
                    <span
                      key={reviewer.name}
                      className={classes("lp-pin", reviewer.conflict && "is-coi", i < demo.shown && "is-in")}
                      style={pinStyle(reviewer)}
                    >
                      <i />
                    </span>
                  ))}
                </div>
              </div>
              <p className={classes("lp-stats", demo.done && "is-in")}>
                <b>6</b> recommended · <b>6</b> countries · <b>3</b> continents · <b>1</b> excluded for conflict
              </p>
              <div className="lp-reviewers">
                {REVIEWERS.map(({ name, initials, city, match, conflict }, i) => (
                  <div
                    key={name}
                    className={classes("lp-reviewer", conflict && "is-coi", i < demo.shown && "is-in")}
                  >
                    <span className={`lp-av lp-av--${(i % 3) + 1}`}>{initials}</span>
                    <div>
                      <b>{name}</b>
                      <small>{city}</small>
                    </div>
                    <em>{match}%</em>
                    <i className={conflict ? "warn" : "ok"}>{conflict ?? "No conflicts"}</i>
                  </div>
                ))}
              </div>
            </div>
            <p className="lp-sample">Sample data</p>
          </div>
        </div>
      </div>
    </div>
  );
}
