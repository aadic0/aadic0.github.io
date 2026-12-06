# Aadi — Terminal Portfolio

A SerenityOS-inspired browser terminal. Migration to Svelte, TypeScript and Vite is incremental; the current site remains deployable directly from the repository root.

## Development

Requires Node.js 22 and Python 3.12 for the browser suite.

- `npm install` installs the pinned TypeScript compiler.
- `npm run check` compiles the strict TypeScript core and runs Node unit tests.
- `python -m http.server 8000` serves the current static site.
- `pip install playwright==1.51.0`, `python -m playwright install chromium webkit`, then `python tests/browser.py` runs desktop and mobile-emulated regression checks.

Edit `src/core/filesystem.ts`, not `generated/filesystem.js`. Commit the compiler output until the Vite deployment replaces the direct static publishing path. The dependency lockfile and Vite/Svelte integration are the next migration step. See TODO.md.
