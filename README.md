# Parafia św. Józefa Robotnika w Zielonej Dolinie

> **To fikcyjna parafia.** Nazwy, osoby, adresy, numery telefonów, historia i konto bankowe są zmyślone.
> Projekt portfolio pokazuje, jak dziś przebudować przestarzały serwis parafialny (HTML 4 wyeksportowany z Worda, ok. 2006).

Strona statyczna w Astro + TypeScript, z treścią w plikach Markdown/YAML, panelem redakcji (Decap CMS) i dużym naciskiem na dostępność dla seniorów.

**English summary.** A fictional Catholic parish website rebuilt as a modern static site (Astro 7, strict TypeScript, content collections with schema validation, hand-written CSS). Features: data-driven Mass schedule with holiday/summer exceptions, weekly announcements and Mass intentions archive, event calendar with iCal export, sacrament checklists, pilgrimages with a demo sign-up form, a clearly fictional donation page, generated SVG gallery, accessibility-first UX (text size toggle, high-contrast mode, keyboard navigation, print styles) and a git-based CMS (Decap) config for non-technical editors. Vitest covers schedule exceptions, iCal output, liturgical-week grouping and content integrity. Lighthouse: 100 in all four categories on 8 key pages (mobile and desktop). All text is in Polish; no real people, parishes or accounts are used.

## Po co

Wiele parafialnych stron to ręcznie klejony HTML: nieczytelny na telefonie, z ogłoszeniami wklejanymi z Worda, bez dostępności i bez porządku Mszy, który dałoby się zmienić bez informatyka. Ten projekt pokazuje alternatywę: szybki serwis, w którym sekretarka edytuje ogłoszenia i godziny w formularzu, a strona sama układa z tego widoki.

## Funkcje

- **Strona główna:** ogłoszenia na ten tydzień, najbliższe Msze (przeliczane w przeglądarce według bieżącej godziny), spowiedź i kancelaria na dziś, wydarzenia, szybki kontakt.
- **Msze, spowiedź, kancelaria** (`/msze/`): stały tydzień + **wyjątki** (święta, Roraty, Triduum, Boże Ciało, wakacje) z trybami *zastąp / dodaj / usuń* i filtrem dni tygodnia. Wyszukiwarka dowolnego dnia.
- **Ogłoszenia** (archiwum tygodniowe, strona do druku) i **intencje mszalne** (tygodnie niedziela-sobota).
- **Kalendarz** z grupowaniem po tygodniach liturgicznych, świętami ruchomymi liczonymi z daty Wielkanocy oraz eksportem iCal (cały kalendarz `/kalendarz.ics` i pojedyncze wydarzenia).
- **Sakramenty:** praktyczne listy z polami do zaznaczania (chrzest, I Komunia, bierzmowanie, małżeństwo, pogrzeb, namaszczenie chorych).
- **Wspólnoty, historia, duszpasterze, galeria** (ilustracje SVG generowane kodem z ziarna i palety, bez zdjęć).
- **Pielgrzymki** ze stronami szczegółów i formularzem zapisów (tryb demo).
- **Ofiara:** strona z oznaczonym jako fikcyjny numerem konta. Brak płatności online.

## Dostępność

- Przyciski **A / A+ / A++** (rozmiar tekstu) i **Wysoki kontrast** (czarne tło, żółty/biały tekst), zapamiętywane w `localStorage`; uwzględnione też `prefers-contrast: more` i `prefers-reduced-motion`.
- Krój **Atkinson Hyperlegible** (hostowany lokalnie; zera są przekreślone, to cecha kroju zwiększająca czytelność).
- Obsługa klawiaturą, link „Przejdź do treści”, widoczny fokus, cele dotykowe min. 44 px, etykiety i komunikaty błędów w formularzu (`role="alert"`), poprawne nagłówki i obszary.
- Style do druku: ogłoszenia, intencje i listy sakramentów bez menu, czarny tekst na białym.
- Brak zewnętrznych skryptów, reklam i ciasteczek (poza panelem `/admin/`, który ładuje Decap z CDN).
- Szczegóły: strona `/dostepnosc/`.

## Edycja treści bez kodu

Cała treść jest w `src/content/`:

| Co | Gdzie | Format |
|---|---|---|
| Ogłoszenia (1 plik = 1 niedziela) | `ogloszenia/RRRR-MM-DD.md` | Markdown + front-matter |
| Intencje (1 plik = 1 tydzień) | `intencje/RRRR-MM-DD.yaml` | YAML |
| Wydarzenia | `wydarzenia/*.md` | Markdown |
| Sakramenty, wspólnoty, duszpasterze, pielgrzymki | odpowiednie foldery | Markdown |
| Porządek Mszy, wyjątki, dane parafii, historia, galeria | `ustawienia/*.yaml` | YAML |

Schematy (Zod) sprawdzają każdy plik przy budowaniu: zła data lub godzina zatrzymuje build z czytelnym komunikatem, więc błąd nie trafi na stronę.

### Praca sekretarki w panelu (Decap CMS)

1. Wejście na `/admin/` i logowanie kontem GitHub (lub inną metodą, którą wybierze parafia).
2. „Ogłoszenia duszpasterskie” → „Nowe ogłoszenia na niedzielę”, wpisanie nazwy niedzieli, daty i treści (przyciski: nagłówek, lista, pogrubienie).
3. „Opublikuj”. Decap zapisuje plik w repozytorium (commit), a hosting sam przebudowuje stronę (1-2 minuty).
4. Godziny Mszy i święta: „Ustawienia strony” → „Porządek Mszy…”, sekcja „Wyjątki”.

**Stan w tym demo:** `public/admin/config.yml` jest kompletny, ale **nie jest połączony z żadnym repozytorium** i nie był uruchomiony na żywo (to konfiguracja do sprawdzenia przy wdrożeniu). Aby go uruchomić:

- *lokalnie:* `npx decap-server` w jednym terminalu, `npm run dev` w drugim, adres `http://localhost:4321/admin/` (`local_backend: true`).
- *produkcyjnie:* w `config.yml` wpisz `backend.repo: login/repozytorium`, skonfiguruj uwierzytelnianie (np. własny serwer OAuth GitHub albo Netlify Identity + Git Gateway) i opublikuj stronę na hostingu, który buduje się po każdym commicie.

Linki w Markdownie zapisuj względnie (np. `../../intencje/`), by działały także przy wdrożeniu w podkatalogu.

## Stos

Astro 7 (static) · TypeScript strict · content collections (glob loader + Zod) · ręcznie pisany CSS · Vitest · ESLint · Playwright-core (smoke) + axe-core · Lighthouse · fonty `@fontsource` (Literata, Atkinson Hyperlegible).

Logika danych jest w `src/lib/` i jest niezależna od frameworka:

- `schedule.ts`: plan dnia z wyjątkami, najbliższe Msze, zestawienie wyjątków,
- `liturgy.ts`: Wielkanoc, święta ruchome, okresy liturgiczne, grupowanie w tygodnie liturgiczne (z Mszą wigilijną liczoną do następnej niedzieli),
- `ical.ts`: iCalendar zgodny z RFC 5545 (VTIMEZONE Europe/Warsaw, składanie linii, escapowanie),
- `art.ts`: deterministyczne ilustracje SVG.

## Uruchomienie

```bash
npm install
npm run dev          # http://localhost:4321
npm run verify       # astro check + eslint + vitest + build
npm run preview      # podgląd zbudowanej strony
node scripts/smoke.mjs --shots   # test dymny + axe + zrzuty do docs/screenshots (wymaga /usr/bin/google-chrome)
node scripts/lighthouse.mjs      # Lighthouse dla 8 stron, mobile + desktop
```

Zmienne środowiskowe (opcjonalne): `SITE_URL`, `BASE_PATH` (wdrożenie w podkatalogu), `REFERENCE_DATE=RRRR-MM-DD` (zamraża „dzisiaj” w treściach generowanych podczas budowania; zawartość demo dotyczy grudnia 2026 - maja 2027), `PUBLIC_FORM_ENDPOINT` (patrz niżej).

## Wdrożenie

Wynik `npm run build` to katalog `dist/` z czystymi plikami statycznymi: Netlify, Cloudflare Pages, GitHub Pages, zwykły serwer WWW. Przy podkatalogu ustaw `BASE_PATH=/nazwa/`. Aby „dzisiejsze” dane (np. lista najbliższych wydarzeń) były aktualne, przebudowuj stronę codziennie (cron/webhook); widżet „Najbliższe Msze” liczy się dodatkowo w przeglądarce.

## Formularz zapisów na pielgrzymkę: podłączenie backendu

Domyślnie formularz **niczego nie wysyła**: waliduje dane i pokazuje potwierdzenie na ekranie (`src/scripts/signup.ts`). Aby zbierać zgłoszenia, ustaw `PUBLIC_FORM_ENDPOINT` na adres przyjmujący JSON metodą POST (Formspree, Netlify Forms przez funkcję, własne API, skrypt Google Apps Script), np. `PUBLIC_FORM_ENDPOINT=https://formspree.io/f/xxxx npm run build`. Wysyłane są pola: `name, phone, email, people, notes, consent, pilgrimage`. Przed użyciem produkcyjnym uzupełnij treść zgody RODO i politykę prywatności.

## Wyniki kontroli (stan na ostatni commit)

- `astro check`: 0 błędów, 0 ostrzeżeń, 0 podpowiedzi; `eslint`: czysto; `vitest`: 38 testów zielonych; `astro build`: 51 stron.
- Lighthouse (8 stron × mobile i desktop, Chrome headless): Performance, Accessibility, Best Practices i SEO = **100** na każdej; CLS 0 na stronie głównej (mobile).
- axe-core (WCAG 2.0/2.1/2.2 A i AA) na 21 stronach (desktop i mobile) oraz w trybach wysokiego kontrastu i największego tekstu: brak naruszeń.
- Zrzuty ekranu: `docs/screenshots/` (desktop, mobile, duży tekst, wysoki kontrast, druk).

Znane braki: panel Decap nie był uruchomiony na żywo; brak testów z czytnikami ekranu i z udziałem seniorów; skrypt smoke i Lighthouse są lokalne (bez CI); treści są jedynie przykładowe; nie ma wersji angielskiej (nie była potrzebna).

## Licencja

Kod: MIT (`LICENSE`). Treści, nazwy, ilustracje: fikcyjne, tylko do celów demonstracyjnych.
