# Aadi — Terminal Portfolio

A SerenityOS-inspired browser terminal. Migration to Svelte, TypeScript and Vite is incremental; the current site remains deployable directly from the repository root.

## Development

Requires Node.js 22 and Python 3.12 for the browser suite.

- `npm install` installs the pinned TypeScript compiler.
- `npm run check` compiles the strict TypeScript core and runs Node unit tests.
- `python -m http.server 8000` serves the current static site.
- `pip install playwright==1.51.0`, `python -m playwright install chromium webkit`, then `python tests/browser.py` runs desktop and mobile-emulated regression checks.

Edit `src/core/filesystem.ts`, not `generated/filesystem.js`. Commit the compiler output until the Vite deployment replaces the direct static publishing path. The dependency lockfile and Vite/Svelte integration are the next migration step. See TODO.md.

## Vite build migration

The proposed multi-page Vite build retains `index.html` and `vi.html` and copies portfolio content and resume bytes into `dist/`. Run `npm run build` and `python tests/browser.py dist` to validate the built output. GitHub Pages continues serving the existing root until the migration is complete. CI generates a lockfile artifact if one is not yet committed; the lockfile must be reviewed and committed before this bootstrap is merged.
