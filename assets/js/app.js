import {
  availableDay,
  ADVENT_DAYS,
  ADVENT_YEAR,
  dateKey,
  formatTaskDate,
  parseQueryDate,
  validateTasks,
} from "./advent.js?v=20261129";
import { createLetterController } from "./letter.js?v=20261129";
import { createPaperSounds } from "./sound.js";

const letter = document.querySelector("#letter");
const brief = document.querySelector("#brief");
const taskHeading = document.querySelector("#task-heading");
const briefDay = document.querySelector("#brief-day");
const briefCopy = document.querySelector("#brief-copy");
const envelopeDay = document.querySelector("#envelope-day");
const seal = document.querySelector("#seal");
const shareTask = document.querySelector("#share-task");
const shareDialog = document.querySelector("#share-dialog");
const shareMessage = document.querySelector("#share-message");
const shareStatus = document.querySelector("#share-status");
const shareNative = document.querySelector("#share-native");
const shareCopy = document.querySelector("#share-copy");
const previousDay = document.querySelector("#previous-day");
const nextDay = document.querySelector("#next-day");
const calendarToggle = document.querySelector("#calendar-toggle");
const calendar = document.querySelector("#calendar");
const calendarClose = document.querySelector("#calendar-close");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarHint = document.querySelector("#calendar-hint");
const status = document.querySelector("#status");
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
  onToggle(open, animate) {
    shareTask.disabled = !open;
    if (!open && shareDialog.open) shareDialog.close();
    if (animate) paperSounds.play(open);
    else paperSounds.stop();
  },
});

let tasks = [];
let selectedIndex = null;
let shareText = "";
let debugDate = null;
let hasSelectedDate = false;
let lastDate = "";
let dateTimer = null;

function getCurrentDate() {
  return debugDate || new Date();
}

function isDayUnlocked(day) {
  return day >= 1 && day <= availableDay(getCurrentDate());
}

function defaultIndex() {
  return Math.max(1, availableDay(getCurrentDate())) - 1;
}

function taskDateParameter(day) {
  return `${String(day).padStart(2, "0")}-12-${ADVENT_YEAR}`;
}

function selectTask(index, force = false) {
  if (!Number.isInteger(index) || index < 0 || index >= tasks.length) {
    console.error("Invalid task index:", index);
    status.textContent = "That letter could not be selected. Please try another day.";
    return;
  }
  if (index === selectedIndex && !force) return;
  if (index !== selectedIndex) letter.classList.add("is-changing-day");
  selectedIndex = index;
  letterController.setOpen(false, false);
  const day = index + 1;
  const date = formatTaskDate(day);
  const unlocked = isDayUnlocked(day);
  letter.hidden = !unlocked;
  placeholder.hidden = unlocked;
  shareTask.disabled = true;
  if (!unlocked) {
    seal.disabled = true;
    taskHeading.textContent = "";
    briefDay.textContent = "";
    briefCopy.replaceChildren();
    placeholderMessage.textContent = `This letter arrives on ${date}.`;
    updateCalendar();
    return;
  }
  const task = tasks[index];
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
  nextDay.disabled = selectedIndex === null || selectedIndex === tasks.length - 1;
  calendarHint.textContent = "Choose any day. Future letters arrive on their date.";
  Array.from(calendarGrid.children).forEach((button, index) => {
    const unlocked = isDayUnlocked(index + 1);
    button.classList.toggle("is-future", !unlocked);
    button.setAttribute("aria-pressed", String(index === selectedIndex));
    const date = formatTaskDate(index + 1);
    button.setAttribute("aria-label", unlocked
      ? date
      : `${date}, not yet available`);
  });
}

function refreshDate(force = false) {
  if (tasks.length === 0) return;
  const key = dateKey(getCurrentDate());
  if (!force && key === lastDate) return;
  lastDate = key;
  const index = hasSelectedDate && selectedIndex !== null ? selectedIndex : defaultIndex();
  if (index !== selectedIndex || force || letter.hidden === isDayUnlocked(index + 1)) {
    selectTask(index, true);
  } else {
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
  if (index < 0 || index >= tasks.length) return;
  navigateToTask(index);
}

function navigateToTask(index) {
  if (index === selectedIndex) return;
  const url = new URL(window.location.href);
  url.searchParams.set("date", taskDateParameter(index + 1));
  window.history.pushState(null, "", url);
  hasSelectedDate = true;
  status.textContent = "";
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
        refreshDate();
        navigateToTask(index);
        calendar.close();
        if (letter.hidden) placeholder.focus({ preventScroll: true });
        else if (letter.classList.contains("is-open")) brief.focus({ preventScroll: true });
        else seal.focus({ preventScroll: true });
      });
      calendarGrid.append(button);
    });
    const warning = setupUrlParameters();
    refreshDate(true);
    scheduleDateRefresh();
    calendarToggle.disabled = false;
    status.textContent = warning;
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

shareTask.addEventListener("click", () => {
  refreshDate();
  if (shareTask.disabled || selectedIndex === null) return;

  const day = selectedIndex + 1;
  const date = formatTaskDate(day);
  const name = tasks[selectedIndex].name;
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const dateParam = taskDateParameter(day);
  const link = `${baseUrl}?date=${dateParam}`;
  shareMessage.replaceChildren(
    document.createTextNode(`I completed the Taskmas task for ${date}: "`),
    Object.assign(document.createElement("strong"), { textContent: name }),
    document.createTextNode(`".\n\nSee the full task description at: ${link}\n\nHere is my contribution:`),
  );
  shareText = shareMessage.textContent;
  status.textContent = "";
  shareStatus.textContent = "";
  shareDialog.showModal();
  shareNative.focus({ preventScroll: true });
});

document.querySelector("#share-close").addEventListener("click", () => shareDialog.close());

async function copyShareMessage() {
  let clipboardError;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(shareText);
      return true;
    }
  } catch (error) {
    clipboardError = error;
  }

  let fallback;
  try {
    fallback = document.createElement("textarea");
    fallback.value = shareText;
    fallback.setAttribute("readonly", "");
    fallback.style.position = "fixed";
    fallback.style.opacity = "0";
    shareDialog.append(fallback);
    fallback.select();
    if (document.execCommand("copy")) return true;
    throw new Error("The browser could not copy the message.");
  } catch (fallbackError) {
    console.error("Unable to copy the share message:", clipboardError, fallbackError);
    shareStatus.textContent = "Could not copy automatically. Please select and copy the message above.";
    shareMessage.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(shareMessage);
    selection.removeAllRanges();
    selection.addRange(range);
    return false;
  } finally {
    if (fallback) fallback.remove();
  }
}

shareCopy.addEventListener("click", async () => {
  shareStatus.textContent = "";
  if (await copyShareMessage()) shareStatus.textContent = "Message copied.";
});

shareNative.addEventListener("click", async () => {
  shareStatus.textContent = "";
  if (typeof navigator.share !== "function") {
    shareStatus.textContent = "System sharing is unavailable in this browser. Use HTTPS or localhost in a supported browser, or choose Copy message.";
    return;
  }
  try {
    await navigator.share({ text: shareText });
  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Unable to share the task message:", error);
    shareStatus.textContent = "Could not open system sharing. Please try again or choose Copy message.";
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
  const warnings = [];
  const debugParam = params.get("debug");
  debugDate = debugParam === null ? null : parseQueryDate(debugParam);
  if (debugParam !== null && !debugDate) {
    warnings.push("Invalid debug date. Use DD-MM-YYYY.");
  }

  const dateParam = params.get("date");
  const date = dateParam === null ? null : parseQueryDate(dateParam);
  hasSelectedDate = Boolean(date && date.getFullYear() === ADVENT_YEAR &&
    date.getMonth() === 11 && date.getDate() <= ADVENT_DAYS);
  if (dateParam !== null && !hasSelectedDate) {
    warnings.push("Invalid task date. Choose a date from December 1 to 24, 2026.");
  }
  selectedIndex = hasSelectedDate ? date.getDate() - 1 : null;
  if (warnings.length) console.warn(warnings.join(" "));
  return warnings.join(" ");
}

window.addEventListener("popstate", () => {
  if (tasks.length === 0) return;
  const warning = setupUrlParameters();
  refreshDate(true);
  status.textContent = warning;
});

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

