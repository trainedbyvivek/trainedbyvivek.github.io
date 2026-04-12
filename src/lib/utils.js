export const isAbsoluteUrl = (value) =>
  /^(https?:)?\/\//.test(value) || value.startsWith("data:");

export const resolveImageUrl = (imageUrl, baseUrl) => {
  const trimmed = String(imageUrl || "").trim();
  if (!trimmed) return "";
  if (isAbsoluteUrl(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${baseUrl}${trimmed.slice(1)}`;
  return `${baseUrl}${trimmed}`;
};

export const preloadImage = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });

export const toMillis = (value) => {
  if (value && typeof value.toMillis === "function") return value.toMillis();
  return 0;
};

export const normalizePhoneNumber = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (raw.startsWith("+")) return `+${raw.slice(1).replaceAll(/\D/g, "")}`;
  return `+${raw.replaceAll(/\D/g, "")}`;
};

export const isValidPhoneNumber = (value) => /^\+\d{10,15}$/.test(value);

export const sanitizeFileName = (value) =>
  String(value || "")
    .trim()
    .replaceAll(/\s+/g, "-")
    .replaceAll(/[^a-zA-Z0-9._-]/g, "")
    .toLowerCase();

export const generateId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const formatDate = (pubDate) => {
  if (!pubDate) return "";
  return new Date(pubDate).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};
