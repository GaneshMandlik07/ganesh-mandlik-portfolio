/* Contact form: validation, spam protection, Web3Forms sending. */
(function () {
  "use strict";

  var cfg = window.CONTACT_CONFIG || {};
  var ENDPOINT = "https://api.web3forms.com/submit";
  var form = document.getElementById("contact-form");
  if (!form) return;

  var honeypot = document.getElementById("website");
  var submitBtn = document.getElementById("contact-submit");
  var statusBox = document.getElementById("form-status");
  var label = submitBtn.querySelector(".btn-label");
  var LABEL_DEFAULT = label.textContent;

  var MIN_FILL_MS = 3000;          // humans take longer than 3s to fill a form
  var COOLDOWN_MS = 60000;         // one message per minute per browser
  var COOLDOWN_KEY = "contactLastSent";
  var loadedAt = Date.now();
  var isSubmitting = false;
  var lastSentFingerprint = "";

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^[0-9+()\-.\s]{7,20}$/;

  function isConfigured() {
    var k = cfg.WEB3FORMS_ACCESS_KEY;
    return typeof k === "string" && k.trim() !== "" && k !== "WEB3FORMS_ACCESS_KEY";
  }

  function setFieldError(id, msg) {
    var input = document.getElementById(id);
    var err = document.getElementById(id + "-error");
    if (err) err.textContent = msg || "";
    if (input) {
      input.classList.toggle("invalid", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }

  function showStatus(type, msg) {
    statusBox.className = "form-status show " + type;
    statusBox.textContent = msg;
  }
  function clearStatus() {
    statusBox.className = "form-status";
    statusBox.textContent = "";
  }

  function setLoading(on) {
    isSubmitting = on;
    submitBtn.disabled = on;
    submitBtn.classList.toggle("loading", on);
    submitBtn.setAttribute("aria-busy", on ? "true" : "false");
    label.textContent = on ? "Sending..." : LABEL_DEFAULT;
  }

  function values() {
    return {
      name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      subject: document.getElementById("subject").value.trim(),
      message: document.getElementById("message").value.trim()
    };
  }

  function validate(v) {
    var ok = true;
    function check(id, bad, msg) { setFieldError(id, bad ? msg : ""); if (bad) ok = false; }

    check("name", !v.name, "Please enter your name.");
    if (v.name) check("name", v.name.length < 2, "Name is too short.");
    check("email", !v.email, "Please enter your email address.");
    if (v.email) check("email", !EMAIL_RE.test(v.email), "Please enter a valid email address.");
    check("phone", v.phone && !PHONE_RE.test(v.phone), "Please enter a valid phone number.");
    check("subject", !v.subject, "Please enter a subject.");
    check("message", !v.message, "Please write a message.");
    if (v.message) check("message", v.message.length < 10, "Message must be at least 10 characters.");
    return ok;
  }

  // Clear a field's error as soon as the user edits it
  ["name", "email", "phone", "subject", "message"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () { setFieldError(id, ""); });
  });

  function cooldownRemaining() {
    try {
      var last = parseInt(localStorage.getItem(COOLDOWN_KEY) || "0", 10);
      return Math.max(0, COOLDOWN_MS - (Date.now() - last));
    } catch (e) { return 0; }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (isSubmitting) return;                       // duplicate-submission guard
    clearStatus();

    // Spam protection: honeypot + minimum fill time
    if (honeypot.value !== "" || Date.now() - loadedAt < MIN_FILL_MS) {
      if (honeypot.value === "") {
        showStatus("error", "That was very fast. Please take a moment and try again.");
      } else {
        // Bot: pretend success, send nothing
        showStatus("success", "Thank you! Your message has been sent.");
      }
      return;
    }

    var v = values();
    if (!validate(v)) {
      var firstBad = form.querySelector(".invalid");
      if (firstBad) firstBad.focus();
      return;
    }

    var wait = cooldownRemaining();
    if (wait > 0) {
      showStatus("error", "Please wait " + Math.ceil(wait / 1000) + " seconds before sending another message.");
      return;
    }

    var fingerprint = [v.email, v.subject, v.message].join("|").toLowerCase();
    if (fingerprint === lastSentFingerprint) {
      showStatus("error", "This message was already sent. Thank you!");
      return;
    }

    if (!isConfigured()) {
      console.error("Web3Forms key missing. Edit assets/js/contact-config.js.");
      showStatus("error", "The contact form is not set up yet. Please email me directly.");
      return;
    }

    setLoading(true);

    var payload = {
      access_key: cfg.WEB3FORMS_ACCESS_KEY,
      subject: "Portfolio Contact: " + v.subject,
      from_name: v.name,
      name: v.name,
      email: v.email,
      phone: v.phone || "Not provided",
      message: v.message,
      submitted_at: new Date().toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })
    };

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (r) {
        if (!r.ok || !r.data.success) throw new Error(r.data && r.data.message ? r.data.message : "Send failed");
        lastSentFingerprint = fingerprint;
        try { localStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (err) {}
        form.reset();
        showStatus("success", "Thank you, " + v.name + "! Your message has been sent. I'll get back to you soon.");
      })
      .catch(function (err) {
        console.error("Contact form error:", err);
        showStatus("error", "Sorry, your message could not be sent. Please try again later or email me directly.");
      })
      .then(function () { setLoading(false); });
  });
})();
