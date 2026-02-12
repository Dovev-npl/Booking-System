// ===============================
// Form validation + submit handling
// ===============================

// Helpers
function $(id) {
  return document.getElementById(id);
}
function trimOrEmpty(v) {
  return (v ?? "").toString().trim();
}
function logSection(title, data) {
  console.group(title);
  console.log(data);
  console.groupEnd();
}
function getResourceFields() {
  return {
    name: $("resourceName"),
    desc: $("resourceDescription"),
    avail: $("resourceAvailable"),
    price: $("resourcePrice"),
    unit: $("resourcePriceUnit"),
  };
}

// Validation rules
function isResourceNameValid(value) {
  const trimmed = trimOrEmpty(value);
  const allowedPattern = /^[a-zA-Z0-9äöåÄÖÅ ]+$/;
  return trimmed.length >= 5 && trimmed.length <= 30 && allowedPattern.test(trimmed);
}
function isNonEmpty(value) {
  return trimOrEmpty(value).length > 0;
}
function isPriceValid(value) {
  const s = trimOrEmpty(value);
  if (s === "") return false;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0;
}

// UI: green/red
function setInputVisualState(input, state) {
  if (!input) return;

  input.classList.remove(
    "border-green-500",
    "bg-green-100",
    "focus:ring-green-500/30",
    "border-red-500",
    "bg-red-100",
    "focus:ring-red-500/30"
  );

  input.classList.add("focus:ring-2");

  if (state === "valid") {
    input.classList.add("border-green-500", "bg-green-100", "focus:ring-green-500/30");
  } else if (state === "invalid") {
    input.classList.add("border-red-500", "bg-red-100", "focus:ring-red-500/30");
  }
}

function validateFormAndUpdateUI() {
  const { name, desc, avail, price, unit } = getResourceFields();

  const nameVal = name?.value ?? "";
  const descVal = desc?.value ?? "";
  const availVal = avail?.value ?? "";
  const priceVal = price?.value ?? "";
  const unitVal = unit?.value ?? "";

  const nameOk = isResourceNameValid(nameVal);
  const descOk = isNonEmpty(descVal);
  const availOk = isNonEmpty(availVal); // select always has true/false, so ok
  const priceOk = isPriceValid(priceVal);
  const unitOk = isNonEmpty(unitVal);   // select always has hour/day/week/month, so ok

  setInputVisualState(name, trimOrEmpty(nameVal) === "" ? "neutral" : (nameOk ? "valid" : "invalid"));
  setInputVisualState(desc, trimOrEmpty(descVal) === "" ? "neutral" : (descOk ? "valid" : "invalid"));
  setInputVisualState(avail, trimOrEmpty(availVal) === "" ? "neutral" : (availOk ? "valid" : "invalid"));
  setInputVisualState(price, trimOrEmpty(priceVal) === "" ? "neutral" : (priceOk ? "valid" : "invalid"));
  setInputVisualState(unit, trimOrEmpty(unitVal) === "" ? "neutral" : (unitOk ? "valid" : "invalid"));

  const allValid = nameOk && descOk && availOk && priceOk && unitOk;

  // Enable Create only when ALL valid
  if (window.setButtonEnabled && window.createButton) {
    window.setButtonEnabled(window.createButton, allValid);
  }

  return allValid;
}

// Wire up
document.addEventListener("DOMContentLoaded", () => {
  const form = $("resourceForm");
  if (!form) {
    console.warn('resourceForm not found. Add id="resourceForm" to the form.');
    return;
  }

  // Live validation
  const { name, desc, avail, price, unit } = getResourceFields();
  [name, desc, avail, price, unit].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", validateFormAndUpdateUI);
    el.addEventListener("change", validateFormAndUpdateUI);
  });

  validateFormAndUpdateUI();
  form.addEventListener("submit", onSubmit);
});

async function onSubmit(event) {
  event.preventDefault();

  // Never submit unless valid
  if (!validateFormAndUpdateUI()) return;

  const submitter = event.submitter;
  const actionValue = submitter && submitter.value ? submitter.value : "create";

  // Clean payload
  const payload = {
    action: actionValue,
    resourceName: trimOrEmpty($("resourceName")?.value),
    resourceDescription: trimOrEmpty($("resourceDescription")?.value),
    resourceAvailable: trimOrEmpty($("resourceAvailable")?.value),
    resourcePrice: Number(trimOrEmpty($("resourcePrice")?.value)),
    resourcePriceUnit: trimOrEmpty($("resourcePriceUnit")?.value),
  };

  logSection("Sending payload to httpbin.org/post", payload);

  // Lock Create while sending
  if (window.setButtonEnabled && window.createButton) {
    window.setButtonEnabled(window.createButton, false);
  }

  try {
    const response = await fetch("https://httpbin.org/post", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(`HTTP ${response.status} ${response.statusText}\n${text}`);
    }

    await response.json();

    // Reset after successful create
    if (actionValue === "create") {
      $("resourceForm")?.reset();
    }
  } catch (err) {
    console.error("POST error:", err);
    alert(`Request failed: ${err.message}`);
  } finally {
    validateFormAndUpdateUI();
  }
}
