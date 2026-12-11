import { Link, createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { SiteLayout } from "../components/site/Layout";
import {
  CATALOG,
  CATEGORY_LABELS,
  amazonUrl,
  bookBySlug,
  fullTitle,
  neighbours,
  seriesBooks,
  type CatalogEntry,
} from "../components/site/catalog";
import {
  AUTHOR_SITE,
  SITE_NAME,
  SITE_ORIGIN,
  absoluteUrl,
  metaDescription,
  pageHead,
  pageTitle,
} from "../components/site/seo";

// The title shown in a search result. Two books that share a title (the two
// volumes of The Lattice) are told apart by their subtitles.
function searchTitle(book: CatalogEntry): string {
  const shared = CATALOG.some((b) => b.slug !== book.slug && b.title === book.title);
  return pageTitle(shared ? fullTitle(book) : book.title);
}

// What the page is about, in the book's own words; the bare facts when it has none.
function searchDescription(book: CatalogEntry): string {
  return book.description?.length
    ? metaDescription(book.description)
    : `${fullTitle(book)} — by Zahir Hasan, published by ${SITE_NAME}.`;
}

// The book described for search engines (schema.org), so a result can show it as a book.
function bookData(book: CatalogEntry) {
  return {
    "@context": "https://schema.org",
    "@type": "Book",
    name: fullTitle(book),
    author: { "@type": "Person", name: "Zahir Hasan", url: AUTHOR_SITE },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_ORIGIN },
    inLanguage: "en",
    ...(book.series
      ? { isPartOf: { "@type": "BookSeries", name: book.series.name }, position: book.series.order }
      : {}),
    ...(book.isbns.length ? { isbn: book.isbns[0] } : {}),
    url: absoluteUrl(book.href),
    description: searchDescription(book),
    ...(book.coverImg ? { image: absoluteUrl(book.coverImg) } : {}),
    // Amazon editions, ebook first where both exist.
    workExample: [
      ...book.asins.map((asin, i) => ({
        "@type": "Book",
        bookFormat: i === 0 ? "https://schema.org/EBook" : "https://schema.org/Paperback",
        url: amazonUrl(asin),
      })),
      // The ebook in the other stores that sell it.
      ...book.stores.map((store) => ({
        "@type": "Book",
        bookFormat: "https://schema.org/EBook",
        url: store.url,
      })),
    ],
  };
}

export const Route = createFileRoute("/book/$slug")({
  loader: ({ params }) => {
    const book = bookBySlug(params.slug);
    if (!book) throw notFound();
    // Two titles have a page of their own design; this address sends readers there,
    // so each book has exactly one address.
    if (book.href !== `/book/${book.slug}`) throw redirect({ href: book.href, statusCode: 301 });
    return book;
  },
  head: ({ loaderData }) => {
    const b = loaderData;
    if (!b) return {};
    return pageHead({
      title: searchTitle(b),
      description: searchDescription(b),
      path: b.href,
      image: b.coverImg,
      type: "book",
    });
  },
  component: BookPage,
});

function BookPage() {
  const book = Route.useLoaderData();

  // The rest of the series first, then other titles from the same list.
  const series = seriesBooks(book);
  const inSeries = new Set(series.map((b) => b.slug));
  const alsoIn = neighbours(book, 4 + series.length)
    .filter((b) => !inSeries.has(b.slug))
    .slice(0, 4);

  return (
    <SiteLayout>
      <div className="pagehead">
        <div className="wrap">
          <span className={`pill ${book.pillClass}`}>{book.pill}</span>
          <h1>{book.title}</h1>
          {book.subtitle ? <p className="booksub">{book.subtitle}</p> : null}
          {book.series && series.length > 1 ? (
            <p className="seriesline">
              Book {book.series.order} in <i>{book.series.name}</i>
            </p>
          ) : null}
        </div>
      </div>

      <div className="wrap bookpage">
        <div className="bookgrid">
          <div className="bookcover">
            {book.coverImg ? (
              <img
                className={book.coverFit ? "contain" : undefined}
                src={book.coverImg}
                alt={`${book.title} cover`}
              />
            ) : (
              <div className={`cover mock ${book.pillClass}`}>
                <div className="mtag">{CATEGORY_LABELS[book.pillClass]}</div>
                <div className="mtit">{book.title}</div>
                <div className="mauth">Zahir Hasan</div>
              </div>
            )}
          </div>

          <div className="bookmeta">
            {book.description && book.description.length > 0 ? (
              <div className="bookdesc">
                {book.description.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ) : null}

            <dl>
              <dt>Author</dt>
              <dd>Zahir Hasan</dd>
              <dt>List</dt>
              <dd>{CATEGORY_LABELS[book.pillClass]}</dd>
              <dt>Status</dt>
              <dd>{book.status === "published" ? "Published" : "Forthcoming"}</dd>
              <dt>Publisher</dt>
              <dd>Maple &amp; Pine Press</dd>
              {book.series ? (
                <>
                  <dt>Series</dt>
                  <dd>
                    {book.series.name}, book {book.series.order}
                  </dd>
                </>
              ) : null}
              {book.isbns.length > 0 ? (
                <>
                  <dt>ISBN</dt>
                  <dd>{book.isbns.join(" · ")}</dd>
                </>
              ) : null}
            </dl>

            {book.asins.length > 0 || book.stores.length > 0 ? (
              <div className="buyrow">
                {book.asins.map((asin, i) => (
                  <a
                    key={asin}
                    className="buylink"
                    href={amazonUrl(asin)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {book.asins.length > 1 && i === 1 ? "Buy the print edition" : "Buy on Amazon"}
                  </a>
                ))}
                {book.stores.map((store) => (
                  <a
                    key={store.name}
                    className="buylink buylink-other"
                    href={store.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {store.name}
                  </a>
                ))}
              </div>
            ) : (
              <p className="soonnote">
                This title is with the printer. It will be available shortly.
              </p>
            )}

            <ShareButton title={fullTitle(book)} />

            <p className="backlink">
              <Link to="/books">← Back to the catalog</Link>
            </p>
          </div>
        </div>

        {series.length > 1 && book.series ? (
          <section className="alsoin seriesbox">
            <h2>{book.series.name}, in reading order</h2>
            <ol>
              {series.map((b) => (
                <li key={b.slug} aria-current={b.slug === book.slug ? "page" : undefined}>
                  {b.slug === book.slug ? (
                    <span>
                      {b.title} <em>(this book)</em>
                    </span>
                  ) : (
                    <Link to={b.href}>{b.title}</Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {alsoIn.length > 0 ? (
          <section className="alsoin">
            <h2>More from the {CATEGORY_LABELS[book.pillClass]} list</h2>
            <ul>
              {alsoIn.map((b) => (
                <li key={b.slug}>
                  <Link to={b.href}>{b.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bookData(book)) }}
      />
    </SiteLayout>
  );
}

/** Share the book: the phone's own share sheet where there is one, otherwise copy the link. */
function ShareButton({ title }: { title: string }) {
  const [note, setNote] = useState<string | null>(null);
  const share = async () => {
    const url = window.location.href.split(/[?#]/)[0];
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
    if (typeof nav.share === "function") {
      try {
        await nav.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
    } catch {
      setNote(url);
    }
    window.setTimeout(() => setNote(null), 2500);
  };
  return (
    <p className="sharerow">
      <button type="button" className="sharebtn" onClick={() => void share()}>
        Share this book
      </button>
      <span className="sharenote" aria-live="polite">
        {note}
      </span>
    </p>
  );
}
