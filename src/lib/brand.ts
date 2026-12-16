export const APP_NAME = "Craft Vendor Portal";

/** Each billing company's logo, picked from its name (no database change needed). */
export function companyLogo(name: string): { src: string; w: number; h: number } {
  const n = name.toLowerCase();
  if (n.includes("pavaki")) return { src: "/logos/pavaki.png", w: 704, h: 411 };
  if (n.includes("llp") || n.includes("gifting")) return { src: "/logos/craft-llp.png", w: 1400, h: 260 };
  return { src: "/logos/craft-enterprises.png", w: 1400, h: 87 };
}
