// Font size limits for the gift message, in CSS px (96px = 1in = 72pt).
const MIN_PX = 8;
const MAX_PX = 96; // 72pt. Raise this if short messages should get even bigger.

// Binary-search the largest font size at which the message fits inside its box.
function fitText(box) {
  const el = box.querySelector(".msg");
  const maxW = box.clientWidth, maxH = box.clientHeight;
  let lo = MIN_PX, hi = MAX_PX;
  while (hi - lo > 0.25) {
    const mid = (lo + hi) / 2;
    el.style.fontSize = mid + "px";
    const fits = el.scrollWidth <= maxW && el.offsetHeight <= maxH;
    if (fits) lo = mid; else hi = mid;
  }
  el.style.fontSize = lo + "px";
}

(async function () {
  const { giftCard } = await chrome.storage.local.get("giftCard");
  const root = document.getElementById("cards");
  if (!giftCard) { root.textContent = "Nothing to print."; return; }

  const { dict, copies } = giftCard;
  for (let i = 0; i < copies; i++) {
    const card = document.createElement("div");
    card.className = "card";

    const from = document.createElement("div");
    from.className = "from";
    from.textContent = "From: " + dict.sender;

    const box = document.createElement("div");
    box.className = "msg-box";
    const msg = document.createElement("div");
    msg.className = "msg";
    msg.textContent = dict.message;
    box.appendChild(msg);

    const to = document.createElement("div");
    to.className = "to";
    to.textContent = "To: " + dict.recipient;

    card.append(from, box, to);
    root.appendChild(card);
  }

  await document.fonts.load('20pt "Poppins"');
  await document.fonts.ready;

  document.querySelectorAll(".msg-box").forEach(fitText);

  window.addEventListener("afterprint", () => window.close());
  setTimeout(() => window.print(), 150);
})();
