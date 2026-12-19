/** "+91 98765 43210" -> "9876543210" */
export function cleanMobile(value) {
  const digits = (value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.replace(/^(0091|91|0)/, "") : digits;
}

export const isMobile = (value) => /^\d{10}$/.test(cleanMobile(value));

/** Removes spaces at the ends and repeated spaces inside */
export const tidy = (s) => (s || "").trim().replace(/\s+/g, " ");

const norm = (s) => tidy(s).toLowerCase();

/** An existing entry for the same church in the same category, if any. */
export function findDuplicate(registrations, form) {
  if (!norm(form.church_name) || !form.category_id) return null;
  return registrations.find(
    (r) => r.category_id === form.category_id && norm(r.church_name) === norm(form.church_name)
  ) || null;
}

export const churchNames = (registrations) =>
  [...new Map(registrations.map((r) => [norm(r.church_name), tidy(r.church_name)])).values()].sort();
