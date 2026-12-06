import { ArchitectureMap } from "./architecture-map";
import { DecisionsSection } from "./decisions-section";
import "./how-it-works.css";
import { PipelineSection } from "./pipeline-section";
import { StackSection } from "./stack-section";
import { StoryPlayer } from "./story-player";

function BigPictureSection() {
  return (
    <section className="hw-section" id="architecture" aria-labelledby="hw-architecture-title">
      <div className="hw-section__head">
        <div>
          <p className="hw-kicker">The big picture</p>
          <h2 id="hw-architecture-title">One app, split into parts that only talk through interfaces</h2>
        </div>
      </div>
      <ArchitectureMap />
    </section>
  );
}

function BuildSection() {
  return (
    <section className="hw-section" id="workflow" aria-labelledby="hw-build-title">
      <div className="hw-section__head">
        <div>
          <p className="hw-kicker">How we build it</p>
          <h2 id="hw-build-title">One feature, from a question to production</h2>
          <p className="hw-lede">
            Agents interview us, write the spec, cut tickets, build them test-first and open the pull request. People
            answer, review and merge, and quality gates check every change. Here is one made-up feature, start to
            finish.
          </p>
        </div>
      </div>
      <StoryPlayer />
    </section>
  );
}

/** How the prototype is built: its architecture, its stack, the decisions behind it and how we work. */
export function HowItWorksPage() {
  return (
    <div className="hw">
      <header className="hw-hero">
        <p className="hw-kicker">How it works</p>
        <h1>
          From a manuscript to a <mark>ranked shortlist</mark>, and the system in between
        </h1>
        <p>First the system as a whole, then how it picks reviewers, then the tools and the way we build it.</p>
      </header>
      <BigPictureSection />
      <PipelineSection />
      <StackSection />
      <DecisionsSection />
      <BuildSection />
    </div>
  );
}
