/** Prints a token slip. Text is added as text, never as HTML, so names cannot break the page. */
export function printSlip(reg, eventTitle) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;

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

  const win = frame.contentWindow;
  win.onafterprint = () => setTimeout(() => frame.remove(), 0);
  win.focus();
  win.print();
}
