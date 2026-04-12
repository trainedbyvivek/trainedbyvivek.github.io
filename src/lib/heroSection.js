import { collection, doc, getDoc, getDocs, limit, orderBy, query } from "firebase/firestore";
import { config } from "./config.js";
import { db } from "./firebase.js";

const COLLECTION_NAME = config.collections.heroSection;
const CURRENT_DOC_ID = config.docs.heroSectionCurrent;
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

export async function fetchAllHeroImages() {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION_NAME), orderBy("created_at", "desc"), limit(20))
  );
  return snapshot.docs
    .filter((d) => d.id !== CURRENT_DOC_ID)
    .map((d) => {
      const data = d.data();
      const imageUrl = typeof data.image_url === "string" ? data.image_url.trim() : "";
      const writeup = typeof data.writeup === "string" ? data.writeup.trim() : "";
      return { id: d.id, imageUrl, writeup };
    })
    .filter((item) => item.imageUrl);
}
