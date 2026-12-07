import { availableYears, jsonBase } from '../config';
import { fetchSchedule } from './scheduleUtils';

async function fetchYearDetails(year) {
  try {
    const response = await fetch(`${jsonBase}/${year}.json`);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function fetchFestivalYear(year) {
  const details = await fetchYearDetails(year);
  const yearOff = details?.status === 'year-off';
  const { exists = false, centeroo = null, outeroo = null, lastModified = null } =
    yearOff ? {} : await fetchSchedule(year);

  const message = details?.message;
  const title = typeof message?.title === 'string' ? message.title.trim() : '';
  const markdown = typeof message?.markdown === 'string' ? message.markdown.trim() : '';
  const showMessage = (title || markdown) && (!exists || message.showWhen === 'always');

  return {
    year,
    yearOff,
    hasSchedule: exists,
    schedule: { Centeroo: centeroo, Outeroo: outeroo },
    lastModified,
    notice: yearOff || showMessage ? { title, markdown } : null
  };
}

export async function findLatestArchivedYear(beforeYear) {
  const olderYears = availableYears.filter(year => year < beforeYear).sort((a, b) => b - a);
  for (const year of olderYears) {
    const festival = await fetchFestivalYear(year);
    if (festival.hasSchedule) return year;
  }
  return null;
}
