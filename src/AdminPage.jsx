import { useEffect, useMemo, useRef, useState } from "react";
import {
  RecaptchaVerifier,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "./lib/firebase.js";

const ADMIN_COLLECTION = import.meta.env.VITE_ADMIN_USERS_COLLECTION_NAME || "admin_users";
const TRANSFORMATIONS_COLLECTION =
  import.meta.env.VITE_FIRESTORE_COLLECTION_NAME || "transformation_pictures";
const HERO_COLLECTION =
  import.meta.env.VITE_HERO_SECTION_COLLECTION_NAME || "hero_section";
const HERO_DOC_ID = import.meta.env.VITE_HERO_SECTION_DOC_ID || "current";
const TRANSFORMATIONS_STORAGE_DIR =
  import.meta.env.VITE_STORAGE_TRANSFORMATIONS_DIR || "admin/transformations";
const HERO_STORAGE_DIR =
  import.meta.env.VITE_STORAGE_HERO_DIR || "admin/hero";
const DEFAULT_HERO_WRITEUP =
  "Vivek went from fat to toned and muscular. Now he helps 300–400+ clients build strength, lose fat, and keep it off with structured training and nutrition.";
const MAX_UPLOAD_SIZE_BYTES = 8 * 1024 * 1024;

const toMillis = (value) => {
  if (value && typeof value.toMillis === "function") {
    return value.toMillis();
  }
  return 0;
};

const normalizePhoneNumber = (value) => {
  const raw = String(value || "").trim();
  if (!raw) {
    return "";
  }

  if (raw.startsWith("+")) {
    return `+${raw.slice(1).replace(/\D/g, "")}`;
  }

  return `+${raw.replace(/\D/g, "")}`;
};

const isValidPhoneNumber = (value) => /^\+\d{10,15}$/.test(value);

const sanitizeFileName = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .toLowerCase();

const randomId = () => {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const sortTransformations = (items) =>
  [...items].sort((a, b) => {
    if (a.visible_on_top !== b.visible_on_top) {
      return Number(b.visible_on_top) - Number(a.visible_on_top);
    }

    return toMillis(b.updated_at) - toMillis(a.updated_at);
  });

export default function AdminPage() {
  const recaptchaVerifierRef = useRef(null);
  const transformationFileInputRef = useRef(null);
  const heroFileInputRef = useRef(null);
  const [authMode, setAuthMode] = useState("login");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isRegisteredAdmin, setIsRegisteredAdmin] = useState(false);
  const [checkingAuthState, setCheckingAuthState] = useState(true);

  const [transformForm, setTransformForm] = useState({
    image_url: "",
    visible_on_top: true,
    writeup: "",
  });
  const [transformImageFile, setTransformImageFile] = useState(null);
  const [transformations, setTransformations] = useState([]);
  const [savingTransformation, setSavingTransformation] = useState(false);
  const [uploadingTransformationImage, setUploadingTransformationImage] =
    useState(false);
  const [loadingTransformations, setLoadingTransformations] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [adminMessage, setAdminMessage] = useState("");

  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [heroWriteup, setHeroWriteup] = useState(DEFAULT_HERO_WRITEUP);
  const [heroImageFile, setHeroImageFile] = useState(null);
  const [savingHero, setSavingHero] = useState(false);
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);
  const [loadingHero, setLoadingHero] = useState(false);

  const isAuthedAdmin = Boolean(currentUser && isRegisteredAdmin);

  const uploadImageToStorage = async (file, rootPath) => {
    if (!file) {
      return "";
    }

    if (!file.type.startsWith("image/")) {
      throw new Error("Please upload a valid image file.");
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      throw new Error("Image must be 8MB or smaller.");
    }

    const cleanedName = sanitizeFileName(file.name) || "image";
    const uploadPath = `${rootPath}/${currentUser.uid}/${Date.now()}-${randomId()}-${cleanedName}`;
    const fileRef = ref(storage, uploadPath);
    const snapshot = await uploadBytes(fileRef, file, {
      contentType: file.type || "image/jpeg",
    });
    return getDownloadURL(snapshot.ref);
  };

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) {
        return;
      }

      if (!user) {
        setCurrentUser(null);
        setIsRegisteredAdmin(false);
        setCheckingAuthState(false);
        return;
      }

      setCurrentUser(user);

      try {
        const adminDoc = await getDoc(doc(db, ADMIN_COLLECTION, user.uid));
        if (isMounted) {
          setIsRegisteredAdmin(adminDoc.exists());
        }
      } catch (error) {
        console.error("Unable to validate admin user.", error);
        if (isMounted) {
          setIsRegisteredAdmin(false);
        }
      } finally {
        if (isMounted) {
          setCheckingAuthState(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  const ensureRecaptcha = async () => {
    if (recaptchaVerifierRef.current) {
      return recaptchaVerifierRef.current;
    }

    const verifier = new RecaptchaVerifier(auth, "admin-recaptcha", {
      size: "invisible",
    });

    await verifier.render();
    recaptchaVerifierRef.current = verifier;
    return verifier;
  };

  const sendOtp = async () => {
    setAuthMessage("");
    setAuthError("");

    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    if (!isValidPhoneNumber(normalizedPhone)) {
      setAuthError("Enter a valid phone number in international format (e.g. +919876543210).");
      return;
    }

    setIsSendingOtp(true);

    try {
      const verifier = await ensureRecaptcha();
      const result = await signInWithPhoneNumber(auth, normalizedPhone, verifier);
      setConfirmationResult(result);
      setPhoneNumber(normalizedPhone);
      setAuthMessage("OTP sent. Enter the code to continue.");
    } catch (error) {
      console.error("Phone sign-in failed.", error);
      setAuthError(error?.message || "Unable to send OTP right now.");
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    } finally {
      setIsSendingOtp(false);
    }
  };

  const verifyOtp = async () => {
    setAuthMessage("");
    setAuthError("");

    if (!confirmationResult) {
      setAuthError("Send OTP first.");
      return;
    }

    const enteredOtp = String(otp || "").trim();
    if (!enteredOtp) {
      setAuthError("Enter OTP.");
      return;
    }

    setIsVerifyingOtp(true);

    try {
      const credential = await confirmationResult.confirm(enteredOtp);
      const user = credential.user;

      if (authMode === "register") {
        await setDoc(
          doc(db, ADMIN_COLLECTION, user.uid),
          {
            phone_number: user.phoneNumber || normalizePhoneNumber(phoneNumber),
            created_at: serverTimestamp(),
            updated_at: serverTimestamp(),
          },
          { merge: true }
        );
        setAuthMessage("Registration completed. You can now manage content.");
      } else {
        const adminDoc = await getDoc(doc(db, ADMIN_COLLECTION, user.uid));
        if (!adminDoc.exists()) {
          await signOut(auth);
          setAuthError("This phone number is not registered for admin access. Use register first.");
          return;
        }
        setAuthMessage("Login successful.");
      }

      setOtp("");
      setConfirmationResult(null);
    } catch (error) {
      console.error("OTP verification failed.", error);
      setAuthError(error?.message || "Unable to verify OTP.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const loadTransformations = async () => {
    setLoadingTransformations(true);
    setAdminError("");

    try {
      const snapshot = await getDocs(query(collection(db, TRANSFORMATIONS_COLLECTION)));
      const items = snapshot.docs.map((docSnapshot) => ({
        id: docSnapshot.id,
        ...docSnapshot.data(),
      }));
      setTransformations(sortTransformations(items));
    } catch (error) {
      console.error("Unable to load transformations.", error);
      setAdminError(error?.message || "Unable to load transformation data.");
    } finally {
      setLoadingTransformations(false);
    }
  };

  const loadHeroSection = async () => {
    setLoadingHero(true);
    setAdminError("");

    try {
      const heroDoc = await getDoc(doc(db, HERO_COLLECTION, HERO_DOC_ID));
      if (heroDoc.exists()) {
        const data = heroDoc.data();
        setHeroImageUrl(
          typeof data.image_url === "string" ? data.image_url : ""
        );
        setHeroWriteup(
          typeof data.writeup === "string" && data.writeup.trim() !== ""
            ? data.writeup
            : DEFAULT_HERO_WRITEUP
        );
      }
    } catch (error) {
      console.error("Unable to load hero content.", error);
      setAdminError(error?.message || "Unable to load hero section data.");
    } finally {
      setLoadingHero(false);
    }
  };

  useEffect(() => {
    if (!isAuthedAdmin) {
      return;
    }

    loadTransformations();
    loadHeroSection();
  }, [isAuthedAdmin]);

  const saveTransformation = async (event) => {
    event.preventDefault();

    setAdminError("");
    setAdminMessage("");

    const writeup = String(transformForm.writeup || "").trim();

    setSavingTransformation(true);

    try {
      let imageUrl = String(transformForm.image_url || "").trim();

      if (transformImageFile) {
        setUploadingTransformationImage(true);
        imageUrl = await uploadImageToStorage(
          transformImageFile,
          TRANSFORMATIONS_STORAGE_DIR
        );
      }

      if (!imageUrl) {
        throw new Error("Image URL or image file is required.");
      }

      await addDoc(collection(db, TRANSFORMATIONS_COLLECTION), {
        image_url: imageUrl,
        visible_on_top: Boolean(transformForm.visible_on_top),
        writeup,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });

      setTransformForm({
        image_url: "",
        visible_on_top: true,
        writeup: "",
      });
      setTransformImageFile(null);
      if (transformationFileInputRef.current) {
        transformationFileInputRef.current.value = "";
      }
      setAdminMessage("Transformation saved.");
      await loadTransformations();
    } catch (error) {
      console.error("Unable to save transformation.", error);
      setAdminError(error?.message || "Unable to save transformation.");
    } finally {
      setUploadingTransformationImage(false);
      setSavingTransformation(false);
    }
  };

  const toggleVisibleOnTop = async (item) => {
    setAdminError("");
    setAdminMessage("");

    try {
      await updateDoc(doc(db, TRANSFORMATIONS_COLLECTION, item.id), {
        visible_on_top: !Boolean(item.visible_on_top),
        updated_at: serverTimestamp(),
      });

      setTransformations((prev) =>
        sortTransformations(
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, visible_on_top: !Boolean(item.visible_on_top) }
              : entry
          )
        )
      );
      setAdminMessage("Visibility updated.");
    } catch (error) {
      console.error("Unable to update visibility.", error);
      setAdminError(error?.message || "Unable to update visibility.");
    }
  };

  const saveHeroSection = async (event) => {
    event.preventDefault();

    setAdminError("");
    setAdminMessage("");

    const writeup = String(heroWriteup || "").trim();

    setSavingHero(true);

    try {
      let imageUrl = String(heroImageUrl || "").trim();

      if (heroImageFile) {
        setUploadingHeroImage(true);
        imageUrl = await uploadImageToStorage(heroImageFile, HERO_STORAGE_DIR);
      }

      if (!imageUrl && !writeup) {
        throw new Error("Provide image URL, image file, or writeup for hero section.");
      }

      await setDoc(
        doc(db, HERO_COLLECTION, HERO_DOC_ID),
        {
          image_url: imageUrl,
          writeup,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        },
        { merge: true }
      );
      if (imageUrl) {
        setHeroImageUrl(imageUrl);
      }
      setHeroImageFile(null);
      if (heroFileInputRef.current) {
        heroFileInputRef.current.value = "";
      }
      setAdminMessage("Hero section saved.");
    } catch (error) {
      console.error("Unable to save hero section.", error);
      setAdminError(error?.message || "Unable to save hero section.");
    } finally {
      setUploadingHeroImage(false);
      setSavingHero(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setAuthMessage("Logged out.");
      setConfirmationResult(null);
      setOtp("");
    } catch (error) {
      setAuthError(error?.message || "Unable to logout.");
    }
  };

  const authTitle = useMemo(
    () => (authMode === "register" ? "Register Admin Phone" : "Admin Login"),
    [authMode]
  );

  if (checkingAuthState) {
    return (
      <main className="admin-page">
        <div className="admin-shell">
          <p className="admin-muted">Checking admin session...</p>
        </div>
      </main>
    );
  }

  if (!isAuthedAdmin) {
    return (
      <main className="admin-page">
        <section className="admin-shell admin-auth">
          <h1>{authTitle}</h1>
          <p className="admin-muted">
            Route: <code>/vivek</code>. Use phone OTP to access admin controls.
          </p>
          <div className="admin-toggle-row">
            <button
              className={`admin-toggle ${authMode === "login" ? "active" : ""}`}
              type="button"
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>
            <button
              className={`admin-toggle ${authMode === "register" ? "active" : ""}`}
              type="button"
              onClick={() => setAuthMode("register")}
            >
              Register
            </button>
          </div>

          <label className="admin-label">
            Phone number
            <input
              type="tel"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              placeholder="+919876543210"
            />
          </label>

          {confirmationResult ? (
            <label className="admin-label">
              OTP
              <input
                type="text"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                placeholder="Enter 6 digit code"
              />
            </label>
          ) : null}

          <div className="admin-actions">
            <button
              className="btn"
              type="button"
              onClick={sendOtp}
              disabled={isSendingOtp}
            >
              {isSendingOtp ? "Sending OTP..." : "Send OTP"}
            </button>
            {confirmationResult ? (
              <button
                className="btn btn-ghost"
                type="button"
                onClick={verifyOtp}
                disabled={isVerifyingOtp}
              >
                {isVerifyingOtp ? "Verifying..." : "Verify OTP"}
              </button>
            ) : null}
          </div>

          {currentUser && !isRegisteredAdmin ? (
            <p className="admin-warning">
              Signed in as {currentUser.phoneNumber || currentUser.uid}, but this phone is not registered for admin access.
            </p>
          ) : null}

          {authError ? <p className="admin-error">{authError}</p> : null}
          {authMessage ? <p className="admin-success">{authMessage}</p> : null}
          <button className="admin-link" type="button" onClick={logout}>
            Logout
          </button>
          <div id="admin-recaptcha" />
        </section>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <section className="admin-shell">
        <div className="admin-header">
          <div>
            <h1>Vivek Admin</h1>
            <p className="admin-muted">
              Signed in as {currentUser.phoneNumber || currentUser.uid}
            </p>
          </div>
          <button className="btn btn-ghost" type="button" onClick={logout}>
            Logout
          </button>
        </div>

        {adminError ? <p className="admin-error">{adminError}</p> : null}
        {adminMessage ? <p className="admin-success">{adminMessage}</p> : null}

        <section className="admin-block">
          <h2>Add Transformation</h2>
          <form className="admin-form" onSubmit={saveTransformation}>
            <label className="admin-label">
              Image URL
              <input
                type="url"
                value={transformForm.image_url}
                onChange={(event) =>
                  setTransformForm((prev) => ({
                    ...prev,
                    image_url: event.target.value,
                  }))
                }
                placeholder="https://..."
              />
            </label>

            <label className="admin-label">
              Upload image
              <input
                ref={transformationFileInputRef}
                type="file"
                accept="image/*"
                onChange={(event) =>
                  setTransformImageFile(event.target.files?.[0] || null)
                }
              />
            </label>
            {transformImageFile ? (
              <p className="admin-muted">
                Selected file: {transformImageFile.name}
              </p>
            ) : null}

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={transformForm.visible_on_top}
                onChange={(event) =>
                  setTransformForm((prev) => ({
                    ...prev,
                    visible_on_top: event.target.checked,
                  }))
                }
              />
              Visible on top (marquee)
            </label>

            <label className="admin-label">
              Writeup
              <textarea
                rows="3"
                value={transformForm.writeup}
                onChange={(event) =>
                  setTransformForm((prev) => ({
                    ...prev,
                    writeup: event.target.value,
                  }))
                }
                placeholder="Optional transformation note"
              ></textarea>
            </label>

            <button
              className="btn"
              type="submit"
              disabled={savingTransformation || uploadingTransformationImage}
            >
              {uploadingTransformationImage
                ? "Uploading image..."
                : savingTransformation
                ? "Saving..."
                : "Save Transformation"}
            </button>
          </form>
        </section>

        <section className="admin-block">
          <h2>Manage Transformations</h2>
          {loadingTransformations ? (
            <p className="admin-muted">Loading transformations...</p>
          ) : null}

          <div className="admin-grid">
            {transformations.map((item) => (
              <article key={item.id} className="admin-card">
                <img
                  src={item.image_url}
                  alt={item.writeup || "Transformation image"}
                  loading="lazy"
                />
                <div className="admin-card-body">
                  <p className="admin-pill">
                    {item.visible_on_top ? "Visible on top" : "Not visible on top"}
                  </p>
                  <p className="admin-writeup">
                    {item.writeup || "No writeup for this item."}
                  </p>
                  <button
                    className="btn btn-small"
                    type="button"
                    onClick={() => toggleVisibleOnTop(item)}
                  >
                    {item.visible_on_top
                      ? "Remove from top"
                      : "Show on top"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="admin-block">
          <h2>Hero Section</h2>
          {loadingHero ? <p className="admin-muted">Loading hero section...</p> : null}
          <form className="admin-form" onSubmit={saveHeroSection}>
            <label className="admin-label">
              Hero image URL
              <input
                type="url"
                value={heroImageUrl}
                onChange={(event) => setHeroImageUrl(event.target.value)}
                placeholder="https://..."
              />
            </label>
            <label className="admin-label">
              Upload hero image
              <input
                ref={heroFileInputRef}
                type="file"
                accept="image/*"
                onChange={(event) => setHeroImageFile(event.target.files?.[0] || null)}
              />
            </label>
            {heroImageFile ? (
              <p className="admin-muted">Selected file: {heroImageFile.name}</p>
            ) : null}
            <label className="admin-label">
              Hero writeup
              <textarea
                rows="5"
                value={heroWriteup}
                onChange={(event) => setHeroWriteup(event.target.value)}
              ></textarea>
            </label>
            <button
              className="btn"
              type="submit"
              disabled={savingHero || uploadingHeroImage}
            >
              {uploadingHeroImage
                ? "Uploading image..."
                : savingHero
                ? "Saving..."
                : "Save Hero Section"}
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}
