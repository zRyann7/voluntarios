export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Conecta Voluntários` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Conecta Voluntários` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
