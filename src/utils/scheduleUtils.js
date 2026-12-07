import { jsonBase } from '../config';

async function fetchScheduleFile(filename) {
  try {
    const response = await fetch(`${jsonBase}/${filename}`);
    if (!response.ok) return {};
    const schedule = await response.json();
    if (!schedule || typeof schedule !== 'object' || Array.isArray(schedule)) return {};
    return { schedule, lastModified: response.headers.get('Last-Modified') };
  } catch {
    return {};
  }
}

export async function fetchSchedule(year) {
  const [centerooFile, outerooFile] = await Promise.all([
    fetchScheduleFile(`centeroo_${year}.json`),
    fetchScheduleFile(`outeroo_${year}.json`)
  ]);
  const { schedule: centeroo = {} } = centerooFile;
  const { schedule: outeroo = {} } = outerooFile;
  const exists = Object.keys(centeroo).length > 0 || Object.keys(outeroo).length > 0;

  // Get latest Last-Modified
  const lmCent = centerooFile.lastModified;
  const lmOut = outerooFile.lastModified;
  let lastModified = null;
  if (lmCent || lmOut) {
    const dCent = lmCent ? new Date(lmCent) : null;
    const dOut = lmOut ? new Date(lmOut) : null;
    let latest = dCent;
    if (!latest || (dOut && dOut > latest)) latest = dOut;
    if (latest) lastModified = latest.toLocaleString();
  }

  return { exists, centeroo, outeroo, lastModified };
}
