export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/topup", "/backend"],
    },
    sitemap: "https://store.rebirthmc.online/sitemap.xml",
  };
}