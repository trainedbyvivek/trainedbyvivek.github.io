import { useRef, useState } from "react";
import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../lib/firebase.js";
import { config } from "../lib/config.js";
import { generateId, sanitizeFileName } from "../lib/utils.js";
import { fetchAllHeroImages } from "../lib/heroSection.js";

const COLLECTION = config.collections.heroSection;
const DOC_ID = config.docs.heroSectionCurrent;
const STORAGE_DIR = config.storage.heroDir;
const MAX_BYTES = config.storage.maxUploadBytes;
const DEFAULT_WRITEUP = config.hero.fallbackWriteup;

export function useAdminHero(currentUser) {
  const fileInputRef = useRef(null);
  const [imageUrl, setImageUrl] = useState("");
  const [writeup, setWriteup] = useState(DEFAULT_WRITEUP);
  const [imageFile, setImageFile] = useState(null);
  const [allImages, setAllImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const uploadImage = async (file) => {
    if (!file.type.startsWith("image/")) throw new Error("Please upload a valid image file.");
    if (file.size > MAX_BYTES) throw new Error("Image must be 8MB or smaller.");
    const name = sanitizeFileName(file.name) || "image";
    const path = `${STORAGE_DIR}/${currentUser.uid}/${Date.now()}-${generateId()}-${name}`;
    const snapshot = await uploadBytes(ref(storage, path), file, {
      contentType: file.type || "image/jpeg",
    });
    return getDownloadURL(snapshot.ref);
  };

  const loadAll = async () => {
    setIsLoadingAll(true);
    try {
      setAllImages(await fetchAllHeroImages());
    } catch (err) {
      console.error("Unable to load hero images.", err);
    } finally {
      setIsLoadingAll(false);
    }
  };

  const setCurrent = async (item) => {
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      await setDoc(
        doc(db, COLLECTION, DOC_ID),
        { image_url: item.imageUrl, writeup: item.writeup, updated_at: serverTimestamp() },
        { merge: true }
      );
      setImageUrl(item.imageUrl);
      setWriteup(item.writeup);
      setMessage("Hero image set as current.");
    } catch (err) {
      console.error("Unable to set current hero.", err);
      setError(err?.message || "Unable to update hero section.");
    } finally {
      setIsSaving(false);
    }
  };

  const load = async () => {
    setIsLoading(true);
    setError("");
    try {
      const heroDoc = await getDoc(doc(db, COLLECTION, DOC_ID));
      if (heroDoc.exists()) {
        const data = heroDoc.data();
        if (typeof data.image_url === "string") setImageUrl(data.image_url);
        if (typeof data.writeup === "string" && data.writeup.trim()) setWriteup(data.writeup.trim());
      }
    } catch (err) {
      console.error("Unable to load hero content.", err);
      setError(err?.message || "Unable to load hero section data.");
    } finally {
      setIsLoading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const trimmedWriteup = String(writeup || "").trim();
    const hadFileUpload = !!imageFile;
    setIsSaving(true);
    try {
      let resolvedUrl = String(imageUrl || "").trim();
      if (hadFileUpload) {
        setIsUploading(true);
        resolvedUrl = await uploadImage(imageFile);
        await addDoc(collection(db, COLLECTION), {
          image_url: resolvedUrl,
          writeup: trimmedWriteup,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
          created_by: currentUser.uid,
        });
      }
      if (!resolvedUrl && !trimmedWriteup) {
        throw new Error("Provide image URL, image file, or writeup for hero section.");
      }
      await setDoc(
        doc(db, COLLECTION, DOC_ID),
        { image_url: resolvedUrl, writeup: trimmedWriteup, created_at: serverTimestamp(), updated_at: serverTimestamp() },
        { merge: true }
      );
      if (resolvedUrl) setImageUrl(resolvedUrl);
      setImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage("Hero section saved.");
      if (hadFileUpload) await loadAll();
    } catch (err) {
      console.error("Unable to save hero section.", err);
      setError(err?.message || "Unable to save hero section.");
    } finally {
      setIsUploading(false);
      setIsSaving(false);
    }
  };

  return {
    imageUrl, setImageUrl,
    writeup, setWriteup,
    imageFile, setImageFile,
    fileInputRef,
    allImages, isLoadingAll,
    isLoading, isSaving, isUploading,
    error, message,
    load, loadAll, save, setCurrent,
  };
}
