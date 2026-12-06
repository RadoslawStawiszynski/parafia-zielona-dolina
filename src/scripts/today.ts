import { localNow } from '../lib/date';
import type { Schedule } from '../lib/schedule';
import { todaySummary } from '../lib/today';

const dataEl = document.getElementById('schedule-json');
const list = document.getElementById('today-masses');
if (dataEl?.textContent && list) {
  const schedule = JSON.parse(dataEl.textContent) as Schedule;
  const s = todaySummary(schedule, localNow());
  const set = (id: string, text: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('today-date', s.dateLabel);
  set('today-confession', s.confession);
  set('today-office', s.office);
  const notes = document.getElementById('today-notes');
  if (notes) {
    notes.textContent = s.notes.join(' · ');
    notes.hidden = s.notes.length === 0;
  }
  list.replaceChildren(
    ...s.masses.map((m) => {
      const li = document.createElement('li');
      const t = document.createElement('span');
      t.className = 'mass-time';
      t.textContent = m.time;
      const body = document.createElement('span');
      const when = document.createElement('span');
      when.className = 'mass-when';
      when.textContent = m.when;
      body.append(when);
      if (m.note) {
        const n = document.createElement('span');
        n.className = 'mass-note';
        n.textContent = m.note;
        body.append(n);
      }
      li.append(t, body);
      return li;
    }),
  );
}
