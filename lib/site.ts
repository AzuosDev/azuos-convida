/** URL pública do site, sem barra no final. */
export function urlDoSite() {
  const bruto =
    process.env.SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return bruto.replace(/\/$/, "");
}
