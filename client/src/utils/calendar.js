const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
const esc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

export function googleCalendarUrl(s) {
  const start = new Date(s.deadline);
  const end = new Date(start.getTime() + 86400000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Deadline: ${s.name}`,
    dates: `${ymd(start)}/${ymd(end)}`,
    details: `Apply here: ${s.officialLink || ''}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcs(s) {
  const start = new Date(s.deadline);
  const end = new Date(start.getTime() + 86400000);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Scholarship Tracker//EN',
    'BEGIN:VEVENT',
    `UID:${s._id}@scholarship-tracker`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(start)}`,
    `DTEND;VALUE=DATE:${ymd(end)}`,
    `SUMMARY:${esc(`Deadline: ${s.name}`)}`,
    `DESCRIPTION:${esc(`Apply here: ${s.officialLink || ''}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'scholarship-deadline.ics';
  a.click();
  URL.revokeObjectURL(url);
}
