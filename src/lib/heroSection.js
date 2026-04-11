import { collection, doc, getDoc, getDocs, limit, query } from "firebase/firestore";
import { db } from "./firebase.js";

const COLLECTION_NAME =
  import.meta.env.VITE_HERO_SECTION_COLLECTION_NAME || "hero_section";
const CURRENT_DOC_ID = import.meta.env.VITE_HERO_SECTION_DOC_ID || "current";
const READ_LIMIT = 5;

const normalizeHeroData = (data) => {
  const imageUrl =
    typeof data.image_url === "string" && data.image_url.trim() !== ""
      ? data.image_url.trim()
      : null;
  const writeup =
    typeof data.writeup === "string" && data.writeup.trim() !== ""
      ? data.writeup.trim()
      : null;

  if (!imageUrl && !writeup) {
    return null;
  }

  return { imageUrl, writeup };
};

export async function fetchHeroSectionContent() {
  const currentDoc = await getDoc(doc(db, COLLECTION_NAME, CURRENT_DOC_ID));
  if (currentDoc.exists()) {
    const normalizedCurrent = normalizeHeroData(currentDoc.data());
    if (normalizedCurrent) {
      return normalizedCurrent;
    }
  }

  const snapshot = await getDocs(
    query(collection(db, COLLECTION_NAME), limit(READ_LIMIT))
  );

  for (const docSnapshot of snapshot.docs) {
    const normalized = normalizeHeroData(docSnapshot.data());
    if (normalized) {
      return normalized;
    }
  }

  return null;
}
