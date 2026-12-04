import type { ExplorerAddress, ExplorerView } from "./use-explorer-address";

const VIEWS: { view: ExplorerView; name: string }[] = [
  { view: "list", name: "List" },
  { view: "map", name: "Map" },
];

export function ViewSwitch({ address }: { address: ExplorerAddress }) {
  return (
    <div className="ar-view" role="group" aria-label="View">
      {VIEWS.map(({ view, name }) => (
        <button key={view} type="button" aria-pressed={address.view === view} onClick={() => address.show(view)}>
          {name}
        </button>
      ))}
    </div>
  );
}
