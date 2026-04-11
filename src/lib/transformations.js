import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "./firebase.js";

const COLLECTION_NAME = import.meta.env.VITE_FIRESTORE_COLLECTION_NAME || "transformation_pictures";
const MARQUEE_LIMIT = Number(import.meta.env.VITE_MARQUEE_LIMIT || 8);

const normalizeTransformationDoc = (docSnapshot) => {
  const data = docSnapshot.data();

  if (typeof data.image_url !== "string" || data.image_url.trim() === "") {
    return null;
  }

  return {
    id: docSnapshot.id,
    imageUrl: data.image_url.trim(),
    visibleOnTop: data.visible_on_top === true,
    writeup: typeof data.writeup === "string" ? data.writeup.trim() : "",
    updatedAt: data.updated_at || null,
  };
};

export async function fetchVisibleTransformations(limitCount = MARQUEE_LIMIT) {
  const constraints = [where("visible_on_top", "==", true)];

  if (Number.isFinite(limitCount) && limitCount > 0) {
    constraints.push(limit(limitCount));
  }

  const snapshot = await getDocs(query(collection(db, COLLECTION_NAME), ...constraints));

  return snapshot.docs
    .map(normalizeTransformationDoc)
    .filter((item) => item && item.visibleOnTop);
}

const toMillis = (value) => {
  if (value && typeof value.toMillis === "function") {
    return value.toMillis();
  }
  return 0;
};

export async function fetchAllTransformations() {
  const snapshot = await getDocs(query(collection(db, COLLECTION_NAME)));

  return snapshot.docs
    .map(normalizeTransformationDoc)
    .filter(Boolean)
    .sort((a, b) => {
      if (a.visibleOnTop !== b.visibleOnTop) {
        return Number(b.visibleOnTop) - Number(a.visibleOnTop);
      }
      return toMillis(b.updatedAt) - toMillis(a.updatedAt);
    });
}
