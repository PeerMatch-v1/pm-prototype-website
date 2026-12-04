import { Fragment, type CSSProperties } from "react";

/** Words that appear one after the other. `from` is the place of the first one in the headline. */
function Words({ text, from }: { text: string; from: number }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={index}>
      {index > 0 && " "}
      <span className="lp-word" style={{ "--place": from + index } as CSSProperties}>
        {word}
      </span>
    </Fragment>
  ));
}

export function HeroHeadline() {
  return (
    <h1>
      <Words text="Find the" from={0} />{" "}
      <mark>
        <Words text="right reviewers" from={2} />
      </mark>
      <Words text=", without" from={3} />{" "}
      <mark>
        <Words text="the hunt" from={5} />
      </mark>
      <Words text="." from={6} />
    </h1>
  );
}
