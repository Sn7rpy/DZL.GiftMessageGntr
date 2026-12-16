// Card is drawn at 300 px/in on a 1800x1200 canvas (6in x 4in), matching "Gift Card Template.png".
const W = 1800;
// Inches to cut off the top of the card (shortens the page from 4in). Set to 0 for the full 4in card.
const TRIM_TOP_IN = 0.15;
const TRIM = Math.round(TRIM_TOP_IN * 300);
const H = 1200 - TRIM;
const PAGE_H_IN = 4 - TRIM_TOP_IN;
const FONT = "Poppins";
const px = (pt) => pt / 72 * 300;

function fontStr(size) { return `${size}px "${FONT}"`; }

function wrapLines(ctx, text, size, maxW) {
  ctx.font = fontStr(size);
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Largest font size (px) at which the wrapped message fits the box.
function fitMessage(ctx, text, boxW, boxH, minPx, maxPx, lineHeight) {
  let lo = minPx, hi = maxPx;
  const fits = (s) => {
    const lines = wrapLines(ctx, text, s, boxW);
    const widest = Math.max(0, ...lines.map(l => ctx.measureText(l).width));
    return widest <= boxW && lines.length * s * lineHeight <= boxH;
  };
  while (hi - lo > 0.5) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid; else hi = mid;
  }
  return lo;
}

// Draw a single line of text at the given font size, shrinking if wider than maxW.
function drawFitted(ctx, text, x, baselineY, size, maxW, align) {
  let s = size;
  ctx.font = fontStr(s);
  while (ctx.measureText(text).width > maxW && s > 20) { s -= 2; ctx.font = fontStr(s); }
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x, baselineY);
}

function renderCard(dict) {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#000";

  // From: top-left, To: bottom-right (20pt)
  drawFitted(ctx, "From: " + dict.sender, 45, 120 - TRIM, px(20), 1560, "left");
  drawFitted(ctx, "To: " + dict.recipient, W - 45, H - 70, px(20), 1560, "right");

  // Message: auto-sized to fill the box between them (0.4in, 0.8in, 5.2in x 2.4in)
  const boxH = 720 - TRIM;
  const box = { x: 120, y: H / 2 - boxH / 2, w: 1560, h: boxH };
  const LH = 1.25;
  const size = fitMessage(ctx, dict.message, box.w, box.h, px(6), px(72), LH);
  const lines = wrapLines(ctx, dict.message, size, box.w);
  ctx.font = fontStr(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText("Hg");
  const asc = m.fontBoundingBoxAscent ?? size * 0.8, desc = m.fontBoundingBoxDescent ?? size * 0.2;
  const lh = size * LH;
  const top = box.y + box.h / 2 - (lines.length * lh) / 2;
  lines.forEach((line, i) => {
    const center = top + i * lh + lh / 2;
    ctx.fillText(line, box.x + box.w / 2, center + (asc - desc) / 2);
  });
  return canvas;
}

(async function () {
  const status = document.getElementById("status");
  try {
    const { giftCard } = await chrome.storage.local.get("giftCard");
    if (!giftCard) { status.textContent = "Nothing to print."; return; }

    const face = new FontFace(FONT, `url(${chrome.runtime.getURL("fonts/Poppins-Regular.ttf")})`);
    await face.load();
    document.fonts.add(face);

    const canvas = renderCard(giftCard.dict);
    const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
    const url = URL.createObjectURL(blob);

    const pageStyle = document.createElement("style");
    pageStyle.textContent =
      `@page { size: 6in ${PAGE_H_IN}in; margin: 0; } .card { height: ${PAGE_H_IN}in !important; }` +
      `@media screen { .card { height: auto !important; } }`;
    document.head.appendChild(pageStyle);

    const copies = Math.max(1, giftCard.copies);
    if (copies > 1) document.body.classList.add("multi");
    const pages = document.getElementById("pages");
    for (let i = 0; i < copies; i++) {
      const img = document.createElement("img");
      img.className = "card";
      img.src = url;
      pages.appendChild(img);
    }
    await Promise.all([...pages.querySelectorAll("img")].map(i => i.decode()));

    status.remove();
    window.addEventListener("afterprint", () => window.close());
    setTimeout(() => window.print(), 150);
  } catch (e) {
    status.textContent = "Couldn\u2019t prepare the card: " + e.message;
  }
})();
