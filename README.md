# Frens Edge Switch (Chrome Extension)

Chrome/Chromium extension that opens the current tab (or a right-clicked link) in Microsoft Edge.

## Install (unpacked)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder: `frens-edge-switch`

## Use

- Click the extension icon to open the current tab in Edge.
- Right-click a page or link → **Open page in Edge** / **Open link in Edge**.
- Optional shortcuts (customize via `chrome://extensions/shortcuts`):
  - Frens Edge Switch: `Ctrl+Shift+E` (macOS: `Command+Shift+E`)
  - Frens Edge Switch and close tab: no default shortcut set

## Options

Open the extension’s options to:

- Change the Edge URL prefix (default: `microsoft-edge:`)
  - If fragments (`#...`) don’t carry over correctly, try `microsoft-edge://?url={encodedUrl}`
- Close the original Chrome tab after handing off to Edge
- Reset settings back to defaults
- Jump to Chrome shortcut settings

## Unsupported URLs

Non-HTTP(S) URLs open a friendly page with options to copy the URL or try sending it to Edge anyway.
