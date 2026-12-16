const input = document.getElementById("input");
const preview = document.getElementById("preview");
const printBtn = document.getElementById("print");
const perQty = document.getElementById("perQty");
const statusEl = document.getElementById("status");
const rereadBtn = document.getElementById("reread");

const SITE = /^https:\/\/udslp\.omni\.manh\.com\//;
// Tried in order; the first one that has text wins.
const SELECTORS = [
  "#pick-list-btn-itemdtls > ion-content > div.grid-container > ion-grid > ion-row:nth-child(3) > ion-col > div.item-notes > div.item-notes-text > div",
  "#pick-list-btn-itemdtls div.item-notes-text > div",
  "#pick-list-btn-itemdtls div.item-notes-text",
];

function setStatus(text, cls) { statusEl.textContent = text; statusEl.className = cls || ""; }

// Reads the message text out of the page in the active tab.
async function readFromPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !SITE.test(tab.url || "")) {
    setStatus("Open the order page on udslp.omni.manh.com to read the message automatically, or paste it below.", "warn");
    return;
  }
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      args: [SELECTORS],
      func: (selectors) => {
        for (const s of selectors) {
          const el = document.querySelector(s);
          const t = el && (el.innerText || el.textContent || "").trim();
          if (t) return t;
        }
        return null;
      },
    });
    const text = results.map(r => r.result).find(Boolean);
    if (!text) { setStatus("Couldn’t find the gift message on this page. Paste it below.", "warn"); return; }
    input.value = text;
    update();
    setStatus("Loaded from the page. Check it, then print.", "ok");
  } catch (e) {
    setStatus("Couldn’t read the page: " + e.message, "warn");
  }
}

rereadBtn.addEventListener("click", readFromPage);

function update() {
  const d = parseGiftMessage(input.value);
  const bad = !!d.error;
  preview.classList.toggle("error", bad && input.value.trim() !== "");
  preview.textContent = input.value.trim() === "" ? "" : bad ? d.error : JSON.stringify(d, null, 2);
  printBtn.disabled = bad;
  return d;
}

input.addEventListener("input", update);
update();
readFromPage();

printBtn.addEventListener("click", async () => {
  const dict = update();
  if (dict.error) return;
  const copies = perQty.checked ? Math.max(1, dict.quantity) : 1;
  await chrome.storage.local.set({ giftCard: { dict, copies } });
  await chrome.tabs.create({ url: chrome.runtime.getURL("print.html") });
  window.close();
});
