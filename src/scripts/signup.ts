/**
 * Formularz zapisów na pielgrzymkę.
 * Tryb demo (domyślnie): walidacja + potwierdzenie na ekranie, nic nie jest wysyłane.
 * Tryb produkcyjny: ustaw PUBLIC_FORM_ENDPOINT, wtedy dane (JSON) są wysyłane metodą POST.
 */
const form = document.getElementById('signup') as HTMLFormElement | null;
const done = document.getElementById('signup-done');
const summary = document.getElementById('signup-summary');
if (form && done && summary) {
  form.hidden = false;
  const endpoint = form.dataset.endpoint ?? '';

  const rules: Record<string, (el: HTMLInputElement) => string> = {
    name: (el) => (el.value.trim().length < 3 ? 'Wpisz imię i nazwisko.' : ''),
    phone: (el) => (/^[+\d][\d\s-]{6,}$/.test(el.value.trim()) ? '' : 'Wpisz numer telefonu, np. 555 010 200.'),
    email: (el) => (el.value && !el.validity.valid ? 'Adres e-mail wygląda na niepełny.' : ''),
    people: (el) => (Number(el.value) >= 1 && Number(el.value) <= 6 ? '' : 'Podaj liczbę od 1 do 6.'),
    consent: (el) => (el.checked ? '' : 'Bez zgody nie możemy przyjąć zgłoszenia.'),
  };

  const validate = (): boolean => {
    let first: HTMLInputElement | null = null;
    for (const [id, rule] of Object.entries(rules)) {
      const el = form.elements.namedItem(id) as HTMLInputElement | null;
      const err = document.getElementById(`err-${id}`);
      if (!el || !err) continue;
      const msg = rule(el);
      err.textContent = msg;
      el.setAttribute('aria-invalid', String(Boolean(msg)));
      if (msg && !first) first = el;
    }
    first?.focus();
    return !first;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    data.pilgrimage = form.dataset.pilgrimage ?? '';
    if (endpoint) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(String(res.status));
      } catch {
        const err = document.getElementById('err-name');
        if (err) err.textContent = 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie albo zadzwoń do kancelarii.';
        return;
      }
    }
    const labels: Record<string, string> = { name: 'Imię i nazwisko', phone: 'Telefon', email: 'E-mail', people: 'Liczba osób', notes: 'Uwagi' };
    summary.replaceChildren();
    for (const [k, label] of Object.entries(labels)) {
      const v = String(data[k] ?? '').trim();
      if (!v) continue;
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = v;
      summary.append(dt, dd);
    }
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  document.getElementById('signup-reset')?.addEventListener('click', () => {
    form.reset();
    done.hidden = true;
    form.hidden = false;
    (form.elements.namedItem('name') as HTMLInputElement | null)?.focus();
  });
}
