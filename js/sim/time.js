// Game clock and calendar. Time is stored in game seconds since the start (Day 1, 07:00).
import { hash2, hash3, clamp, smoothstep } from '../core/math.js';

export const DAY = 86400, HOUR = 3600, MIN = 60;
export const START_TIME = 7 * HOUR;
export const MONTHS = ['Upper Light Month', 'Lower Light Month', 'Upper Fire Month', 'Lower Fire Month', 'Upper Earth Month', 'Lower Earth Month', 'Upper Wind Month', 'Lower Wind Month', 'Upper Water Month', 'Lower Water Month', 'Upper Darkness Month', 'Lower Darkness Month'];
export const START_MONTH = 3; // Lower Fire Month (late spring)
export const DAYS_PER_MONTH = 30;

export const dayOf = (t) => Math.floor(t / DAY);
export const hourOf = (t) => (t % DAY) / HOUR;
export function calendar(t) {
  const d = dayOf(t);
  const m = (START_MONTH + Math.floor(d / DAYS_PER_MONTH)) % 12;
  const dm = (d % DAYS_PER_MONTH) + 1;
  const year = Math.floor((START_MONTH + Math.floor(d / DAYS_PER_MONTH)) / 12);
  return { day: d, month: m, monthName: MONTHS[m], dom: dm, year, hour: hourOf(t) };
}
// A time of day on the 12-hour clock: "7:05 am", "12:00 pm" for noon, "12:30 am" for half past midnight. h in hours
// (any number: 25 is 1:00 am); round: to the nearest minute, else the minute it is in.
export function fmtHour(h, round = false) {
  const m = ((round ? Math.round(h * 60) : Math.floor(h * 60 + 1e-6)) % 1440 + 1440) % 1440;
  const hh = Math.floor(m / 60), mm = m % 60;
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
}
export function fmtClock(t) { return fmtHour(hourOf(t)); }
// The day you are on, counting from the day you arrived: "Day 1", "Day 2"...
export const fmtDay = (t) => `Day ${dayOf(t) + 1}`;
export function fmtDate(t) {
  const c = calendar(t);
  const suf = (n) => (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  return `${c.dom}${suf(c.dom)} of the ${c.monthName}`;
}
export function fmtDuration(sec) {
  if (sec < HOUR) return `${Math.round(sec / MIN)} min`;
  if (sec < DAY) return `${(sec / HOUR).toFixed(sec < 10 * HOUR ? 1 : 0)} h`;
  return `${(sec / DAY).toFixed(1)} days`;
}
export function partOfDay(h) {
  if (h < 5) return 'Night';
  if (h < 7) return 'Dawn';
  if (h < 11) return 'Morning';
  if (h < 14) return 'Midday';
  if (h < 18) return 'Afternoon';
  if (h < 20.5) return 'Evening';
  return 'Night';
}
export const isNight = (h) => h < 5.5 || h > 20.5;
export const isDaylight = (h) => h > 6.2 && h < 19.6;

// Weather: smooth noise over time in hours. Returns {rain 0..1, cloud 0..1, fog 0..1, wind, label}
export function weatherAt(t, region = '') {
  const hrs = t / HOUR;
  const i = Math.floor(hrs / 6), f = (hrs / 6) - i;
  const v = (k) => hash2(k, 77, 5);
  const s = smoothstep(0, 1, f);
  const base = v(i) * (1 - s) + v(i + 1) * s;
  const front = hash3(Math.floor(hrs / 30), 3, 8, 1);
  const cloud = clamp(base * 1.1 + (front > 0.6 ? 0.3 : 0) - 0.1, 0, 1);
  let rain = clamp((cloud - 0.62) * 3, 0, 1) * (front > 0.45 ? 1 : 0.4);
  const h = hourOf(t);
  let fog = clamp((h < 8 && h > 4 ? (8 - h) / 4 : 0) * (hash2(dayOf(t), 9, 2) > 0.6 ? 0.7 : 0.15) + rain * 0.25, 0, 1);
  if (region === 'katze') { fog = Math.max(fog, 0.85); rain *= 0.3; }
  const label = rain > 0.6 ? 'Heavy rain' : rain > 0.15 ? 'Rain' : fog > 0.5 ? 'Mist' : cloud > 0.6 ? 'Overcast' : cloud > 0.35 ? 'Cloudy' : 'Clear';
  return { rain, cloud, fog, label };
}
