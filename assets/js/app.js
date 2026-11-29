import {
  availableDay,
  dateKey,
  formatDebugDate,
  formatTaskDate,
  parseDebugDate,
  parseQueryDate,
  getEffectiveDate,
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
const shareTask = document.querySelector("#share-task");
const previousDay = document.querySelector("#previous-day");
const nextDay = document.querySelector("#next-day");
const calendarToggle = document.querySelector("#calendar-toggle");
const calendar = document.querySelector("#calendar");
const calendarClose = document.querySelector("#calendar-close");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarHint = document.querySelector("#calendar-hint");
const status = document.querySelector("#status");
const waiting = document.querySelector("#waiting");
const placeholder = document.querySelector("#placeholder");
const placeholderMessage = document.querySelector("#placeholder-message");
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
  closeButton: null,
  onToggle(open, animate) {
    shareTask.disabled = !open;
    if (animate) paperSounds.play(open);
    else paperSounds.stop();
  },
});

let tasks = [];
let selectedIndex = null;
let debugDate = null;
let queryDate = null;
let lastDate = "";
let dateTimer = null;

function getCurrentDate() {
  return new Date();
}

function getDisplayDate() {
  return getEffectiveDate(getCurrentDate(), debugDate, queryDate);
}

function isDayUnlocked(day) {
  return day >= 1 && day <= availableDay(getDisplayDate());
}

function isDateAvailable(date) {
  const isDecember = date.getMonth() === 11 && date.getFullYear() === 2026;
  const day = date.getDate();
  return isDecember && day >= 1 && day <= 24;
}

function isDatePast(date) {
  if (date.getFullYear() < 2026) return true;
  if (date.getFullYear() === 2026 && date.getMonth() < 11) return true;
  if (date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() < 1) return true;
  return false;
}

function isDateFuture(date) {
  if (date.getFullYear() > 2026) return true;
  if (date.getFullYear() === 2026 && date.getMonth() > 11) return true;
  if (date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() > 24) return true;
  return false;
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
  const displayDate = getDisplayDate();
  previousDay.disabled = selectedIndex === null || selectedIndex === 0;
  nextDay.disabled = selectedIndex === null || selectedIndex === tasks.length - 1 || !isDayUnlocked(selectedIndex + 2);
  calendarHint.textContent = availableDay(displayDate) === 0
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
  const displayDate = getDisplayDate();
  const key = dateKey(displayDate);
  if (!force && key === lastDate) return;
  lastDate = key;
  letterController.setOpen(false, false);
  
  const day = availableDay(displayDate);
  const isAvailable = isDateAvailable(displayDate);
  
  waiting.hidden = day > 0 || queryDate || debugDate;
  letter.hidden = !isAvailable;
  placeholder.hidden = isAvailable || day > 0;
  
  if (isAvailable) {
    selectTask(day - 1);
  } else {
    selectedIndex = null;
    seal.disabled = true;
    taskHeading.textContent = "";
    briefDay.textContent = "";
    briefCopy.replaceChildren();
    status.textContent = "";
    
    if (placeholder.hidden === false) {
      if (isDatePast(displayDate)) {
        placeholderMessage.textContent = "That letter has already been sent.";
      } else if (isDateFuture(displayDate)) {
        placeholderMessage.textContent = `Your next letter arrives on ${formatTaskDate(1)}.`;
      }
    }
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
    setupUrlParameters();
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

shareTask.addEventListener("click", async () => {
  refreshDate();
  if (shareTask.disabled || selectedIndex === null) return;

  const day = selectedIndex + 1;
  const date = formatTaskDate(day);
  const name = tasks[selectedIndex].name;
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const dateParam = `${String(day).padStart(2, "0")}-12-2026`;
  const link = `${baseUrl}?date=${dateParam}`;
  const text = `I completed the Taskmas task for ${date}: ${name}\n\nHereby my contribution:`;
  status.textContent = "";

  try {
    if (typeof navigator.share === "function") {
      await navigator.share({ title: `Taskmas Day ${day}`, text, url: link });
    } else {
      const popup = window.open(`https://wa.me/?text=${encodeURIComponent(text + "\n\n" + link)}`, "_blank");
      if (!popup) throw new Error("The WhatsApp sharing window was blocked.");
      popup.opener = null;
    }
  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Unable to share the task:", error);
    status.textContent = "The task could not be shared. Please try again and allow pop-ups for WhatsApp.";
  }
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

function setupUrlParameters() {
  const params = new URLSearchParams(window.location.search);
  
  const dateParam = params.get("date");
  if (dateParam) {
    queryDate = parseQueryDate(dateParam);
    if (!queryDate) {
      console.warn("Invalid date parameter format. Use DD-MM-YYYY, e.g., ?date=12-12-2026");
    }
  }
  
  const debugParam = params.get("debug");
  if (debugParam) {
    const parsedDebug = parseQueryDate(debugParam);
    if (parsedDebug) {
      debugDate = parsedDebug;
    }
  }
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

