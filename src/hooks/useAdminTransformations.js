import { useRef, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../lib/firebase.js";
import { config } from "../lib/config.js";
import { generateId, sanitizeFileName, toMillis } from "../lib/utils.js";

const COLLECTION = config.collections.transformations;
const STORAGE_DIR = config.storage.transformationsDir;
const MAX_BYTES = config.storage.maxUploadBytes;

const sortItems = (items) =>
  [...items].sort((a, b) => {
    if (a.visible_on_top !== b.visible_on_top) return Number(b.visible_on_top) - Number(a.visible_on_top);
    return toMillis(b.updated_at) - toMillis(a.updated_at);
  });

export function useAdminTransformations(currentUser) {
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({ image_url: "", visible_on_top: true, writeup: "", instagram_profile: "", instagram_post: "" });
  const [imageFile, setImageFile] = useState(null);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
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

  const load = async () => {
    setIsLoading(true);
    setError("");
    try {
      const snapshot = await getDocs(query(collection(db, COLLECTION)));
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItems(sortItems(data));
    } catch (err) {
      console.error("Unable to load transformations.", err);
      setError(err?.message || "Unable to load transformation data.");
    } finally {
      setIsLoading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      let imageUrl = String(form.image_url || "").trim();
      if (imageFile) {
        setIsUploading(true);
        imageUrl = await uploadImage(imageFile);
      }
      if (!imageUrl) throw new Error("Image URL or image file is required.");
      await addDoc(collection(db, COLLECTION), {
        image_url: imageUrl,
        visible_on_top: Boolean(form.visible_on_top),
        writeup: String(form.writeup || "").trim(),
        instagram_profile: String(form.instagram_profile || "").trim(),
        instagram_post: String(form.instagram_post || "").trim(),
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      setForm({ image_url: "", visible_on_top: true, writeup: "", instagram_profile: "", instagram_post: "" });
      setImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage("Transformation saved.");
      await load();
    } catch (err) {
      console.error("Unable to save transformation.", err);
      setError(err?.message || "Unable to save transformation.");
    } finally {
      setIsUploading(false);
      setIsSaving(false);
    }
  };

  const toggleVisibility = async (item) => {
    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, COLLECTION, item.id), {
        visible_on_top: !item.visible_on_top,
        updated_at: serverTimestamp(),
      });
      setItems((prev) =>
        sortItems(prev.map((entry) =>
          entry.id === item.id ? { ...entry, visible_on_top: !item.visible_on_top } : entry
        ))
      );
      setMessage("Visibility updated.");
    } catch (err) {
      console.error("Unable to update visibility.", err);
      setError(err?.message || "Unable to update visibility.");
    }
  };

  return {
    form, setForm,
    imageFile, setImageFile,
    fileInputRef,
    items,
    isLoading, isSaving, isUploading,
    error, message,
    load, save, toggleVisibility,
  };
}
