import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";

import { SiteLayout } from "../components/site/Layout";
import { pageHead, pageTitle } from "../components/site/seo";
import { CATALOG, CatalogCard, matchesQuery } from "../components/site/catalog";

const FILTERS = [
  { key: "all", label: "All Titles" },
  { key: "policy", label: "Politics & International Affairs" },
  { key: "practice", label: "Education & Practice" },
  { key: "fiction", label: "Fantasy & Speculative Fiction" },
  { key: "kids", label: "Children's Books" },
] as const;

type ListKey = (typeof FILTERS)[number]["key"];
type SortKey = "list" | "title" | "series";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "list", label: "By list" },
  { key: "title", label: "A to Z" },
  { key: "series", label: "Series first" },
];

// The view lives in the address (?list=fiction&q=dragon), so a filtered
// catalogue can be bookmarked or sent to someone.
type CatalogSearch = { list?: ListKey; q?: string; sort?: SortKey };

export const Route = createFileRoute("/books")({
  validateSearch: (raw: Record<string, unknown>): CatalogSearch => {
    const list = FILTERS.some((f) => f.key === raw.list && f.key !== "all")
      ? (raw.list as ListKey)
      : undefined;
    const q = typeof raw.q === "string" && raw.q.trim().length > 0 ? raw.q.slice(0, 80) : undefined;
    const sort = SORTS.some((s) => s.key === raw.sort && s.key !== "list")
      ? (raw.sort as SortKey)
      : undefined;
    return { ...(list ? { list } : {}), ...(q ? { q } : {}), ...(sort ? { sort } : {}) };
  },
  head: () =>
    pageHead({
      title: pageTitle("The Catalog"),
      description:
        "Every book from Maple & Pine Press: politics and international affairs, education and practice, fantasy fiction, and illustrated children's books.",
      path: "/books",
    }),
  component: Books,
});

// "The Arab Dilemma" sorts under A, "A Land Unknown" under L.
function sortTitle(title: string): string {
  return title.replace(/^(the|a|an)\s+/i, "").toLowerCase();
}

function Books() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/books" });
  const filter: ListKey = search.list ?? "all";
  const query = search.q ?? "";
  const sort: SortKey = search.sort ?? "list";

  const shown = useMemo(() => {
    const hits = CATALOG.filter(
      (b) => (filter === "all" || b.filter === filter) && matchesQuery(b, query),
    );
    if (sort === "title") {
      return [...hits].sort((a, b) => sortTitle(a.title).localeCompare(sortTitle(b.title)));
    }
    if (sort === "series") {
      // Books in a series first, each series together and in reading order.
      return [...hits].sort((a, b) => {
        if (!a.series !== !b.series) return a.series ? -1 : 1;
        if (a.series && b.series) {
          const byName = a.series.name.localeCompare(b.series.name);
          return byName !== 0 ? byName : a.series.order - b.series.order;
        }
        return 0;
      });
    }
    return hits;
  }, [filter, query, sort]);
  const count = shown.length;

  const setSearch = (next: Partial<{ list: ListKey; q: string; sort: SortKey }>) =>
    void navigate({
      search: (prev: CatalogSearch) => {
        const merged = { ...prev, ...next };
        return {
          ...(merged.list && merged.list !== "all" ? { list: merged.list } : {}),
          ...(merged.q && merged.q.trim().length > 0 ? { q: merged.q } : {}),
          ...(merged.sort && merged.sort !== "list" ? { sort: merged.sort } : {}),
        };
      },
      replace: true,
      resetScroll: false,
    });

  return (
    <SiteLayout>
      <div className="pagehead">
        <div className="wrap">
          <h1>The Catalog</h1>
          <p>
            Every book we publish, across all four of our lists. Each title has its own page with
            publication details and where to buy.
          </p>
        </div>
      </div>
      <div className="wrap">
        <div className="filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`fbtn ${filter === f.key ? "on" : ""}`}
              aria-pressed={filter === f.key}
              onClick={() => setSearch({ list: f.key })}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="catsearch" role="search">
          <label className="catsearch-field">
            <span className="sr-only">Search the catalog</span>
            <input
              type="search"
              value={query}
              placeholder="Search titles, subjects, series or ISBN"
              autoComplete="off"
              enterKeyHint="search"
              onChange={(e) => setSearch({ q: e.target.value })}
            />
          </label>
          <label className="catsort">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSearch({ sort: e.target.value as SortKey })}>
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="catcount" aria-live="polite">
          {count} {count === 1 ? "title" : "titles"}
          {query.trim() ? <> matching “{query.trim()}”</> : null}
        </p>
        {count === 0 ? (
          <div className="catempty">
            <p>No book matches that search{filter !== "all" ? " in this list" : ""}.</p>
            <p>
              {filter !== "all" ? (
                <button className="fbtn" onClick={() => setSearch({ list: "all" })}>
                  Search all four lists
                </button>
              ) : null}{" "}
              <button className="fbtn" onClick={() => setSearch({ q: "" })}>
                Clear the search
              </button>
            </p>
          </div>
        ) : (
          <div className="grid" style={{ paddingBottom: 72 }}>
            {shown.map((book) => (
              <CatalogCard key={book.slug} book={book} />
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
