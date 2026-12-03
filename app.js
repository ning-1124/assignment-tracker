const STORAGE_KEY = "assignmentTrackerItems"; // unchanged so old data keeps working
const UI_STATE_KEY = "assignmentTrackerUiState"; // last tab + calendar position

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

const calGrid = document.getElementById("cal-grid");
const calMonthLabel = document.getElementById("cal-month-label");
const calLegend = document.getElementById("cal-legend");
const calDayPanel = document.getElementById("cal-day-panel");
const calDayTitle = document.getElementById("cal-day-title");
const calDayList = document.getElementById("cal-day-list");
const calDayEmpty = document.getElementById("cal-day-empty");

// ---------- Subject colors ----------
// Strong flat colors from the theme (see --subject-colors in style.css);
// each subject gets one automatically by hashing its name.
const SUBJECT_PALETTE = (getComputedStyle(document.documentElement)
  .getPropertyValue("--subject-colors") || "#3A86FF, #06D6A0, #FF006E, #8338EC, #FB5607")
  .split(",")
  .map((c) => c.trim())
  .filter(Boolean);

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

function pillClass(item) {
  if (item.done) return "done";
  if (isOverdue(item)) return "overdue";
  if (isSoon(item)) return "soon";
  return "later";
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
  cancelEdit();
  openModal();
});

modalClose.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);

modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalOverlay.classList.contains("hidden")) {
    closeModal();
  }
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

// ---------- Compact card ----------
function createCard(item) {
  const li = document.createElement("li");
  li.className = "item";
  if (item.done) li.classList.add("done");
  else if (isOverdue(item)) li.classList.add("overdue");
  else if (isSoon(item)) li.classList.add("soon");

  const body = document.createElement("div");
  body.className = "item-body";

  const top = document.createElement("div");
  top.className = "item-top";
  if (item.type) {
    const badge = document.createElement("span");
    badge.className = `badge type-${item.type}`;
    badge.textContent = item.type;
    top.append(badge);
  }
  const subject = document.createElement("span");
  const color = subjectColor(item.subject);
  subject.className = "subject-tag";
  const swatch = document.createElement("span");
  swatch.className = "subject-swatch";
  swatch.style.background = color;
  subject.append(swatch, document.createTextNode(subjectLabel(item.subject)));
  top.append(subject);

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

  const pill = document.createElement("span");
  pill.className = `pill ${pillClass(item)}`;
  pill.textContent = countdown(item);
  pill.dataset.id = item.id; // for periodic refresh

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const checkBtn = document.createElement("button");
  checkBtn.className = "check-btn" + (item.done ? " checked" : "");
  checkBtn.textContent = "✓";
  checkBtn.title = item.done ? "Mark as not done" : "Mark as done";
  checkBtn.setAttribute("aria-label", `Mark "${item.title}" as ${item.done ? "not done" : "done"}`);
  checkBtn.addEventListener("click", () => toggleDone(item.id));

  const editBtn = document.createElement("button");
  editBtn.className = "icon-btn";
  editBtn.textContent = "✏️";
  editBtn.title = "Edit";
  editBtn.setAttribute("aria-label", `Edit "${item.title}"`);
  editBtn.addEventListener("click", () => startEdit(item.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "icon-btn delete";
  deleteBtn.textContent = "🗑️";
  deleteBtn.title = "Delete";
  deleteBtn.setAttribute("aria-label", `Delete "${item.title}"`);
  deleteBtn.addEventListener("click", () => {
    if (confirm(`Delete "${item.title}"?`)) deleteItem(item.id);
  });

  actions.append(checkBtn, editBtn, deleteBtn);
  li.append(body, pill, actions);
  return li;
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

  const today = todayStr();
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cell = document.createElement("div");
    cell.className = "cal-day";

    const num = document.createElement("div");
    num.className = "day-num";
    num.textContent = d;
    cell.append(num);

    const openItems = items.filter((i) => dayKey(i.date) === key && !i.done);
    const doneItems = items.filter((i) => dayKey(i.date) === key && i.done);
    if (openItems.length > 0) {
      cell.classList.add("has-items");
      const dots = document.createElement("div");
      dots.className = "cal-dots";
      // one dot per subject present, max 4
      const subjects = [...new Set(openItems.map((i) => normalizeSubject(i.subject)))].slice(0, 4);
      subjects.forEach((s) => {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.background = subjectColor(s);
        dots.append(dot);
      });
      cell.append(dots);
    } else if (doneItems.length > 0) {
      // only done assignments that day -> single grey dot
      const dots = document.createElement("div");
      dots.className = "cal-dots";
      const dot = document.createElement("span");
      dot.className = "dot dot-done";
      dots.append(dot);
      cell.append(dots);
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
      selectedDay = { year: calYear, month: calMonth, day: d };
      saveUiState();
      renderCalendar();
      showDayPanel(selectedDay);
    });

    calGrid.append(cell);
  }

  renderLegend();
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
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  calDayList.innerHTML = "";
  calDayEmpty.classList.toggle("hidden", dayItems.length > 0);
  dayItems.forEach((item) => calDayList.append(createCard(item)));
  calDayPanel.classList.remove("hidden");
}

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

// Keep pills fresh (covers "Due now" -> overdue transitions)
setInterval(render, 60 * 1000);

switchTab(activeTab, { fromUser: false });
render();
