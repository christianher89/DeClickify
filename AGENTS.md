# AGENTS.md

## Project snapshot
- `declickify` is a browser extension built with WXT, React, and TypeScript.
- WXT auto-discovers extension entrypoints from `entrypoints/`; there is no custom app server or backend in this repo.
- Current functionality is partly scaffold-level: the popup still renders static UI, the background script still logs extension startup, and the content script detects supported article links on hover, runs placeholder headline analysis, and renders an inline tooltip.

## Key architecture
- `entrypoints/background.ts` is the extension background entrypoint. It uses `defineBackground(...)` and currently only logs `browser.runtime.id`.
- `entrypoints/content/index.ts` is the content script entrypoint. It uses `defineContentScript(...)`, derives `matches` from `SUPPORTED_SITES`, and coordinates hover detection, in-flight/cached headline analysis, and tooltip updates.
- `entrypoints/content/headlines.ts` contains the site-specific headline extraction and scoring heuristics for supported publishers.
- `entrypoints/content/analyzer.ts` contains the current placeholder analysis pipeline that classifies URLs and generates placeholder rewritten headlines.
- `entrypoints/content/tooltip.ts` owns tooltip DOM creation, styling injection, and positioning.
- `entrypoints/popup/` is a standalone React app for the browser action popup:
  - `App.tsx` renders the visible popup UI
- There is currently **no message passing or shared state** between popup, content, and background. If you add coordination, you will need to wire it explicitly.

## Build and dev workflow
Do not start dev mode without user explicitly requesting it.
- Install deps with the project package manager, then rely on the scripts in `package.json`:
  - `npm run dev` — start WXT dev mode
  - `npm run build` — production builds
  - `npm run zip` — packaged extension archives

## Project-specific conventions
- Keep new extension logic inside the appropriate WXT entrypoint instead of inventing a separate app layer.
- Use WXT helpers (`defineBackground`, `defineContentScript`) for extension lifecycle code; mirror the existing entrypoint style.
- Asset imports use the WXT alias style, e.g. `import logo from "@/assets/logo.svg"` in `entrypoints/popup/App.tsx`.
- Styling is local to the popup entrypoint: `App.tsx` imports both `App.css` and global popup styles from `style.css` via `main.tsx`.

## Integration points to preserve
- Extension metadata is minimal and defined in `wxt.config.ts`; right now only `manifest.name` is overridden.
- `entrypoints/popup/index.html` includes `<meta name="manifest.type" content="browser_action" />`; preserve popup behavior if you change the HTML shell.
- Content script reach is controlled by the `SUPPORTED_SITES` constant in `entrypoints/content/index.ts`; change that file when expanding supported sites.
- Site-specific article-link detection lives in `entrypoints/content/headlines.ts`; update those heuristics when adding or fixing publisher support.
- Browser APIs are accessed through the extension runtime (`browser.runtime.id` is already used in `background.ts`).

## Useful examples in this repo
- To change popup text or layout, edit `entrypoints/popup/App.tsx`.
- To tune which hovered links count as headlines on supported sites, edit `entrypoints/content/headlines.ts`.
- To rename the extension in the browser UI, edit `manifest.name` in `wxt.config.ts`.
- To add popup assets, follow the existing import pattern from `assets/` used by `App.tsx`.

## When modifying this codebase
- Prefer small, entrypoint-focused changes: popup UI in `entrypoints/popup/`, injected page logic in `entrypoints/content/`, extension lifecycle logic in `entrypoints/background.ts`.
- Verify changes with `npm run build`.
