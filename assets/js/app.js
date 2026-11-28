import {
  availableDay,
  dateKey,
  formatDebugDate,
  formatTaskDate,
  parseDebugDate,
  validateTasks,
} from "./advent.js";
import { createLetterController } from "./letter.js";
import { createPaperSounds } from "./sound.js";

const letter = document.querySelector("#letter");
const brief = document.querySelector("#brief");
const taskHeading = document.querySelector("#task-heading");
const briefDay = document.querySelector("#brief-day");
const briefCopy = document.querySelector("#brief-copy");
const envelopeDay = document.querySelector("#envelope-day");
const seal = document.querySelector("#seal");
const closeLetter = document.querySelector("#close-letter");
const previousDay = document.querySelector("#previous-day");
const nextDay = document.querySelector("#next-day");
const calendarToggle = document.querySelector("#calendar-toggle");
const calendar = document.querySelector("#calendar");
const calendarClose = document.querySelector("#calendar-close");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarHint = document.querySelector("#calendar-hint");
const status = document.querySelector("#status");
const waiting = document.querySelector("#waiting");
const debugDateInput = document.querySelector("#debug-date");
const debugReset = document.querySelector("#debug-reset");
const debugSummary = document.querySelector("#debug-summary");
const paperSounds = createPaperSounds({
  opening: document.querySelector("#paper-sound"),
  closing: document.querySelector("#paper-close-sound"),
  toggle: document.querySelector("#sound-toggle"),
  status: document.querySelector("#sound-status"),
});
const letterController = createLetterController({
  letter,
  brief,
  seal,
  closeButton: closeLetter,
  onToggle(open, animate) {
    if (animate) paperSounds.play(open);
    else paperSounds.stop();
  },
});

let tasks = [];
let selectedIndex = null;
let debugDate = null;
let lastDate = "";
let dateTimer = null;

function getCurrentDate() {
  return debugDate ? new Date(`${debugDate}T12:00:00`) : new Date();
}

function isDayUnlocked(day) {
  return day >= 1 && day <= availableDay(getCurrentDate());
}

function selectTask(index) {
  if (!Number.isInteger(index) || index < 0 || index >= tasks.length) {
    console.error("Invalid task index:", index);
    status.textContent = "That letter could not be selected. Please try another day.";
    return;
  }
  if (!isDayUnlocked(index + 1)) {
    status.textContent = `That letter opens on ${formatTaskDate(index + 1)}.`;
    return;
  }
  status.textContent = "";
  if (index !== selectedIndex) letter.classList.add("is-changing-day");
  selectedIndex = index;
  letterController.setOpen(false);
  const task = tasks[index];
  const day = index + 1;
  const date = formatTaskDate(day);
  envelopeDay.textContent = date;
  briefDay.textContent = date;
  taskHeading.textContent = task.name;
  seal.setAttribute("aria-label", `Break the seal to open the letter for ${date}`);
  briefCopy.replaceChildren(...task.briefs.map((text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  }));
  updateCalendar();
}

function updateCalendar() {
  previousDay.disabled = selectedIndex === null || selectedIndex === 0;
  nextDay.disabled = selectedIndex === null || selectedIndex === tasks.length - 1 || !isDayUnlocked(selectedIndex + 2);
  calendarHint.textContent = availableDay(getCurrentDate()) === 0
    ? `Your first letter arrives on ${formatTaskDate(1)}.`
    : "Open the latest letter or revisit a previous task.";
  Array.from(calendarGrid.children).forEach((button, index) => {
    const unlocked = isDayUnlocked(index + 1);
    button.disabled = !unlocked;
    button.setAttribute("aria-pressed", String(index === selectedIndex));
    const date = formatTaskDate(index + 1);
    button.setAttribute("aria-label", unlocked
      ? date
      : `${date}, not yet available`);
  });
}

function refreshDate(force = false) {
  if (tasks.length === 0) return;
  const now = getCurrentDate();
  const key = dateKey(now);
  if (!force && key === lastDate) return;
  lastDate = key;
  letterController.setOpen(false, false);
  const day = availableDay(now);
  waiting.hidden = day > 0;
  letter.hidden = day === 0;
  if (day > 0) {
    selectTask(day - 1);
  } else {
    selectedIndex = null;
    seal.disabled = true;
    taskHeading.textContent = "";
    briefDay.textContent = "";
    briefCopy.replaceChildren();
    status.textContent = "";
    updateCalendar();
  }
}

function scheduleDateRefresh() {
  window.clearTimeout(dateTimer);
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  dateTimer = window.setTimeout(() => {
    refreshDate();
    scheduleDateRefresh();
  }, midnight - now + 50);
}

function moveDay(direction) {
  refreshDate();
  if (selectedIndex === null) return;
  const index = selectedIndex + direction;
  if (index < 0 || index >= tasks.length || !isDayUnlocked(index + 1)) return;
  selectTask(index);
}

async function initialise() {
  try {
    const response = await fetch(new URL("../../data/tasks.json", import.meta.url));
    if (!response.ok) throw new Error(`Task list could not be loaded (${response.status}).`);
    tasks = validateTasks(await response.json());
    tasks.forEach((task, index) => {
      const button = document.createElement("button");
      button.className = "calendar-day";
      button.type = "button";
      button.textContent = String(index + 1);
      button.addEventListener("click", () => {
        selectTask(index);
        calendar.close();
        seal.focus();
      });
      calendarGrid.append(button);
    });
    setupDebugDate();
    refreshDate(true);
    scheduleDateRefresh();
    calendarToggle.disabled = false;
    status.textContent = "";
  } catch (error) {
    console.error("Unable to initialise the advent calendar:", error);
    status.textContent = "The letters could not be loaded. Please refresh to try again.";
  } finally {
    letter.setAttribute("aria-busy", "false");
  }
}

seal.addEventListener("click", () => {
  refreshDate();
  if (selectedIndex === null || !isDayUnlocked(selectedIndex + 1)) return;
  letterController.setOpen(true);
  brief.focus({ preventScroll: true });
});

closeLetter.addEventListener("click", () => {
  letterController.setOpen(false);
  seal.focus({ preventScroll: true });
});

previousDay.addEventListener("click", () => moveDay(-1));
nextDay.addEventListener("click", () => moveDay(1));

calendarToggle.addEventListener("click", () => {
  refreshDate();
  updateCalendar();
  calendar.showModal();
  if (selectedIndex === null) {
    calendarClose.focus();
  } else {
    calendarGrid.children[selectedIndex].focus();
  }
});

function setupDebugDate() {
  if (new URLSearchParams(window.location.search).get("debug") !== "1") return;

  document.querySelector("#debug-panel").hidden = false;
  debugDateInput.value = formatDebugDate(new Date());

  debugDateInput.addEventListener("change", () => {
    const value = debugDateInput.value.trim();
    const date = parseDebugDate(value);
    debugDateInput.setCustomValidity(value && !date
      ? "Enter a valid date in DD/MM/YYYY format, for example 12/12/2026."
      : "");
    if (!debugDateInput.reportValidity()) return;
    debugDate = date ? dateKey(date) : null;
    debugSummary.textContent = debugDate ? "Debug date (active)" : "Debug date";
    refreshDate(true);
  });

  debugDateInput.addEventListener("input", () => debugDateInput.setCustomValidity(""));

  debugReset.addEventListener("click", () => {
    debugDate = null;
    debugDateInput.value = formatDebugDate(new Date());
    debugDateInput.setCustomValidity("");
    debugSummary.textContent = "Debug date";
    refreshDate(true);
  });
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    paperSounds.stop();
    return;
  }
  if (tasks.length === 0) return;
  refreshDate();
  scheduleDateRefresh();
});

window.addEventListener("focus", () => {
  if (tasks.length === 0) return;
  refreshDate();
  scheduleDateRefresh();
});

calendarClose.addEventListener("click", () => calendar.close());
calendar.addEventListener("click", (event) => {
  if (event.target !== calendar) return;
  const bounds = calendar.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) {
    calendar.close();
  }
});

initialise();

