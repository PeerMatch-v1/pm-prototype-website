import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { NO_FILTERS, ORDERS, type Filters, type Order } from "./explore";

export type ExplorerView = "list" | "map";

const year = z.coerce.number().pipe(z.int().min(1)).optional().catch(undefined);

/**
 * The filters, the order, the view and the open article. They live in the address, so a
 * search can be shared and the back button works.
 */
export function useExplorerAddress() {
  const address = useSearchParams();
  const text = (name: string) => address.get(name) ?? "";
  const from = year.parse(address.get("from") ?? undefined);
  const to = year.parse(address.get("to") ?? undefined);

  const filters: Filters = {
    query: text("query").trim(),
    topic: text("topic"),
    author: text("author"),
    institution: text("institution"),
    years: from && to ? [from, to] : undefined,
  };
  const order: Order = text("order") in ORDERS ? (text("order") as Order) : "cited";

  const view: ExplorerView = text("view") === "map" ? "map" : "list";

  function write(values: Record<string, string | number | undefined>, replace: boolean) {
    const next = new URLSearchParams(window.location.search);
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, String(value));
      else next.delete(name);
    }
    const url = next.size > 0 ? `?${next}` : window.location.pathname;
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
  }

  /** Closes the open article too. With `replace`, the back button skips the change. */
  function filter({ years, ...changes }: Partial<Filters>, { replace = false } = {}) {
    const range = years ?? filters.years;
    write({ ...changes, from: range?.[0], to: range?.[1], article: undefined }, replace);
  }

  return {
    filters,
    order,
    view,
    articleId: text("article"),
    filter,
    anyYear: () => write({ from: undefined, to: undefined, article: undefined }, false),
    clear: () => write({ ...NO_FILTERS, from: undefined, to: undefined, article: undefined }, false),
    show: (next: ExplorerView) => write({ view: next === "map" ? next : undefined }, false),
    sort: (next: Order) => write({ order: next }, true),
    // From one article to another, the back button still returns to the list.
    open: (id: string) => write({ article: id }, address.has("article")),
    close: () => write({ article: undefined }, true),
  };
}

export type ExplorerAddress = ReturnType<typeof useExplorerAddress>;
