/** The school's contact details, used when admin has none saved (or still has the demo placeholders). */
export const CONTACT = {
  email: "msaischoolofficial@gmail.com",
  phone: "+91 79941 40707",
  address: "Phase 1, First Floor, HiLITE Business Park",
  instagram: "https://www.instagram.com/ms.aischool/",
};
const PLACEHOLDERS = ["hello@lms.local", "+91 90000 00000", "Kochi, Kerala, India"];

/** Footer block with real contact details. What staff save in admin always wins. */
export function withContact<T extends Record<string, unknown>>(footer: T): T & typeof CONTACT {
  const out: Record<string, unknown> = { ...footer };
  for (const [k, v] of Object.entries(CONTACT)) {
    const saved = typeof out[k] === "string" ? (out[k] as string).trim() : "";
    if (!saved || PLACEHOLDERS.includes(saved)) out[k] = v;
  }
  return out as T & typeof CONTACT;
}

/** "+91 79941 40707" -> "tel:+917994140707" */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** wa.me link with the message filled in. 10-digit numbers get India's country code. */
export function whatsappHref(phone: string, message: string) {
  const d = phone.replace(/\D/g, "").replace(/^0+/, "");
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}?text=${encodeURIComponent(message)}`;
}
