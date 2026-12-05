import { DECISIONS } from "./decisions";
import { fileUrl, folderUrl } from "./github";

export function DecisionsSection() {
  return (
    <section className="hw-band" id="decisions" aria-labelledby="hw-decisions-title">
      <div className="hw-band__in">
        <div className="hw-band__intro">
          <p className="hw-kicker">Architectural decisions</p>
          <h2 id="hw-decisions-title">The choices that are hard to undo</h2>
          <p>
            Each one is written down as an ADR: a short record of what we decided and why, kept next to the code. When a
            decision changes, a new ADR replaces the old one.
          </p>
          <a className="hw-band__link" href={folderUrl("docs/adr")}>
            All ADRs on GitHub ↗
          </a>
        </div>
        <ol className="hw-adrs">
          {DECISIONS.map((adr) => (
            <li key={adr.number}>
              <header>
                <span className="hw-adrs__number">ADR {adr.number}</span>
                {adr.buildsOn.map((number) => (
                  <span key={number} className="hw-adrs__ref">
                    builds on {number}
                  </span>
                ))}
              </header>
              <h3>{adr.title}</h3>
              <p>{adr.decision}</p>
              <p className="hw-adrs__why">
                <b>Why</b> {adr.why}
              </p>
              <a href={fileUrl(adr.file)}>
                Read ADR {adr.number} on GitHub ↗
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
