import { prettyTime, formatDatePL, isISODate } from '../lib/date';
import { scheduleForDate, type Schedule } from '../lib/schedule';

const data = document.getElementById('schedule-json');
const input = document.getElementById('lookup-date') as HTMLInputElement | null;
const out = document.getElementById('lookup-result');
if (data?.textContent && input && out) {
  const schedule = JSON.parse(data.textContent) as Schedule;
  const render = () => {
    if (!isISODate(input.value)) {
      out.textContent = 'Wybierz datę, a pokażemy porządek na ten dzień.';
      return;
    }
    const d = scheduleForDate(input.value, schedule);
    const parts = [
      `${formatDatePL(d.date, 'long')}.`,
      d.masses.length
        ? `Msze święte i nabożeństwa: ${d.masses.map((m) => prettyTime(m.time) + (m.note ? ` (${m.note})` : '')).join(', ')}.`
        : 'Tego dnia nie ma Mszy świętych.',
      d.confessions.length
        ? `Spowiedź: ${d.confessions.map((c) => `${prettyTime(c.from)}–${prettyTime(c.to)}`).join(', ')}.`
        : 'Brak stałych godzin spowiedzi.',
      d.officeClosed ? 'Kancelaria nieczynna.' : d.office.length ? `Kancelaria: ${d.office.map((c) => `${prettyTime(c.from)}–${prettyTime(c.to)}`).join(', ')}.` : 'Kancelaria nieczynna.',
    ];
    if (d.exceptions.length) parts.push(`Wyjątek: ${d.exceptions.map((e) => e.label).join('; ')}.`);
    out.textContent = parts.join(' ');
  };
  input.addEventListener('input', render);
  input.addEventListener('change', render);
  render();
}
