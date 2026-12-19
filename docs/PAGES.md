# Publishing: GitHub Pages

Facts in this file were checked on 2026-12-19 unless marked otherwise.

## Addresses

| What | URL |
|---|---|
| Version list | https://cichockimc.github.io/model-fool-around/ |
| Opus implementation | https://cichockimc.github.io/model-fool-around/opus/ |
| Any other implementation | `https://cichockimc.github.io/model-fool-around/<model>/` |

Both live URLs above were fetched after commit `c06051a` and served the current content.

## How it is published

- Pages is enabled for the repository with the source set to "Deploy from a branch", branch `main`, folder `/ (root)`. This was set by hand in Settings → Pages on 2026-12-19. The setting could not be read back through the API from the review session; the observed behaviour (root `index.html` served at the site root, deploys triggered by pushes to `main`) matches it.
- Every push to `main` starts the GitHub-managed workflow `pages build and deployment`. It has no workflow file in the repository.
- The deploy does not depend on the test workflow (`.github/workflows/tests.yml`). Both start on a push and run independently, so a push with failing tests is still published.
- Observed timings for the three deploys so far: the workflow ran for 48 s to 1 min 10 s, and the deployment for commit `c06051a` was recorded 39 s after the commit was created.
- When two pushes land close together, the older run is cancelled and only the newer one deploys. This happened with `8e0890e` and `c06051a`.

## Jekyll is active

The repository has no `.nojekyll` file, so Pages runs the default Jekyll build. Observed effects:

- `BRIEF.md` is served twice: as raw Markdown at `/BRIEF.md` and as a rendered page at `/BRIEF.html`.
- Root `index.html` is served as written.

Consequences to keep in mind:

- Folders and files whose names start with `_` or `.` are not published by Jekyll. Do not name a model folder that way.
- The whole branch is the site source, so `tests/`, `package.json` and `package-lock.json` are part of what Pages builds from. `.github/` and `.gitignore` start with a dot and are not published. `node_modules/` is not committed.
- Not verified: whether the other Markdown files (`README.md`, `docs/*.md`, `reviews/*.md`, `opus/README.md`) are also rendered to `.html`. The site links to Markdown files on github.com instead of relying on this.

## Checking a deploy

1. Repository → Actions → `pages build and deployment`. A green run for your commit means it is live.
2. Or from a terminal with the GitHub CLI:

   ```sh
   gh run list --repo cichockimc/model-fool-around --limit 3
   ```

3. Open the live URL. If it shows the old version or a 404 right after a push, wait for the run to finish and reload.

## Rules for pages in this repo

- Each implementation links back to the version list with a relative link to `../`.
- Use relative links between pages of the site. The site lives under `/model-fool-around/`, so a link starting with `/` points outside it.
- No external dependencies and no build step, so a page works the same from `file://`, from Pages, and from any other static host.
