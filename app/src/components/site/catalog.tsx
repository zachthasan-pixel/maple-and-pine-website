import { Link } from "@tanstack/react-router";

export type BookCategory = "policy" | "practice" | "fiction" | "kids";

export type CatalogEntry = {
  slug: string;
  title: string;
  subtitle?: string;
  /** Amazon ASINs, ebook first where both exist. */
  asins: string[];
  /** The book's own page in other stores, where it is sold there. */
  stores: StoreLink[];
  /** Publisher description, as it appears on the book's store listing. */
  description?: string[];
  status: "published" | "forthcoming";
  pill: string;
  pillClass: BookCategory;
  filter: BookCategory;
  coverImg?: string;
  coverFit?: "contain";
  href: string;
  /** The book's place in a series, when it belongs to one. */
  series?: { name: string; order: number };
  /** ISBNs, where the book has them. */
  isbns: string[];
};

export type StoreLink = { name: string; url: string };

export const CATEGORY_LABELS: Record<BookCategory, string> = {
  policy: "Politics & International Affairs",
  practice: "Education & Practice",
  fiction: "Fantasy & Speculative Fiction",
  kids: "Children's Books",
};

// The catalogue itself lives in ONE shared file, catalog/catalog.json at the
// repository root. drzahirhasan.com is generated from the same file, so a new
// title is added there and nowhere else.
import catalogJson from "../../../../catalog/catalog.json";

type CatalogJsonBook = {
  slug: string;
  title: string;
  subtitle: string | null;
  list: BookCategory;
  status: "published" | "forthcoming";
  asins: string[];
  description: string[];
  cover: string | null;
  coverFit: "contain" | null;
  /** Store pages other than Amazon. Older entries may not have this. */
  links?: { apple?: string | null; google?: string | null };
  press: { href: string; pill: string; featured: boolean; featuredOrder: number | null };
  series?: { name: string; order: number } | null;
  isbn?: { paperback?: string | null; hardcover?: string | null } | null;
};

const BOOKS = (catalogJson as { books: CatalogJsonBook[] }).books;

function storeLinks(b: CatalogJsonBook): StoreLink[] {
  const out: StoreLink[] = [];
  if (b.links?.apple) out.push({ name: "Apple Books", url: b.links.apple });
  if (b.links?.google) out.push({ name: "Google Play", url: b.links.google });
  return out;
}

export const CATALOG: CatalogEntry[] = BOOKS.map((b) => ({
  slug: b.slug,
  title: b.title,
  ...(b.subtitle ? { subtitle: b.subtitle } : {}),
  asins: b.asins,
  stores: storeLinks(b),
  ...(b.description.length ? { description: b.description } : {}),
  status: b.status,
  pill: b.press.pill,
  pillClass: b.list,
  filter: b.list,
  coverImg: b.cover ? `/assets/${b.cover}` : undefined,
  coverFit: b.coverFit ?? undefined,
  href: b.press.href,
  ...(b.series?.name ? { series: { name: b.series.name, order: b.series.order } } : {}),
  isbns: [b.isbn?.paperback, b.isbn?.hardcover].filter((x): x is string => Boolean(x)),
}));

export function bookBySlug(slug: string): CatalogEntry | undefined {
  return CATALOG.find((b) => b.slug === slug);
}

/** A book's title with its subtitle, as a store would print it. */
export function fullTitle(book: CatalogEntry): string {
  return book.subtitle ? `${book.title}: ${book.subtitle}` : book.title;
}

/**
 * Other titles from the same list, for onward reading: the ones that follow this
 * book in the list, wrapping round at the end. Every book is therefore offered
 * from several other pages, not only the first few of each list.
 */
export function neighbours(book: CatalogEntry, count = 4): CatalogEntry[] {
  const list = CATALOG.filter((b) => b.filter === book.filter);
  const at = list.findIndex((b) => b.slug === book.slug);
  if (at < 0) return list.slice(0, count);
  const out: CatalogEntry[] = [];
  for (let step = 1; step < list.length && out.length < count; step++) {
    out.push(list[(at + step) % list.length]);
  }
  return out;
}

/** Every book in this book's series, in reading order (this book included). */
export function seriesBooks(book: CatalogEntry): CatalogEntry[] {
  const name = book.series?.name;
  if (!name) return [];
  return CATALOG.filter((b) => b.series?.name === name).sort(
    (a, b) => (a.series?.order ?? 0) - (b.series?.order ?? 0),
  );
}

/** Lower case, accents and punctuation folded, so "Canada’s" finds "canadas". */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const searchText = new Map<string, string>();

/** True when every word of the query appears in the book's title, subtitle, series, description or ISBN. */
export function matchesQuery(book: CatalogEntry, query: string): boolean {
  const words = fold(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  let text = searchText.get(book.slug);
  if (text == null) {
    text = ` ${fold(
      [
        book.title,
        book.subtitle ?? "",
        book.series?.name ?? "",
        ...(book.description ?? []),
        ...book.isbns,
        ...book.isbns.map((i) => i.replace(/-/g, "")),
      ].join(" "),
    )} `;
    searchText.set(book.slug, text);
  }
  const t = text;
  // Title words weigh nothing extra: a book matches when it holds every word.
  return words.every((w) => t.includes(` ${w}`));
}

export function amazonUrl(asin: string): string {
  return `https://www.amazon.com/dp/${asin}`;
}

export function CatalogCard({ book }: { book: CatalogEntry }) {
  const inner = (
    <>
      {book.coverImg ? (
        <div className={`cover${book.coverFit ? " contain" : ""}`}>
          <img src={book.coverImg} alt={`${book.title} cover`} loading="lazy" />
        </div>
      ) : (
        <div className={`cover mock ${book.pillClass}`}>
          <div className="mtag">{CATEGORY_LABELS[book.pillClass]}</div>
          <div className="mtit">{book.title}</div>
          <div className="mauth">Zahir Hasan</div>
        </div>
      )}
      <span className={`pill ${book.pillClass}`}>{book.pill}</span>
      <h3>{book.title}</h3>
      <div className="meta">
        {book.subtitle ? <span className="sub">{book.subtitle}</span> : null}
        {book.description?.[0] ? <span className="excerpt">{book.description[0]}</span> : null}
        <span>
          Zahir Hasan
          {book.status === "forthcoming" ? " · Forthcoming" : ""}
        </span>
      </div>
    </>
  );

  return (
    <Link to={book.href} className="card">
      {inner}
    </Link>
  );
}

/**
 * The home page shows one title from each list rather than the whole catalogue —
 * a shelf, not an inventory.
 */
export const FEATURED: CatalogEntry[] = BOOKS.filter((b) => b.press.featured)
  .sort((a, b) => (a.press.featuredOrder ?? 99) - (b.press.featuredOrder ?? 99))
  .map((b) => bookBySlug(b.slug) as CatalogEntry);
