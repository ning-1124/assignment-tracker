const STORAGE_KEY = "assignmentTrackerItems"; // unchanged so old data keeps working
const UI_STATE_KEY = "assignmentTrackerUiState"; // last tab + calendar position

// Google Apps Script web app (apps-script/Code.gs) that asks the ILMU API to
// find deadlines in a pasted message. Deploy it, then paste its /exec URL here.
const AI_URL = "https://script.google.com/macros/s/AKfycbxPL0NPdYWzmpLRPm6Ytn2onSxQhqsJZsf_TESBqqN0mdlDU1zwMD81mHFLeB9pS8Vylg/exec";

// ---------- DOM ----------
const todayDateEl = document.getElementById("today-date");
const headerSummaryEl = document.getElementById("header-summary");
const tabButtons = document.querySelectorAll(".tab");
const viewList = document.getElementById("view-list");
const viewCalendar = document.getElementById("view-calendar");
const groupedList = document.getElementById("grouped-list");
const emptyMsg = document.getElementById("empty-msg");

const fab = document.getElementById("fab");
const modalOverlay = document.getElementById("modal-overlay");
const modalClose = document.getElementById("modal-close");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const form = document.getElementById("item-form");

const fields = {
  type: document.getElementById("type"),
  subject: document.getElementById("subject"),
  title: document.getElementById("title"),
  date: document.getElementById("date"),
  time: document.getElementById("time"),
  notes: document.getElementById("notes"),
};
const subjectSuggestions = document.getElementById("subject-suggestions");

// AI paste popup elements
const fabMenu = document.getElementById("fab-menu");
const fabTypeOption = document.getElementById("fab-type-option");
const fabAiOption = document.getElementById("fab-ai-option");
const aiModalOverlay = document.getElementById("ai-modal-overlay");
const aiModalClose = document.getElementById("ai-modal-close");
const aiStepPaste = document.getElementById("ai-step-paste");
const aiStepLoading = document.getElementById("ai-step-loading");
const aiStepReview = document.getElementById("ai-step-review");
const aiTextArea = document.getElementById("ai-text");
const aiFindBtn = document.getElementById("ai-find-btn");
const aiCancelBtn = document.getElementById("ai-cancel-btn");
const aiReviewMsg = document.getElementById("ai-review-msg");
const aiPreviewList = document.getElementById("ai-preview-list");
const aiBackBtn = document.getElementById("ai-back-btn");
const aiAddBtn = document.getElementById("ai-add-btn");
const aiPdfBtn = document.getElementById("ai-pdf-btn");
const aiPdfInput = document.getElementById("ai-pdf-input");
const aiPdfName = document.getElementById("ai-pdf-name");
const aiLoadingText = document.getElementById("ai-loading-text");
const aiPdfNote = document.getElementById("ai-pdf-note");
const aiSubjectHint = document.getElementById("ai-subject-hint");
const aiFilePreview = document.getElementById("ai-file-preview");
const aiFilePreviewImg = document.getElementById("ai-file-preview-img");
const aiFilePreviewText = document.getElementById("ai-file-preview-text");
const aiFileRemove = document.getElementById("ai-file-remove");

const calGrid = document.getElementById("cal-grid");
const calMonthLabel = document.getElementById("cal-month-label");
const calLegend = document.getElementById("cal-legend");
const calDayPanel = document.getElementById("cal-day-panel");
const calDayTitle = document.getElementById("cal-day-title");
const calBackBtn = document.getElementById("cal-back-btn");
const calDayList = document.getElementById("cal-day-list");
const calDayEmpty = document.getElementById("cal-day-empty");
const calComingUp = document.getElementById("cal-coming-up");
const calComingUpList = document.getElementById("cal-coming-up-list");
const calComingUpEmpty = document.getElementById("cal-coming-up-empty");

// ---------- Subject colors ----------
// Strong flat colors from the theme (see --subject-colors in style.css);
// each subject gets one automatically by hashing its name.
const SUBJECT_PALETTE = (getComputedStyle(document.documentElement)
  .getPropertyValue("--subject-colors") || "#3A86FF, #06D6A0, #FF006E, #8338EC, #FB5607")
  .split(",")
  .map((c) => c.trim())
  .filter(Boolean);

// Calendar tint opacity (hex alpha suffix), from the theme block
const TINT_ALPHA = (
  getComputedStyle(document.documentElement).getPropertyValue("--tint-alpha") || "30"
).trim();

function normalizeSubject(name) {
  const n = (name || "").trim().toUpperCase();
  return n || "OTHER";
}

function subjectColor(name) {
  const key = normalizeSubject(name);
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_PALETTE[hash % SUBJECT_PALETTE.length] || "#3A86FF";
}

// Black or white text, whichever reads better on the given background color
function readableTextOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#FFFFFF";
  const n = parseInt(m[1], 16);
  const yiq = (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return yiq >= 140 ? "#111111" : "#FFFFFF";
}

function subjectLabel(name) {
  const n = normalizeSubject(name);
  return n === "OTHER" ? "Other" : n;
}

// ---------- UI state (last open tab + calendar position) ----------
function loadUiState() {
  try {
    return JSON.parse(localStorage.getItem(UI_STATE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveUiState() {
  localStorage.setItem(
    UI_STATE_KEY,
    JSON.stringify({ tab: activeTab, calYear, calMonth, selectedDay })
  );
}

// ---------- State ----------
let items = loadItems();
let editingId = null;
let uiState = loadUiState();
let activeTab = uiState.tab === "calendar" ? "calendar" : "list";
let calYear = uiState.calYear; // displayed month (0-based month)
let calMonth = uiState.calMonth;
let selectedDay = uiState.selectedDay || null; // {year, month, day} or null
let doneCollapsed = true;
let highlightedId = null; // tapped card -> tint calendar days up to its due date

function loadItems() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    // One-time migration: uppercase subject codes
    let migrated = false;
    list.forEach((i) => {
      const up = (i.subject || "").trim().toUpperCase();
      if (i.subject !== up) {
        i.subject = up;
        migrated = true;
      }
    });
    if (migrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return list;
  } catch {
    return [];
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Dates ----------
function getDue(item) {
  // No time given -> treat as end of that day so it isn't overdue too early
  return item.time
    ? new Date(`${item.date}T${item.time}`)
    : new Date(`${item.date}T23:59:59`);
}

function dayKey(dateStr) {
  // "YYYY-MM-DD" for calendar grouping (local, no timezone surprises)
  return dateStr;
}

function formatDue(item) {
  const d = new Date(`${item.date}T${item.time || "00:00"}`);
  const dateStr = d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return item.time ? `${dateStr} · ${item.time}` : dateStr;
}

function countdown(item) {
  if (item.done) return "Done";
  const ms = getDue(item) - Date.now();
  if (ms < 0) {
    const days = Math.floor(-ms / (24 * 60 * 60 * 1000));
    return days >= 1 ? `${days} day${days === 1 ? "" : "s"} overdue` : "Overdue";
  }
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "Due now";
  if (mins < 60) return `${mins} min left`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h left`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} left`;
}

// Urgency = deadline distance. Drives the card stripe + badge + day squares.
// "danger": overdue or under 24h; "warn": 1-3 days; "later": 4+ days.
function urgency(item) {
  if (item.done) return "done";
  const ms = getDue(item) - Date.now();
  if (ms < 24 * 60 * 60 * 1000) return "danger";
  if (ms <= 3 * 24 * 60 * 60 * 1000) return "warn";
  return "later";
}

function daysLeft(item) {
  return Math.ceil((getDue(item) - Date.now()) / (24 * 60 * 60 * 1000));
}

function createIcon(name, title, ariaLabel, onClick) {
  const button = document.createElement("button");
  button.className = "icon-btn";
  button.title = title;
  button.setAttribute("aria-label", ariaLabel);
  button.addEventListener("click", onClick);

  // Simple black line icons (16x16, stroke = currentColor)
  const paths = {
    pencil:
      '<path d="M11.3 2.2c.5-.5 1.2-.5 1.7 0l.8.8c.5.5.5 1.2 0 1.7L5.1 13.4l-2.5.5.5-2.5 8.2-9.2z" fill="none" stroke-width="1.5"/>',
    trash:
      '<path d="M2.5 4h11M6.5 2h3M4 4l.7 9.3c0 .4.4.7.8.7h4c.4 0 .8-.3.8-.7L11 4M6.5 7v4M9.5 7v4" fill="none" stroke-width="1.5"/>',
  };
  // Per-icon tints (edit = wood brown, delete = cyan); hover keeps the theme yellow
  const iconColors = { pencil: "#A0693B", trash: "#00796B" };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", iconColors[name] || "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = paths[name];
  button.append(svg);
  return button;
}

// ---------- Compact card ----------
function createCard(item) {
  const li = document.createElement("li");
  li.className = "item";

  const level = urgency(item);
  if (level !== "done") li.classList.add(`urgency-${level}`);

  const body = document.createElement("div");
  body.className = "item-body";

  // Top row: subject square + code, then type
  const top = document.createElement("div");
  top.className = "item-top";
  const subject = document.createElement("span");
  const color = subjectColor(item.subject);
  subject.className = "subject-tag";
  const swatch = document.createElement("span");
  swatch.className = "subject-swatch";
  swatch.style.background = color;
  subject.append(swatch, document.createTextNode(subjectLabel(item.subject)));
  top.append(subject);
  if (item.type) {
    const badge = document.createElement("span");
    badge.className = "type-tag";
    badge.textContent = item.type;
    top.append(badge);
  }

  const titleEl = document.createElement("div");
  titleEl.className = "item-title";
  titleEl.textContent = item.title;

  const dateEl = document.createElement("div");
  dateEl.className = "item-date";
  dateEl.textContent = formatDue(item);

  body.append(top, titleEl, dateEl);
  if (item.notes) {
    const notesEl = document.createElement("div");
    notesEl.className = "notes";
    notesEl.textContent = item.notes;
    body.append(notesEl);
  }

  // One small square per day left (max 14), filled with the urgency color
  if (!item.done) {
    const strip = document.createElement("div");
    strip.className = "day-squares";
    const squares = Math.min(Math.max(daysLeft(item), 1), 14);
    for (let i = 0; i < squares; i++) {
      const sq = document.createElement("span");
      sq.className = `sq sq-${level}`;
      strip.append(sq);
    }
    body.append(strip);
  }

  // Right side: big countdown number + label, or "Done"
  const due = document.createElement("div");
  due.className = "due-block";
  if (item.done) {
    const doneLabel = document.createElement("span");
    doneLabel.className = "due-done";
    doneLabel.textContent = "Done";
    due.append(doneLabel);
  } else {
    const big = document.createElement("span");
    big.className = "due-big";
    const label = document.createElement("span");
    label.className = "due-label";
    const ms = getDue(item) - Date.now();
    if (ms < 24 * 60 * 60 * 1000) {
      // Under 24h: e.g. "4h" / "10m" / "Overdue"
      const mins = Math.floor(ms / 60000);
      if (ms < 0) {
        big.textContent = "!";
        label.textContent = countdown(item);
      } else if (mins < 60) {
        big.textContent = `${mins}`;
        label.textContent = "min left";
      } else {
        big.textContent = `${Math.floor(mins / 60)}`;
        label.textContent = "h left";
      }
    } else {
      big.textContent = `${daysLeft(item)}`;
      label.textContent = daysLeft(item) === 1 ? "day left" : "days left";
    }
    due.append(big, label);
  }

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const checkBtn = document.createElement("button");
  checkBtn.className = "check-btn" + (item.done ? " checked" : "");
  checkBtn.textContent = "✓";
  checkBtn.title = item.done ? "Mark as not done" : "Mark as done";
  checkBtn.setAttribute("aria-label", `Mark "${item.title}" as ${item.done ? "not done" : "done"}`);
  checkBtn.addEventListener("click", () => toggleDone(item.id));

  const editBtn = createIcon("pencil", "Edit", `Edit "${item.title}"`, () => startEdit(item.id));
  const deleteBtn = createIcon("trash", "Delete", `Delete "${item.title}"`, () => {
    if (confirm(`Delete "${item.title}"?`)) deleteItem(item.id);
  });

  actions.append(checkBtn, editBtn, deleteBtn);
  li.append(body, due, actions);

  // Tap the card body -> tint calendar days from today to this due date
  const tap = (e) => {
    if (e.target.closest("button")) return;
    highlightItem(item.id);
  };
  li.addEventListener("click", tap);

  return li;
}

function isOverdue(item) {
  return !item.done && getDue(item) < Date.now();
}

function isSoon(item) {
  if (item.done || isOverdue(item)) return false;
  return getDue(item) - Date.now() <= 3 * 24 * 60 * 60 * 1000;
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ---------- Header ----------
function renderHeader() {
  const now = new Date();
  todayDateEl.textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const now2 = new Date();
  const endOf7Days = new Date(now2.getFullYear(), now2.getMonth(), now2.getDate() + 7, 23, 59, 59, 999);

  // "Due soon": due within the next 7 days, overdue-not-done items included
  const dueThisWeek = items.filter((i) => !i.done && getDue(i) <= endOf7Days).length;
  const overdue = items.filter(isOverdue).length;

  let summary = `${dueThisWeek} due this week`;
  if (overdue > 0) summary += ` · ${overdue} overdue`;
  headerSummaryEl.textContent = summary;
}

// ---------- Tabs ----------
function switchTab(tab, { fromUser = true } = {}) {
  activeTab = tab;
  tabButtons.forEach((btn) => {
    const on = btn.dataset.tab === tab;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-selected", on);
  });
  viewList.classList.toggle("hidden", tab !== "list");
  viewCalendar.classList.toggle("hidden", tab !== "calendar");
  if (tab === "calendar") renderCalendar();
  if (fromUser) saveUiState();
}

tabButtons.forEach((btn) =>
  btn.addEventListener("click", () => switchTab(btn.dataset.tab))
);

// ---------- Modal (popup form) ----------
function openModal() {
  modalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  if (!editingId) fields.date.value = fields.date.value || todayStr();
  fields.subject.focus();
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  cancelEdit();
}

fab.addEventListener("click", () => {
  const open = fabMenu.classList.toggle("hidden");
  fab.setAttribute("aria-expanded", String(!open));
});

// Choose an option -> close the menu and open the right flow
fabTypeOption.addEventListener("click", () => {
  closeFabMenu();
  cancelEdit();
  openModal();
});

fabAiOption.addEventListener("click", () => {
  closeFabMenu();
  openAiModal();
});

function closeFabMenu() {
  fabMenu.classList.add("hidden");
  fab.setAttribute("aria-expanded", "false");
}

// Tap outside the menu (or pick an option) -> close it
document.addEventListener("click", (e) => {
  if (fabMenu.classList.contains("hidden")) return;
  if (e.target === fab || fabMenu.contains(e.target)) return;
  closeFabMenu();
});

modalClose.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);

modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!modalOverlay.classList.contains("hidden")) closeModal();
  if (!aiModalOverlay.classList.contains("hidden")) closeAiModal();
  closeFabMenu();
});

function refreshSubjectSuggestions() {
  subjectSuggestions.innerHTML = "";
  [...new Set(items.map((i) => (i.subject || "").trim()).filter(Boolean))]
    .sort()
    .forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s;
      subjectSuggestions.append(opt);
    });
}

// ---------- Form ----------
function startEdit(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  editingId = id;
  fields.type.value = item.type || "";
  fields.subject.value = item.subject || "";
  fields.title.value = item.title;
  fields.date.value = item.date;
  fields.time.value = item.time || "";
  fields.notes.value = item.notes || "";
  formTitle.textContent = "Edit assignment";
  submitBtn.textContent = "Save changes";
  openModal();
}

function cancelEdit() {
  editingId = null;
  form.reset();
  formTitle.textContent = "New assignment";
  submitBtn.textContent = "Save";
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    type: fields.type.value,
    subject: fields.subject.value.trim().toUpperCase(),
    title: fields.title.value.trim(),
    date: fields.date.value,
    time: fields.time.value || "",
    notes: fields.notes.value.trim(),
  };
  if (!data.title || !data.date) return;

  if (editingId) {
    const idx = items.findIndex((i) => i.id === editingId);
    if (idx !== -1) items[idx] = { ...items[idx], ...data };
  } else {
    items.push({ id: uid(), done: false, ...data });
  }
  saveItems();
  closeModal();
  render();
});

// ---------- AI paste popup ----------
const AI_TYPES = ["assignment", "test", "quiz", "presentation", "event"];

function openAiModal() {
  aiModalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  resetAiPdfState();
  showAiStep("paste");
  aiTextArea.focus();
}

function closeAiModal() {
  aiModalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

function showAiStep(step) {
  aiStepPaste.classList.toggle("hidden", step !== "paste");
  aiStepLoading.classList.toggle("hidden", step !== "loading");
  aiStepReview.classList.toggle("hidden", step !== "review");
}

aiModalClose.addEventListener("click", closeAiModal);
aiCancelBtn.addEventListener("click", closeAiModal);

aiModalOverlay.addEventListener("click", (e) => {
  if (e.target === aiModalOverlay) closeAiModal();
});

aiBackBtn.addEventListener("click", () => {
  resetAiPdfState();
  showAiStep("paste");
});

// ---------- AI popup: shared send flow (paste, PDF, images, files) ----------
const MAX_AI_TEXT = 60000; // cap very long extracted text (e.g. handbooks)
const MAX_FILE_MB = 20; // friendly size limit for uploads

aiFindBtn.addEventListener("click", () => {
  const text = aiTextArea.value.trim();
  if (!text) {
    aiTextArea.focus();
    return;
  }
  sendToAi({ text });
});

// payload: { text } | { image } | { images: [...] } | { mode: "convert", file, fileName, mimeType }
async function sendToAi(payload) {
  if (AI_URL === "PASTE_APPS_SCRIPT_URL_HERE") {
    showAiError("The AI helper isn't set up yet — ask the app's owner to add the Apps Script URL in app.js.");
    return;
  }

  if (payload.text && payload.text.length > MAX_AI_TEXT) {
    payload = { ...payload, text: payload.text.slice(0, MAX_AI_TEXT) };
  }

  showAiStep("loading");
  aiLoadingText.textContent = "Reading your message...";
  aiFindBtn.disabled = true;
  try {
    // text/plain, not application/json: Apps Script accepts it without CORS preflight
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, today: todayStr() }),
    });
    if (!res.ok) throw new Error(`Server replied ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    if (!Array.isArray(data) || data.length === 0) {
      showAiError("No deadlines found in that message. Try pasting more of it, or check the wording.");
      return;
    }
    renderAiPreview(data);
    if (payload.text && payload.text.length >= MAX_AI_TEXT) {
      aiPdfNote.textContent =
        "The text was very long, so only the first 60,000 characters were checked. Deadlines later in the document may be missing.";
      aiPdfNote.classList.remove("hidden");
    } else {
      aiPdfNote.classList.add("hidden");
    }
    showAiStep("review");
  } catch (err) {
    showAiError(`Couldn't read the message (${err.message || "network error"}). Check your connection and try again.`);
  } finally {
    aiFindBtn.disabled = false;
  }
}

// ---------- AI popup: file upload (any file, like a chat app) ----------
// pdf.js from cdnjs, loaded lazily on first use
const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
// mammoth.js (.docx) and JSZip (.pptx), also from cdnjs
const MAMMOTH_URL = "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.0/mammoth.browser.min.js";
const JSZIP_URL = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";

function loadScriptOnce(url, check) {
  if (check()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.onload = () => {
      if (check()) resolve();
      else reject(new Error(`${url} loaded but did not set up its global`));
    };
    script.onerror = () => reject(new Error(`couldn't load ${url} from cdnjs`));
    document.head.append(script);
  });
}

function loadPdfJs() {
  return loadScriptOnce(PDFJS_URL, () => window.pdfjsLib).then(() => {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
  });
}

function loadMammoth() {
  return loadScriptOnce(MAMMOTH_URL, () => window.mammoth);
}

function loadJsZip() {
  return loadScriptOnce(JSZIP_URL, () => window.JSZip);
}

const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp"];
const TEXT_EXTRACT_EXTS = ["pdf", "docx", "pptx"]; // handled in the browser

function fileExtOf(name) {
  const m = /\.([^.]+)$/.exec(name || "");
  return m ? m[1].toLowerCase() : "";
}

function isImageFile(file) {
  return IMAGE_EXTS.includes(fileExtOf(file.name)) || /^image\/(png|jpe?g|webp)$/.test(file.type);
}

// The single file currently chosen/pasted/dropped (one at a time)
let aiSelectedFile = null;

function setAiSelectedFile(file) {
  aiSelectedFile = file;
  aiPdfName.textContent = file ? file.name : "";
  aiPdfInput.value = ""; // allow re-picking the same file via the picker
  renderFilePreview();
}

function renderFilePreview() {
  const file = aiSelectedFile;
  if (!file) {
    aiFilePreview.classList.add("hidden");
    aiFilePreviewImg.classList.add("hidden");
    aiFilePreviewText.textContent = "";
    return;
  }
  aiFilePreview.classList.remove("hidden");
  if (isImageFile(file)) {
    const url = URL.createObjectURL(file);
    aiFilePreviewImg.src = url;
    aiFilePreviewImg.classList.remove("hidden");
    aiFilePreviewImg.onload = () => URL.revokeObjectURL(url);
    aiFilePreviewText.textContent = file.name;
  } else {
    aiFilePreviewImg.classList.add("hidden");
    aiFilePreviewText.textContent = file.name;
  }
}

aiFileRemove.addEventListener("click", () => setAiSelectedFile(null));

// Resize an image file to max 1600px on the long side, JPEG quality 0.8.
// Returns { base64, dataUrl }.
async function resizeImageToJpeg(file, maxSide = 1600, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    return { base64: dataUrl.split(",")[1], dataUrl, width: w, height: h };
  } finally {
    bitmap.close();
  }
}

// Render a PDF page to a JPEG (max 1600px), for scanned PDFs.
async function renderPdfPageToJpeg(page, maxSide = 1600, quality = 0.8) {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(4, Math.max(1, maxSide / Math.max(base.width, base.height)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return dataUrl.split(",")[1];
}

async function handleUploadFile(file) {
  if (!file) return;

  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    showAiError(`That file is ${(file.size / (1024 * 1024)).toFixed(1)} MB — the limit is ${MAX_FILE_MB} MB. Try a smaller file or a screenshot.`);
    return;
  }

  setAiSelectedFile(file);

  showAiStep("loading");
  aiFindBtn.disabled = true;
  try {
    let payload;
    if (isImageFile(file)) {
      // Images: resize and send as base64 JPEG
      aiLoadingText.textContent = "Reading image...";
      const { base64 } = await resizeImageToJpeg(file);
      payload = { image: base64 };
    } else {
      const ext = fileExtOf(file.name);
      if (ext === "pdf") {
        payload = await extractPdfPayload(file);
      } else if (ext === "docx") {
        aiLoadingText.textContent = "Reading Word document...";
        await loadMammoth();
        const arrayBuffer = await file.arrayBuffer();
        const result = await window.mammoth.extractRawText({ arrayBuffer });
        const text = (result.value || "").trim();
        if (!text.replace(/\s+/g, "")) {
          throw new Error("no text found in this document");
        }
        payload = { text };
      } else if (ext === "pptx") {
        payload = { text: await extractPptxText(file) };
      } else {
        // Anything else: let the server convert it
        aiLoadingText.textContent = "Uploading file for conversion...";
        payload = {
          mode: "convert",
          file: await fileToBase64(file),
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
        };
      }
    }
    await sendToAi(payload);
  } catch (err) {
    showAiError(`Couldn't read that file (${err.message || "unknown error"}). Try a different format or take a screenshot.`);
  } finally {
    aiFindBtn.disabled = false;
  }
}

async function fileToBase64(file) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 32768; // avoid call-stack limits on big files
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// ---- PDF: extract text; scanned PDFs fall back to first-5-page images ----
async function extractPdfPayload(file) {
  await loadPdfJs();
  const buf = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
  const pageCount = pdf.numPages;
  const pageTexts = [];
  for (let p = 1; p <= pageCount; p++) {
    aiLoadingText.textContent = `Reading PDF... page ${p} of ${pageCount}`;
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const lines = [];
    let lastY = null;
    // Rebuild line breaks: items sharing a y position belong to one line
    for (const item of content.items) {
      if (item.str === undefined) continue;
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 2) lines.push("\n");
      lines.push(item.str);
      if (item.hasEOL) lines.push("\n");
      lastY = y;
    }
    pageTexts.push(lines.join(""));
  }

  const text = pageTexts.join("\n\n").trim();
  if (text.replace(/\s+/g, "").length >= 50) {
    return { text };
  }

  // Almost no text -> scanned PDF: render the first 5 pages as JPEGs
  const pageCount2 = Math.min(pageCount, 5);
  const images = [];
  for (let p = 1; p <= pageCount2; p++) {
    aiLoadingText.textContent = `Scanned PDF — reading page ${p} of ${pageCount2} as image...`;
    const page = await pdf.getPage(p);
    images.push(await renderPdfPageToJpeg(page));
  }
  return { images };
}

// ---- .pptx: JSZip, read slide XMLs in slide order, collect <a:t> text ----
async function extractPptxText(file) {
  aiLoadingText.textContent = "Reading PowerPoint...";
  await loadJsZip();
  const zip = await window.JSZip.loadAsync(await file.arrayBuffer());

  // ppt/slides/slideN.xml -> sort by N, so slide 10 comes after slide 9
  const slideNums = Object.keys(zip.files)
    .map((name) => {
      const m = /^ppt\/slides\/slide(\d+)\.xml$/.exec(name);
      return m ? parseInt(m[1], 10) : null;
    })
    .filter((n) => n !== null)
    .sort((a, b) => a - b);

  if (slideNums.length === 0) {
    throw new Error("no slides found — is this a valid .pptx file?");
  }

  const slideTexts = [];
  for (let i = 0; i < slideNums.length; i++) {
    const n = slideNums[i];
    aiLoadingText.textContent = `Reading PowerPoint... slide ${i + 1} of ${slideNums.length}`;
    const xml = await zip.file(`ppt/slides/slide${n}.xml`).async("string");
    const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
    slideTexts.push(`Slide ${n}: ` + texts.join(" "));
  }
  return slideTexts.join("\n\n").trim();
}

aiPdfBtn.addEventListener("click", () => aiPdfInput.click());
aiPdfInput.addEventListener("change", () => handleUploadFile(aiPdfInput.files[0]));

// The whole AI popup is a drop zone (paste step visible): any file can be dropped
["dragenter", "dragover"].forEach((evName) =>
  aiModalOverlay.addEventListener(evName, (e) => {
    if (aiStepPaste.classList.contains("hidden")) return;
    e.preventDefault();
    aiModalOverlay.classList.add("ai-drop-hover");
  })
);
["dragleave", "drop"].forEach((evName) =>
  aiModalOverlay.addEventListener(evName, (e) => {
    if (aiStepPaste.classList.contains("hidden")) return;
    e.preventDefault();
    aiModalOverlay.classList.remove("ai-drop-hover");
  })
);
aiModalOverlay.addEventListener("drop", (e) => {
  if (aiStepPaste.classList.contains("hidden")) return;
  e.preventDefault();
  handleUploadFile(e.dataTransfer.files[0]);
});

// Ctrl+V: paste an image (or a copied file) straight into the popup
document.addEventListener("paste", (e) => {
  if (aiModalOverlay.classList.contains("hidden")) return;
  if (aiStepPaste.classList.contains("hidden")) return;
  // Let normal text pasting into the textarea work
  if (document.activeElement === aiTextArea || document.activeElement === aiSubjectHint) return;
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.kind !== "file") continue;
    const file = item.getAsFile();
    if (file) {
      e.preventDefault();
      handleUploadFile(file);
      return;
    }
  }
});

// Error / nothing found -> friendly message on the review step, "Try again" goes back
function showAiError(message) {
  aiReviewMsg.textContent = message;
  aiPreviewList.innerHTML = "";
  aiAddBtn.classList.add("hidden");
  aiPdfNote.classList.add("hidden");
  showAiStep("review");
}

function resetAiPdfState() {
  aiPdfInput.value = "";
  aiPdfName.textContent = "";
  aiPdfNote.classList.add("hidden");
  aiSelectedFile = null;
  renderFilePreview();
}

function renderAiPreview(found) {
  aiReviewMsg.textContent =
    found.length === 1
      ? "Found 1 deadline — check it before saving:"
      : `Found ${found.length} deadlines — check them before saving:`;
  aiAddBtn.classList.remove("hidden");
  aiPreviewList.innerHTML = "";

  found.forEach((raw, index) => {
    const item = normalizeAiItem(raw, index);
    aiPreviewList.append(createAiPreviewRow(item, index));
  });
}

function normalizeAiItem(raw, index) {
  const type = AI_TYPES.includes((raw.type || "").toLowerCase())
    ? raw.type.charAt(0).toUpperCase() + raw.type.slice(1).toLowerCase()
    : "";
  const time = /^\d{2}:\d{2}$/.test(raw.due_time || "") ? raw.due_time : "23:59";
  // AI found no subject -> fall back to the user's hint field
  const hint = aiSubjectHint.value.trim().toUpperCase();
  return {
    // Keep the AI fields separate so edits only affect the preview
    subject: (raw.subject || "").trim() || hint,
    title: (raw.title || "").trim(),
    type,
    due_date: /^\d{4}-\d{2}-\d{2}$/.test(raw.due_date || "") ? raw.due_date : "",
    due_time: time,
    notes: (raw.notes || "").trim(),
  };
}

function createAiPreviewRow(item, index) {
  const li = document.createElement("li");
  li.className = "ai-preview-item";

  // Whole row header is one label: tap anywhere on it to (un)check
  const head = document.createElement("label");
  head.className = "ai-preview-head";

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "ai-check";
  check.checked = true;

  // Color hint: same square as real cards, from the same subject-hash
  const swatch = document.createElement("span");
  swatch.className = "subject-swatch";
  swatch.style.background = subjectColor(item.subject);

  const headText = document.createElement("span");
  headText.className = "ai-preview-head-text";
  headText.textContent = item.title || "Untitled";

  head.append(check, swatch, headText);

  const fieldsWrap = document.createElement("div");
  fieldsWrap.className = "ai-fields";

  const subjectInput = aiInput(index, "subject", item.subject, "Subject code");
  const titleInput = aiInput(index, "title", item.title, "Title");
  const dateInput = aiInput(index, "date", item.due_date, "");
  dateInput.type = "date";

  const timeInput = aiInput(index, "time", item.due_time, "");
  timeInput.type = "time";

  const typeSelect = document.createElement("select");
  typeSelect.className = "ai-input";
  typeSelect.dataset.aiField = "type";
  typeSelect.setAttribute("aria-label", "Type");
  AI_TYPES.concat("").forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : "";
    opt.textContent = t ? opt.value : "— none —";
    if (opt.value === item.type) opt.selected = true;
    typeSelect.append(opt);
  });

  const notesInput = document.createElement("textarea");
  notesInput.className = "ai-input";
  notesInput.dataset.aiField = "notes";
  notesInput.rows = 2;
  notesInput.value = item.notes;
  notesInput.placeholder = "Notes";

  const subjectRow = document.createElement("div");
  subjectRow.className = "ai-row-2";
  subjectRow.append(subjectInput, typeSelect);

  const dateRow = document.createElement("div");
  dateRow.className = "ai-row-2";
  dateRow.append(dateInput, timeInput);

  fieldsWrap.append(subjectRow, titleInput, dateRow, notesInput);

  li.append(head, fieldsWrap);
  return li;
}

function aiInput(index, name, value, placeholder) {
  const el = document.createElement("input");
  el.type = "text";
  el.className = "ai-input";
  el.dataset.aiField = name;
  el.value = value || "";
  if (placeholder) el.placeholder = placeholder;
  return el;
}

// "Add selected" -> turn checked preview rows into normal items
aiAddBtn.addEventListener("click", () => {
  const rows = [...aiPreviewList.querySelectorAll(".ai-preview-item")];
  let added = 0;

  rows.forEach((row) => {
    const check = row.querySelector(".ai-check");
    if (!check.checked) return;

    const get = (name) =>
      (row.querySelector(`[data-ai-field="${name}"]`) || {}).value || "";
    const dateVal = get("date");
    const titleVal = get("title").trim();
    if (!titleVal || !dateVal) return; // skip rows the user left incomplete

    items.push({
      id: uid(),
      done: false,
      subject: get("subject").trim().toUpperCase(),
      title: titleVal,
      date: dateVal,
      time: get("time") || "23:59",
      type: get("type"),
      notes: get("notes").trim(),
    });
    added++;
  });

  closeAiModal();
  if (added > 0) {
    saveItems();
    aiTextArea.value = "";
    aiSubjectHint.value = "";
    resetAiPdfState();
    render();
  } else {
    // Nothing valid selected: stay open so the user can fix things
    aiReviewMsg.textContent =
      "Nothing was added — every checked item needs at least a title and a date. Fix them below or try again.";
    aiAddBtn.classList.remove("hidden");
  }
});

// ---------- Item actions ----------
function toggleDone(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  item.done = !item.done;
  saveItems();
  render();
}

function deleteItem(id) {
  items = items.filter((i) => i.id !== id);
  if (editingId === id) cancelEdit();
  saveItems();
  render();
}

// ---------- Card tap -> highlight its days on the calendar ----------
function highlightItem(id) {
  highlightedId = highlightedId === id ? null : id;
  renderCalendar();
}

// ---------- List tab: grouped ----------
function groupItems() {
  const notDone = items.filter((i) => !i.done);

  // "Next 7 days" = due within the next 7 days from now, overdue items included
  const endOf7Days = new Date();
  endOf7Days.setDate(endOf7Days.getDate() + 7);
  endOf7Days.setHours(23, 59, 59, 999);
  const now = Date.now();

  const groups = {
    Overdue: notDone.filter((i) => getDue(i) < now).sort((a, b) => getDue(a) - getDue(b)),
    "Next 7 days": notDone
      .filter((i) => getDue(i) >= now && getDue(i) <= endOf7Days)
      .sort((a, b) => getDue(a) - getDue(b)),
    Later: notDone.filter((i) => getDue(i) > endOf7Days).sort((a, b) => getDue(a) - getDue(b)),
  };
  return groups;
}

function renderList() {
  groupedList.innerHTML = "";
  const groups = groupItems();
  const done = items.filter((i) => i.done).sort((a, b) => getDue(b) - getDue(a));
  const total = Object.values(groups).reduce((n, g) => n + g.length, 0);
  emptyMsg.classList.toggle("hidden", total + done.length > 0);

  for (const [name, list] of Object.entries(groups)) {
    if (list.length === 0) continue;
    const section = document.createElement("div");
    section.className = `group group-${name.toLowerCase().replace(" ", "-")}`;

    const title = document.createElement("div");
    title.className = "group-title";
    const label = document.createElement("span");
    label.textContent = name;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = list.length;
    title.append(label, count);

    const ul = document.createElement("ul");
    ul.className = "card-list";
    list.forEach((item) => ul.append(createCard(item)));

    section.append(title, ul);
    groupedList.append(section);
  }

  // Collapsed "Done" section at the bottom
  if (done.length > 0) {
    const section = document.createElement("div");
    section.className = "group group-done";

    const toggle = document.createElement("button");
    toggle.className = "group-title group-toggle";
    toggle.setAttribute("aria-expanded", String(!doneCollapsed));
    const label = document.createElement("span");
    label.textContent = `Done ${doneCollapsed ? "▸" : "▾"}`;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = done.length;
    toggle.append(label, count);
    toggle.addEventListener("click", () => {
      doneCollapsed = !doneCollapsed;
      renderList();
    });

    section.append(toggle);
    if (!doneCollapsed) {
      const ul = document.createElement("ul");
      ul.className = "card-list";
      done.forEach((item) => ul.append(createCard(item)));
      section.append(ul);
    }
    groupedList.append(section);
  }
}

// ---------- Calendar tab ----------
function renderCalendar() {
  if (calYear === undefined) {
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
  }
  calMonthLabel.textContent = new Date(calYear, calMonth, 1).toLocaleDateString(
    undefined,
    { month: "long", year: "numeric" }
  );

  calGrid.innerHTML = "";
  const first = new Date(calYear, calMonth, 1);
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const leadingBlanks = (first.getDay() + 6) % 7; // Monday-first grid

  for (let i = 0; i < leadingBlanks; i++) {
    const blank = document.createElement("div");
    blank.className = "cal-day empty-day";
    calGrid.append(blank);
  }

  // Highlighted card -> tint days from today to its due date with its subject color
  const highlighted = items.find((i) => i.id === highlightedId && !i.done);
  const today = todayStr();

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cell = document.createElement("div");
    cell.className = "cal-day";

    if (highlighted && key >= today && key <= highlighted.date) {
      cell.style.background = subjectColor(highlighted.subject) + TINT_ALPHA;
    }

    const num = document.createElement("div");
    num.className = "day-num";
    num.textContent = d;
    cell.append(num);

    const openItems = items.filter((i) => dayKey(i.date) === key && !i.done);
    const doneItems = items.filter((i) => dayKey(i.date) === key && i.done);
    if (openItems.length > 0) {
      cell.classList.add("has-items");
      const chips = document.createElement("div");
      chips.className = "cal-chips";
      const shown = openItems.slice(0, 2);
      shown.forEach((i) => {
        const chip = document.createElement("span");
        chip.className = "cal-chip";
        const c = subjectColor(i.subject);
        chip.style.background = c;
        chip.style.color = readableTextOn(c);
        // Short label: first 3 letters of the subject code
        chip.textContent = subjectLabel(i.subject).slice(0, 3);
        chips.append(chip);
      });
      if (openItems.length > 2) {
        const more = document.createElement("span");
        more.className = "cal-chip more";
        more.textContent = `+${openItems.length - 2}`;
        chips.append(more);
      }
      cell.append(chips);
    } else if (doneItems.length > 0) {
      cell.classList.add("has-done");
    }

    if (key === today) cell.classList.add("today");
    if (
      selectedDay &&
      selectedDay.year === calYear &&
      selectedDay.month === calMonth &&
      selectedDay.day === d
    ) {
      cell.classList.add("selected");
    }

    cell.addEventListener("click", () => {
      // Same day tapped again -> back to "Coming up"
      const sameDay =
        selectedDay &&
        selectedDay.year === calYear &&
        selectedDay.month === calMonth &&
        selectedDay.day === d;
      if (sameDay) {
        backToComingUp();
        return;
      }
      selectedDay = { year: calYear, month: calMonth, day: d };
      saveUiState();
      renderCalendar();
      showDayPanel(selectedDay);
    });

    calGrid.append(cell);
  }

  renderLegend();
  renderComingUp();
}

// "Coming up": next 5 not-done items by due date, always under the calendar
function renderComingUp() {
  calComingUpList.innerHTML = "";
  const upcoming = items
    .filter((i) => !i.done)
    .sort((a, b) => getDue(a) - getDue(b))
    .slice(0, 5);
  calComingUpEmpty.classList.toggle("hidden", upcoming.length > 0);
  upcoming.forEach((item) => calComingUpList.append(createCard(item)));
}

function renderLegend() {
  calLegend.innerHTML = "";
  const subjects = [...new Set(items.map((i) => normalizeSubject(i.subject)))];
  if (subjects.length === 0) return;
  calLegend.append(document.createTextNode("Subjects: "));
  subjects.forEach((s) => {
    const span = document.createElement("span");
    span.className = "legend-item";
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = subjectColor(s);
    const name = document.createElement("span");
    name.textContent = subjectLabel(s);
    span.append(dot, name);
    calLegend.append(span);
  });
}

function showDayPanel({ year, month, day }) {
  const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const dayItems = items
    .filter((i) => dayKey(i.date) === key)
    .sort((a, b) => getDue(a) - getDue(b));

  const dateObj = new Date(year, month, day);
  calDayTitle.textContent = dateObj.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "long",
  });

  calDayList.innerHTML = "";
  calDayEmpty.classList.toggle("hidden", dayItems.length > 0);
  dayItems.forEach((item) => calDayList.append(createCard(item)));
  calDayPanel.classList.remove("hidden");
  calComingUp.classList.add("hidden");
}

function backToComingUp() {
  selectedDay = null;
  saveUiState();
  calDayPanel.classList.add("hidden");
  calComingUp.classList.remove("hidden");
  renderCalendar();
}

calBackBtn.addEventListener("click", backToComingUp);

document.getElementById("cal-prev").addEventListener("click", () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  saveUiState();
  renderCalendar();
});

document.getElementById("cal-next").addEventListener("click", () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  saveUiState();
  renderCalendar();
});

document.getElementById("cal-today").addEventListener("click", () => {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();

  // Same day tapped again (or already showing it) -> back to "Coming up"
  const sameDay =
    selectedDay &&
    selectedDay.year === calYear &&
    selectedDay.month === calMonth &&
    selectedDay.day === now.getDate();
  if (sameDay) {
    backToComingUp();
    return;
  }

  selectedDay = { year: calYear, month: calMonth, day: now.getDate() };
  saveUiState();
  renderCalendar();
  showDayPanel(selectedDay);
});

// ---------- Render all ----------
// Always renders BOTH tabs so they can never drift apart, whatever changed.
function render() {
  renderHeader();
  renderList();
  refreshSubjectSuggestions();
  renderCalendar();
  if (selectedDay) showDayPanel(selectedDay);
}

// Keep cards fresh (covers "Due now" -> overdue transitions)
setInterval(render, 60 * 1000);

switchTab(activeTab, { fromUser: false });
render();
