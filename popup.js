const input = document.getElementById("input");
const preview = document.getElementById("preview");
const printBtn = document.getElementById("print");
const perQty = document.getElementById("perQty");

function update() {
  const d = parseGiftMessage(input.value);
  const bad = !!d.error;
  preview.classList.toggle("error", bad && input.value.trim() !== "");
  preview.textContent = input.value.trim() === "" ? "" : bad ? d.error : JSON.stringify(d, null, 2);
  printBtn.disabled = bad;
  return d;
}

input.addEventListener("input", update);
input.focus();
update();

printBtn.addEventListener("click", async () => {
  const dict = update();
  if (dict.error) return;
  const copies = perQty.checked ? Math.max(1, dict.quantity) : 1;
  await chrome.storage.local.set({ giftCard: { dict, copies } });
  await chrome.tabs.create({ url: chrome.runtime.getURL("print.html") });
  window.close();
});
