export const ADVENT_YEAR = 2026;
export const ADVENT_DAYS = 24;

const displayDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

export function dateKey(date) {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function formatDate(date) {
  return displayDateFormat.format(date);
}

export function formatTaskDate(day) {
  return formatDate(new Date(ADVENT_YEAR, 11, day));
}

export function formatDebugDate(date) {
  return dateKey(date).split("-").reverse().join("/");
}

export function parseDebugDate(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T12:00:00`);
  return Number(year) > 0 &&
    date.getFullYear() === Number(year) &&
    date.getMonth() + 1 === Number(month) &&
    date.getDate() === Number(day)
    ? date
    : null;
}

export function parseQueryDate(value) {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T12:00:00`);
  return Number(year) > 0 &&
    date.getFullYear() === Number(year) &&
    date.getMonth() + 1 === Number(month) &&
    date.getDate() === Number(day)
    ? date
    : null;
}

export function getEffectiveDate(currentDate, debugDate, queryDate) {
  if (debugDate) return debugDate;
  if (queryDate) return queryDate;
  return currentDate;
}

export function availableDay(date) {
  if (date < new Date(ADVENT_YEAR, 11, 1)) return 0;
  if (date >= new Date(ADVENT_YEAR, 11, ADVENT_DAYS)) return ADVENT_DAYS;
  return date.getDate();
}

export function validateTasks(data) {
  if (!Array.isArray(data) || data.length !== ADVENT_DAYS || data.some((task, index) =>
    task === null || typeof task !== "object" ||
    task.id !== index + 1 ||
    task.date !== `${ADVENT_YEAR}-12-${String(index + 1).padStart(2, "0")}` ||
    typeof task.name !== "string" || !task.name.trim() ||
    !Array.isArray(task.briefs) || task.briefs.length === 0 ||
    task.briefs.some((text) => typeof text !== "string" || !text.trim()))) {
    throw new Error("The task list must contain 24 ordered tasks with names and briefs.");
  }
  return data;
}
