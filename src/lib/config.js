export const config = {
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  },
  emulators: {
    enabled: import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === "true",
    auth: { host: "127.0.0.1", port: 7099 },
    firestore: { host: "127.0.0.1", port: 7979 },
    storage: { host: "127.0.0.1", port: 9199 },
  },
  collections: {
    transformations: import.meta.env.VITE_FIRESTORE_COLLECTION_NAME || "transformation_pictures",
    heroSection: import.meta.env.VITE_HERO_SECTION_COLLECTION_NAME || "hero_section",
  },
  docs: {
    heroSectionCurrent: import.meta.env.VITE_HERO_SECTION_DOC_ID || "current",
  },
  storage: {
    transformationsDir: import.meta.env.VITE_STORAGE_TRANSFORMATIONS_DIR || "admin/transformations",
    heroDir: import.meta.env.VITE_STORAGE_HERO_DIR || "admin/hero",
    maxUploadBytes: 8 * 1024 * 1024,
  },
  marquee: {
    limit: Number(import.meta.env.VITE_MARQUEE_LIMIT || 8),
  },
  blogs: {
    substackFeedUrl: "https://trainedbyvivek.substack.com/feed",
    rssApiUrl:
      "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Ftrainedbyvivek.substack.com%2Ffeed",
  },
  hero: {
    fallbackImagePath: "assets/hero.jpg",
    fallbackWriteup:
      "Vivek went from fat to toned and muscular. Now he helps 300–400+ clients build strength, lose fat, and keep it off with structured training and nutrition.",
  },
};
