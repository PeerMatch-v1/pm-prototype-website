import type { Match } from "@/contract/submissions";
import { styleOf } from "./match";

const STEP = 2;

/** How many articles have each match, with the reviewer's one pointed out. */
export function MatchChart({ counts, match }: { counts: number[]; match: Match }) {
  const own = Math.floor(match.percentage / STEP);
  const bars = Array.from({ length: Math.ceil(counts.length / STEP) }, (_, index) => ({
    index,
    from: index * STEP,
    count: counts.slice(index * STEP, (index + 1) * STEP).reduce((sum, count) => sum + count, 0),
  }));
  const highest = Math.max(...bars.map(({ count }) => count));
  const used = bars.filter(({ index, count }) => count > 0 || index === own);
  const shown = bars.slice(used[0].index, used.at(-1)!.index + 1);

  return (
    <figure className="su-chart">
      <div aria-hidden="true">
        {shown.map(({ index, from, count }) => (
          <span key={from} title={`${from}–${from + STEP - 1}%: ${count} ${count === 1 ? "article" : "articles"}`}>
            {index === own && <b>{match.percentage}%</b>}
            <i
              style={{
                height: `${(count / highest) * 100}%`,
                minHeight: count > 0 || index === own ? 3 : 0,
                background: index === own ? styleOf(match).color : undefined,
              }}
            />
          </span>
        ))}
      </div>
      <p aria-hidden="true">
        {shown.map(({ from }) => (
          <span key={from}>{from % 10 === 0 && `${from}%`}</span>
        ))}
      </p>
      <figcaption>How many articles have each match with your submission</figcaption>
    </figure>
  );
}
