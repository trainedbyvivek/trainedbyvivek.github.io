import { config } from "./config.js";

export const resolveThumbnail = (item) => {
  const thumb = String(item.thumbnail || "").trim();
  if (thumb) return thumb;
  return String(item.enclosure?.link || "").trim();
};

export async function fetchBlogPosts() {
  const res = await fetch(config.blogs.rssApiUrl);
  if (!res.ok) throw new Error(`Feed request failed: ${res.status}`);
  const data = await res.json();
  if (data.status !== "ok") throw new Error("Feed unavailable.");
  return data.items || [];
}
