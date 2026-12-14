const STORAGE_KEY = "week-by-week-tracker-v1";
const THEME_KEY = "tracker-theme-v1";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const tableScroll = document.querySelector(".table-scroll");
const tableHead = document.querySelector("#table-head");
const tableBody = document.querySelector("#table-body");
const monthTitle = document.querySelector("#month-title");
const saveNote = document.querySelector("#save-note");
const taskInput = document.querySelector("#task-input");
const themeToggle = document.querySelector("#theme-toggle");
const welcomeScreen = document.querySelector("#welcome-screen");
const trackerApp = document.querySelector("#tracker-app");
const openTrackerBtn = document.querySelector("#open-tracker");
const backHomeBtn = document.querySelector("#back-home");
const importFile = document.querySelector("#import-file");
const streakToast = document.querySelector("#streak-toast");
const streakToastTitle = document.querySelector("#streak-toast-title");
const streakToastMessage = document.querySelector("#streak-toast-message");

const STREAK_REWARDS = {
  3: "3-day streak! Nice momentum.",
  7: "7-day streak! One full week done.",
  14: "14-day streak! Two weeks strong.",
  21: "21-day streak! Habit locked in.",
  30: "30-day streak! A full month!",
  50: "50-day streak! Incredible consistency.",
  100: "100-day streak! Unstoppable.",
};
let streakToastTimer = null;

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return { tasks: [{ id: createId(), name: "Water" }], completed: {} };
    }

    const parsed = JSON.parse(stored);
    if (!parsed || !Array.isArray(parsed.tasks) || !parsed.completed || typeof parsed.completed !== "object") {
      throw new Error("Saved tracker data is not in the expected format.");
    }

    const tasks = parsed.tasks.filter(
      (task) => task && typeof task.id === "string" && typeof task.name === "string",
    );
    return { tasks, completed: parsed.completed };
  } catch (error) {
    console.error("Could not load saved tracker data.", error);
    saveNote.textContent = "Could not load saved data. Your browser may have storage disabled.";
    saveNote.classList.add("error");
    return { tasks: [{ id: createId(), name: "Water" }], completed: {} };
  }
}

const state = loadState();
let monthOffset = 0;

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function ordinal(day) {
  const lastTwoDigits = day % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveNote.textContent = "Your tasks and checkmarks are saved on this device.";
    saveNote.classList.remove("error");
  } catch (error) {
    console.error("Could not save tracker data.", error);
    saveNote.textContent = "Could not save changes. Check that your browser allows local storage.";
    saveNote.classList.add("error");
  }
}

function getCurrentStreak(taskId) {
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  const todayDone = Boolean(state.completed[dateKey(cursor)] && state.completed[dateKey(cursor)][taskId]);
  if (!todayDone) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (state.completed[dateKey(cursor)] && state.completed[dateKey(cursor)][taskId]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getConnectedStreak(taskId, anchorKey) {
  const [year, month, day] = anchorKey.split("-").map(Number);
  const anchor = new Date(year, month - 1, day);
  if (!(state.completed[anchorKey] && state.completed[anchorKey][taskId])) {
    return 0;
  }

  let streak = 1;
  const back = new Date(anchor);
  back.setDate(back.getDate() - 1);
  while (state.completed[dateKey(back)] && state.completed[dateKey(back)][taskId]) {
    streak += 1;
    back.setDate(back.getDate() - 1);
  }

  const forward = new Date(anchor);
  forward.setDate(forward.getDate() + 1);
  while (state.completed[dateKey(forward)] && state.completed[dateKey(forward)][taskId]) {
    streak += 1;
    forward.setDate(forward.getDate() + 1);
  }
  return streak;
}

function hideStreakToast() {
  if (streakToastTimer) {
    clearTimeout(streakToastTimer);
    streakToastTimer = null;
  }
  streakToast.hidden = true;
}

function showStreakReward(taskName, streak) {
  const rewardText = STREAK_REWARDS[streak];
  if (!rewardText) return;

  if (streakToastTimer) clearTimeout(streakToastTimer);
  streakToastTitle.textContent = `Streak Reward: ${taskName}`;
  streakToastMessage.textContent = rewardText;
  streakToast.hidden = false;

  streakToastTimer = setTimeout(hideStreakToast, 4500);
}

function formatStreakPill(streak) {
  return streak >= 2 ? `${streak}d ★` : "";
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function render() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKey(now);

  const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long" }).format(monthStart);
  monthTitle.textContent = `${monthLabel} tracker ${year}`;
  monthTitle.setAttribute("aria-label", `${monthLabel} ${year} tracker`);

  const headerRow = document.createElement("tr");
  const taskHeader = makeElement("th", "task-column", "TASK");
  taskHeader.scope = "col";
  headerRow.append(taskHeader);

  const dates = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    dates.push(date);

    const heading = document.createElement("th");
    heading.className = "date-column";
    heading.scope = "col";
    heading.append(makeElement("span", "weekday", WEEKDAYS[date.getDay()]));
    heading.append(makeElement("span", "date-number", ordinal(day)));
    if (dateKey(date) === todayKey) heading.classList.add("today-column");
    headerRow.append(heading);
  }
  tableHead.replaceChildren(headerRow);

  const rows = state.tasks.map((task) => {
    const row = document.createElement("tr");
    const taskCell = document.createElement("th");
    taskCell.className = "task-column task-name";
    taskCell.scope = "row";
    taskCell.append(makeElement("span", "task-title", task.name));

    const streak = getCurrentStreak(task.id);
    const streakPill = makeElement("span", "streak-pill", formatStreakPill(streak));
    streakPill.dataset.streakPill = task.id;
    streakPill.hidden = streak < 2;
    taskCell.append(streakPill);

    const removeButton = makeElement("button", "remove-task", "×");
    removeButton.type = "button";
    removeButton.dataset.removeTask = task.id;
    removeButton.setAttribute("aria-label", `Remove task: ${task.name}`);
    taskCell.append(removeButton);
    row.append(taskCell);

    dates.forEach((date) => {
      const key = dateKey(date);
      const cell = document.createElement("td");
      cell.className = "date-column";
      if (key === todayKey) cell.classList.add("today-column");

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "day-check";
      checkbox.checked = Boolean(state.completed[key] && state.completed[key][task.id]);
      checkbox.dataset.date = key;
      checkbox.dataset.task = task.id;
      checkbox.setAttribute(
        "aria-label",
        `${task.name} completed on ${new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(date)}`,
      );
      cell.append(checkbox);
      row.append(cell);
    });

    return row;
  });

  if (state.tasks.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = makeElement("td", "empty-state", "Add a task below to get started.");
    emptyCell.colSpan = daysInMonth + 1;
    emptyRow.append(emptyCell);
    rows.push(emptyRow);
  }
  tableBody.replaceChildren(...rows);
}

document.querySelector("#add-task-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = taskInput.value.trim();
  if (!name) return;

  state.tasks.push({ id: createId(), name });
  saveState();
  taskInput.value = "";
  render();
  taskInput.focus();
});

tableBody.addEventListener("change", (event) => {
  const checkbox = event.target.closest(".day-check");
  if (!checkbox) return;

  const { date, task: taskId } = checkbox.dataset;
  state.completed[date] = state.completed[date] || {};
  state.completed[date][taskId] = checkbox.checked;
  saveState();

  const currentStreak = getCurrentStreak(taskId);
  const pill = tableBody.querySelector(`[data-streak-pill="${taskId}"]`);
  if (pill) {
    pill.textContent = formatStreakPill(currentStreak);
    pill.hidden = currentStreak < 2;
  }

  if (checkbox.checked) {
    const connectedStreak = getConnectedStreak(taskId, date);
    const taskObj = state.tasks.find((item) => item.id === taskId);
    if (taskObj && STREAK_REWARDS[connectedStreak]) {
      showStreakReward(taskObj.name, connectedStreak);
    }
  }
});

document.querySelector("#streak-toast-close").addEventListener("click", hideStreakToast);

tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-task]");
  if (!button) return;

  const taskId = button.dataset.removeTask;
  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  Object.values(state.completed).forEach((day) => {
    delete day[taskId];
  });
  saveState();
  render();
});

document.querySelector("#previous-month").addEventListener("click", () => {
  monthOffset -= 1;
  render();
});

document.querySelector("#next-month").addEventListener("click", () => {
  monthOffset += 1;
  render();
});

function scrollToToday(smooth = true) {
  const todayHeader = tableHead.querySelector(".today-column");
  if (!todayHeader) return;

  const taskCol = tableHead.querySelector(".task-column");
  const taskColWidth = taskCol ? taskCol.offsetWidth : 0;
  const visibleWidth = tableScroll.clientWidth - taskColWidth;
  if (visibleWidth <= 0) return;

  const targetLeft = todayHeader.offsetLeft - taskColWidth - (visibleWidth - todayHeader.offsetWidth) / 2;
  tableScroll.scrollTo({
    left: Math.max(0, targetLeft),
    behavior: smooth ? "smooth" : "auto",
  });
}

document.querySelector("#current-month").addEventListener("click", () => {
  monthOffset = 0;
  render();
  scrollToToday(true);
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#171b16" : "#f7f8f5");
  }
  if (themeToggle) {
    themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    saved = null;
  }
  const prefersDark = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved === "dark" || saved === "light" ? saved : prefersDark ? "dark" : "light");
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  try {
    localStorage.setItem(THEME_KEY, nextTheme);
  } catch {
    // Ignore storage errors for theme preference
  }
});

let dataFileHandle = null;

async function writeToLinkedFile(payload) {
  if (!dataFileHandle) return false;
  const writable = await dataFileHandle.createWritable();
  await writable.write(payload);
  await writable.close();
  return true;
}

document.querySelector("#save-data").addEventListener("click", async () => {
  saveState();
  const payload = JSON.stringify(state, null, 2);
  const timeLabel = new Intl.DateTimeFormat(undefined, { timeStyle: "medium" }).format(new Date());

  try {
    if (await writeToLinkedFile(payload)) {
      saveNote.textContent = `All data saved to local storage & file (${timeLabel}).`;
      saveNote.classList.remove("error");
      return;
    }
  } catch (error) {
    console.error("Could not write to linked file.", error);
    dataFileHandle = null;
  }

  saveNote.textContent = `All data saved on this device (${timeLabel}).`;
  saveNote.classList.remove("error");
});

document.querySelector("#export-data").addEventListener("click", async () => {
  const payload = JSON.stringify(state, null, 2);

  if (typeof window.showSaveFilePicker === "function") {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: "tracker-data.json",
        types: [{ description: "JSON File", accept: { "application/json": [".json"] } }],
      });
      dataFileHandle = handle;
      await writeToLinkedFile(payload);
      saveNote.textContent = "Exported & linked tracker-data.json. Future Save clicks will update it.";
      saveNote.classList.remove("error");
      return;
    } catch (error) {
      if (error && error.name === "AbortError") return;
    }
  }

  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tracker-data.json";
  link.click();
  URL.revokeObjectURL(url);
  saveNote.textContent = "Exported tracker-data.json.";
  saveNote.classList.remove("error");
});

document.querySelector("#import-data").addEventListener("click", () => {
  importFile.click();
});

importFile.addEventListener("change", async () => {
  const file = importFile.files && importFile.files[0];
  importFile.value = "";
  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || !Array.isArray(parsed.tasks) || !parsed.completed || typeof parsed.completed !== "object") {
      throw new Error("Invalid backup format");
    }
    state.tasks = parsed.tasks.filter(
      (task) => task && typeof task.id === "string" && typeof task.name === "string",
    );
    state.completed = parsed.completed;
    saveState();
    render();
    saveNote.textContent = "Imported tracker data.";
  } catch (error) {
    console.error("Failed to import tracker data.", error);
    saveNote.textContent = "Could not import file. Make sure it is a valid tracker JSON file.";
    saveNote.classList.add("error");
  }
});

async function seedFromProjectDataIfEmpty() {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return;
    const response = await fetch("./data/tracker-data.json");
    if (!response.ok) return;
    const parsed = await response.json();
    if (!parsed || !Array.isArray(parsed.tasks) || !parsed.completed || typeof parsed.completed !== "object") return;
    state.tasks = parsed.tasks.filter(
      (task) => task && typeof task.id === "string" && typeof task.name === "string",
    );
    state.completed = parsed.completed;
    saveState();
    render();
  } catch {
    // Ignore if local seed file cannot be fetched
  }
}

openTrackerBtn.addEventListener("click", () => {
  welcomeScreen.hidden = true;
  trackerApp.hidden = false;
  render();
  scrollToToday(false);
});

backHomeBtn.addEventListener("click", () => {
  trackerApp.hidden = true;
  welcomeScreen.hidden = false;
});

initTheme();
render();
seedFromProjectDataIfEmpty();
