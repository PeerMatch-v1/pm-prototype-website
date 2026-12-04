import { useState } from "react";
import type { Exploration, Group } from "./explore";
import { yearsName } from "./text";
import type { ExplorerAddress } from "./use-explorer-address";
import { YearChart } from "./year-chart";

const ROWS = 4;
const MORE_ROWS = 40;

const GROUPS = [
  { group: "topic", title: "Topics", icon: "M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01" },
  { group: "author", title: "Authors", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.5-6 8-6s8 2 8 6" },
  { group: "institution", title: "Institutions", icon: "M3 9l9-5 9 5zM5 20h14M7 12v5M12 12v5M17 12v5" },
] as const;

type Props = { exploration: Exploration; address: ExplorerAddress };

/** Statistics about the articles, which also filter them. Each section has its own color. */
export function FilterSections({ exploration, address }: Props) {
  return (
    <>
      <Section kind="year" title="Years" icon="M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5">
        <YearChart years={exploration.years} address={address} />
      </Section>
      {GROUPS.map(({ group, title, icon }) => (
        <Section key={group} kind={group} title={title} icon={icon}>
          <Bars group={group} exploration={exploration} address={address} />
        </Section>
      ))}
    </>
  );
}

function Section(props: { kind: Group | "year"; title: string; icon: string; children: React.ReactNode }) {
  return (
    <details className="ar-section" data-kind={props.kind} open>
      <summary>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d={props.icon} />
        </svg>
        {props.title}
      </summary>
      {props.children}
    </details>
  );
}

function Bars({ group, exploration, address }: Props & { group: Group }) {
  const [more, setMore] = useState(false);
  const entries = exploration[group];
  const chosen = address.filters[group];
  const highest = entries[0]?.count;
  const visible = entries.filter(({ name }, index) => index < (more ? MORE_ROWS : ROWS) || name === chosen);

  return (
    <div className="ar-bars">
      <ul>
        {visible.map(({ name, count }) => (
          <li key={name}>
            <button
              type="button"
              aria-pressed={name === chosen}
              onClick={() => address.filter({ [group]: name === chosen ? "" : name })}
            >
              <span title={name}>{name}</span>
              <span>{count}</span>
              <i style={{ width: `${(count / highest) * 100}%` }} />
            </button>
          </li>
        ))}
      </ul>
      {entries.length > ROWS && (
        <button type="button" className="ar-more" onClick={() => setMore(!more)}>
          {more ? "Show fewer" : "Show more"}
        </button>
      )}
    </div>
  );
}

/** The filters in use, in the color of their section. */
export function FiltersInUse({ address }: { address: ExplorerAddress }) {
  const { filters, filter, anyYear } = address;
  const inUse = [
    ...(filters.years ? [{ kind: "year", name: yearsName(filters.years), remove: anyYear }] : []),
    ...GROUPS.filter(({ group }) => filters[group]).map(({ group }) => ({
      kind: group,
      name: filters[group],
      remove: () => filter({ [group]: "" }),
    })),
  ];
  if (inUse.length === 0) return null;
  return (
    <ul className="ar-in-use" aria-label="Filters in use">
      {inUse.map(({ kind, name, remove }) => (
        <li key={kind} data-kind={kind}>
          <span>{name}</span>
          <button type="button" aria-label={`Remove ${name}`} onClick={remove}>
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
