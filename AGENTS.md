# AGENTS.md

## Project snapshot
- `clickbaitdetector` is a browser extension built with WXT, React, and TypeScript (`README.md`, `package.json`).
- WXT auto-discovers extension entrypoints from `entrypoints/`; there is no custom app server or backend in this repo.
- Current functionality is still scaffold-level: the popup renders static UI, the content script logs on matching pages, and the background script logs extension startup.

## Key architecture
- `entrypoints/background.ts` is the extension background entrypoint. It uses `defineBackground(...)` and currently only logs `browser.runtime.id`.
- `entrypoints/content.ts` is the content script entrypoint. It uses `defineContentScript(...)` and currently runs only on `*://*.google.com/*`.
- `entrypoints/popup/` is a standalone React app for the browser action popup:
  - `index.html` mounts `main.tsx`
  - `main.tsx` creates the React root
  - `App.tsx` renders the visible popup UI
- There is currently **no message passing or shared state** between popup, content, and background. If you add coordination, you will need to wire it explicitly.

## Build and dev workflow
Do not start dev mode without user explicitly requesting it.
- Install deps with the project package manager, then rely on the scripts in `package.json`:
  - `npm run dev` — start WXT dev mode
  - `npm run dev:firefox` — dev mode for Firefox
  - `npm run build` / `npm run build:firefox` — production builds
  - `npm run zip` / `npm run zip:firefox` — packaged extension archives
  - `npm run compile` — TypeScript type-check only (`tsc --noEmit`)
- `postinstall` runs `wxt prepare`; `tsconfig.json` depends on generated WXT config via `extends: "./.wxt/tsconfig.json"`.

## Project-specific conventions
- Keep new extension logic inside the appropriate WXT entrypoint instead of inventing a separate app layer.
- Use WXT helpers (`defineBackground`, `defineContentScript`) for extension lifecycle code; mirror the existing entrypoint style.
- Popup code uses React 19 with the automatic JSX transform (`tsconfig.json` sets `jsx: "react-jsx"`).
- Asset imports use the WXT alias style, e.g. `import logo from "@/assets/logo.svg"` in `entrypoints/popup/App.tsx`.
- Styling is local to the popup entrypoint: `App.tsx` imports both `App.css` and global popup styles from `style.css` via `main.tsx`.

## Integration points to preserve
- Extension metadata is minimal and defined in `wxt.config.ts`; right now only `manifest.name` is overridden.
- `entrypoints/popup/index.html` includes `<meta name="manifest.type" content="browser_action" />`; preserve popup behavior if you change the HTML shell.
- Content script reach is controlled by the `matches` array in `entrypoints/content.ts`; change that file when expanding supported sites.
- Browser APIs are accessed through the extension runtime (`browser.runtime.id` is already used in `background.ts`).

## Useful examples in this repo
- To change popup text or layout, edit `entrypoints/popup/App.tsx`.
- To retarget page injection, edit `entrypoints/content.ts` rather than `wxt.config.ts`.
- To rename the extension in the browser UI, edit `manifest.name` in `wxt.config.ts`.
- To add popup assets, follow the existing import pattern from `assets/` used by `App.tsx`.

## When modifying this codebase
- Prefer small, entrypoint-focused changes: popup UI in `entrypoints/popup/`, injected page logic in `entrypoints/content.ts`, extension lifecycle logic in `entrypoints/background.ts`.
- Verify TypeScript changes with `npm run compile`; verify packaging/runtime changes with `npm run build`.
- Do not document or rely on tests, storage layers, or messaging abstractions that do not currently exist in the repo.
