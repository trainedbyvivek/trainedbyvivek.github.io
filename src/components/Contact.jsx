import { useState } from "react";

const FALLBACK_SCRIPT_URL =
  "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec";
const REQUEST_TIMEOUT_MS = 15000;
const WHATSAPP_NUMBER =
  import.meta.env.VITE_WHATSAPP_NUMBER || "YOUR_WHATSAPP_NUMBER";

const serializeForm = (targetForm) => {
  const data = new FormData(targetForm);
  const params = new URLSearchParams();

  for (const [key, value] of data.entries()) {
    if (typeof value === "string") {
      params.append(key, value);
    }
  }

  return params.toString();
};

const cleanField = (value) =>
  String(value || "")
    .replace(/[\r\n]+/g, " ")
    .trim();

const getFieldValue = (formData, key) => {
  const value = formData.get(key);
  return typeof value === "string" ? cleanField(value) : "";
};

const buildWhatsAppMessage = (formData) => {
  const name = getFieldValue(formData, "name");
  const email = getFieldValue(formData, "email");
  const phone = getFieldValue(formData, "phone");
  const goals = getFieldValue(formData, "message");

  const lines = [
    "New coaching lead",
    `Name: ${name || "-"}`,
    `Email: ${email || "-"}`,
    `Phone: ${phone || "-"}`,
  ];

  if (goals) {
    lines.push(`Goals: ${goals}`);
  }

  return lines.join("\n");
};

const openWhatsAppChat = (formData) => {
  if (typeof window === "undefined") {
    return;
  }

  if (WHATSAPP_NUMBER.includes("YOUR_WHATSAPP_NUMBER")) {
    return;
  }

  const number = WHATSAPP_NUMBER.replace(/[^\d]/g, "");
  if (!number) {
    return;
  }

  const message = buildWhatsAppMessage(formData);
  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
};

export default function Contact() {
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL || FALLBACK_SCRIPT_URL;

  const handleSubmit = async (event) => {
    event.preventDefault();

    const formEl = event.currentTarget;
    if (!formEl) {
      setStatus("error");
      setMessage("Form not available. Please reload and try again.");
      return;
    }

    const formData = new FormData(formEl);

    if (scriptUrl.includes("YOUR_SCRIPT_ID")) {
      setStatus("error");
      setMessage("Add your Apps Script URL in VITE_APPS_SCRIPT_URL.");
      return;
    }

    setStatus("loading");
    setMessage("Sending your request...");

    openWhatsAppChat(formData);

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      const response = await fetch(scriptUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: serializeForm(formEl),
        signal: controller.signal,
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch (parseError) {
        payload = null;
      }

      if (!response.ok) {
        throw new Error(
          payload && payload.message ? payload.message : "Request failed."
        );
      }

      if (payload && payload.status === "error") {
        throw new Error(payload.message || "Unable to send right now.");
      }

      formEl.reset();
      setStatus("success");
      setMessage("Thanks! Vivek will reach out within 24 hours.");
    } catch (error) {
      setStatus("error");
      const errorMessage =
        error && error.name === "AbortError"
          ? "Request timed out. Please try again."
          : error && error.message
          ? error.message
          : "Unable to send right now. Please try again later.";
      setMessage(errorMessage);
    } finally {
      clearTimeout(timeoutId);
    }
  };

  return (
    <section className="contact" id="contact">
      <div className="container contact-grid">
        <div className="contact-copy">
          <p className="eyebrow">Ready to start?</p>
          <h2>
            Let’s build your <span>best self</span>
          </h2>
          <p className="section-subhead">
            Fill out the form and Vivek will personally reach out to discuss
            your goals.
          </p>
          <ul className="contact-list">
            <li>Fat loss or muscle gain</li>
            <li>Home or gym-based training</li>
            <li>Flexible plans for busy schedules</li>
          </ul>
        </div>
        <form
          className="contact-form"
          onSubmit={handleSubmit}
          aria-busy={status === "loading"}
        >
          <label>
            Full name
            <input type="text" name="name" placeholder="John Doe" required />
          </label>
          <label>
            Email address
            <input
              type="email"
              name="email"
              placeholder="john@example.com"
              required
            />
          </label>
          <label>
            Phone number
            <input
              type="tel"
              name="phone"
              placeholder="+91 98765 43210"
              required
            />
          </label>
          <label>
            Tell us about your goals (optional)
            <textarea
              name="message"
              rows="4"
              placeholder="I want to lose 10 kg and build muscle..."
            ></textarea>
          </label>
          <button className="btn" type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Sending..." : "Send message"}
          </button>
          {message ? <p className={`form-note ${status}`}>{message}</p> : null}
        </form>
      </div>
    </section>
  );
}
