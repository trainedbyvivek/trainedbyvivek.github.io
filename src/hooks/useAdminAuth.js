import { useRef, useState } from "react";
import {
  RecaptchaVerifier,
  getIdTokenResult,
  signInWithPhoneNumber,
  signOut,
} from "firebase/auth";
import { auth } from "../lib/firebase.js";
import { isValidPhoneNumber, normalizePhoneNumber } from "../lib/utils.js";
import { config } from "../lib/config.js";

export function useAdminAuth() {
  const recaptchaVerifierRef = useRef(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const clearRecaptcha = () => {
    if (recaptchaVerifierRef.current) {
      recaptchaVerifierRef.current.clear();
      recaptchaVerifierRef.current = null;
    }
  };

  const ensureRecaptcha = async () => {
    if (recaptchaVerifierRef.current) return recaptchaVerifierRef.current;
    const verifier = new RecaptchaVerifier(auth, "admin-recaptcha", { size: "invisible" });
    await verifier.render();
    recaptchaVerifierRef.current = verifier;
    return verifier;
  };

  const sendOtp = async () => {
    setMessage("");
    setError("");
    const normalized = normalizePhoneNumber(phoneNumber);
    if (!isValidPhoneNumber(normalized)) {
      setError("Enter a valid phone number in international format (e.g. +919876543210).");
      return;
    }
    setIsSendingOtp(true);
    try {
      const verifier = await ensureRecaptcha();
      const result = await signInWithPhoneNumber(auth, normalized, verifier);
      setConfirmationResult(result);
      setPhoneNumber(normalized);
      setMessage("OTP sent. Enter the code to continue.");

      if (config.emulators.enabled) {
        const projectId = config.firebase.projectId;
        const res = await fetch(
          `http://${config.emulators.auth.host}:${config.emulators.auth.port}/emulator/v1/projects/${projectId}/verificationCodes`
        );
        if (res.ok) {
          const data = await res.json();
          const match = (data.verificationCodes || [])
            .filter((c) => c.phoneNumber === normalized)
            .at(-1);
          if (match?.code) setOtp(match.code);
        }
      }
    } catch (err) {
      console.error("Phone sign-in failed.", err);
      setError(err?.message || "Unable to send OTP right now.");
      clearRecaptcha();
    } finally {
      setIsSendingOtp(false);
    }
  };

  const verifyOtp = async (onSuccess) => {
    setMessage("");
    setError("");
    if (!confirmationResult) { setError("Send OTP first."); return; }
    const entered = String(otp || "").trim();
    if (!entered) { setError("Enter OTP."); return; }
    setIsVerifyingOtp(true);
    try {
      const credential = await confirmationResult.confirm(entered);
      const tokenResult = await getIdTokenResult(credential.user, true);
      if (tokenResult.claims.admin !== true) {
        await signOut(auth);
        setError("Access denied. This phone number is not authorized.");
        return;
      }
      setMessage("Login successful.");
      setOtp("");
      setConfirmationResult(null);
      onSuccess?.();
    } catch (err) {
      console.error("OTP verification failed.", err);
      setError(err?.message || "Unable to verify OTP.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setMessage("Logged out.");
      setConfirmationResult(null);
      setOtp("");
    } catch (err) {
      setError(err?.message || "Unable to logout.");
    }
  };

  return {
    phoneNumber, setPhoneNumber,
    otp, setOtp,
    confirmationResult,
    message, error,
    isSendingOtp, isVerifyingOtp,
    sendOtp, verifyOtp, logout,
    clearRecaptcha,
  };
}
