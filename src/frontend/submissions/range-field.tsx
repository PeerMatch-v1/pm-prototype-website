import { useState } from "react";
import { DISTANCES, type Options } from "@/contract/submissions";

type Range = Options["range"];
type Place = { latitude: number; longitude: number };

/** To about a kilometer, which is all the range needs to know of where the user is. */
const rounded = (degrees: number) => Math.round(degrees * 100) / 100;

/** Asks the browser where the user is, then lets them choose how far from there reviewers can be. */
export function RangeField({ range, onChange }: { range: Range; onChange: (range: Range) => void }) {
  const [place, setPlace] = useState<Place | undefined>(range);
  const [search, setSearch] = useState<"searching" | "failed">();

  function locate() {
    setSearch("searching");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPlace({ latitude: rounded(coords.latitude), longitude: rounded(coords.longitude) });
        setSearch(undefined);
      },
      () => setSearch("failed"),
      { timeout: 15_000 },
    );
  }

  function forget() {
    setPlace(undefined);
    onChange(undefined);
  }

  function choose(kilometers: number) {
    onChange(place && kilometers ? { latitude: place.latitude, longitude: place.longitude, kilometers } : undefined);
  }

  if (!place) {
    return (
      <div className="su-range">
        <b>Distance from you</b>
        <button type="button" className="pm-btn pm-btn--second pm-btn--small" disabled={search === "searching"} onClick={locate}>
          {search === "searching" ? "Finding your location…" : "Use my location"}
        </button>
        {search === "failed" && (
          <p className="pm-error" role="alert">
            Your location couldn&apos;t be found. Allow it in your browser, then try again.
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="su-range">
      <label>
        Distance from you
        <select className="pm-input" value={range?.kilometers ?? 0} onChange={(event) => choose(Number(event.target.value))}>
          <option value={0}>Any</option>
          {DISTANCES.map((kilometers) => (
            <option key={kilometers} value={kilometers}>
              Up to {kilometers.toLocaleString("en")} km
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="ar-link" onClick={forget}>
        Forget my location
      </button>
    </div>
  );
}
