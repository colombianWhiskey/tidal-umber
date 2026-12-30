import fs from 'node:fs';
import path from 'node:path';

const DAY = 24 * 60 * 60 * 1000;
const PARK_DAYS = { not_found: 7, empty: 3 };

export function loadHealth(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export function saveHealth(file, health) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(health));
  fs.renameSync(tmp, file);
}

export const isMiss = (outcome) => outcome in PARK_DAYS;

export function isParked(health, key, now) {
  return (health[key] ?? 0) > now;
}

// Boards answer "not found" or "empty" by mistake now and then, so the first miss
// only leaves an entry (not parked) and the next one parks. A dead board keeps its
// entry, so it parks again on its first miss after the days run out.
export function recordBoard(health, key, outcome, now) {
  if (outcome === 'ok') delete health[key];
  else if (PARK_DAYS[outcome]) health[key] = key in health ? now + PARK_DAYS[outcome] * DAY : now;
}
