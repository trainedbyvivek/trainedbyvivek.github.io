const track = document.querySelector(".transform-track");
const form = document.getElementById("contactForm");
const note = document.getElementById("formNote");
const submitButton = form
  ? form.querySelector('button[type="submit"], input[type="submit"]')
  : null;
const submitLabel = submitButton ? submitButton.textContent : "";
const REQUEST_TIMEOUT_MS = 15000;
const WHATSAPP_NUMBER = form ? form.dataset.whatsappNumber || "" : "";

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
  if (!WHATSAPP_NUMBER) {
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

if (track) {
  track.innerHTML += track.innerHTML;
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const action = form.getAttribute("action");
    if (!action) {
      if (note) {
        note.textContent = "Missing form action URL.";
      }
      return;
    }

    if (note) {
      note.textContent = "Sending your request...";
    }
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Sending...";
    }
    form.setAttribute("aria-busy", "true");

    const formData = new FormData(form);
    openWhatsAppChat(formData);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(action, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: serializeForm(form),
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

      if (note) {
        note.textContent = "Thanks! We will contact you within 24 hours.";
      }
      form.reset();
    } catch (error) {
      const errorMessage =
        error && error.name === "AbortError"
          ? "Request timed out. Please try again."
          : error && error.message
          ? error.message
          : "Unable to send right now. Please try again later.";

      if (note) {
        note.textContent = errorMessage;
      }
    } finally {
      clearTimeout(timeoutId);
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = submitLabel;
      }
      form.removeAttribute("aria-busy");
    }
  });
}
