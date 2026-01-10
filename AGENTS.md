# Repository Guidelines (Agent Instructions)

This repository contains a small, dependency-free Chrome/Chromium extension (Manifest V3) that opens the current page or a link in Microsoft Edge using the `microsoft-edge:` protocol.

## Purpose / Guardrails

- Keep files plain and loadable as-is (no bundler, no `package.json`).
- The extension should only hand off URLs; do not read page content.
- Keep scope tight; avoid unrelated refactors.
- Avoid adding new permissions unless clearly required.

## Project Structure

- `manifest.json`: Extension manifest (permissions, service worker, commands, options page).
- `background.js`: Core behavior (toolbar click, keyboard commands, context menus, settings).
- `pages/`:
  - `pages/options.html`, `pages/options.js`: Options UI backed by `chrome.storage.sync`.
  - `pages/unsupported.html`, `pages/unsupported.js`: Friendly error page for unsupported URLs.
- `icons/`: Extension icons.
- `README.md`: Install and usage notes.

## Build / Lint / Test

There is no build system, linter, or automated test framework configured. Use the commands below for quick correctness checks and do manual validation via an unpacked install.

### Fast checks (recommended before every PR)

- Validate the manifest JSON:
  - `python3 -m json.tool manifest.json > /dev/null`

- Syntax-check all JavaScript:
  - `node --check background.js && node --check pages/options.js && node --check pages/unsupported.js`

### Run a “single test” / check one file

There are no unit tests, so the closest equivalent is a single-file syntax check:

- `node --check background.js`
- `node --check pages/options.js`
- `node --check pages/unsupported.js`

### Manual test (unpacked extension)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the repo root folder

Verify:

- Toolbar click opens the active tab in Edge.
- Context menu:
  - “Open page in Edge” works on pages.
  - “Open link in Edge” works on links.
- Unsupported URLs:
  - Opening on `chrome://...` routes to `pages/unsupported.html`.
  - “Copy URL” copies the shown URL.
  - “Try opening anyway” sends a background message and shows status.
- Options:
  - Edge URL prefix persists across reload/restart (`chrome.storage.sync`).
  - “Close original tab” persists and behaves as expected.
  - “Reset to defaults” restores the defaults.
  - “Open shortcut settings” opens `chrome://extensions/shortcuts`.
- Commands:
  - `open-current-tab-in-edge` works.
  - `open-current-tab-in-edge-and-close` closes the original tab best-effort.

### Packaging (optional)

- `zip -r frens-edge-switch.zip manifest.json background.js pages icons README.md`

## Code Style Guidelines

### Formatting

- Indentation: 2 spaces in HTML/CSS/JS.
- JavaScript uses semicolons.
- Prefer double quotes for strings.
- Trailing commas are fine (used in objects/arrays).
- Keep files readable; break long expressions across lines with consistent indentation.

### Imports / Modules

- No module system; do not introduce `import`/`export` or bundling.
- HTML pages load scripts via `<script src="./options.js"></script>` etc.
- `background.js` runs as an MV3 service worker; keep it self-contained.

### Naming

- Use `camelCase` for variables and functions (`openUrlInEdge`, `edgeUrlPrefixInput`).
- Use `UPPER_SNAKE_CASE` only for true constants; structured defaults should use `const DEFAULT_SETTINGS = Object.freeze({ ... })`.
- Prefer descriptive names over short names.

### Types (runtime checks, no TypeScript)

- Treat all values from browser APIs and storage as untrusted:
  - `tab.url`, `info.linkUrl`, message payloads, and anything from `chrome.storage.sync`.
- Use runtime checks to normalize:
  - `typeof value === "string" && value.length > 0`
  - `Boolean(value)` for flags
  - `typeof id === "number"` for tab IDs
- Prefer `new URL(url)` inside `try/catch` for URL parsing and protocol checks.

### URL handling rules

- Default behavior: only allow `http:` and `https:` to be handed off.
- For non-HTTP(S) URLs (e.g. `chrome://`, `about:`, `file:`): route to `pages/unsupported.html`.
- When constructing the Edge URL:
  - Support templates containing `{url}` and `{encodedUrl}`.
  - Use `encodeURIComponent(url)` for `{encodedUrl}`.
  - If using plain `microsoft-edge:` and the URL contains `#`, use `microsoft-edge://?url=${encodeURIComponent(url)}` to preserve fragments.

### Error handling

- Prefer user-friendly outcomes over throwing:
  - If a URL can’t be opened, show `pages/unsupported.html`.
- Use best-effort `try/catch` only when failures are expected and safe to ignore.
- In async message handlers, return `true` when responding asynchronously.
- When sending errors back to the UI, stringify errors (`String(error)`) rather than leaking objects.

### Chrome Extension API guidance

- Keep settings in `chrome.storage.sync` with defaults applied on read.
- Be careful when closing tabs (`chrome.tabs.remove`): it can fail if the tab is gone or permission-denied; treat this as best-effort.
- Avoid adding new surfaces (content scripts, host permissions) unless explicitly requested.

## External Agent Rules

- Cursor rules: none found (no `.cursor/rules/` and no `.cursorrules`).
- Copilot rules: none found (no `.github/copilot-instructions.md`).
