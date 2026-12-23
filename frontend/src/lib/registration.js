/** "+91 98765 43210" -> "9876543210" */
export function cleanMobile(value) {
  const digits = (value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.replace(/^(0091|91|0)/, "") : digits;
}

export const isMobile = (value) => /^\d{10}$/.test(cleanMobile(value));

/** Removes spaces at the ends and repeated spaces inside */
export const tidy = (s) => (s || "").trim().replace(/\s+/g, " ");

const norm = (s) => tidy(s).toLowerCase();

// Same rule as _church_key in backend/server.py: "Chothavilai CSI Church" and "chothavilai c.s.i." are one church
const FILLER = /\b(c\s*\.?\s*s\s*\.?\s*i|church|churches|congregation|the)\b|சி\s*\.?\s*எஸ்\s*\.?\s*ஐ|திருச்சபை|சபை|ஆலயம்/gi;
const churchKey = (s) => norm(s).replace(FILLER, " ").replace(/[\s.,'"()/&_-]+/g, "") || norm(s).replace(/\s+/g, "");

/** An existing entry in the same category for the same church, or with the same phone number, if any. */
export function findDuplicate(registrations, form) {
  if (!form.category_id) return null;
  const key = churchKey(form.church_name);
  const mobile = isMobile(form.mobile) ? cleanMobile(form.mobile) : null;
  return registrations.find((r) => r.category_id === form.category_id
    && ((key && churchKey(r.church_name) === key) || (mobile && cleanMobile(r.mobile) === mobile))) || null;
}

export const churchNames = (registrations) =>
  [...new Map(registrations.map((r) => [norm(r.church_name), tidy(r.church_name)])).values()].sort();
