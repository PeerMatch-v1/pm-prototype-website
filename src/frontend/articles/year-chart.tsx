import { useRef, useState } from "react";
import type { Exploration } from "./explore";
import { countArticles, yearName } from "./text";
import type { ExplorerAddress } from "./use-explorer-address";

type Props = { years: Exploration["years"]; address: ExplorerAddress };

/** Articles per year. A click chooses a year, and dragging chooses several. */
export function YearChart({ years, address }: Props) {
  const { filters, filter, anyYear } = address;
  const [from, to] = filters.years ?? [-Infinity, Infinity];
  const [pointed, setPointed] = useState<number>();
  const dragStart = useRef<number>(undefined);

  const highest = Math.max(1, ...years.map(({ total }) => total));
  const height = (count: number) => ({ height: `${(count / highest) * 100}%` });
  const describe = ({ year, total, matching }: Props["years"][number]) =>
    `${yearName(year)}: ${matching === total ? "" : `${matching} of `}${countArticles(total)}`;
  const shown = years.find(({ year }) => year === pointed);

  function toggle(year: number) {
    if (from === year && to === year) anyYear();
    else filter({ years: [year, year] });
  }

  return (
    <div className="ar-years" onPointerLeave={() => setPointed(undefined)}>
      <p>{shown ? describe(shown) : "Click a year, or drag across several"}</p>
      <div className="ar-years__plot" role="group" aria-label="Years">
        {years.map((entry) => {
          const { year, total, matching } = entry;
          const inRange = year >= from && year <= to;
          return (
            <button
              key={year}
              type="button"
              className={inRange ? undefined : "is-out"}
              aria-pressed={Boolean(filters.years) && inRange}
              aria-label={describe(entry)}
              onFocus={() => setPointed(year)}
              onPointerDown={(event) => {
                if (event.pointerType !== "mouse" || event.button !== 0) return;
                dragStart.current = year;
                toggle(year);
              }}
              onPointerEnter={(event) => {
                setPointed(year);
                const start = dragStart.current;
                if (event.pointerType !== "mouse" || event.buttons !== 1 || start === undefined) return;
                filter({ years: [Math.min(start, year), Math.max(start, year)] }, { replace: true });
              }}
              // A mouse has already chosen the year by pressing it.
              onClick={(event) => {
                if ((event.nativeEvent as PointerEvent).pointerType !== "mouse") toggle(year);
              }}
            >
              <i style={height(total)} />
              <i className="is-matching" style={height(matching)} />
            </button>
          );
        })}
      </div>
      <div className="ar-years__axis" aria-hidden="true">
        {years.map(({ year }) => (
          <span key={year}>{year % 5 === 0 && year}</span>
        ))}
      </div>
    </div>
  );
}
