/** Prints what `fill` puts into an empty page, without leaving the app. */
function printPage(fill) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  fill(frame.contentDocument);
  const win = frame.contentWindow;
  win.onafterprint = () => setTimeout(() => frame.remove(), 0);
  win.focus();
  win.print();
}

/** Prints a token slip. Text is added as text, never as HTML, so names cannot break the page. */
export function printSlip(reg, eventTitle) {
  printPage((doc) => fillSlip(doc, reg, eventTitle));
}

function fillSlip(doc, reg, eventTitle) {
  const style = doc.createElement("style");
  style.textContent = `
    @page { margin: 4mm; }
    body { margin: 0; font-family: "Noto Sans Tamil", "Nirmala UI", Arial, sans-serif; color: #000; text-align: center; }
    .slip { max-width: 72mm; margin: 0 auto; padding: 3mm; border: 1px dashed #000; }
    .title { font-size: 11px; font-weight: 600; white-space: pre-line; }
    .token { font-size: 44px; font-weight: 800; margin: 3mm 0 1mm; white-space: nowrap; }
    .church { font-size: 16px; font-weight: 700; overflow-wrap: anywhere; }
    .line { font-size: 12px; margin-top: 1mm; }
  `;
  doc.head.appendChild(style);

  const slip = doc.createElement("div");
  slip.className = "slip";
  const registered = new Date(reg.registered_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  [
    ["title", eventTitle || ""],
    ["token", reg.token],
    ["church", reg.church_name],
    ["line", reg.category_name],
    ["line", registered],
  ].forEach(([cls, text]) => {
    const el = doc.createElement("div");
    el.className = cls;
    el.textContent = text;
    slip.appendChild(el);
  });
  doc.body.appendChild(slip);
}

export const CARDS_PER_SHEET = 10;

/** Prints blank token cards, ten to an A4 sheet, to cut out before the event. */
export function printCards(cards, eventTitle) {
  printPage((doc) => fillCards(doc, cards, eventTitle));
}

export function fillCards(doc, cards, eventTitle) {
  const style = doc.createElement("style");
  style.textContent = `
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Noto Sans Tamil", "Nirmala UI", Arial, sans-serif; color: #000; }
    .sheet { width: 194mm; height: 280mm; display: grid; grid-template: repeat(5, 56mm) / repeat(2, 97mm); overflow: hidden; }
    .sheet + .sheet { break-before: page; }
    .card { height: 56mm; padding: 3mm 5mm; display: flex; flex-direction: column; align-items: center; text-align: center; overflow: hidden;
      outline: 0.2mm dashed #888; outline-offset: -0.1mm; }
    .title { font-size: 7.5pt; line-height: 1.35; max-height: 2.7em; overflow: hidden; }
    .token { margin: auto 0 0; font: 800 46pt/1.05 Arial, sans-serif; white-space: nowrap; }
    .category { margin-bottom: auto; font-size: 12pt; font-weight: 600; }
    .note { margin-top: 2mm; font-size: 7.5pt; }
  `;
  doc.head.appendChild(style);
  const add = (parent, cls, text) => {
    const el = doc.createElement("div");
    el.className = cls;
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  };
  let sheet;
  cards.forEach((c, i) => {
    if (i % CARDS_PER_SHEET === 0) sheet = add(doc.body, "sheet");
    const card = add(sheet, "card");
    add(card, "title", (eventTitle || "").replace(/\s*\n\s*/g, " "));
    add(card, "token", c.token);
    add(card, "category", c.category);
    add(card, "note", "TV-யில் உங்கள் எண் வந்ததும் மேடை வாசலில் இந்த அட்டையைக் காட்டவும்");
  });
}
