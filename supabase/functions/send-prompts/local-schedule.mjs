// The schedule is a wall-clock choice, not a fixed UTC hour.
const weekdays = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
export function localSchedule(now, zone, time, days) {
  const match = typeof time === 'string' && time.trim().match(/^(0?[1-9]|1[0-2]):(00)\s+(AM|PM)$/i);
  if (!match || !Array.isArray(days) || typeof zone !== 'string' || !zone.trim()) throw new Error('Invalid regular prompt schedule');
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  // Use named timezone on this instant. Invalid zones throw; do not silently send at UTC.
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    weekday: 'long', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map(p => [p.type,p.value]));
  const day = parts.weekday.toLowerCase();
  if (!weekdays.includes(day)) throw new Error('Invalid local weekday');
  const localDate = `${parts.year}-${parts.month}-${parts.day}`;
  return {
    due: days.includes(day) && Number(parts.hour) === hour,
    localDate, formattedDate: `${Number(parts.month)}/${Number(parts.day)}/${parts.year}`,
  };
}
