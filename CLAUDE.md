# Maple & Pine Press website

Source of https://mapleandpinepress.com. `README.md` has the everyday jobs; this file is what to know before changing anything.

## Before you push

- A push to `main` publishes the live site through Cloudflare within minutes. Do changes on a branch and open a pull request.
- GitHub runs its checks only after a push to `main`, not on pull requests. Run them locally first.
- These scripts commit and push to `main` by themselves: `scripts/publish-book.sh` and `scripts/publish-paper.py`. Preview with `node scripts/add-book.mjs --asin ... --dry-run`, or `publish-paper.py ... --no-push`.

## Commands (run in `app/`)

    bun install
    bun run dev            # local preview
    bun run typecheck
    bun run build
    bun run test:packages

## Where things are

| To change | Look in |
|---|---|
| A book, its cover or store links | `catalog/catalog.json` (fields explained in `catalog/README.md`) |
| A page | `app/src/routes/`, one file per page (TanStack Start) |
| Shared page parts | `app/src/components/`, `app/src/layouts/` |
| Covers | `app/public/assets/covers/`, 900 px wide, named after the slug |
| The daily paper | `app/public/paper/`, through `scripts/publish-paper.py` |
| Live-site settings | `app/wrangler.deploy.jsonc` |

## Do not

- Move, rename or change the shape of `catalog/catalog.json`. drzahirhasan.com (repo `zachthasan-pixel.github.io`) downloads it from that exact address every night, and takes new covers from this site.
- Edit `app/src/routeTree.gen.ts`. It is generated.
- Create Next.js style folders such as `src/pages/`. See `app/src/routes/README.md`.
- Expect old editions of the paper to stay: the publish script keeps the newest 30 and deletes the rest.
