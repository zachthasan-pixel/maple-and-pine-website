import { createFileRoute } from "@tanstack/react-router";

import { SITE_ORIGIN } from "../components/site/seo";

/* Today's Paper as an RSS feed, so a reader can follow the daily edition in
   any feed reader. It reads the same /paper/editions.json the /paper page
   reads, so a new edition still needs no code change. */

type Edition = {
  date: string;
  file: string;
  title?: string;
  lead?: string;
  front?: string;
  size?: number;
};

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** RFC 822 date for the edition's morning, 6 a.m. Tokyo (21:00 UTC the day before). */
function pubDate(date: string): string {
  const at = new Date(`${date}T06:00:00+09:00`);
  return Number.isNaN(at.getTime()) ? new Date().toUTCString() : at.toUTCString();
}

function longDate(date: string): string {
  const at = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(at.getTime())
    ? date
    : at.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
}

export const Route = createFileRoute("/paper-feed.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        let editions: Edition[] = [];
        try {
          const res = await fetch(new URL("/paper/editions.json", request.url));
          if (res.ok) editions = (await res.json()) as Edition[];
        } catch {
          editions = [];
        }
        const latest = editions
          .filter((e) => typeof e.date === "string" && typeof e.file === "string")
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 30);

        const items = latest.map((e) => {
          const page = `${SITE_ORIGIN}/paper?date=${e.date}`;
          const pdf = `${SITE_ORIGIN}${e.file}`;
          const title = `${longDate(e.date)}${e.lead ? ` — ${e.lead}` : ""}`;
          const description = [
            e.lead ? `<p><b>${escapeXml(e.lead)}</b></p>` : "",
            e.front
              ? `<p><img src="${escapeXml(SITE_ORIGIN + e.front)}" alt="Front page, ${escapeXml(longDate(e.date))}" width="600"/></p>`
              : "",
            `<p><a href="${escapeXml(pdf)}">Read the full edition (PDF)</a></p>`,
          ].join("");
          return [
            "    <item>",
            `      <title>${escapeXml(title)}</title>`,
            `      <link>${escapeXml(page)}</link>`,
            `      <guid isPermaLink="false">maple-and-pine-paper-${escapeXml(e.date)}</guid>`,
            `      <pubDate>${pubDate(e.date)}</pubDate>`,
            `      <description>${escapeXml(description)}</description>`,
            `      <enclosure url="${escapeXml(pdf)}" type="application/pdf" length="${Number(e.size) > 0 ? Math.round(Number(e.size)) : 0}"/>`,
            "    </item>",
          ].join("\n");
        });

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
          "  <channel>",
          "    <title>Maple &amp; Pine Press — Today's Paper</title>",
          `    <link>${SITE_ORIGIN}/paper</link>`,
          `    <atom:link href="${SITE_ORIGIN}/paper-feed.xml" rel="self" type="application/rss+xml"/>`,
          "    <description>The press's daily newspaper from Tokyo: world news, politics, technology and business, published every morning as a printable PDF.</description>",
          "    <language>en</language>",
          latest[0] ? `    <lastBuildDate>${pubDate(latest[0].date)}</lastBuildDate>` : "",
          ...items,
          "  </channel>",
          "</rss>",
        ]
          .filter((line) => line.length > 0)
          .join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800",
          },
        });
      },
    },
  },
});
