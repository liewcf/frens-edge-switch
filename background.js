const DEFAULT_SETTINGS = Object.freeze({
  closeOriginalTab: false,
  edgeUrlPrefix: "microsoft-edge:",
});

function isHttpUrl(url) {
  if (typeof url !== "string" || url.length === 0) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return {
    closeOriginalTab: Boolean(stored.closeOriginalTab),
    edgeUrlPrefix:
      typeof stored.edgeUrlPrefix === "string" && stored.edgeUrlPrefix.length > 0
        ? stored.edgeUrlPrefix
        : DEFAULT_SETTINGS.edgeUrlPrefix,
  };
}

function toEdgeUrl(url, edgeUrlPrefix) {
  const prefix = String(edgeUrlPrefix ?? "").trim();

  if (prefix.includes("{url}") || prefix.includes("{encodedUrl}")) {
    return prefix
      .split("{encodedUrl}")
      .join(encodeURIComponent(url))
      .split("{url}")
      .join(url);
  }

  if (prefix.includes("?")) {
    const separator = prefix.endsWith("=") ? "" : "=";
    return `${prefix}${separator}${encodeURIComponent(url)}`;
  }

  if (prefix === DEFAULT_SETTINGS.edgeUrlPrefix && url.includes("#")) {
    return `microsoft-edge://?url=${encodeURIComponent(url)}`;
  }

  const normalizedPrefix =
    prefix.endsWith(":") || prefix.endsWith("://") ? prefix : `${prefix}:`;
  return `${normalizedPrefix}${url}`;
}

function unsupportedUrlPage(url) {
  const base = chrome.runtime.getURL("pages/unsupported.html");
  if (typeof url !== "string" || url.length === 0) return base;
  return `${base}#${encodeURIComponent(url)}`;
}

async function openUrlInEdge(
  url,
  { sourceTabId, allowNonHttp = false, closeOriginalTabOverride } = {}
) {
  const settings = await getSettings();

  if (!url || (!allowNonHttp && !isHttpUrl(url))) {
    await chrome.tabs.create({ url: unsupportedUrlPage(url) });
    return;
  }

  const edgeUrl = toEdgeUrl(url, settings.edgeUrlPrefix);
  await chrome.tabs.create({ url: edgeUrl });

  const shouldClose =
    typeof closeOriginalTabOverride === "boolean"
      ? closeOriginalTabOverride
      : settings.closeOriginalTab;

  if (shouldClose && typeof sourceTabId === "number") {
    try {
      await chrome.tabs.remove(sourceTabId);
    } catch {
      // Best-effort: tab may be gone or permission-denied by the browser.
    }
  }
}

async function openCurrentTabInEdge({ closeOriginalTabOverride } = {}) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  await openUrlInEdge(tab.url, {
    sourceTabId: tab.id,
    closeOriginalTabOverride,
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "open-page-in-edge",
      title: "Open page in Edge",
      contexts: ["page"],
    });

    chrome.contextMenus.create({
      id: "open-link-in-edge",
      title: "Open link in Edge",
      contexts: ["link"],
    });
  });
});

chrome.action.onClicked.addListener(async (tab) => {
  await openUrlInEdge(tab?.url, { sourceTabId: tab?.id });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "open-current-tab-in-edge") {
    await openCurrentTabInEdge();
    return;
  }

  if (command === "open-current-tab-in-edge-and-close") {
    await openCurrentTabInEdge({ closeOriginalTabOverride: true });
  }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "open-link-in-edge") {
    await openUrlInEdge(info.linkUrl, { sourceTabId: undefined });
    return;
  }

  if (info.menuItemId === "open-page-in-edge") {
    await openUrlInEdge(tab?.url, { sourceTabId: tab?.id });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== "object") return;
  if (message.type !== "open-in-edge-anyway") return;

  openUrlInEdge(message.url, { allowNonHttp: true })
    .then(() => sendResponse({ ok: true }))
    .catch((error) => sendResponse({ ok: false, error: String(error) }));

  return true;
});
