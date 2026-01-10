const openOptionsButton = document.getElementById("openOptions");
const copyUrlButton = document.getElementById("copyUrl");
const tryAnywayButton = document.getElementById("tryAnyway");
const statusEl = document.getElementById("status");
const urlEl = document.getElementById("url");
const urlRowEl = document.getElementById("urlRow");

let statusTimeout = null;

function setStatus(message) {
  if (!statusEl) return;
  statusEl.textContent = message;
  if (statusTimeout) window.clearTimeout(statusTimeout);
  statusTimeout = window.setTimeout(() => {
    statusEl.textContent = "";
  }, 1200);
}

const urlFromHash = (() => {
  const raw = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return "";
  }
})();

if (urlFromHash) {
  urlEl.textContent = urlFromHash;
  urlRowEl.hidden = false;
  copyUrlButton.hidden = false;
  tryAnywayButton.hidden = false;
}

copyUrlButton.addEventListener("click", async () => {
  if (!urlFromHash) return;
  await navigator.clipboard.writeText(urlFromHash);
  setStatus("Copied");
});

tryAnywayButton.addEventListener("click", async () => {
  if (!urlFromHash) return;
  const res = await chrome.runtime.sendMessage({
    type: "open-in-edge-anyway",
    url: urlFromHash,
  });
  setStatus(res?.ok ? "Sent to Edge" : "Couldn’t open");
});

openOptionsButton.addEventListener("click", async () => {
  await chrome.runtime.openOptionsPage();
  setStatus("Opened options");
});
