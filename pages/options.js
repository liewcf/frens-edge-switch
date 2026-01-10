const DEFAULT_SETTINGS = Object.freeze({
  closeOriginalTab: false,
  edgeUrlPrefix: "microsoft-edge:",
});

const edgeUrlPrefixInput = document.getElementById("edgeUrlPrefix");
const closeOriginalTabInput = document.getElementById("closeOriginalTab");
const resetButton = document.getElementById("reset");
const openShortcutsButton = document.getElementById("openShortcuts");
const commandsEl = document.getElementById("commands");
const statusEl = document.getElementById("status");

let statusTimeout = null;

function setStatus(message) {
  statusEl.textContent = message;
  if (statusTimeout) window.clearTimeout(statusTimeout);
  statusTimeout = window.setTimeout(() => {
    statusEl.textContent = "";
  }, 1500);
}

function normalizePrefix(prefix) {
  const trimmed = String(prefix ?? "").trim();
  if (trimmed.length === 0) return DEFAULT_SETTINGS.edgeUrlPrefix;
  if (trimmed.includes("{url}") || trimmed.includes("{encodedUrl}")) {
    return trimmed;
  }
  if (trimmed.includes("?") || trimmed.includes("=")) return trimmed;
  if (trimmed.endsWith(":") || trimmed.endsWith("://")) return trimmed;
  return `${trimmed}:`;
}

async function loadSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  edgeUrlPrefixInput.value = normalizePrefix(stored.edgeUrlPrefix);
  closeOriginalTabInput.checked = Boolean(stored.closeOriginalTab);
}

function renderCommands(commands) {
  if (!commandsEl) return;
  if (!Array.isArray(commands) || commands.length === 0) {
    commandsEl.textContent = "";
    return;
  }

  commandsEl.replaceChildren();
  for (const command of commands) {
    if (
      !command ||
      typeof command.name !== "string" ||
      command.name === "_execute_action"
    ) {
      continue;
    }

    const row = document.createElement("div");

    const nameCode = document.createElement("code");
    nameCode.textContent = command.name;
    row.appendChild(nameCode);
    row.appendChild(document.createTextNode(": "));

    if (command.shortcut) {
      const shortcutCode = document.createElement("code");
      shortcutCode.textContent = command.shortcut;
      row.appendChild(shortcutCode);
    } else {
      const em = document.createElement("em");
      em.textContent = "Not set";
      row.appendChild(em);
    }

    if (command.description) {
      row.appendChild(document.createTextNode(` — ${command.description}`));
    }

    commandsEl.appendChild(row);
  }
}

async function loadCommands() {
  try {
    const commands = await chrome.commands.getAll();
    renderCommands(commands);
  } catch {
    if (commandsEl) commandsEl.textContent = "";
  }
}

async function saveSettings() {
  const next = {
    edgeUrlPrefix: normalizePrefix(edgeUrlPrefixInput.value),
    closeOriginalTab: Boolean(closeOriginalTabInput.checked),
  };
  await chrome.storage.sync.set(next);
  setStatus("Saved");
}

resetButton.addEventListener("click", async () => {
  await chrome.storage.sync.set({ ...DEFAULT_SETTINGS });
  await loadSettings();
  setStatus("Reset");
});

edgeUrlPrefixInput.addEventListener("change", saveSettings);
closeOriginalTabInput.addEventListener("change", saveSettings);

openShortcutsButton?.addEventListener("click", async () => {
  try {
    await chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
  } catch {
    setStatus("Can’t open shortcut settings");
  }
});

loadSettings();
loadCommands();
