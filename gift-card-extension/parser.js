// Parses a message like:
// "1 EA - Text of the gift message: <message>, Person who gives the gift: <sender>, Person who receiving the gift: <recipient>"
// into { quantity, unit, message, sender, recipient }.
// Uses the labels (not commas) as delimiters, so commas inside the gift message are safe.
function parseGiftMessage(raw) {
  const text = String(raw || "").replace(/\s+/g, " ").trim();
  if (!text) return { error: "Message is empty." };

  const labels = [
    { key: "message",   re: /text of the gift message\s*:/i },
    { key: "sender",    re: /person who gives the gift\s*:/i },
    { key: "recipient", re: /person who (?:is )?(?:receiving|receives) the gift\s*:/i },
  ];

  const found = [];
  for (const { key, re } of labels) {
    const m = re.exec(text);
    if (m) found.push({ key, start: m.index, end: m.index + m[0].length });
  }
  found.sort((a, b) => a.start - b.start);

  const missing = labels.map(l => l.key).filter(k => !found.some(f => f.key === k));
  if (missing.length) return { error: "Missing field(s): " + missing.join(", ") + "." };

  const result = { quantity: 1, unit: "EA", message: "", sender: "", recipient: "" };

  // Anything before the first label, e.g. "1 EA -"
  const prefix = text.slice(0, found[0].start).trim();
  const q = /^(\d+)\s*([A-Za-z]+)?\s*[-–—:]?\s*$/.exec(prefix);
  if (q) {
    result.quantity = parseInt(q[1], 10);
    if (q[2]) result.unit = q[2].toUpperCase();
  }

  found.forEach((f, i) => {
    const isLast = i === found.length - 1;
    let value = text.slice(f.end, isLast ? undefined : found[i + 1].start).trim();
    if (!isLast) value = value.replace(/\s*,\s*$/, ""); // separator before next label
    result[f.key] = value;
  });

  return result;
}
