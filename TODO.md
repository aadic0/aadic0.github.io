# Portfolio roadmap

## P0 — Stability and mobile
- [x] Resume replaced by repository owner on Dec 6; leave PDF untouched.
- [x] Restore missing vi page and shared filesystem.
- [x] Add browser regression tests for desktop Chromium, Android emulation and iPhone WebKit emulation.
- [ ] Verify mobile virtual keyboard, focus, selection, and downloads on physical Android/iOS.
- [x] Restore linked Markdown files; performance notes are a placeholder for future articles.
- [x] Preserve tab-local command history and plain-text scrollback across viewer navigation and reload (bounded storage).
- [x] Verify :wq download and browser-local persistence in desktop/mobile regression suite.

## P1 — Portfolio content
- [x] Update welcome, About, IBM internship, skills and contact details.
- [x] Add VectorQuery, SQL benchmarking and AR gesture recognition project pages.
- [ ] Verify project links and replace placeholders.
- [ ] Publish first technical blog post.

## P2 — Terminal improvements
- [x] Add keyboard-accessible recruiter shortcuts for experience, projects, resume and contact.
- [x] Restore history draft and add command/path-aware Tab completion.
- [ ] Improve block cursor and mobile input.
- [ ] Add cat, tree, whoami, history, and man; retain existing cd shortcuts.
- [ ] Add vi undo and better search, improve status and accessibility.
- [ ] Extract shared CSS and shell JS; maintain small helper one-liners.
- [ ] Add favicon, metadata, contrast and mobile layout polish.

## P0 — Svelte / TypeScript migration (approved Dec 6)
- [x] Extract shell script and migrate shared filesystem to strict TypeScript with independent core tests; keep generated JS committed for existing GitHub Pages deployment.
- [x] Add Vite, Svelte and dependency lockfile; introduce multi-page production build and test its output.
  - [x] Validate pinned build dependencies and retrieve CI-generated lockfile; commit it before merging the build bootstrap.
  - [x] Verify source and dist browser suites plus exact resume/content copies; leave Pages deployment unchanged.
- [x] Extract terminal command registry, history, parser and autocomplete into independently tested TypeScript modules.
  - [x] Extract command names and path completion; preserve existing completion behavior.
  - [x] Extract bounded command history and draft navigation.
  - [x] Extract whitespace-compatible command parser.
  - [x] Extract command execution.
    - [x] Extract cd and file-path decisions and URL extraction; preserve legacy root-first cd.
    - [x] Extract remaining command dispatch and browser effects.
- [ ] Migrate terminal UI, then vi editor, to Svelte with feature parity.
  - [x] Validate Svelte window mount in Vite output (legacy shell retains input and scrollback ownership).
  - [x] Centralize output row insertion (HTML output and plain-text completion candidates) ahead of component ownership.
  - [ ] Migrate interactive terminal rows and input ownership; then migrate viewer.
- [ ] Switch GitHub Pages deployment to validated build artifacts; preserve direct URLs, content and exact resume bytes.
- [ ] Remove transitional generated JS after deployment migration.
