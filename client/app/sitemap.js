export default function sitemap() {
  const baseUrl = "https://store.rebirthmc.online";

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
    },
  ];
}