const STORAGE_KEY = "assignmentTrackerItems"; // unchanged so old data keeps working
const UI_STATE_KEY = "assignmentTrackerUiState"; // last tab + calendar position

// Google Apps Script web app (apps-script/Code.gs) that asks the ILMU API to
// find deadlines in a pasted message. Deploy it, then paste its /exec URL here.
const AI_URL = "https://script.google.com/macros/s/AKfycbxPL0NPdYWzmpLRPm6Ytn2onSxQhqsJZsf_TESBqqN0mdlDU1zwMD81mHFLeB9pS8Vylg/exec";

// ---------- DOM ----------
const bigDayEl = document.getElementById("big-day");
const dayNameEl = document.getElementById("day-name");
const monthNameEl = document.getElementById("month-name");
const headerWeekEl = document.getElementById("header-week");
const dueWeekChipEl = document.getElementById("due-week-chip");
const overdueChipEl = document.getElementById("overdue-chip");
const navOverdueBadgeEl = document.getElementById("nav-overdue-badge");
const tabButtons = document.querySelectorAll(".bottom-nav-btn");
const viewList = document.getElementById("view-list");
const viewCalendar = document.getElementById("view-calendar");
const groupedList = document.getElementById("grouped-list");
const emptyMsg = document.getElementById("empty-msg");
const filterRow = document.getElementById("filter-row");
const filterActiveNote = document.getElementById("filter-active-note");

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
const aiSummaryBox = document.getElementById("ai-summary-box");
const aiSummaryList = document.getElementById("ai-summary-list");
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

// "Help me start" popup elements
const planModalOverlay = document.getElementById("plan-modal-overlay");
const planModalClose = document.getElementById("plan-modal-close");
const planStepAsk = document.getElementById("plan-step-ask");
const planStepLoading = document.getElementById("plan-step-loading");
const planStepResult = document.getElementById("plan-step-result");
const planAskMsg = document.getElementById("plan-ask-msg");
const planChoiceIndividual = document.getElementById("plan-choice-individual");
const planChoiceGroup = document.getElementById("plan-choice-group");
const planMembersRow = document.getElementById("plan-members-row");
const planMembersChips = document.getElementById("plan-members-chips");
const planLoadingText = document.getElementById("plan-loading-text");
const planErrorMsg = document.getElementById("plan-error-msg");
const planResultContent = document.getElementById("plan-result-content");
const planIntro = document.getElementById("plan-intro");
const planOutlineEl = document.getElementById("plan-outline");
const planStepsEl = document.getElementById("plan-steps");
const planSplitSection = document.getElementById("plan-split-section");
const planSplitEl = document.getElementById("plan-split");
const planCopyBtn = document.getElementById("plan-copy-btn");
const planSaveBtn = document.getElementById("plan-save-btn");

// Remind bottom sheet (the card's bell) + WhatsApp message preview
const remindSheetOverlay = document.getElementById("remind-sheet-overlay");
const remindSheetClose = document.getElementById("remind-sheet-close");
const remindSheetSub = document.getElementById("remind-sheet-sub");
const remindSheetOptions = document.getElementById("remind-sheet-options");
const waPreviewOverlay = document.getElementById("wa-preview-overlay");
const waPreviewClose = document.getElementById("wa-preview-close");
const waPreviewCancel = document.getElementById("wa-preview-cancel");
const waPreviewText = document.getElementById("wa-preview-text");
const waPreviewSend = document.getElementById("wa-preview-send");

// Group reminder message editor (Settings > Reminders)
const groupMsgBtn = document.getElementById("group-msg-btn");
const groupMsgOverlay = document.getElementById("group-msg-overlay");
const groupMsgClose = document.getElementById("group-msg-close");
const gmPresetRow = document.getElementById("gm-preset-row");
const gmText = document.getElementById("gm-text");
const gmPreview = document.getElementById("gm-preview");
const gmCancel = document.getElementById("gm-cancel");
const gmSave = document.getElementById("gm-save");

// "Help me start": More… count input + optional member names
const planMoreRow = document.getElementById("plan-more-row");
const planMoreInput = document.getElementById("plan-more-input");
const planMoreGo = document.getElementById("plan-more-go");
const planNamesRow = document.getElementById("plan-names-row");
const planNamesInput = document.getElementById("plan-names");
const planNamesGo = document.getElementById("plan-names-go");

const calGrid = document.getElementById("cal-grid");
const calMonthLabel = document.getElementById("cal-month-label");
const calDayPanel = document.getElementById("cal-day-panel");
const calDayTitle = document.getElementById("cal-day-title");
const calBackBtn = document.getElementById("cal-back-btn");
const calDayList = document.getElementById("cal-day-list");
const calDayEmpty = document.getElementById("cal-day-empty");
const calComingUp = document.getElementById("cal-coming-up");
const calLegend = document.getElementById("cal-legend");
const calComingUpList = document.getElementById("cal-coming-up-list");
const calComingUpEmpty = document.getElementById("cal-coming-up-empty");
const addAllBtn = document.getElementById("add-all-btn");

// Settings popup elements (phone-style grouped list)
const semesterBtn = document.getElementById("semester-btn");
const setSemesterLink = document.getElementById("set-semester-link");
const semesterModalOverlay = document.getElementById("semester-modal-overlay");
const semesterModalClose = document.getElementById("semester-modal-close");
const headerDateSep = document.getElementById("header-date-sep");
const semResetBtn = document.getElementById("sem-reset-btn");
const semUploadBtn = document.getElementById("sem-upload-btn");
const semUploadInput = document.getElementById("sem-upload-input");
const semStepLoading = document.getElementById("sem-step-loading");
const semStepPicker = document.getElementById("sem-step-picker");
const semPickerList = document.getElementById("sem-picker-list");
const semLoadingText = document.getElementById("sem-loading-text");
const semErrorMsg = document.getElementById("sem-error-msg");
const replayTourBtn = document.getElementById("replay-tour-btn");

// Semester rows + inline editors (tap a row to open its editor)
const semRows = {
  week1: document.getElementById("sem-row-week1"),
  break: document.getElementById("sem-row-break"),
  teaching: document.getElementById("sem-row-teaching"),
};
const semEditors = {
  week1: document.getElementById("sem-editor-week1"),
  break: document.getElementById("sem-editor-break"),
  teaching: document.getElementById("sem-editor-teaching"),
};
const semWeek1Input = document.getElementById("sem-week1-input");
const semHasBreakBtn = document.getElementById("sem-has-break");
const semBreakFields = document.getElementById("sem-break-fields");
const semBreakInput = document.getElementById("sem-break-input");
const semBreakWeeksInput = document.getElementById("sem-break-weeks-input");
const semBreakClearBtn = document.getElementById("sem-break-clear");
const semTeachingWeeksInput = document.getElementById("sem-teaching-weeks-input");
const semYearWarning = document.getElementById("sem-year-warning");
const savedToast = document.getElementById("saved-toast");

// App tour elements (full-screen slides)
const tourOverlay = document.getElementById("tour-overlay");
const tourTrack = document.getElementById("tour-track");
const tourSlides = [...document.querySelectorAll(".tour-slide")];
const tourDots = document.getElementById("tour-dots");
const tourNext = document.getElementById("tour-next");
const tourSkip = document.getElementById("tour-skip");

// Compact sticky header elements (shown while scrolled down)
const compactHeader = document.getElementById("compact-header");
const compactWeekEl = document.getElementById("compact-week");
const compactSetSemesterLink = document.getElementById("compact-set-semester-link");
const compactSettingsBtn = document.getElementById("compact-settings-btn");

// Empty-state card elements (no assignments yet)
const emptyAiBtn = document.getElementById("empty-ai-btn");
const emptyTypeBtn = document.getElementById("empty-type-btn");
const emptySemesterLink = document.getElementById("empty-semester-link");

// ---------- Display style (Settings > Appearance) ----------
// Two looks over one layout: Calm (light, default) and Bold (higher
// contrast). The choice lives in localStorage and only swaps the
// theme-calm / theme-bold class on <body>, which switches the CSS
// variables (colors, borders, font weights, stripe width).
const THEME_KEY = "assignmentTrackerTheme";

function loadTheme() {
  const t = localStorage.getItem(THEME_KEY);
  return t === "bold" ? "bold" : "calm";
}

function applyTheme(theme) {
  document.body.classList.toggle("theme-bold", theme === "bold");
  document.body.classList.toggle("theme-calm", theme !== "bold");
  document.querySelectorAll(".appearance-option").forEach((btn) => {
    const on = btn.dataset.style === theme;
    btn.classList.toggle("selected", on);
    btn.setAttribute("aria-pressed", String(on));
  });
}

function setTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  applyTheme(theme); // instant: same layout, only variables change
}

document.querySelectorAll(".appearance-option").forEach((btn) => {
  btn.addEventListener("click", () => setTheme(btn.dataset.style));
});

applyTheme(loadTheme());

// ---------- Subject colors ----------
// 10 distinct colors in rainbow order. Each new subject gets the next unused
// color; colors only repeat once all 10 are taken. The subject->color map
// persists in localStorage.
const COLOR_MAP_KEY = "assignmentTrackerSubjectColors";
const SUBJECT_PALETTE = [
  "#E63946", // red
  "#FB5607", // orange
  "#E9A100", // amber
  "#43AA8B", // green
  "#06B6D4", // cyan
  "#3A86FF", // blue
  "#5E60CE", // indigo
  "#8338EC", // violet
  "#FF006E", // pink
  "#8D6E63", // brown
];

function loadColorMap() {
  try {
    return JSON.parse(localStorage.getItem(COLOR_MAP_KEY)) || {};
  } catch {
    return {};
  }
}

function normalizeSubject(name) {
  // Uppercase and strip inner spaces: "SKP 3126" -> "SKP3126"
  const n = (name || "").trim().toUpperCase().replace(/\s+/g, "");
  return n || "OTHER";
}

let subjectColorMap = loadColorMap();

function saveColorMap() {
  localStorage.setItem(COLOR_MAP_KEY, JSON.stringify(subjectColorMap));
}

// Every subject that exists in items but has no saved color yet gets the next
// palette color not used by another subject (falls back to round-robin once
// all 10 are taken).
function assignMissingSubjectColors() {
  const subjects = [...new Set(items.map((i) => normalizeSubject(i.subject)))];
  const used = new Set(Object.values(subjectColorMap));
  let changed = false;
  for (const s of subjects) {
    if (subjectColorMap[s]) continue;
    const free = SUBJECT_PALETTE.find((c) => !used.has(c));
    const color = free || SUBJECT_PALETTE[Object.keys(subjectColorMap).length % SUBJECT_PALETTE.length];
    subjectColorMap[s] = color;
    used.add(color);
    changed = true;
  }
  if (changed) saveColorMap();
}

// Black or white text, whichever reads better on the given background color
function readableTextOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#FFFFFF";
  const n = parseInt(m[1], 16);
  const yiq = (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return yiq >= 140 ? "#111111" : "#FFFFFF";
}

function subjectColor(name) {
  const key = normalizeSubject(name);
  return subjectColorMap[key] || SUBJECT_PALETTE[0];
}

function setSubjectColor(subject, color) {
  subjectColorMap[normalizeSubject(subject)] = color;
  saveColorMap();
}

// Calendar tint opacity (hex alpha suffix), from the theme block
const TINT_ALPHA = (
  getComputedStyle(document.documentElement).getPropertyValue("--tint-alpha") || "30"
).trim();

function subjectLabel(name) {
  const n = normalizeSubject(name);
  return n === "OTHER" ? "Other" : n;
}

// Calendar chip text: the chip's color already identifies the subject, so the
// label shows a short version of the item TITLE ("Test 2", "Kuiz 2"), cut
// with "…" when too long. Phones get ~6 characters.
function isPhoneViewport() {
  return window.matchMedia("(max-width: 699px)").matches;
}

function calChipLabel(item) {
  const title = (item.title || "").trim();
  const max = isPhoneViewport() ? 6 : 12;
  if (title.length <= max) return title;
  return title.slice(0, Math.max(1, max - 1)) + "…";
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
    JSON.stringify({
      tab: activeTab,
      calYear,
      calMonth,
      selectedDay,
      subjectFilter: subjectFilter || null, // last chosen subject filter
    })
  );
}

// ---------- Semester settings (Settings > Semester tab) ----------
// Every university has its own calendar, so the week numbers come from the
// user: Week 1 start (a Monday), an optional mid-semester break (start date +
// its length in weeks, the break is not counted as a teaching week) and the
// total number of teaching weeks. Saved in localStorage.
const SEMESTER_KEY = "assignmentTrackerSemester";
const SEMESTER_SEEN_KEY = "assignmentTrackerSemesterSeen"; // semester saved at least once
const DEFAULT_TEACHING_WEEKS = 14;

function loadSemester() {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(SEMESTER_KEY));
  } catch {
    s = null;
  }
  if (!s || !isValidSemester(s)) return null;
  // Normalize: break omitted -> "no break" (break off = 0 weeks)
  return {
    week1_start: s.week1_start,
    break_start: s.break_start || "",
    break_weeks: s.break_start ? Math.min(Math.max(s.break_weeks || 1, 1), 8) : 0,
    teaching_weeks: Math.min(Math.max(s.teaching_weeks || DEFAULT_TEACHING_WEEKS, 1), 30),
  };
}

function isValidSemester(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s.week1_start || "");
}

function saveSemester(sem) {
  localStorage.setItem(SEMESTER_KEY, JSON.stringify(sem));
}

let semester = loadSemester();

// "Week 9" / "Mid-sem break" for the given day; null = outside the semester
// or no semester saved. Teaching weeks count from the Week 1 Monday; the
// break weeks in between are not counted. Returns { week, isBreak, label }.
function semesterWeekOn(dateStr) {
  if (!semester) return null;
  const day = new Date(`${dateStr}T00:00:00`);
  const week1 = new Date(`${semester.week1_start}T00:00:00`);
  if (day < week1) return null;
  const dayDiff = Math.floor((day - week1) / 86400000); // 0-based since Week 1 Monday

  let breakStart = null;
  let breakEnd = null; // first day AFTER the break
  if (semester.break_start) {
    breakStart = new Date(`${semester.break_start}T00:00:00`);
    const breakWeeks = semester.break_weeks || 1; // 0 saved = treat as 1
    breakEnd = new Date(breakStart.getTime() + breakWeeks * 7 * 86400000);
  }

  if (breakStart && day >= breakStart && day < breakEnd) {
    return { week: null, isBreak: true, label: "Mid-sem break" };
  }

  let teachingDays = dayDiff;
  if (breakStart && day >= breakEnd) {
    // After the break: subtract the break days so the count stays continuous
    teachingDays -= Math.round((breakEnd - breakStart) / 86400000);
  }
  const week = Math.floor(teachingDays / 7) + 1;
  if (week > (semester.teaching_weeks || DEFAULT_TEACHING_WEEKS)) return null; // semester over
  return { week, isBreak: false, label: `Week ${week}` };
}

// ---------- State ----------
let items = loadItems();
assignMissingSubjectColors(); // every existing subject gets a distinct saved color
let editingId = null;
let uiState = loadUiState();
let activeTab = uiState.tab === "calendar" ? "calendar" : "list";
let calYear = uiState.calYear; // displayed month (0-based month)
let calMonth = uiState.calMonth;
let selectedDay = uiState.selectedDay || null; // {year, month, day} or null
let doneCollapsed = true;
let highlightedId = null; // tapped card -> tint calendar days up to its due date
let subjectFilter = uiState.subjectFilter || null; // null = show all subjects

// ---------- Phone back gesture / back button ----------
// Every popup, menu and in-app navigation step pushes a history entry, so the
// phone's back gesture closes one layer at a time instead of leaving the app.
// layerStack mirrors the pushed entries (bottom = oldest); popstate pops the
// top entry and undoes exactly that one thing. Closing a layer the normal way
// (Cancel, x, background tap) pops its entry too, so the back stack stays in
// sync.
const layerStack = []; // names of open layers / nav steps, in open order
const layerClosers = {}; // name -> { isOpen, close }

function registerBackLayer(name, isOpen, close) {
  layerClosers[name] = { isOpen, close };
}

// popstate events caused by our own history.go() (one per go call, whatever n)
let suppressedBacks = 0;
// true while a popstate-driven close runs, so the close functions' popTo
// calls don't queue a second history cleanup
let closingFromPopstate = false;
// entries to remove once the current task ends (see popTo)
let pendingPops = 0;
let popTimer = null;

function pushLayer(name) {
  if (pendingPops > 0) {
    // A close is queued for the end of this task; this open reuses that
    // history entry instead of racing the async go(-n) (menu swap, FAB ->
    // form, palette switch). history.state goes stale, but it's never read:
    // layerStack is the source of truth.
    pendingPops--;
  } else {
    history.pushState({ duedueLayer: name }, "");
  }
  layerStack.push(name);
}

// Pops the named layer and everything stacked above it (e.g. closing the AI
// popup also drops its review-step entry). The history.go runs after the
// current task so a close immediately followed by an open renames the entry.
function popTo(name) {
  if (closingFromPopstate) return;
  const idx = layerStack.lastIndexOf(name);
  if (idx === -1) return;
  pendingPops += layerStack.length - idx;
  layerStack.length = idx;
  if (!popTimer) {
    popTimer = setTimeout(() => {
      popTimer = null;
      if (pendingPops > 0) {
        const n = pendingPops;
        pendingPops = 0;
        suppressedBacks++;
        history.go(-n);
      }
    }, 0);
  }
}

window.addEventListener("popstate", () => {
  if (suppressedBacks > 0) {
    // Our own cleanup: the stack was already truncated, nothing to undo
    suppressedBacks--;
    return;
  }
  const name = layerStack.pop();
  closingFromPopstate = true;
  try {
    if (name === "day-panel") {
      backToComingUp();
    } else if (name === "tab-calendar") {
      switchTab("list");
    } else if (name) {
      const layer = layerClosers[name];
      if (layer && layer.isOpen()) layer.close();
    }
  } finally {
    closingFromPopstate = false;
  }
  if (name) return;
  // Stack empty: still step back inside the app (covers tab/day restored
  // from a previous session, which have no stack entries).
  if (activeTab === "calendar") {
    if (selectedDay) backToComingUp();
    else switchTab("list");
  }
  // Otherwise: nothing open on the List tab -> the next back exits the app
});

// ---------- Duplicates ----------
// Two items are duplicates when subject, due date and (similar) title match.
function titleSimilar(a, b) {
  const norm = (s) =>
    (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  // One contains the other (e.g. "Assignment 2" vs "Assignment 2 report")
  return na.includes(nb) || nb.includes(na);
}

function isDuplicateItem(a, b) {
  return (
    normalizeSubject(a.subject) === normalizeSubject(b.subject) &&
    (a.date || "") === (b.date || "") &&
    titleSimilar(a.title, b.title)
  );
}

// Keep one copy of every duplicate group (existing order preserved).
// Returns the deduped list and how many were removed.
function dedupeItems(list) {
  const kept = [];
  let removed = 0;
  for (const item of list) {
    if (kept.some((k) => isDuplicateItem(k, item))) {
      removed++;
      continue;
    }
    kept.push(item);
  }
  return { list: kept, removed };
}

function loadItems() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    // Migration: uppercase, space-free subject codes ("SKP 3126" -> "SKP3126")
    let migrated = false;
    list.forEach((i) => {
      const norm = normalizeSubject(i.subject);
      if (i.subject !== norm) {
        i.subject = norm;
        migrated = true;
      }
    });
    // One-time cleanup: merge existing duplicates, keep one per group
    const { list: deduped, removed } = dedupeItems(list);
    if (removed > 0) migrated = true;
    if (migrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
    return deduped;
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

// ---------- Reminders (external calendars & WhatsApp) ----------
// Notifications live in the user's calendar app, so they fire even when
// DueDue is closed. Every event carries 2 alarms: 1 day and 3 hours before.
const ALARM_OFFSETS_MS = [-24 * 60 * 60 * 1000, -3 * 60 * 60 * 1000];

function itemFullTitle(item) {
  // "[SUBJECT] title" — the same label Google Calendar and the .ics files use
  const code = normalizeSubject(item.subject);
  return code === "OTHER" ? item.title : `${code} ${item.title}`;
}

// "Fri 11 Dec, 11:59pm" / "Sat 12 Dec" — for the WhatsApp message
function formatDueShort(item) {
  const d = new Date(`${item.date}T${item.time || "00:00"}`);
  const dateStr = d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  if (!item.time) return dateStr;
  const timeStr = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${dateStr}, ${timeStr}`;
}

function icsEscape(text) {
  // Backslash, semicolon and comma are special in .ics text values
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// UTC timestamp "YYYYMMDDTHHMMSSZ" from a local Date
function icsUtcStamp(date) {
  return (
    String(date.getUTCFullYear()).padStart(4, "0") +
    String(date.getUTCMonth() + 1).padStart(2, "0") +
    String(date.getUTCDate()).padStart(2, "0") +
    "T" +
    String(date.getUTCHours()).padStart(2, "0") +
    String(date.getUTCMinutes()).padStart(2, "0") +
    String(date.getUTCSeconds()).padStart(2, "0") +
    "Z"
  );
}

function icsFoldLine(line) {
  // RFC 5545: lines longer than 75 octets continue on the next line
  // starting with a space
  if (line.length <= 74) return line;
  const parts = [];
  let rest = line;
  parts.push(rest.slice(0, 74));
  rest = rest.slice(74);
  while (rest.length > 0) {
    parts.push(" " + rest.slice(0, 73));
    rest = rest.slice(73);
  }
  return parts.join("\r\n");
}

// One VEVENT with the 2 alarms (1 day + 3 hours before the due moment)
function icsEventFor(item) {
  const due = getDue(item);
  const lines = [
    "BEGIN:VEVENT",
    `UID:${item.id}@duedue`,
    `DTSTAMP:${icsUtcStamp(new Date())}`,
    `DTSTART:${icsUtcStamp(due)}`,
    `DTEND:${icsUtcStamp(new Date(due.getTime() + 30 * 60 * 1000))}`,
    `SUMMARY:${icsEscape(itemFullTitle(item))}`,
  ];
  if (item.notes) lines.push(`DESCRIPTION:${icsEscape(item.notes)}`);
  const type = (item.type || "").trim();
  if (type) lines.push(`CATEGORIES:${icsEscape(type)}`);
  for (const offset of ALARM_OFFSETS_MS) {
    const triggerAt = new Date(due.getTime() + offset);
    // Skip an alarm already in the past (e.g. an item due in 2 hours)
    if (triggerAt.getTime() <= Date.now()) continue;
    const label = offset === ALARM_OFFSETS_MS[0] ? "1 day before" : "3 hours before";
    lines.push(
      "BEGIN:VALARM",
      `ACTION:DISPLAY`,
      `DESCRIPTION:${icsEscape(`Reminder: ${itemFullTitle(item)} (${label})`)}`,
      `TRIGGER;VALUE=DATE-TIME:${icsUtcStamp(triggerAt)}`,
      "END:VALARM"
    );
  }
  lines.push("END:VEVENT");
  return lines.map(icsFoldLine).join("\r\n");
}

function icsCalendarFor(itemList, name) {
  const events = itemList.map(icsEventFor).join("\r\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DueDue//Assignment Tracker//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${icsEscape(name)}`,
    ...events.split("\r\n"),
    "END:VCALENDAR",
  ].join("\r\n");
}

function downloadIcs(itemList, fileName, calendarName) {
  const blob = new Blob([icsCalendarFor(itemList, calendarName)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Opens Google Calendar's template pre-filled with title, due date/time and notes
function openGoogleCalendar(item) {
  const due = getDue(item);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: itemFullTitle(item),
    dates: `${icsUtcStamp(due)}/${icsUtcStamp(new Date(due.getTime() + 30 * 60 * 1000))}`,
  });
  if (item.notes) params.set("details", item.notes);
  if (item.type) params.set("location", item.type);
  window.open(
    `https://calendar.google.com/calendar/render?${params.toString()}`,
    "_blank",
    "noopener"
  );
}

// ---------- Group reminder message (Settings > Reminders) ----------
// One editable template for the WhatsApp "Remind group" message, with
// language presets. Placeholders: {subject} {title} {due} {daysleft}.
// {due} and {daysleft} are written in the template's language.
const GM_KEY = "assignmentTrackerGroupMessage";
const GM_MAX_CHARS = 500;

const GM_PRESETS = {
  en: {
    label: "English",
    // "3 days" / "3 days left" style for {daysleft}
    daysLeft: (n) => `${n} day${n === 1 ? "" : "s"}`,
    daysLeftIn: (n) => `${n} day${n === 1 ? "" : "s"} left`,
    template:
      "📌 Reminder: {subject} {title} is due {due} ({daysleft}). Let's finish our parts! — sent from DueDue",
  },
  ms: {
    label: "Bahasa Melayu",
    daysLeft: (n) => `${n} hari`,
    daysLeftIn: (n) => `tinggal ${n} hari`,
    template:
      "📌 Peringatan: {subject} {title} perlu dihantar {due} (tinggal {daysleft}). Jom siapkan bahagian masing-masing! — dari DueDue",
  },
  zh: {
    label: "中文",
    daysLeft: (n) => `${n}天`,
    daysLeftIn: (n) => `还剩 ${n}天`,
    template:
      "📌 提醒：{subject} {title} 在 {due} 截止（还剩 {daysleft}）。大家加油完成自己的部分！— 来自 DueDue",
  },
};

// Detects the template's language so {daysleft} is written in that language
// ("3 days" / "3 hari" / "3天"). Falls back to English.
function gmLangOf(template) {
  if (/[一-鿿]/.test(template)) return "zh";
  if (/\b(hari|tinggal|dihantar|peringatan|masing)\b/i.test(template)) return "ms";
  if (/\b(days|left|due|reminder)\b/i.test(template)) return "en";
  return "en";
}

function loadGroupMessage() {
  const saved = localStorage.getItem(GM_KEY);
  if (saved && saved.trim()) return saved;
  return GM_PRESETS.en.template; // default: English template
}

let groupMessage = loadGroupMessage();

function saveGroupMessage() {
  localStorage.setItem(GM_KEY, groupMessage);
}

// Fills the template with a real item's values. {daysleft} uses the template's
// language, e.g. "3 days" / "3 hari" / "3天"; overdue items say that instead.
function fillGroupMessage(item, template) {
  const lang = GM_PRESETS[gmLangOf(template)] ? gmLangOf(template) : "en";
  const presets = GM_PRESETS[lang];
  const due = formatDueShort(item);
  let daysleft;
  if (item.done) {
    daysleft = { en: "done", ms: "selesai", zh: "已完成" }[lang];
  } else if (getDue(item) < Date.now()) {
    const days = Math.max(1, Math.floor((Date.now() - getDue(item)) / 86400000));
    daysleft = { en: `${days} day${days === 1 ? "" : "s"} overdue`, ms: `terlewat ${days} hari`, zh: `已逾期${days}天` }[lang];
  } else {
    daysleft = presets.daysLeft(daysLeft(item));
  }
  return template
    .replace(/\{subject\}/g, subjectLabel(item.subject))
    .replace(/\{title\}/g, item.title || "")
    .replace(/\{due\}/g, due)
    .replace(/\{daysleft\}/g, daysleft);
}

// wa.me share link with the reminder message built from the saved template
function whatsappHref(item, message) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

// Header button: one .ics with every not-done item due within the next 60 days
function addAllToCalendar() {
  const now = new Date();
  const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const upcoming = items
    .filter((i) => !i.done && getDue(i) >= now && getDue(i) <= in60Days)
    .sort((a, b) => getDue(a) - getDue(b));

  if (upcoming.length === 0) {
    alert("Nothing to add — no unfinished assignments due in the next 60 days.");
    return;
  }
  downloadIcs(upcoming, "duedue-assignments.ics", "DueDue assignments");
}

function createIcon(name, title, ariaLabel, onClick) {
  const button = document.createElement("button");
  button.className = "icon-btn";
  button.title = title;
  button.setAttribute("aria-label", ariaLabel);
  button.addEventListener("click", onClick);
  button.append(createIconSvg(name));
  return button;
}

// Simple black line icons (16x16, stroke = currentColor)
const ICON_PATHS = {
  pencil:
    '<path d="M11.3 2.2c.5-.5 1.2-.5 1.7 0l.8.8c.5.5.5 1.2 0 1.7L5.1 13.4l-2.5.5.5-2.5 8.2-9.2z" fill="none" stroke-width="1.5"/>',
  trash:
    '<path d="M2.5 4h11M6.5 2h3M4 4l.7 9.3c0 .4.4.7.8.7h4c.4 0 .8-.3.8-.7L11 4M6.5 7v4M9.5 7v4" fill="none" stroke-width="1.5"/>',
  bell:
    '<path d="M8 2C5.8 2 4.4 3.8 4.4 6.2v3L3 11.5h10l-1.4-2.3v-3C11.6 3.8 10.2 2 8 2z" fill="none" stroke-width="1.5"/>' +
    '<path d="M6.5 13a1.5 1.5 0 0 0 3 0" fill="none" stroke-width="1.5"/>',
  whatsapp:
    '<path d="M8 2.3a5.6 5.6 0 0 0-4.8 8.4L2.4 13.6l3-.8A5.6 5.6 0 1 0 8 2.3z" fill="none" stroke-width="1.5"/>' +
    '<path d="M9.8 5.9c.3.4.2 1-.2 1.3l-.4.4c.2.5.6 1 1.1 1.2l.4-.4c.4-.4 1-.4 1.3 0l.2.3c.3.4.2 1-.2 1.3-.5.4-1.2.5-1.8.2-1-.5-1.9-1.3-2.4-2.3-.3-.6-.2-1.3.2-1.8l.4-.4c.4-.3 1-.2 1.4.2z" fill="none" stroke-width="1.2"/>',
  gcal:
    '<rect x="2.5" y="3.5" width="11" height="10" rx="1" fill="none" stroke-width="1.5"/>' +
    '<path d="M2.5 6.5h11M5.5 2v2M10.5 2v2" fill="none" stroke-width="1.5"/>',
  phone:
    '<rect x="5" y="2" width="6" height="12" rx="1" fill="none" stroke-width="1.5"/>' +
    '<path d="M7.3 12.2h1.4" fill="none" stroke-width="1.5"/>',
};

// Per-icon tints (edit = wood brown, delete = cyan); hover keeps the theme yellow
const ICON_COLORS = { pencil: "#A0693B", trash: "#00796B" };

function createIconSvg(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", ICON_COLORS[name] || "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = ICON_PATHS[name] || "";
  return svg;
}

// ---------- Compact card ----------
// Collapsed: ONE compact row — top: color square + bold subject code + type
// pill; bold title (max 2 lines); due date/time; one line of notes | days-left
// number (28px) with a solid label | check circle far right. A colored stripe
// on the left edge always shows the SUBJECT color; urgency (overdue / 3 days
// or less) shows only in the days-left label. Tapping the card expands full
// notes, steps, Remind (bell), Edit and Delete.
function createCard(item) {
  const li = document.createElement("li");
  li.className = "item";

  // Left stripe in the subject's color
  li.style.setProperty("--stripe-color", subjectColor(item.subject));

  // Urgency classes drive ONLY the days-left label colors
  const dueMs = getDue(item) - Date.now();
  if (!item.done && dueMs < 0) li.classList.add("due-red");
  else if (!item.done && dueMs <= 3 * 24 * 60 * 60 * 1000) li.classList.add("due-soon");

  // Far right: empty round check circle (light grey border)
  const checkBtn = document.createElement("button");
  checkBtn.className = "check-btn" + (item.done ? " checked" : "");
  checkBtn.textContent = "✓";
  checkBtn.title = item.done ? "Mark as not done" : "Mark as done";
  checkBtn.setAttribute("aria-label", `Mark "${item.title}" as ${item.done ? "not done" : "done"}`);
  checkBtn.addEventListener("click", () => toggleDone(item.id));

  // Middle: top row (color square + bold code + type pill), title, due, notes
  const body = document.createElement("div");
  body.className = "item-body";

  const meta = document.createElement("div");
  meta.className = "item-meta";
  const square = document.createElement("span");
  square.className = "subject-square";
  square.style.background = subjectColor(item.subject);
  meta.append(square);
  const codeEl = document.createElement("span");
  codeEl.className = "item-subject";
  codeEl.textContent = subjectLabel(item.subject);
  meta.append(codeEl);
  if (item.type) {
    const typeEl = document.createElement("span");
    typeEl.className = "item-type";
    typeEl.textContent = item.type;
    meta.append(typeEl);
  }

  const titleEl = document.createElement("div");
  titleEl.className = "item-title";
  titleEl.textContent = item.title;

  // Due date + time in dark grey under the title, visible on collapsed cards
  const whenEl = document.createElement("div");
  whenEl.className = "item-when";
  whenEl.textContent = formatDue(item);

  // Notes preview: one line with "…" on collapsed cards
  const notesEl = document.createElement("div");
  notesEl.className = "item-notes-preview";
  notesEl.textContent = item.notes || "";

  // "2/5 steps" + thin progress bar, once steps are saved on the item
  const steps = Array.isArray(item.steps) ? item.steps : [];
  if (steps.length > 0) {
    const doneCount = steps.filter((s) => s.done).length;
    const stepsEl = document.createElement("div");
    stepsEl.className = "item-steps";
    const stepsLabel = document.createElement("span");
    stepsLabel.className = "item-steps-label";
    stepsLabel.textContent = `${doneCount}/${steps.length} steps`;
    const bar = document.createElement("span");
    bar.className = "item-steps-bar";
    const fill = document.createElement("span");
    fill.className = "item-steps-fill";
    fill.style.width = `${Math.round((doneCount / steps.length) * 100)}%`;
    bar.append(fill);
    stepsEl.append(stepsLabel, bar);
    body.append(meta, titleEl, whenEl, notesEl, stepsEl);
  } else {
    body.append(meta, titleEl, whenEl, notesEl);
  }

  const details = document.createElement("div");
  details.className = "item-details";
  const dateEl = document.createElement("div");
  dateEl.className = "item-date";
  dateEl.textContent = formatDue(item);
  details.append(dateEl);
  if (item.notes) {
    const notesEl = document.createElement("div");
    notesEl.className = "notes";
    notesEl.textContent = item.notes;
    details.append(notesEl);
  }
  // Summary of the source this deadline came from (AI-added items only)
  if (item.summary) {
    const sumEl = document.createElement("div");
    sumEl.className = "notes item-summary";
    sumEl.textContent = item.summary;
    details.append(sumEl);
    if (item.source_file || item.source_text) {
      const fromEl = document.createElement("div");
      fromEl.className = "item-summary-from";
      fromEl.textContent = `From: ${item.source_file || "pasted message"}`;
      details.append(fromEl);
    }
  }

  // Saved steps checklist (added by "Help me start")
  if (Array.isArray(item.steps) && item.steps.length > 0) {
    details.append(createCardSteps(item));
  } else if (!item.done) {
    // No steps yet -> offer to plan them
    const helpBtn = document.createElement("button");
    helpBtn.type = "button";
    helpBtn.className = "plan-help-btn";
    helpBtn.textContent = "✨ Help me start";
    helpBtn.title = "AI writes an outline, steps and a task split for this assignment";
    helpBtn.setAttribute("aria-label", `Help me start "${item.title}"`);
    helpBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openPlanModal(item);
    });
    details.append(helpBtn);
  }

  // Icon buttons inside the expanded card: Remind (bell), Edit, Delete — each
  // with a tiny label under it
  const actionsRow = document.createElement("div");
  actionsRow.className = "item-actions-row";

  const makeActionBtn = (iconName, label, title, ariaLabel, extraClass, onClick) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card-icon-btn" + (extraClass ? " " + extraClass : "");
    btn.title = title;
    btn.setAttribute("aria-label", ariaLabel);
    const icon = document.createElement("span");
    icon.className = "card-icon-btn-icon";
    icon.append(createIconSvg(iconName));
    const labelEl = document.createElement("span");
    labelEl.className = "card-icon-btn-label";
    labelEl.textContent = label;
    btn.append(icon, labelEl);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
    return btn;
  };

  const remindBtn = makeActionBtn(
    "bell",
    "Remind",
    "Reminders",
    `Reminders for "${item.title}"`,
    "",
    () => openRemindSheet(item)
  );

  const editBtn = makeActionBtn(
    "pencil",
    "Edit",
    "Edit",
    `Edit "${item.title}"`,
    "",
    () => startEdit(item.id)
  );

  const deleteBtn = makeActionBtn(
    "trash",
    "Delete",
    "Delete",
    `Delete "${item.title}"`,
    "card-icon-btn-danger",
    () => {
      if (confirm(`Delete "${item.title}"?`)) deleteItem(item.id);
    }
  );

  actionsRow.append(remindBtn, editBtn, deleteBtn);
  details.append(actionsRow);

  // Steps/progress come first in the body, then the expandable details
  body.append(details);

  // Right: days left — big bold number with a solid label under it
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
    if (ms < 0) {
      // Overdue: red "DAYS LATE" with white text
      const days = Math.floor(-ms / (24 * 60 * 60 * 1000));
      big.textContent = days >= 1 ? `${days}` : "!";
      label.textContent = "DAYS LATE";
    } else if (ms < 60 * 60 * 1000) {
      const mins = Math.floor(ms / 60000);
      big.textContent = `${mins}`;
      label.textContent = "MIN LEFT";
    } else if (ms < 24 * 60 * 60 * 1000) {
      const hours = Math.floor(ms / (60 * 60 * 1000));
      big.textContent = `${hours}`;
      label.textContent = "H LEFT";
    } else {
      big.textContent = `${daysLeft(item)}`;
      label.textContent = "DAYS LEFT";
    }
    due.append(big, label);
  }

  li.append(body, due, checkBtn);

  // Tap the card -> expand (only one card open at a time); tap again to
  // collapse. Buttons inside stop their own propagation.
  li.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    const wasExpanded = li.classList.contains("expanded");
    document.querySelectorAll(".item.expanded").forEach((el) => el.classList.remove("expanded"));
    if (!wasExpanded) li.classList.add("expanded");
  });

  return li;
}

// ---------- Remind bottom sheet (the card's bell) ----------
// Slides up from the bottom like the other popups, so nothing is ever clipped
// by the card: "Google Calendar", "Phone calendar (.ics)" and "Remind group
// on WhatsApp". Closes via the back gesture, ✕, the dark background or
// picking an option.
let remindSheetItem = null;

function remindSheetOption(iconName, label, description, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "remind-menu-option";

  const icon = document.createElement("span");
  icon.className = "remind-menu-icon";
  icon.append(createIconSvg(iconName));

  const text = document.createElement("span");
  text.className = "remind-menu-text";
  const main = document.createElement("span");
  main.textContent = label;
  const sub = document.createElement("span");
  sub.className = "remind-menu-sub";
  sub.textContent = description;
  text.append(main, sub);

  btn.append(icon, text);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeRemindSheet();
    onClick();
  });
  return btn;
}

function openRemindSheet(item) {
  remindSheetItem = item;
  remindSheetSub.textContent = itemFullTitle(item);
  remindSheetOptions.innerHTML = "";
  remindSheetOptions.append(
    remindSheetOption("gcal", "Google Calendar", "Open a pre-filled event", () =>
      openGoogleCalendar(item)
    ),
    remindSheetOption("phone", "Phone calendar (.ics)", "Download with 2 alarms", () =>
      downloadIcs([item], `duedue-${item.id}.ics`, itemFullTitle(item))
    ),
    remindSheetOption("whatsapp", "Remind group on WhatsApp", "Send your group reminder message", () =>
      openWhatsAppPreview(item)
    )
  );
  remindSheetOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  pushLayer("remind-sheet");
}

function closeRemindSheet() {
  if (!remindSheetOverlay.classList.contains("hidden")) popTo("remind-sheet");
  remindSheetOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  remindSheetItem = null;
}

remindSheetClose.addEventListener("click", closeRemindSheet);
remindSheetOverlay.addEventListener("click", (e) => {
  if (e.target === remindSheetOverlay) closeRemindSheet();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !remindSheetOverlay.classList.contains("hidden")) closeRemindSheet();
});

// ---------- WhatsApp preview: edit the filled message once before sending ----------
// The saved template filled with the item's values; one last edit chance in a
// popup, then "Open WhatsApp" sends whatever is in the box.
let waPreviewItem = null;

function openWhatsAppPreview(item) {
  waPreviewItem = item;
  waPreviewText.value = fillGroupMessage(item, groupMessage);
  waPreviewOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  pushLayer("wa-preview");
}

function closeWhatsAppPreview() {
  if (!waPreviewOverlay.classList.contains("hidden")) popTo("wa-preview");
  waPreviewOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  waPreviewItem = null;
}

waPreviewClose.addEventListener("click", closeWhatsAppPreview);
waPreviewCancel.addEventListener("click", closeWhatsAppPreview);
waPreviewOverlay.addEventListener("click", (e) => {
  if (e.target === waPreviewOverlay) closeWhatsAppPreview();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !waPreviewOverlay.classList.contains("hidden")) closeWhatsAppPreview();
});

waPreviewSend.addEventListener("click", () => {
  const message = (waPreviewText.value || "").trim();
  if (!message) {
    waPreviewText.focus();
    return;
  }
  window.open(whatsappHref(waPreviewItem, message), "_blank", "noopener");
  closeWhatsAppPreview();
});

addAllBtn.addEventListener("click", addAllToCalendar);

// ---------- Group reminder message editor (Settings > Reminders) ----------
// Language presets load a ready template; typing edits it live. The preview
// fills the placeholders with a real upcoming item (falls back to a made-up
// one when the list is empty). Save writes it to localStorage.
let gmOriginal = ""; // the template as it was when the editor opened

// The item shown in the live preview: the next unfinished one by due date,
// else any item, else a small example item
function gmPreviewItem() {
  const open = items.filter((i) => !i.done).sort((a, b) => getDue(a) - getDue(b));
  const chosen = open[0] || items[0];
  if (chosen) return chosen;
  return {
    subject: "KOM3403",
    title: "Assignment 2",
    date: addDays(todayStr(), 3),
    time: "",
  };
}

function refreshGmPreview() {
  gmPreview.textContent = fillGroupMessage(gmPreviewItem(), gmText.value);
}

function openGroupMsgEditor() {
  gmOriginal = groupMessage;
  gmText.value = groupMessage;
  refreshGmPreview();
  groupMsgOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  pushLayer("group-msg");
}

function closeGroupMsgEditor() {
  if (!groupMsgOverlay.classList.contains("hidden")) popTo("group-msg");
  groupMsgOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

groupMsgBtn.addEventListener("click", openGroupMsgEditor);
groupMsgClose.addEventListener("click", closeGroupMsgEditor);
gmCancel.addEventListener("click", closeGroupMsgEditor);
groupMsgOverlay.addEventListener("click", (e) => {
  if (e.target === groupMsgOverlay) closeGroupMsgEditor();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !groupMsgOverlay.classList.contains("hidden")) closeGroupMsgEditor();
});

// Presets: tap one -> its template replaces the text (still editable)
gmPresetRow.querySelectorAll(".gm-preset").forEach((btn) => {
  btn.addEventListener("click", () => {
    gmText.value = GM_PRESETS[btn.dataset.lang].template;
    refreshGmPreview();
    gmText.focus();
  });
});

// Live preview while typing; also caps the length
gmText.addEventListener("input", () => {
  if (gmText.value.length > GM_MAX_CHARS) {
    gmText.value = gmText.value.slice(0, GM_MAX_CHARS);
  }
  refreshGmPreview();
});

gmSave.addEventListener("click", () => {
  const value = gmText.value.trim();
  if (!value) {
    gmText.focus();
    return;
  }
  groupMessage = value;
  saveGroupMessage();
  closeGroupMsgEditor();
  showSavedToast();
});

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

  // Row 2: "Fri, 4 Dec · Week 8" (the week on a light yellow pill)
  dayNameEl.textContent = now.toLocaleDateString(undefined, { weekday: "short" });
  bigDayEl.textContent = now.getDate();
  monthNameEl.textContent = now.toLocaleDateString(undefined, { month: "short" });

  // Row 2: "Fri, 4 Dec · Week 8"; without a semester the "·" + pill are
  // replaced by a small grey "Set your semester" link
  const week = semesterWeekOn(todayStr());
  if (week) {
    headerWeekEl.textContent = week.isBreak ? "Mid-sem break" : `Week ${week.week}`;
    headerWeekEl.classList.remove("hidden");
    headerDateSep.classList.remove("hidden");
    setSemesterLink.classList.add("hidden");
  } else if (semester) {
    // Saved semester but today is outside it (before Week 1 or after the
    // last teaching week): keep the date clean, no link needed
    headerWeekEl.classList.add("hidden");
    headerDateSep.classList.add("hidden");
    setSemesterLink.classList.add("hidden");
  } else {
    headerWeekEl.classList.add("hidden");
    headerDateSep.classList.add("hidden");
    setSemesterLink.classList.remove("hidden");
  }

  // Row 3: due-this-week chip, then overdue / all-caught-up chip
  const endOf7Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59, 59, 999);

  // "Due soon": due within the next 7 days, overdue-not-done items included
  const dueThisWeek = items.filter((i) => !i.done && getDue(i) <= endOf7Days).length;
  const overdue = items.filter(isOverdue).length;

  dueWeekChipEl.textContent = `${dueThisWeek} due this week`;
  if (overdue > 0) {
    overdueChipEl.textContent = `${overdue} overdue`;
    overdueChipEl.classList.remove("all-caught-up");
  } else {
    overdueChipEl.textContent = "✓ All caught up";
    overdueChipEl.classList.add("all-caught-up");
  }

  // Same overdue count as the red badge on the List nav button
  if (overdue > 0) {
    navOverdueBadgeEl.textContent = overdue;
    navOverdueBadgeEl.classList.remove("hidden");
  } else {
    navOverdueBadgeEl.classList.add("hidden");
  }

  // Mirror the week pill / "Set your semester" link into the sticky header
  renderCompactHeader(week);
}

// ---------- Compact sticky header ----------
// Shows while the page is scrolled past the full header (about 120px); hides
// again at the top. The week pill / "Set your semester" link mirror the full
// header's state, refreshed by renderHeader().
compactSettingsBtn.addEventListener("click", () => openSemesterModal());

function updateCompactHeaderVisibility() {
  const show = window.scrollY > 120;
  compactHeader.classList.toggle("hidden", !show);
}

window.addEventListener(
  "scroll",
  () => requestAnimationFrame(updateCompactHeaderVisibility),
  { passive: true }
);

function renderCompactHeader(week) {
  if (week) {
    compactWeekEl.textContent = week.isBreak ? "Mid-sem break" : `Week ${week.week}`;
    compactWeekEl.classList.remove("hidden");
    compactSetSemesterLink.classList.add("hidden");
  } else {
    compactWeekEl.classList.add("hidden");
    // No semester saved at all -> offer the link; semester saved but today is
    // outside it -> show nothing (same rule as the full header)
    compactSetSemesterLink.classList.toggle("hidden", !!semester);
  }
}

compactSetSemesterLink.addEventListener("click", () => openSemesterModal());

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
  btn.addEventListener("click", () => {
    if (btn.dataset.tab === "calendar" && activeTab !== "calendar") {
      pushLayer("tab-calendar");
    } else if (btn.dataset.tab === "list" && activeTab === "calendar") {
      // Leaving the Calendar tab directly: drop its back entry too
      popTo("tab-calendar");
    }
    switchTab(btn.dataset.tab);
  })
);

// ---------- Modal (popup form) ----------
function openModal() {
  modalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  if (!editingId) fields.date.value = fields.date.value || todayStr();
  fields.subject.focus();
  pushLayer("form");
}

function closeModal() {
  if (!modalOverlay.classList.contains("hidden")) popTo("form");
  modalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  cancelEdit();
}

fab.addEventListener("click", () => {
  const wasHidden = fabMenu.classList.contains("hidden");
  if (wasHidden) {
    fabMenu.classList.remove("hidden");
    pushLayer("fab-menu");
  } else {
    closeFabMenu();
  }
  fab.setAttribute("aria-expanded", String(wasHidden));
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
  if (!fabMenu.classList.contains("hidden")) popTo("fab-menu");
  fabMenu.classList.add("hidden");
  fab.setAttribute("aria-expanded", "false");
}

// Empty-state card: same two flows as the + menu, minus the menu
emptyAiBtn.addEventListener("click", () => {
  closeFabMenu();
  openAiModal();
});

emptyTypeBtn.addEventListener("click", () => {
  closeFabMenu();
  cancelEdit();
  openModal();
});

emptySemesterLink.addEventListener("click", () => openSemesterModal());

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
  if (!planModalOverlay.classList.contains("hidden")) closePlanModal();
  if (tourStep !== -1) endTour();
  if (!semesterModalOverlay.classList.contains("hidden")) closeSemesterModal();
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
    subject: normalizeSubject(fields.subject.value),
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
    // Never save an exact duplicate (same subject, date, similar title)
    if (items.some((i) => isDuplicateItem(i, data))) {
      alert("That assignment is already in your list (same subject, date and title).");
      return;
    }
    items.push({ id: uid(), done: false, ...data });
  }
  saveItems();
  assignMissingSubjectColors(); // a brand-new subject gets the next free color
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
  pushLayer("ai");
}

function closeAiModal() {
  if (!aiModalOverlay.classList.contains("hidden")) popTo("ai");
  aiModalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

function showAiStep(step) {
  const wasReview = !aiStepReview.classList.contains("hidden");
  const nowReview = step === "review";
  if (nowReview && !wasReview) pushLayer("ai-review");
  if (wasReview && !nowReview && step === "paste") popTo("ai-review");
  aiStepPaste.classList.toggle("hidden", step !== "paste");
  aiStepLoading.classList.toggle("hidden", step !== "loading");
  aiStepReview.classList.toggle("hidden", step !== "review");
}

// ---------- Settings popup (phone-style grouped list) ----------
// SEMESTER rows update instantly (no Save button): every change is saved to
// localStorage right away, followed by a small "Saved" pill. Tapping a row
// toggles its inline editor.
function openSemesterModal() {
  semesterModalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  hideSemLoading();
  hideSemPicker();
  showSemError("");
  closeAllSemEditors();
  refreshSemesterRows();
  pushLayer("semester");
}

function closeSemesterModal() {
  if (!semesterModalOverlay.classList.contains("hidden")) popTo("semester");
  semesterModalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  closeAllSemEditors();
}

semesterBtn.addEventListener("click", () => openSemesterModal());
setSemesterLink.addEventListener("click", () => openSemesterModal());

semesterModalClose.addEventListener("click", closeSemesterModal);

semesterModalOverlay.addEventListener("click", (e) => {
  if (e.target === semesterModalOverlay) closeSemesterModal();
});

// "Saved" pill: floats near the bottom of the viewport, fades out on its own
let savedToastTimer = null;
function showSavedToast() {
  savedToast.classList.remove("hidden");
  savedToast.classList.remove("saved-toast-out");
  clearTimeout(savedToastTimer);
  savedToastTimer = setTimeout(() => {
    savedToast.classList.add("saved-toast-out");
    setTimeout(() => savedToast.classList.add("hidden"), 350);
  }, 1200);
}

// ---- Row rendering: the value shown on each grouped-list row ----
function aiDateLabelYear(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function semBreakValueLabel() {
  if (!semester || !semester.break_start) return "None";
  return `${aiDateLabel(semester.break_start)} · ${semester.break_weeks} wk`;
}

function refreshSemesterRows() {
  const week1El = semRows.week1.querySelector(".settings-row-value");
  const breakEl = semRows.break.querySelector(".settings-row-value");
  const teachEl = semRows.teaching.querySelector(".settings-row-value");
  week1El.textContent = semester ? aiDateLabelYear(semester.week1_start) : "Not set";
  breakEl.textContent = semBreakValueLabel();
  teachEl.textContent = semester ? `${semester.teaching_weeks}` : `${DEFAULT_TEACHING_WEEKS}`;
  updateSemYearWarning();
}

// ---- Inline editors: tapping a row toggles it open/closed ----
function openSemEditor(name) {
  closeAllSemEditors();
  // Prefill from the saved semester
  if (semester) {
    if (name === "week1") semWeek1Input.value = semester.week1_start;
    if (name === "break") {
      setSemBreakOn(!!semester.break_start);
      semBreakInput.value = semester.break_start || "";
      semBreakWeeksInput.value = semester.break_start ? semester.break_weeks : 1;
    }
    if (name === "teaching") semTeachingWeeksInput.value = semester.teaching_weeks;
  } else if (name === "break") {
    setSemBreakOn(false);
    semBreakInput.value = "";
    semBreakWeeksInput.value = 1;
  }
  semEditors[name].classList.remove("hidden");
  semRows[name].setAttribute("aria-expanded", "true");
  const input = semEditors[name].querySelector("input");
  if (input) input.focus();
}

function closeSemEditor(name) {
  semEditors[name].classList.add("hidden");
  semRows[name].setAttribute("aria-expanded", "false");
}

function closeAllSemEditors() {
  for (const name of Object.keys(semEditors)) closeSemEditor(name);
}

Object.keys(semRows).forEach((name) => {
  semRows[name].addEventListener("click", () => {
    if (!semEditors[name].classList.contains("hidden")) closeSemEditor(name);
    else openSemEditor(name);
  });
});

document.querySelectorAll(".sem-editor-done").forEach((btn) => {
  btn.addEventListener("click", () => closeSemEditor(btn.dataset.editor));
});

// The current editor state -> a semester object (or null when nothing valid)
function semesterFromEditors() {
  const week1 = semWeek1Input.value;
  if (!isValidSemester({ week1_start: week1 })) return null;
  const hasBreak = semHasBreakBtn.getAttribute("aria-checked") === "true";
  const breakStart = hasBreak ? semBreakInput.value || "" : "";
  const breakWeeks = breakStart ? Math.min(Math.max(parseInt(semBreakWeeksInput.value, 10) || 1, 1), 8) : 0;
  const teachingWeeks = Math.min(
    Math.max(parseInt(semTeachingWeeksInput.value, 10) || DEFAULT_TEACHING_WEEKS, 1),
    30
  );
  return {
    week1_start: week1,
    break_start: breakStart,
    break_weeks: breakWeeks,
    teaching_weeks: teachingWeeks,
  };
}

// Instant save: the editor inputs write through to localStorage on every
// change, as long as Week 1 is a valid Monday. A bad Monday is flagged in
// place instead of blocking the editor.
function liveSaveSemester() {
  const week1 = semWeek1Input.value;
  const valid = isValidSemester({ week1_start: week1 });
  const isMonday = valid && new Date(`${week1}T00:00:00`).getDay() === 1;
  semWeek1Input.classList.toggle("sem-date-warn", !!week1 && (!valid || !isMonday));

  const sem = semesterFromEditors();
  if (sem) {
    if (sem.break_start && new Date(`${sem.break_start}T00:00:00`) < new Date(`${sem.week1_start}T00:00:00`)) {
      showSemError("The break can't start before Week 1.");
      semBreakInput.classList.add("sem-date-warn");
      return;
    }
    semBreakInput.classList.remove("sem-date-warn");
    showSemError("");
    semester = sem;
    saveSemester(semester);
    localStorage.setItem(SEMESTER_SEEN_KEY, "1");
    refreshSemesterRows();
    showSavedToast();
    render();
  } else if (week1 && !isMonday && valid) {
    showSemError("Week 1 start must be a Monday. Pick the Monday of your first teaching week.");
  } else {
    showSemError("");
  }
}

[semWeek1Input, semBreakInput, semBreakWeeksInput, semTeachingWeeksInput].forEach((input) => {
  input.addEventListener("input", liveSaveSemester);
  input.addEventListener("change", liveSaveSemester);
});

// "Has mid-semester break" switch: off = no break, 0 break weeks
function setSemBreakOn(on) {
  semHasBreakBtn.setAttribute("aria-checked", String(on));
  semBreakFields.classList.toggle("hidden", !on);
}

semHasBreakBtn.addEventListener("click", () => {
  setSemBreakOn(semHasBreakBtn.getAttribute("aria-checked") !== "true");
  liveSaveSemester();
});

// Clear: removes the break (same as the switch off, but one explicit tap)
semBreakClearBtn.addEventListener("click", () => {
  setSemBreakOn(false);
  semBreakInput.value = "";
  liveSaveSemester();
});

// Error line under the upload card ("Couldn't read the calendar...")
function showSemError(message) {
  semErrorMsg.textContent = message || "";
  semErrorMsg.classList.toggle("hidden", !message);
}

// Dates more than 1 year away from today: yellow warning + highlighted fields
function updateSemYearWarning() {
  if (!semester) {
    semYearWarning.classList.add("hidden");
    return;
  }
  const today = new Date(`${todayStr()}T00:00:00`);
  const far = (dateStr) =>
    !!dateStr && Math.abs(new Date(`${dateStr}T00:00:00`) - today) > 365 * 86400000;
  semYearWarning.classList.toggle("hidden", !(far(semester.week1_start) || far(semester.break_start)));
}

// Small red text button at the very bottom
semResetBtn.addEventListener("click", () => {
  if (!confirm("Reset your semester? Week numbers will disappear until you set it again.")) return;
  semester = null;
  localStorage.removeItem(SEMESTER_KEY);
  closeAllSemEditors();
  refreshSemesterRows();
  render();
});

function week1Day0(week1Str) {
  return new Date(`${week1Str}T00:00:00`);
}

// "Which semester are you in?": one tappable option per semester the AI found
function showSemPicker(semesters) {
  semPickerList.innerHTML = "";
  semesters.forEach((sem, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sem-picker-option";
    const name = document.createElement("span");
    name.className = "sem-picker-name";
    name.textContent = sem.name || `Semester ${index + 1}`;
    const sub = document.createElement("span");
    sub.className = "sem-picker-sub";
    sub.textContent = formatSemRange(sem);
    btn.append(name, sub);
    btn.addEventListener("click", () => applySemesterPick(sem));
    semPickerList.append(btn);
  });
  semStepPicker.classList.remove("hidden");
}

function hideSemPicker() {
  semStepPicker.classList.add("hidden");
}

function hideSemLoading() {
  semStepLoading.classList.add("hidden");
}

// Human-friendly "from 5 Oct · break 9 Nov (1 wk)" line under a picker option
function formatSemRange(sem) {
  const parts = [];
  if (sem.week1_start) parts.push(`from ${aiDateLabel(sem.week1_start)}`);
  if (sem.break_start) parts.push(`break ${aiDateLabel(sem.break_start)} (${sem.break_weeks || 1} wk)`);
  return parts.join(" · ") || "—";
}

// Tapping one semester: apply it instantly (every row updates + "Saved" pill)
function applySemesterPick(sem) {
  const hasBreak = !!sem.break_start;
  semester = {
    week1_start: sem.week1_start,
    break_start: hasBreak ? sem.break_start : "",
    break_weeks: hasBreak ? Math.min(Math.max(sem.break_weeks || 1, 1), 8) : 0,
    teaching_weeks: Math.min(Math.max(sem.teaching_weeks || DEFAULT_TEACHING_WEEKS, 1), 30),
  };
  saveSemester(semester);
  localStorage.setItem(SEMESTER_SEEN_KEY, "1");
  hideSemPicker();
  showSemError("");
  closeAllSemEditors();
  refreshSemesterRows();
  showSavedToast();
  render();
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
// Source text kept with each deadline added from a message/file (the next
// feature will use it)
const MAX_SOURCE_CHARS = 15000;

// The text + file name behind the current AI results, saved with every
// deadline added from them. Reset whenever a new search starts.
let aiSource = { text: "", fileName: "" };

// "Week 4" / "Minggu 4" / "M7" / "M-7" / "M2" in the text: week numbers need
// the semester dates to resolve. Word boundaries keep "Weekday" or "AM7"
// from counting; the M-form only matches a standalone "M<digits>" token.
function mentionsWeek(text) {
  const t = text || "";
  if (/\b(week|minggu)\b[\s:.-]*\d+\b/i.test(t)) return true;
  if (/\bm\s*[-:]?\s*\d+\b/i.test(t)) return true;
  return false;
}

// Week-number warning shown in the AI review step. The user can set the
// semester right from it, then come back and search again.
const aiWeekWarning = document.getElementById("ai-week-warning");
const aiWeekSettingsBtn = document.getElementById("ai-week-settings-btn");

function showAiWeekWarning() {
  aiReviewMsg.textContent = "";
  aiPreviewList.innerHTML = "";
  aiSummaryBox.classList.add("hidden");
  aiAddBtn.classList.add("hidden");
  aiPdfNote.classList.add("hidden");
  aiWeekWarning.classList.remove("hidden");
  showAiStep("review");
}

function hideAiWeekWarning() {
  aiWeekWarning.classList.add("hidden");
}

// "Open semester settings" from the warning: keep the AI popup open behind
// the semester popup, so the same message/file can be searched again after.
aiWeekSettingsBtn.addEventListener("click", () => {
  hideAiWeekWarning();
  showAiStep("paste");
  openSemesterModal();
});

// No semester saved but the message/file references week numbers -> show the
// warning instead of guessing dates. Returns false when the caller should stop.
function ensureSemesterForAi(sourceText) {
  if (semester) return true;
  if (!mentionsWeek(sourceText)) return true;
  showAiWeekWarning();
  return false;
}

aiFindBtn.addEventListener("click", () => {
  const text = aiTextArea.value.trim();
  if (!text) {
    aiTextArea.focus();
    return;
  }
  if (!ensureSemesterForAi(text)) return;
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
  // Remember the source behind these results: the pasted/extracted text (up
  // to 15k chars) and the file name, saved with each deadline added from them.
  aiSource = {
    text: (payload.text || "").slice(0, MAX_SOURCE_CHARS),
    fileName: aiSelectedFile ? aiSelectedFile.name : "",
  };
  try {
    // text/plain, not application/json: Apps Script accepts it without CORS preflight
    const body = { ...payload, today: todayStr() };
    if (semester) body.semester = semester;
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Server replied ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    // New reply: {"summary":[...], "deadlines":[...], "source_text":"..."}.
    // Old deployments still return a plain array — both are accepted.
    const summary = Array.isArray(data.summary)
      ? data.summary.filter((s) => typeof s === "string" && s.trim()).slice(0, 5)
      : [];
    const found = Array.isArray(data) ? data : data.deadlines;
    if (!Array.isArray(found) || found.length === 0) {
      showAiError("No deadlines found in that message. Try pasting more of it, or check the wording.");
      return;
    }
    // Server-converted files: the extracted text comes back with the results
    if (typeof data.source_text === "string" && data.source_text) {
      aiSource.text = data.source_text.slice(0, MAX_SOURCE_CHARS);
    }
    renderAiPreview(found, summary);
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
  if (!file) return false;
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

  // Images can't be checked for week mentions up front: only require the
  // semester when one is actually needed (the upload flow below).
  showAiStep("loading");
  aiFindBtn.disabled = true;
  try {
    let payload;
    if (isImageFile(file)) {
      // Images: resize and send as base64 JPEG
      if (!ensureSemesterForAi(null)) return;
      aiLoadingText.textContent = "Reading image...";
      const { base64 } = await resizeImageToJpeg(file);
      payload = { image: base64 };
    } else {
      const ext = fileExtOf(file.name);
      if (ext === "pdf") {
        payload = await extractPdfPayload(file);
        if (payload.text && !ensureSemesterForAi(payload.text)) return;
      } else if (ext === "docx") {
        aiLoadingText.textContent = "Reading Word document...";
        await loadMammoth();
        const arrayBuffer = await file.arrayBuffer();
        const result = await window.mammoth.extractRawText({ arrayBuffer });
        const text = (result.value || "").trim();
        if (!text.replace(/\s+/g, "")) {
          throw new Error("no text found in this document");
        }
        if (!ensureSemesterForAi(text)) return;
        payload = { text };
      } else if (ext === "pptx") {
        const pptText = await extractPptxText(file);
        if (!ensureSemesterForAi(pptText)) return;
        payload = { text: pptText };
      } else {
        // Anything else: let the server convert it
        if (!ensureSemesterForAi(file.name)) return;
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

// ---------- Settings: upload academic calendar (PDF or image) ------
// Extracts the file's text in the browser (PDF via pdf.js, images skipped),
// then asks the AI for the semester dates with mode "semester". The AI
// returns EVERY semester it finds; the user taps theirs and it applies
// instantly (rows update + "Saved" pill).
async function handleSemesterUpload(file) {
  if (!file) return;

  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    showSemError(
      `That file is ${(file.size / (1024 * 1024)).toFixed(1)} MB — the limit is ${MAX_FILE_MB} MB. Enter the dates yourself, or try a smaller file.`
    );
    return;
  }

  hideSemPicker();
  showSemError("");
  semStepLoading.classList.remove("hidden");

  try {
    let payload = { mode: "semester" };
    if (isImageFile(file)) {
      semLoadingText.textContent = "Reading calendar image...";
      const { base64 } = await resizeImageToJpeg(file);
      payload = { mode: "semester", image: base64 };
    } else if (fileExtOf(file.name) === "pdf") {
      // Reuse the AI popup's PDF reader: text if it has any, else page images
      const pdfPayload = await extractPdfPayload(file);
      if (pdfPayload.text) {
        payload = { mode: "semester", text: pdfPayload.text };
      } else {
        payload = { mode: "semester", images: pdfPayload.images };
      }
    } else {
      throw new Error("only PDF or image files are supported");
    }

    semLoadingText.textContent = "Reading academic calendar...";

    const body = { ...payload, today: todayStr() };
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Server replied ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    // All semesters the AI found: [{name, week1_start, break_start, ...}]
    const semesters = Array.isArray(data) ? data : data.semesters;
    if (!Array.isArray(semesters) || semesters.length === 0 || !isValidSemester(semesters[0] || {})) {
      throw new Error("couldn't find the semester dates in that file");
    }

    if (semesters.length === 1) {
      applySemesterPick(semesters[0]);
    } else {
      showSemPicker(semesters);
    }
  } catch (err) {
    showSemError(
      `Couldn't read the calendar (${err.message || "network error"}). Enter the dates yourself, or try another file.`
    );
    hideSemPicker();
  } finally {
    hideSemLoading();
  }
}

semUploadBtn.addEventListener("click", () => semUploadInput.click());
semUploadInput.addEventListener("change", () => {
  handleSemesterUpload(semUploadInput.files[0]);
  semUploadInput.value = "";
});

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

// Ctrl+V while the AI popup is open: pasted on the whole document so
// screenshots work even when the textarea doesn't have focus.
document.addEventListener("paste", (e) => {
  if (aiModalOverlay.classList.contains("hidden")) return;
  if (aiStepPaste.classList.contains("hidden")) return;

  const clip = e.clipboardData;
  if (!clip) return;

  // Image in the clipboard (screenshot) -> treat exactly like an upload
  const clipItems = clip.items || [];
  for (const item of clipItems) {
    if (item.kind === "file" && /^image\//.test(item.type || "")) {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        handleUploadFile(file);
        return;
      }
    }
  }

  // Copied file (not an image) -> treat like an upload too
  for (const item of clipItems) {
    if (item.kind === "file") {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        handleUploadFile(file);
        return;
      }
    }
  }

  // Text in the clipboard: put it in the textarea like before
  const text = clip.getData("text");
  if (text && !aiTextArea.value.trim()) {
    e.preventDefault();
    aiTextArea.value = text;
    aiTextArea.focus();
  }
  // If the user pastes while focused in the textarea with existing text,
  // let the browser's default paste insert at the caret.
});

// Error / nothing found -> friendly message on the review step, "Try again" goes back
function showAiError(message) {
  aiReviewMsg.textContent = message;
  aiPreviewList.innerHTML = "";
  aiSummaryBox.classList.add("hidden");
  aiAddBtn.classList.add("hidden");
  aiPdfNote.classList.add("hidden");
  hideAiWeekWarning();
  showAiStep("review");
}

function resetAiPdfState() {
  aiPdfInput.value = "";
  aiPdfName.textContent = "";
  aiPdfNote.classList.add("hidden");
  aiSelectedFile = null;
  aiSource = { text: "", fileName: "" };
  renderFilePreview();
}

function renderAiPreview(found, summary) {
  hideAiWeekWarning();
  aiReviewMsg.textContent =
    found.length === 1
      ? "Found 1 deadline — check it before saving:"
      : `Found ${found.length} deadlines — check them before saving:`;
  aiAddBtn.classList.remove("hidden");
  aiPreviewList.innerHTML = "";

  // "What this file says": the AI's 3-5 bullet summary of the source
  aiSummaryList.innerHTML = "";
  if (summary && summary.length > 0) {
    summary.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line.trim();
      aiSummaryList.append(li);
    });
    aiSummaryBox.classList.remove("hidden");
  } else {
    aiSummaryBox.classList.add("hidden");
  }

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
  const hint = normalizeSubject(aiSubjectHint.value);
  return {
    // Keep the AI fields separate so edits only affect the preview
    subject: normalizeSubject(raw.subject) === "OTHER" ? hint : normalizeSubject(raw.subject),
    title: (raw.title || "").trim(),
    type,
    due_date: /^\d{4}-\d{2}-\d{2}$/.test(raw.due_date || "") ? raw.due_date : "",
    due_time: time,
    notes: (raw.notes || "").trim(),
  };
}

// "30 Nov" — short date for the "Update: 30 Nov → 7 Dec" badge
function aiDateLabel(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

// An AI row updates an existing item when the subject matches and the title
// is similar but the date differs — e.g. a lecturer moved a deadline.
function findUpdatableItem(candidate) {
  return items.find(
    (existing) =>
      normalizeSubject(existing.subject) === normalizeSubject(candidate.subject) &&
      titleSimilar(existing.title, candidate.title) &&
      (existing.date || "") !== (candidate.date || "")
  );
}

function createAiPreviewRow(item, index) {
  const li = document.createElement("li");
  li.className = "ai-preview-item";

  // Same subject + title but a different date -> an UPDATE of that item
  const updateMatch = item.due_date
    ? findUpdatableItem({ subject: item.subject, title: item.title, date: item.due_date })
    : null;

  // Exact match already saved -> unchecked by default + labeled
  const isDup = !updateMatch && items.some((existing) => isDuplicateItem(existing, {
    subject: item.subject,
    title: item.title,
    date: item.due_date,
  }));
  if (isDup) li.classList.add("ai-preview-dup");

  // Due date already in the past -> unchecked by default + labeled
  const isPast =
    item.due_date &&
    getDue({ date: item.due_date, time: item.due_time }) < new Date();
  if (isPast) li.classList.add("ai-preview-past");

  // Whole row header is one label: tap anywhere on it to (un)check
  const head = document.createElement("label");
  head.className = "ai-preview-head";

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "ai-check";
  // Updates, duplicates and past dates are all opt-in: the user ticks them
  check.checked = !updateMatch && !isDup && !isPast;

  // Color hint: same square as real cards, from the same subject-hash
  const swatch = document.createElement("span");
  swatch.className = "subject-swatch";
  swatch.style.background = subjectColor(item.subject);

  const headText = document.createElement("span");
  headText.className = "ai-preview-head-text";
  headText.textContent = item.title || "Untitled";

  head.append(check, swatch, headText);

  if (updateMatch) {
    const badge = document.createElement("span");
    badge.className = "ai-update-badge";
    // Old date first, then the new one, so the change is obvious at a glance
    badge.textContent = `Update: ${aiDateLabel(updateMatch.date)} → ${aiDateLabel(item.due_date)}`;
    badge.title =
      "Tick to move your existing deadline from the old date to the new one. Leave it unchecked to keep the old date.";
    head.append(badge);
    li.dataset.updateOf = updateMatch.id;
  }

  if (isDup) {
    const badge = document.createElement("span");
    badge.className = "ai-dup-badge";
    badge.textContent = "Already in your list";
    head.append(badge);
  }

  if (isPast) {
    const badge = document.createElement("span");
    badge.className = "ai-past-badge";
    badge.textContent = "Already past";
    head.append(badge);
  }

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

// "Add selected" -> turn checked preview rows into normal items; a row marked
// as an update overwrites its existing item instead of adding a duplicate
aiAddBtn.addEventListener("click", () => {
  const rows = [...aiPreviewList.querySelectorAll(".ai-preview-item")];
  let added = 0;
  let updated = 0;
  let skippedDups = 0;

  // Summary of the source, saved with every deadline added from it
  const summaryLines = [...aiSummaryList.querySelectorAll("li")].map((li) =>
    li.textContent.trim()
  );
  const sourceInfo = {
    summary: summaryLines.join("\n"),
    source_text: aiSource.text.slice(0, MAX_SOURCE_CHARS),
    source_file: aiSource.fileName,
  };

  rows.forEach((row) => {
    const check = row.querySelector(".ai-check");
    if (!check.checked) return;

    const get = (name) =>
      (row.querySelector(`[data-ai-field="${name}"]`) || {}).value || "";
    const dateVal = get("date");
    const titleVal = get("title").trim();
    if (!titleVal || !dateVal) return; // skip rows the user left incomplete

    const candidate = {
      subject: normalizeSubject(get("subject")),
      title: titleVal,
      date: dateVal,
      time: get("time") || "23:59",
      type: get("type"),
      notes: get("notes").trim(),
    };

    // The row was detected as a moved deadline -> update the existing item
    // (keeps its id, done state and color) with the new fields
    const updateOf = row.dataset.updateOf;
    if (updateOf) {
      const idx = items.findIndex((i) => i.id === updateOf);
      if (idx !== -1) {
        const old = items[idx];
        // Keep the old date visible in notes unless the AI already noted it
        const originallyNote = /^originally\s/i.test(candidate.notes)
          ? ""
          : `Originally ${aiDateLabel(old.date)}. `;
        items[idx] = {
          ...old,
          ...candidate,
          notes: (originallyNote + candidate.notes).trim(),
          ...sourceInfo,
        };
        updated++;
        return;
      }
    }

    // Never save an exact duplicate, even if the row was re-checked
    if (items.some((i) => isDuplicateItem(i, candidate))) {
      skippedDups++;
      return;
    }

    items.push({ id: uid(), done: false, ...candidate, ...sourceInfo });
    added++;
  });

  closeAiModal();
  if (added > 0 || updated > 0) {
    saveItems();
    assignMissingSubjectColors(); // new subjects get the next free colors
    aiTextArea.value = "";
    aiSubjectHint.value = "";
    resetAiPdfState();
    render();
  } else if (skippedDups > 0) {
    // Everything checked was already in the list
    showAiError("Nothing was added — those deadlines are already in your list.");
  } else {
    // Nothing valid selected: stay open so the user can fix things
    aiReviewMsg.textContent =
      "Nothing was added — every checked item needs at least a title and a date. Fix them below or try again.";
    aiAddBtn.classList.remove("hidden");
  }
});

// ---------- "Help me start" (AI plan: outline, steps, task split) ----------
// The expanded card's "✨ Help me start" button asks "Group or individual?",
// then "How many members?" (quick chips 2-8, "More…" types any count 2-30) and
// an optional member-names list (one per line or comma-separated; when given,
// the count follows the names and the plan uses real names, remembered per
// assignment). mode "plan" goes to the AI, which returns the outline + steps +
// who-does-what — splitting members into teams for groups bigger than 8.
// "Save steps" stores the steps on the item as a checklist; each step also
// shows on the calendar on its date.
const PLAN_MEMBERS_MIN = 2;
const PLAN_MEMBERS_MAX = 8; // quick chips; "More…" allows up to 30
const PLAN_MEMBERS_ABS_MAX = 30;

let planItem = null; // the item being planned (set when the popup opens)
let currentPlan = null; // { plan: {outline, steps, split}, groupSize }
let planNames = []; // member names for the current plan (empty = anonymous)

function openPlanModal(item) {
  planItem = item;
  currentPlan = null;
  planNames = [];
  planModalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  planAskMsg.textContent = "Group or individual?";
  planAskMsg.classList.remove("plan-ask-error");
  planMembersRow.classList.add("hidden");
  planMoreRow.classList.add("hidden");
  planNamesRow.classList.add("hidden");
  planNamesInput.value = "";
  renderPlanMembersChips();
  showPlanStep("ask");
  pushLayer("plan");
}

function closePlanModal() {
  if (!planModalOverlay.classList.contains("hidden")) popTo("plan");
  planModalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  planItem = null;
}

function showPlanStep(step) {
  planStepAsk.classList.toggle("hidden", step !== "ask");
  planStepLoading.classList.toggle("hidden", step !== "loading");
  planStepResult.classList.toggle("hidden", step !== "result");
}

// "2 3 4 5 6 7 8" chips + a "More…" button that types any count (2-30);
// picking one shows the member-names step before the plan request starts
function renderPlanMembersChips() {
  planMembersChips.innerHTML = "";
  for (let n = PLAN_MEMBERS_MIN; n <= PLAN_MEMBERS_MAX; n++) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "plan-member-chip";
    chip.textContent = n;
    chip.setAttribute("aria-label", `${n} members`);
    chip.addEventListener("click", () => showPlanNamesStep(n));
    planMembersChips.append(chip);
  }
  const more = document.createElement("button");
  more.type = "button";
  more.className = "plan-member-chip plan-member-more";
  more.textContent = "More…";
  more.setAttribute("aria-label", "Type a bigger group size");
  more.addEventListener("click", () => {
    planMoreRow.classList.remove("hidden");
    planMoreInput.value = "";
    planMoreInput.focus();
  });
  planMembersChips.append(more);
}

// The "More…" number input: 2-30 -> straight to the names step
planMoreGo.addEventListener("click", () => {
  const n = parseInt(planMoreInput.value, 10);
  if (isNaN(n) || n < PLAN_MEMBERS_MIN || n > PLAN_MEMBERS_ABS_MAX) {
    planMoreInput.focus();
    return;
  }
  planMoreRow.classList.add("hidden");
  showPlanNamesStep(n);
});

planMoreInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    planMoreGo.click();
  }
});

// Names step: optional member names, one per line or comma-separated. With
// names, the member count follows the names and the plan uses them; without,
// the picked count is used with "Member 1, Member 2…". Names remembered per
// assignment prefill the box.
function showPlanNamesStep(groupSize) {
  planMembersRow.classList.add("hidden");
  planMoreRow.classList.add("hidden");
  // Names saved on a previous plan for this item prefill the field
  const saved = planItem && Array.isArray(planItem.members) ? planItem.members : [];
  planNamesInput.value = saved.join("\n");
  planNamesRow.classList.remove("hidden");

  const go = () => {
    const names = parseMemberNames(planNamesInput.value);
    if (names.length > 0) {
      // The count follows the names when they are given
      requestPlan(planItem, names.length, names);
    } else {
      requestPlan(planItem, groupSize, []);
    }
  };
  planNamesGo.onclick = go;
  // Enter (without Shift) in the textarea also starts the plan
  planNamesInput.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      go();
    }
  };
  planNamesInput.focus();
}

// "Aiman, Siti\nWei Ling" -> ["Aiman", "Siti", "Wei Ling"], trimmed, no empties
function parseMemberNames(raw) {
  return String(raw || "")
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, PLAN_MEMBERS_ABS_MAX);
}

planChoiceIndividual.addEventListener("click", () => requestPlan(planItem, 1, []));
planChoiceGroup.addEventListener("click", () => {
  planMembersRow.classList.remove("hidden");
});

planModalClose.addEventListener("click", closePlanModal);
planModalOverlay.addEventListener("click", (e) => {
  if (e.target === planModalOverlay) closePlanModal();
});

// The AI must spread steps between today and 1 day before the due date; the
// client clamps every date into that window so a drifted reply still saves.
function clampStepDate(dateStr, item) {
  const min = todayStr();
  let max = addDays(item.date, -1);
  if (!max || max < min) max = min;
  let d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr || "") ? dateStr : min;
  if (d < min) d = min;
  if (d > max) d = max;
  return d;
}

function addDays(dateStr, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || "");
  if (!m) return "";
  const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  d.setDate(d.getDate() + days);
  const pad = (n) => (n < 10 ? "0" + n : String(n));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function requestPlan(item, groupSize, names = []) {
  if (!item) return;
  if (AI_URL === "PASTE_APPS_SCRIPT_URL_HERE") {
    planAskMsg.textContent =
      "The AI helper isn't set up yet — ask the app's owner to add the Apps Script URL in app.js.";
    planAskMsg.classList.add("plan-ask-error");
    return;
  }

  showPlanStep("loading");
  planLoadingText.textContent = "Writing your plan...";

  const body = {
    mode: "plan",
    today: todayStr(),
    title: item.title,
    subject: subjectLabel(item.subject),
    due_date: item.date,
    notes: item.notes || "",
    summary: item.summary || "",
    source_text: (item.source_text || "").slice(0, MAX_SOURCE_CHARS),
    group_size: groupSize,
  };
  if (names.length > 0) body.member_names = names;

  try {
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Server replied ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    const plan = normalizePlanReply(data, item);
    if (plan.steps.length === 0) {
      throw new Error("the AI didn't return any steps");
    }
    currentPlan = { plan, groupSize };
    planNames = names;
    renderPlanResult(item, plan, groupSize, names);
    showPlanStep("result");
  } catch (err) {
    planAskMsg.textContent = `Couldn't write the plan (${err.message || "network error"}). Pick again to retry.`;
    planAskMsg.classList.add("plan-ask-error");
    planMembersRow.classList.add("hidden");
    planNamesRow.classList.add("hidden");
    showPlanStep("ask");
  }
}

function normalizePlanReply(data, item) {
  const outline = (Array.isArray(data.outline) ? data.outline : [])
    .map((s) => String(s || "").trim())
    .filter(Boolean);
  const steps = (Array.isArray(data.steps) ? data.steps : [])
    .map((s) =>
      typeof s === "string"
        ? { title: s.trim(), date: clampStepDate("", item) }
        : {
            title: String((s && s.title) || "").trim(),
            date: clampStepDate(String((s && s.date) || ""), item),
          }
    )
    .filter((s) => s.title);
  const split = (Array.isArray(data.split) ? data.split : [])
    .map((m) => ({
      member: String((m && m.member) || "").trim(),
      tasks: (Array.isArray(m && m.tasks) ? m.tasks : [])
        .map((t) => String(t || "").trim())
        .filter(Boolean),
    }))
    .filter((m) => m.member && m.tasks.length > 0);
  return { outline, steps, split };
}

function renderPlanResult(item, plan, groupSize, names = []) {
  planResultContent.classList.remove("hidden");
  planErrorMsg.textContent = "";
  planIntro.textContent = `A plan to finish "${item.title}" before ${formatDueShort(item)}:`;

  planOutlineEl.innerHTML = "";
  plan.outline.forEach((line) => {
    const li = document.createElement("li");
    li.textContent = line;
    planOutlineEl.append(li);
  });

  planStepsEl.innerHTML = "";
  plan.steps.forEach((step) => {
    const li = document.createElement("li");
    li.className = "plan-step-row";
    const title = document.createElement("span");
    title.className = "plan-step-title";
    title.textContent = step.title;
    const date = document.createElement("span");
    date.className = "plan-step-date";
    date.textContent = aiDateLabel(step.date);
    li.append(title, date);
    planStepsEl.append(li);
  });

  // "Who does what" only exists for groups
  planSplitEl.innerHTML = "";
  if (groupSize > 1 && plan.split.length > 0) {
    planSplitSection.classList.remove("hidden");
    plan.split.forEach((m) => {
      const li = document.createElement("li");
      li.className = "plan-split-row";
      const name = document.createElement("span");
      name.className = "plan-split-member";
      name.textContent = m.member;
      const tasks = document.createElement("span");
      tasks.className = "plan-split-tasks";
      tasks.textContent = m.tasks.join(", ");
      li.append(name, tasks);
      planSplitEl.append(li);
    });
  } else {
    planSplitSection.classList.add("hidden");
  }
}

planSaveBtn.addEventListener("click", () => {
  if (!planItem || !currentPlan) return;
  const item = items.find((i) => i.id === planItem.id);
  if (!item) return;

  item.steps = currentPlan.plan.steps.map((s) => ({ title: s.title, date: s.date, done: false }));
  item.plan = {
    outline: currentPlan.plan.outline,
    split: currentPlan.plan.split,
    group_size: currentPlan.groupSize,
  };
  // Remember the member names for this assignment (used to prefill the next
  // "Help me start" and by the WhatsApp plan message)
  if (planNames.length > 0) item.members = planNames;
  else delete item.members;
  saveItems();
  closePlanModal();
  render();
});

// WhatsApp: the outline + who-does-what as a neat message for the group chat
function planWhatsAppText(item, plan, groupSize) {
  const lines = [`✨ *${itemFullTitle(item)}* — due ${formatDueShort(item)}`, ""];
  if (plan.outline.length > 0) {
    lines.push("*Isi kandungan / Outline:*");
    plan.outline.forEach((line, i) => lines.push(`${i + 1}. ${line}`));
    lines.push("");
  }
  if (groupSize > 1 && plan.split.length > 0) {
    lines.push("*Who does what:*");
    plan.split.forEach((m) => lines.push(`• *${m.member}:* ${m.tasks.join(", ")}`));
    lines.push("");
  }
  lines.push("— plan made with DueDue");
  return lines.join("\n");
}

async function copyPlanForWhatsApp(text, feedbackBtn) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // Clipboard API unavailable (e.g. non-secure context): textarea fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.append(ta);
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
  }
  if (feedbackBtn) {
    const old = feedbackBtn.textContent;
    feedbackBtn.textContent = ok ? "Copied ✓" : "Copy failed";
    setTimeout(() => (feedbackBtn.textContent = old), 1500);
  }
  return ok;
}

planCopyBtn.addEventListener("click", () => {
  if (!planItem || !currentPlan) return;
  copyPlanForWhatsApp(
    planWhatsAppText(planItem, currentPlan.plan, currentPlan.groupSize),
    planCopyBtn
  );
});

// ---------- Saved steps: checklist on the card + progress ----------
// The checklist lives in the expanded card; ticking a step saves instantly,
// fires a small confetti and updates the "2/5 steps" progress under the title.
function createCardSteps(item) {
  const wrap = document.createElement("div");
  wrap.className = "card-steps";

  const list = document.createElement("ul");
  list.className = "steps-list";
  item.steps.forEach((step, index) => {
    const li = document.createElement("li");
    li.className = "step-row" + (step.done ? " done" : "");

    const check = document.createElement("button");
    check.type = "button";
    check.className = "step-check" + (step.done ? " checked" : "");
    check.textContent = "✓";
    check.title = step.done ? "Mark step as not done" : "Mark step as done";
    check.setAttribute("aria-label", `Mark step "${step.title}" as ${step.done ? "not done" : "done"}`);
    check.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleStep(item.id, index, check);
    });

    const label = document.createElement("span");
    label.className = "step-label";
    label.textContent = step.title;

    const date = document.createElement("span");
    date.className = "step-date";
    date.textContent = aiDateLabel(step.date);

    li.append(check, label, date);
    list.append(li);
  });
  wrap.append(list);

  if (item.plan) {
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "card-copy-btn";
    copyBtn.textContent = "Copy for WhatsApp";
    copyBtn.title = "Copy the outline and who-does-what for the group chat";
    copyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      copyPlanForWhatsApp(
        planWhatsAppText(item, item.plan, item.plan.group_size || 1),
        copyBtn
      );
    });
    wrap.append(copyBtn);
  }

  return wrap;
}

function toggleStep(id, index, sourceEl) {
  const item = items.find((i) => i.id === id);
  if (!item || !Array.isArray(item.steps) || !item.steps[index]) return;

  const rect = sourceEl.getBoundingClientRect();
  item.steps[index].done = !item.steps[index].done;
  saveItems();
  if (item.steps[index].done) {
    confettiAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }
  render();
}

// Small confetti burst at the viewport point where a step was ticked
function confettiAt(x, y) {
  const container = document.createElement("div");
  container.className = "confetti-container";
  container.style.left = `${x}px`;
  container.style.top = `${y}px`;
  const pieces = 14;
  for (let i = 0; i < pieces; i++) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    p.style.background = SUBJECT_PALETTE[i % SUBJECT_PALETTE.length];
    const angle = (Math.PI * 2 * i) / pieces + Math.random() * 0.6;
    const dist = 28 + Math.random() * 42;
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    p.style.animationDelay = `${Math.random() * 0.08}s`;
    container.append(p);
  }
  document.body.append(container);
  setTimeout(() => container.remove(), 900);
}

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

// ---------- Subject filter ----------
// subjectFilter holds a normalized subject code, or null for "All".
// itemsForFilter() is the single source of truth: the List, Calendar and
// Coming up all draw from it, so the filter applies everywhere at once.
function itemsForFilter() {
  if (!subjectFilter) return items;
  return items.filter((i) => normalizeSubject(i.subject) === subjectFilter);
}

function setSubjectFilter(subject) {
  // null = "All"; tapping the selected subject again also clears it
  const next = subjectFilter === subject ? null : subject;
  if (next === subjectFilter) return;
  subjectFilter = next;
  saveUiState();
  render();
}

function renderFilterRow() {
  filterRow.innerHTML = "";
  const subjects = [...new Set(items.map((i) => normalizeSubject(i.subject)))];

  // A remembered filter whose subject no longer exists falls back to "All"
  if (subjectFilter && !subjects.includes(subjectFilter)) subjectFilter = null;

  const makeChip = (key, label, dotColor, notDoneCount) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "filter-chip";
    if (subjectFilter === key) chip.classList.add("selected");
    chip.setAttribute("aria-pressed", String(subjectFilter === key));
    if (dotColor) {
      const dot = document.createElement("span");
      dot.className = "subject-dot";
      dot.style.background = dotColor;
      chip.append(dot);
    }
    const text = document.createElement("span");
    text.textContent =
      key === null ? "All" : `${label} · ${notDoneCount}`;
    chip.append(text);
    chip.addEventListener("click", () => setSubjectFilter(key));
    return chip;
  };

  filterRow.append(makeChip(null, "All", null, 0));
  subjects.forEach((s) => {
    const notDone = items.filter(
      (i) => normalizeSubject(i.subject) === s && !i.done
    ).length;
    filterRow.append(makeChip(s, subjectLabel(s), subjectColor(s), notDone));
  });

  // "Showing KOB3201 only · Clear" above the list while a filter is on
  if (subjectFilter) {
    filterActiveNote.classList.remove("hidden");
    filterActiveNote.innerHTML = "";
    filterActiveNote.append(
      document.createTextNode(`Showing ${subjectLabel(subjectFilter)} only · `)
    );
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "filter-clear-btn";
    clearBtn.textContent = "Clear";
    clearBtn.addEventListener("click", () => setSubjectFilter(null));
    filterActiveNote.append(clearBtn);
  } else {
    filterActiveNote.classList.add("hidden");
  }
}

// ---------- List tab: grouped ----------
function groupItems() {
  const notDone = itemsForFilter().filter((i) => !i.done);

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
  renderFilterRow();
  groupedList.innerHTML = "";
  const groups = groupItems();
  const done = itemsForFilter().filter((i) => i.done).sort((a, b) => getDue(b) - getDue(a));
  const total = Object.values(groups).reduce((n, g) => n + g.length, 0);
  emptyMsg.classList.toggle("hidden", total + done.length > 0);
  // "Set your semester first": only when the list is empty AND no semester
  emptySemesterLink.classList.toggle("hidden", !(total + done.length === 0 && !semester));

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
  // Full weeks of 7 day-slots each (leading + trailing blanks included), so
  // every grid row is exactly: 1 week-label cell + 7 day cells
  const totalSlots = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7;

  // Highlighted card -> tint days from today to its due date with its subject color
  const visibleItems = itemsForFilter();
  const highlighted = visibleItems.find((i) => i.id === highlightedId && !i.done);
  const today = todayStr();

  for (let slot = 0; slot < totalSlots; slot++) {
    // Every 7 day-slots, the row starts with the week-label cell: tiny light
    // grey "W14" text, no box; rows outside the teaching weeks stay empty
    if (slot % 7 === 0) {
      const monday = new Date(calYear, calMonth, 1 - leadingBlanks + slot);
      const mondayStr = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
      const weekCell = document.createElement("div");
      weekCell.className = "cal-week-num";
      const w = semesterWeekOn(mondayStr);
      if (w && !w.isBreak) weekCell.textContent = `W${w.week}`;
      calGrid.append(weekCell);
    }

    // Day number for this slot, or blank for days outside the month
    const d = slot - leadingBlanks + 1;
    if (d < 1 || d > daysInMonth) {
      const blank = document.createElement("div");
      blank.className = "cal-day empty-day";
      calGrid.append(blank);
      continue;
    }

    const key = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cell = document.createElement("div");
    cell.className = "cal-day";

    // Highlighted card -> soft tint from today to its due date
    if (highlighted && key >= today && key <= highlighted.date) {
      cell.style.background = subjectColor(highlighted.subject) + TINT_ALPHA;
    }

    // Just the number, no box; today gets a yellow filled circle
    const num = document.createElement("div");
    num.className = "day-num";
    num.textContent = d;
    cell.append(num);

    const openItems = visibleItems.filter((i) => dayKey(i.date) === key && !i.done);
    const doneItems = visibleItems.filter((i) => dayKey(i.date) === key && i.done);
    // Steps saved from an AI plan also show on their day: a small hollow
    // square mark in the item's subject color (items keep their solid line)
    const daySteps = [];
    visibleItems.forEach((i) => {
      if (Array.isArray(i.steps)) {
        i.steps.forEach((s) => {
          if (dayKey(s.date) === key) daySteps.push({ item: i, step: s });
        });
      }
    });
    if (openItems.length > 0) {
      cell.classList.add("has-items");
      // Up to 2 small title chips in the subject's color ("Kuiz 2",
      // "Laporan"), "+N" when more are due that day, then the plan-step mark
      const chips = document.createElement("div");
      chips.className = "cal-chips";
      const MAX_CHIPS = 2;
      openItems.slice(0, MAX_CHIPS).forEach((i) => {
        const chip = document.createElement("span");
        chip.className = "cal-chip";
        const color = subjectColor(i.subject);
        chip.style.background = color;
        chip.style.color = readableTextOn(color);
        chip.textContent = calChipLabel(i);
        chips.append(chip);
      });
      if (openItems.length > MAX_CHIPS) {
        const more = document.createElement("span");
        more.className = "cal-more";
        more.textContent = `+${openItems.length - MAX_CHIPS}`;
        chips.append(more);
      }
      const stepCount = daySteps.filter((d) => !d.step.done).length;
      if (stepCount > 0) {
        const stepMark = document.createElement("span");
        stepMark.className = "cal-mark cal-mark-step";
        stepMark.style.borderColor = subjectColor(daySteps[0].item.subject);
        stepMark.textContent = "✓";
        chips.append(stepMark);
      }
      const titles = openItems.map((i) => `${subjectLabel(i.subject)} · ${i.title}`);
      daySteps.forEach((d) => {
        titles.push(`${subjectLabel(d.item.subject)} · step: ${d.step.title}`);
      });
      chips.title = titles.join("\n");
      cell.append(chips);
    } else if (daySteps.length > 0) {
      // A day with only steps (no due item): a small hollow square
      cell.classList.add("has-items");
      const chips = document.createElement("div");
      chips.className = "cal-chips";
      const stepMark = document.createElement("span");
      stepMark.className = "cal-mark cal-mark-step";
      stepMark.style.borderColor = subjectColor(daySteps[0].item.subject);
      stepMark.textContent = "✓";
      chips.append(stepMark);
      chips.title = daySteps.map((d) => `${subjectLabel(d.item.subject)} · step: ${d.step.title}`).join("\n");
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
      pushLayer("day-panel");
      renderCalendar();
      showDayPanel(selectedDay);
    });

    calGrid.append(cell);
  }

  renderSubjects(); // subjects list lives in the settings popup now
  renderCalLegend();
  renderComingUp();
}

// ---------- Calendar legend: which color is which subject ----------
// Small row under the grid: colored dot + subject code each. Tapping one
// filters by that subject (same filter as the List tab); the active one is
// bold with a light grey background; tapping it again shows all.
function renderCalLegend() {
  if (!calLegend) return;
  calLegend.innerHTML = "";
  const subjects = [...new Set(items.map((i) => normalizeSubject(i.subject)))];
  calLegend.classList.toggle("hidden", subjects.length === 0);

  subjects.forEach((s) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-legend-item" + (subjectFilter === s ? " active" : "");
    btn.setAttribute("aria-pressed", String(subjectFilter === s));
    const dot = document.createElement("span");
    dot.className = "subject-dot";
    dot.style.background = subjectColor(s);
    btn.append(dot, document.createTextNode(subjectLabel(s)));
    btn.addEventListener("click", () => setSubjectFilter(s));
    calLegend.append(btn);
  });
}

// "Coming up": next 5 not-done items by due date, always under the calendar
function renderComingUp() {
  calComingUpList.innerHTML = "";
  const upcoming = itemsForFilter()
    .filter((i) => !i.done)
    .sort((a, b) => getDue(a) - getDue(b))
    .slice(0, 5);
  calComingUpEmpty.classList.toggle("hidden", upcoming.length > 0);
  upcoming.forEach((item) => calComingUpList.append(createCard(item)));
}

// ---------- Settings popup: subjects (colors + renaming) ----------
// Moved from the calendar page. One quiet row per subject; tapping it opens
// the color palette + rename form.
const semSubjectsList = document.getElementById("sem-subjects-list");
const semSubjectsEmpty = document.getElementById("sem-subjects-empty");

function renderSubjects() {
  if (!semSubjectsList) return;
  semSubjectsList.innerHTML = "";
  closeLegendPalette(); // the old palette's subject may have been renamed/removed
  const subjects = [...new Set(items.map((i) => normalizeSubject(i.subject)))];
  semSubjectsEmpty.classList.toggle("hidden", subjects.length > 0);

  subjects.forEach((s) => {
    const row = document.createElement("div");
    row.className = "subject-row";
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-label", `Change color or rename ${subjectLabel(s)}`);
    const dot = document.createElement("span");
    dot.className = "subject-dot";
    dot.style.background = subjectColor(s);
    const label = document.createElement("span");
    label.className = "subject-row-label";
    label.textContent = subjectLabel(s);
    row.append(dot, label);
    const open = (e) => {
      // Events from inside the open palette (rename form, Enter key) must not
      // bubble up here and re-open the palette, or the form detaches before
      // its submit runs.
      if (e && e.target && e.target.closest && e.target.closest(".legend-palette")) return;
      openLegendPalette(row, s);
    };
    row.addEventListener("click", open);
    row.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target.closest && e.target.closest(".legend-palette")) return;
      e.preventDefault();
      open(e);
    });
    semSubjectsList.append(row);
  });
}

// Small popover under a subject row in the settings popup: colors + rename
let legendPaletteEl = null;

function openLegendPalette(anchor, subject) {
  closeLegendPalette();

  const wrap = document.createElement("div");
  wrap.className = "legend-palette";
  const label = document.createElement("div");
  label.className = "legend-palette-title";
  label.textContent = subjectLabel(subject);
  wrap.append(label);

  const row = document.createElement("div");
  row.className = "legend-palette-row";
  const current = subjectColor(subject);
  SUBJECT_PALETTE.forEach((color) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "legend-palette-swatch";
    btn.style.background = color;
    if (color === current) btn.classList.add("current");
    btn.setAttribute("aria-label", color);
    btn.addEventListener("click", () => {
      setSubjectColor(subject, color);
      closeLegendPalette();
      render();
    });
    row.append(btn);
  });
  wrap.append(row);

  // Rename: applies to all items of this subject; renaming to an existing
  // code merges the two subjects (items keep their own dates/titles).
  const renameRow = document.createElement("form");
  renameRow.className = "legend-rename";
  const renameInput = document.createElement("input");
  renameInput.type = "text";
  renameInput.className = "ai-input";
  renameInput.value = subjectLabel(subject) === "Other" ? "" : subjectLabel(subject);
  renameInput.setAttribute("aria-label", "New subject code");
  renameInput.placeholder = "New code (rename/merge)";
  const renameBtn = document.createElement("button");
  renameBtn.type = "submit";
  renameBtn.className = "btn secondary";
  renameBtn.textContent = "Rename";
  renameRow.append(renameInput, renameBtn);
  renameRow.addEventListener("submit", (e) => {
    e.preventDefault();
    e.stopPropagation();
    renameSubject(subject, renameInput.value);
  });
  wrap.append(renameRow);

  anchor.append(wrap);
  legendPaletteEl = wrap;
  pushLayer("palette");
}

function renameSubject(oldSubject, rawName) {
  const newName = normalizeSubject(rawName);
  if (!newName || newName === "OTHER") {
    closeLegendPalette();
    return;
  }
  const oldKey = normalizeSubject(oldSubject);
  if (newName === oldKey) {
    closeLegendPalette();
    return;
  }

  // Rename every item of the subject
  items.forEach((i) => {
    if (normalizeSubject(i.subject) === oldKey) i.subject = newName;
  });

  // New code already exists -> merge: the renamed items join the existing
  // subject, which keeps its color. Merged duplicates (same subject+date+
  // similar title) are dropped so nothing double-counts.
  if (subjectColorMap[newName]) {
    delete subjectColorMap[oldKey];
    const { list: deduped } = dedupeItems(items);
    items = deduped;
  } else {
    // Carry the old subject's color over to the new code
    subjectColorMap[newName] = subjectColorMap[oldKey] || subjectColor(newName);
    delete subjectColorMap[oldKey];
  }

  saveItems();
  saveColorMap();
  closeLegendPalette();
  render();
}

function closeLegendPalette() {
  if (legendPaletteEl) {
    legendPaletteEl.remove();
    legendPaletteEl = null;
    popTo("palette");
  }
}

// Tap outside the palette (or pick a color) -> close it. The same click that
// opens the palette targets the legend span (the palette's parent), so accept
// that target too.
document.addEventListener("click", (e) => {
  if (!legendPaletteEl) return;
  if (legendPaletteEl.contains(e.target)) return;
  if (legendPaletteEl.parentElement && legendPaletteEl.parentElement.contains(e.target)) return;
  closeLegendPalette();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeLegendPalette();
});

function showDayPanel({ year, month, day }) {
  const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const visible = itemsForFilter();
  const dayItems = visible
    .filter((i) => dayKey(i.date) === key)
    .sort((a, b) => getDue(a) - getDue(b));
  // Steps from AI plans that fall on this day, listed under the cards
  const daySteps = [];
  visible.forEach((i) => {
    if (Array.isArray(i.steps)) {
      i.steps.forEach((s) => {
        if (dayKey(s.date) === key) daySteps.push({ item: i, step: s });
      });
    }
  });

  const dateObj = new Date(year, month, day);
  calDayTitle.textContent = dateObj.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "long",
  });

  calDayList.innerHTML = "";
  calDayEmpty.classList.toggle("hidden", dayItems.length > 0 || daySteps.length > 0);
  dayItems.forEach((item) => calDayList.append(createCard(item)));

  if (daySteps.length > 0) {
    const stepBox = document.createElement("div");
    stepBox.className = "cal-day-steps";
    const title = document.createElement("h3");
    title.className = "cal-day-steps-title";
    title.textContent = "Steps";
    stepBox.append(title);
    const ul = document.createElement("ul");
    ul.className = "steps-list";
    daySteps.forEach(({ item, step }) => {
      const li = document.createElement("li");
      li.className = "step-row" + (step.done ? " done" : "");
      const dot = document.createElement("span");
      dot.className = "subject-dot";
      dot.style.background = subjectColor(item.subject);
      const subj = document.createElement("span");
      subj.className = "step-subject";
      subj.textContent = subjectLabel(item.subject);
      const label = document.createElement("span");
      label.className = "step-label";
      label.textContent = step.title;
      li.append(dot, subj, label);
      ul.append(li);
    });
    stepBox.append(ul);
    calDayList.append(stepBox);
  }
  calDayPanel.classList.remove("hidden");
  calComingUp.classList.add("hidden");
}

function backToComingUp() {
  if (selectedDay) popTo("day-panel");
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
  if (selectedDay) backToComingUp(); // never keep a day from another month
  saveUiState();
  renderCalendar();
});

document.getElementById("cal-next").addEventListener("click", () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  if (selectedDay) backToComingUp(); // never keep a day from another month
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
  pushLayer("day-panel");
  renderCalendar();
  showDayPanel(selectedDay);
});

// ---------- Render all ----------
// Always renders BOTH tabs so they can never drift apart, whatever changed.
function render() {
  closeRemindSheet(); // the sheet's card may have been re-rendered away
  renderHeader();
  renderList();
  refreshSubjectSuggestions();
  renderCalendar();
  if (selectedDay) showDayPanel(selectedDay);
}

// Keep cards fresh (covers "Due now" -> overdue transitions)
setInterval(render, 60 * 1000);

// Chip labels switch between 4 digits (phone) and full codes (laptop),
// so re-render when the viewport crosses the phone breakpoint.
window.matchMedia("(max-width: 699px)").addEventListener("change", render);

// ---------- App tour: 4 full-screen slides ----------
// Each slide: icon, short title, one line. Dots at the bottom, "Skip" top
// right, "Next" / "Get started" at the bottom. Swiping works too.
// "Get started" opens Settings so the user can set their semester.
// Shown once on first open (localStorage), replayable from Settings > Help.
const TOUR_KEY = "assignmentTrackerTourDone";
const TOUR_COUNT = tourSlides.length;

let tourStep = -1;
let tourSwipeStartX = null;

function startTour() {
  closeSemesterModal();
  tourStep = 0;
  tourOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  pushLayer("tour");
  showTourStep(false);
}

function endTour(openSettings) {
  if (tourStep === -1) return;
  tourStep = -1;
  tourOverlay.classList.add("hidden");
  document.body.style.overflow = "";
  localStorage.setItem(TOUR_KEY, "1");
  popTo("tour");
  if (openSettings) openSemesterModal();
}

function showTourStep(animate) {
  // Show only the current slide (show/hide keeps layout trivially correct on
  // every engine — no transform math, no compositor timing)
  tourSlides.forEach((slide, i) => {
    slide.classList.toggle("active-slide", i === tourStep);
  });

  // Button label: "Get started" on the last slide
  tourNext.textContent = tourStep === TOUR_COUNT - 1 ? "Get started" : "Next";

  // Dots: one per slide, current one wide and dark; tapping jumps
  tourDots.innerHTML = "";
  for (let i = 0; i < TOUR_COUNT; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "tour-dot" + (i === tourStep ? " current" : "");
    dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
    dot.addEventListener("click", () => {
      const backwards = i < tourStep;
      tourStep = i;
      showTourStep(!backwards);
    });
    tourDots.append(dot);
  }

  // Gentle slide-in animation on the new slide (not on swipes: the finger
  // already carried the motion)
  if (animate) {
    const slide = tourSlides[tourStep];
    if (slide) {
      slide.classList.remove("slide-in");
      void slide.offsetWidth; // restart the animation
      slide.classList.add("slide-in");
    }
  }
}

replayTourBtn.addEventListener("click", startTour);

tourNext.addEventListener("click", () => {
  if (tourStep >= TOUR_COUNT - 1) {
    endTour(true); // "Get started" -> open Settings to set the semester
  } else {
    tourStep++;
    showTourStep(true);
  }
});

tourSkip.addEventListener("click", () => endTour(false));

// Swipes: horizontal drag on the track moves between slides. A drag shorter
// than 40px (or mostly vertical, e.g. a scroll attempt) does nothing.
tourTrack.addEventListener("touchstart", (e) => {
  tourSwipeStartX = e.touches[0].clientX;
}, { passive: true });

tourTrack.addEventListener("touchend", (e) => {
  if (tourSwipeStartX === null) return;
  const dx = (e.changedTouches[0].clientX || 0) - tourSwipeStartX;
  tourSwipeStartX = null;
  if (Math.abs(dx) >= 40) {
    if (dx < 0 && tourStep < TOUR_COUNT - 1) tourStep++;
    else if (dx > 0 && tourStep > 0) tourStep--;
  }
  showTourStep(false);
});

// First open: show the tour once (only remembered visitors skip it)
if (!localStorage.getItem(TOUR_KEY)) {
  setTimeout(startTour, 600);
}


registerBackLayer(
  "palette",
  () => !!legendPaletteEl,
  () => closeLegendPalette()
);
registerBackLayer(
  "remind-sheet",
  () => !remindSheetOverlay.classList.contains("hidden"),
  () => closeRemindSheet()
);
registerBackLayer(
  "wa-preview",
  () => !waPreviewOverlay.classList.contains("hidden"),
  () => closeWhatsAppPreview()
);
registerBackLayer(
  "group-msg",
  () => !groupMsgOverlay.classList.contains("hidden"),
  () => closeGroupMsgEditor()
);
registerBackLayer(
  "fab-menu",
  () => !fabMenu.classList.contains("hidden"),
  () => closeFabMenu()
);
registerBackLayer(
  "ai-review",
  () => !aiStepReview.classList.contains("hidden"),
  () => {
    resetAiPdfState();
    showAiStep("paste");
  }
);
registerBackLayer(
  "ai",
  () => !aiModalOverlay.classList.contains("hidden"),
  () => closeAiModal()
);
registerBackLayer(
  "form",
  () => !modalOverlay.classList.contains("hidden"),
  () => closeModal()
);
registerBackLayer(
  "semester",
  () => !semesterModalOverlay.classList.contains("hidden"),
  () => closeSemesterModal()
);
registerBackLayer(
  "tour",
  () => !tourOverlay.classList.contains("hidden"),
  () => endTour()
);
registerBackLayer(
  "plan",
  () => !planModalOverlay.classList.contains("hidden"),
  () => closePlanModal()
);

switchTab(activeTab, { fromUser: false });
render();
