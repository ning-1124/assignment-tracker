const STORAGE_KEY = "assignmentTrackerItems";

const form = document.getElementById("item-form");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const listEl = document.getElementById("item-list");
const emptyMsg = document.getElementById("empty-msg");

const fields = {
  type: document.getElementById("type"),
  subject: document.getElementById("subject"),
  title: document.getElementById("title"),
  date: document.getElementById("date"),
  time: document.getElementById("time"),
  notes: document.getElementById("notes"),
};

let items = loadItems();
let editingId = null;

function loadItems() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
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

function getDue(item) {
  // No time given -> treat as end of that day so it isn't overdue too early
  return item.time
    ? new Date(`${item.date}T${item.time}`)
    : new Date(`${item.date}T23:59:59`);
}

function formatDue(item) {
  const d = new Date(`${item.date}T${item.time || "00:00"}`);
  const dateStr = d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return item.time ? `${dateStr} at ${item.time}` : dateStr;
}

function countdown(item) {
  if (item.done) return "Done";
  const ms = getDue(item) - Date.now();
  if (ms < 0) return "Overdue";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "Due now";
  if (mins < 60) return `${mins} min left`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} left`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} left`;
}

function isOverdue(item) {
  return !item.done && getDue(item) < Date.now();
}

function isSoon(item) {
  if (item.done || isOverdue(item)) return false;
  return getDue(item) - Date.now() <= 3 * 24 * 60 * 60 * 1000;
}

function sortItems(list) {
  return list
    .slice()
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1; // done to bottom
      return getDue(a) - getDue(b);
    });
}

function startEdit(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  editingId = id;
  fields.type.value = item.type;
  fields.subject.value = item.subject;
  fields.title.value = item.title;
  fields.date.value = item.date;
  fields.time.value = item.time || "";
  fields.notes.value = item.notes || "";
  formTitle.textContent = "Edit item";
  submitBtn.textContent = "Save changes";
  cancelBtn.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelEdit() {
  editingId = null;
  form.reset();
  formTitle.textContent = "Add new item";
  submitBtn.textContent = "Add item";
  cancelBtn.classList.add("hidden");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    type: fields.type.value,
    subject: fields.subject.value.trim(),
    title: fields.title.value.trim(),
    date: fields.date.value,
    time: fields.time.value || "",
    notes: fields.notes.value.trim(),
  };
  if (!data.subject || !data.title || !data.date) return;

  if (editingId) {
    const idx = items.findIndex((i) => i.id === editingId);
    if (idx !== -1) items[idx] = { ...items[idx], ...data };
    cancelEdit();
  } else {
    items.push({ id: uid(), done: false, ...data });
    form.reset();
  }
  saveItems();
  render();
});

cancelBtn.addEventListener("click", cancelEdit);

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

function createCard(item) {
  const li = document.createElement("li");
  li.className = "item";
  if (item.done) li.classList.add("done");
  if (isOverdue(item)) li.classList.add("overdue");
  else if (isSoon(item)) li.classList.add("soon");

  const countdownEl = document.createElement("span");
  countdownEl.className = "countdown";
  if (isOverdue(item)) countdownEl.classList.add("overdue");
  else if (isSoon(item)) countdownEl.classList.add("soon");
  countdownEl.textContent = countdown(item);
  countdownEl.dataset.id = item.id; // for periodic refresh

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = item.done;
  checkbox.setAttribute("aria-label", `Mark "${item.title}" as done`);
  checkbox.addEventListener("change", () => toggleDone(item.id));

  const body = document.createElement("div");
  body.className = "item-body";

  const top = document.createElement("div");
  top.className = "item-top";
  const badge = document.createElement("span");
  badge.className = `badge type-${item.type}`;
  badge.textContent = item.type;
  const subject = document.createElement("span");
  subject.className = "subject";
  subject.textContent = item.subject;
  top.append(badge, subject);

  const titleEl = document.createElement("div");
  titleEl.className = "item-title";
  titleEl.textContent = item.title;

  const dateEl = document.createElement("div");
  dateEl.className = "item-date";
  dateEl.textContent = formatDue(item);

  body.append(top, titleEl, dateEl, countdownEl);
  if (item.notes) {
    const notesEl = document.createElement("div");
    notesEl.className = "notes";
    notesEl.textContent = item.notes;
    body.append(notesEl);
  }

  const actions = document.createElement("div");
  actions.className = "item-actions";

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

  actions.append(editBtn, deleteBtn);
  li.append(checkbox, body, actions);
  return li;
}

function render() {
  listEl.innerHTML = "";
  const sorted = sortItems(items);
  emptyMsg.classList.toggle("hidden", sorted.length > 0);
  sorted.forEach((item) => listEl.append(createCard(item)));
}

// Keep countdowns fresh (covers "Due now" -> overdue transitions)
setInterval(render, 60 * 1000);

render();
