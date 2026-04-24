import { useEffect, useState } from "react";
import { onAuthStateChanged, getIdTokenResult } from "firebase/auth";
import { auth } from "./lib/firebase.js";
import { useAdminAuth } from "./hooks/useAdminAuth.js";
import { useAdminTransformations } from "./hooks/useAdminTransformations.js";
import { useAdminHero } from "./hooks/useAdminHero.js";

function AdminLoginPanel({ authHook }) {
  const {
    phoneNumber, setPhoneNumber,
    otp, setOtp,
    confirmationResult,
    message, error,
    isSendingOtp, isVerifyingOtp,
    sendOtp, verifyOtp, logout,
  } = authHook;

  return (
    <main className="admin-page">
      <section className="admin-shell admin-auth">
        <h1>Admin Login</h1>
        <p className="admin-muted">
          Enter your registered phone number to receive a one-time verification code.
        </p>
        <label className="admin-label">
          Phone number
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+919876543210"
          />
        </label>
        {confirmationResult && (
          <label className="admin-label">
            OTP
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6 digit code"
            />
          </label>
        )}
        <div className="admin-actions">
          <button className="btn" type="button" onClick={sendOtp} disabled={isSendingOtp}>
            {isSendingOtp ? "Sending OTP..." : "Send OTP"}
          </button>
          {confirmationResult && (
            <button className="btn btn-ghost" type="button" onClick={() => verifyOtp()} disabled={isVerifyingOtp}>
              {isVerifyingOtp ? "Verifying..." : "Verify OTP"}
            </button>
          )}
        </div>
        {error && <p className="admin-error">{error}</p>}
        {message && <p className="admin-success">{message}</p>}
        <button className="admin-link" type="button" onClick={logout}>Logout</button>
        <div id="admin-recaptcha" />
      </section>
    </main>
  );
}

function TransformationsSection({ currentUser }) {
  const t = useAdminTransformations(currentUser);

  useEffect(() => { t.load(); }, []);

  return (
    <section className="admin-block">
      <h2>Add Transformation</h2>
      <form className="admin-form" onSubmit={t.save}>
        <label className="admin-label">
          Image URL
          <input
            type="url"
            value={t.form.image_url}
            onChange={(e) => t.setForm((p) => ({ ...p, image_url: e.target.value }))}
            placeholder="https://..."
          />
        </label>
        <label className="admin-label">
          Upload image
          <input
            ref={t.fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => t.setImageFile(e.target.files?.[0] || null)}
          />
        </label>
        {t.imageFile && <p className="admin-muted">Selected: {t.imageFile.name}</p>}
        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={t.form.visible_on_top}
            onChange={(e) => t.setForm((p) => ({ ...p, visible_on_top: e.target.checked }))}
          />
          Visible on top (marquee)
        </label>
        <label className="admin-label">
          Writeup
          <textarea
            rows="3"
            value={t.form.writeup}
            onChange={(e) => t.setForm((p) => ({ ...p, writeup: e.target.value }))}
            placeholder="Optional transformation note"
          />
        </label>
        <label className="admin-label">
          Instagram profile URL
          <input
            type="url"
            value={t.form.instagram_profile}
            onChange={(e) => t.setForm((p) => ({ ...p, instagram_profile: e.target.value }))}
            placeholder="https://instagram.com/username"
          />
        </label>
        <label className="admin-label">
          Instagram post URL
          <input
            type="url"
            value={t.form.instagram_post}
            onChange={(e) => t.setForm((p) => ({ ...p, instagram_post: e.target.value }))}
            placeholder="https://instagram.com/p/..."
          />
        </label>
        {t.error && <p className="admin-error">{t.error}</p>}
        {t.message && <p className="admin-success">{t.message}</p>}
        <button className="btn" type="submit" disabled={t.isSaving || t.isUploading}>
          {t.isUploading ? "Uploading image..." : t.isSaving ? "Saving..." : "Save Transformation"}
        </button>
      </form>

      <h2 style={{ marginTop: "24px" }}>Manage Transformations</h2>
      {t.isLoading && <p className="admin-muted">Loading transformations...</p>}
      <div className="admin-grid">
        {t.items.map((item) => (
          <article key={item.id} className="admin-card">
            <img src={item.image_url} alt={item.writeup || "Transformation image"} loading="lazy" />
            <div className="admin-card-body">
              <p className="admin-pill">{item.visible_on_top ? "Visible on top" : "Not visible on top"}</p>
              <p className="admin-writeup">{item.writeup || "No writeup for this item."}</p>
              {item.instagram_profile && (
                <a className="admin-link" href={item.instagram_profile} target="_blank" rel="noopener noreferrer">Instagram Profile</a>
              )}
              {item.instagram_post && (
                <a className="admin-link" href={item.instagram_post} target="_blank" rel="noopener noreferrer">Instagram Post</a>
              )}
              <button className="btn btn-small" type="button" onClick={() => t.toggleVisibility(item)}>
                {item.visible_on_top ? "Remove from top" : "Show on top"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function HeroSection({ currentUser }) {
  const h = useAdminHero(currentUser);

  useEffect(() => { h.load(); h.loadAll(); }, []);

  return (
    <section className="admin-block">
      <h2>Hero Section</h2>
      {h.isLoading && <p className="admin-muted">Loading hero section...</p>}
      <form className="admin-form" onSubmit={h.save}>
        <label className="admin-label">
          Hero image URL
          <input
            type="url"
            value={h.imageUrl}
            onChange={(e) => h.setImageUrl(e.target.value)}
            placeholder="https://..."
          />
        </label>
        <label className="admin-label">
          Upload hero image
          <input
            ref={h.fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => h.setImageFile(e.target.files?.[0] || null)}
          />
        </label>
        {h.imageFile && <p className="admin-muted">Selected: {h.imageFile.name}</p>}
        <label className="admin-label">
          Hero writeup
          <textarea rows="5" value={h.writeup} onChange={(e) => h.setWriteup(e.target.value)} />
        </label>
        {h.error && <p className="admin-error">{h.error}</p>}
        {h.message && <p className="admin-success">{h.message}</p>}
        <button className="btn" type="submit" disabled={h.isSaving || h.isUploading}>
          {h.isUploading ? "Uploading image..." : h.isSaving ? "Saving..." : "Save Hero Section"}
        </button>
      </form>

      <h2 style={{ marginTop: "24px" }}>Saved Hero Images</h2>
      {h.isLoadingAll && <p className="admin-muted">Loading images...</p>}
      {!h.isLoadingAll && h.allImages.length === 0 && (
        <p className="admin-muted">No saved hero images yet. Upload one above.</p>
      )}
      <div className="admin-grid">
        {h.allImages.map((item) => (
          <article key={item.id} className="admin-card">
            <img src={item.imageUrl} alt="Hero image" loading="lazy" />
            <div className="admin-card-body">
              {item.imageUrl === h.imageUrl && <p className="admin-pill">Active</p>}
              <p className="admin-writeup">{item.writeup || "No writeup."}</p>
              <button
                className="btn btn-small"
                type="button"
                onClick={() => h.setCurrent(item)}
                disabled={h.isSaving || item.imageUrl === h.imageUrl}
              >
                {item.imageUrl === h.imageUrl ? "Current Hero" : "Set as Hero"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const authHook = useAdminAuth();

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;
      if (!user) {
        setCurrentUser(null);
        setIsAdmin(false);
        setCheckingAuth(false);
        return;
      }
      setCurrentUser(user);
      try {
        const token = await getIdTokenResult(user, true);
        if (isMounted) setIsAdmin(token.claims.admin === true);
      } catch (err) {
        console.error("Unable to validate admin token.", err);
        if (isMounted) setIsAdmin(false);
      } finally {
        if (isMounted) setCheckingAuth(false);
      }
    });
    return () => {
      isMounted = false;
      unsubscribe();
      authHook.clearRecaptcha();
    };
  }, []);

  if (checkingAuth) {
    return (
      <main className="admin-page">
        <div className="admin-shell">
          <p className="admin-muted">Checking admin session...</p>
        </div>
      </main>
    );
  }

  if (!currentUser || !isAdmin) {
    return <AdminLoginPanel authHook={authHook} />;
  }

  return (
    <main className="admin-page">
      <section className="admin-shell">
        <div className="admin-header">
          <div>
            <h1>Vivek Admin</h1>
            <p className="admin-muted">Signed in as {currentUser.phoneNumber || currentUser.uid}</p>
          </div>
          <button className="btn btn-ghost" type="button" onClick={authHook.logout}>Logout</button>
        </div>
        <TransformationsSection currentUser={currentUser} />
        <HeroSection currentUser={currentUser} />
      </section>
    </main>
  );
}
