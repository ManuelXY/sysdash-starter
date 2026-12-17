# SysDash

Ein Monitoring-Dashboard, das Systemzustände und Live-Daten aus drei Web-APIs anzeigt.
Kursprojekt im Modul **Web Engineering, Services** (TEKO, HF Informatik), entstanden aus dem
Template `teko-lab/sysdash-starter`.

Gebaut mit **Next.js (App Router)**, **TypeScript** und **Tailwind CSS**.

## Was das Dashboard kann

- **Status aus Werten berechnet:** Jede Kachel hat Grenzwerte; der Status (OK, Warning, Critical)
  wird daraus abgeleitet und nie gespeichert. Die Kopfzeile fasst alle Systeme zusammen.
- **Drei Live-Quellen:** Wetter (JSON mit Key), Flughafen Zürich (XML ohne Key), ISS (JSON ohne Key).
- **Fehlertolerant:** Fällt eine Quelle aus, zeigt ihr Bereich die letzten Werte und meldet
  „Degraded". Gibt es keine gespeicherten Werte, meldet er „Down". Die anderen Bereiche laufen weiter.
- **Aktualisiert sich selbst:** Die Live-Quellen laden alle 30 Sekunden neu, zusätzlich per Refresh-Button.
- **Suchen und sortieren:** Kacheln live nach Name filtern, nach Schwere, Name oder Wert sortieren.
  Suche und Sortierung stehen in der URL (`?q=cpu&sort=name`) und überleben einen Reload.
- **System erfassen:** Ein Formular schickt Name und Wert an `POST /api/systems`; die Antwort
  erscheint sofort als Kachel. Eine Datenbank gibt es noch nicht, nach einem Reload ist der Eintrag weg.
- **Barrierefrei:** Status immer als Icon und Wort, sichtbarer Tastaturfokus, Lighthouse-Accessibility 100
  (Nachweis: `docs/lighthouse.png`).

## Loslegen

Voraussetzung: **Node.js** (LTS) ist installiert (`node -v`).

```bash
git clone https://github.com/ManuelXY/sysdash-starter.git
cd sysdash-starter
npm install     # einmalig: Abhängigkeiten laden
npm run dev     # Entwicklungsserver starten
```

Dann im Browser öffnen: **http://localhost:3000**

## API-Key einrichten (Wetterdaten)

Die Wetter-Kacheln brauchen einen kostenlosen Key von OpenWeatherMap
(openweathermap.org → Sign up → „API keys"). Ein neuer Key ist nicht sofort aktiv,
das kann bis zu zwei Stunden dauern.

1. `.env.example` nach `.env.local` kopieren.
2. Den Key hinter `OPENWEATHER_API_KEY=` eintragen.
3. Entwicklungsserver neu starten (`npm run dev`).

`.env.local` steht in `.gitignore` — der Key landet nie im Repo. Er bleibt ausserdem
auf dem Server: Der Browser ruft nur `/api/weather` auf, erst diese Route hängt den Key an.
Ohne Key läuft das Dashboard trotzdem; der Wetterbereich zeigt dann eine Fehlermeldung.

## Datenquellen

| Bereich | Quelle | Format | Weg |
|---|---|---|---|
| Server metrics | `data/systems.ts` | Mock | Status wird aus Wert + Grenzwerten berechnet |
| Weather in Lucerne | OpenWeatherMap | JSON, mit Key | Browser → `/api/weather` → OpenWeatherMap |
| Zurich Airport (LSZH) | aviationweather.gov (METAR) | XML, ohne Key | Browser → `/api/metar` → aviationweather.gov, im Browser mit `DOMParser` geparst |
| International Space Station | wheretheiss.at | JSON, ohne Key | Browser → `/api/iss` → wheretheiss.at |

Jede Live-Quelle hat ihren eigenen Lade-, Leer- und Fehlerzustand (Timeout, 429,
abgelehnter Key, kein Netz, unlesbare Antwort), ein Status-Badge (OK, Degraded, Down)
und einen Refresh-Button. Der letzte erfolgreiche Stand liegt im `localStorage` des Browsers.

## Aufbau

Die Logik ist von der Darstellung getrennt: Unter `lib/` liegen reine Funktionen ohne React,
die Komponenten halten nur State und rufen diese Funktionen auf.

| Datei | Wofür |
|---|---|
| `app/page.tsx` | Startseite: übergibt die Startdaten an das Dashboard |
| `app/layout.tsx` | Grundgerüst der Seite, bindet die Schrift ein |
| `app/globals.css` | Design-Tokens (Farben, Schrift) für Tailwind + Fokus-Stil |
| `app/api/weather/route.ts` | Server-Route zu OpenWeatherMap (hält den Key geheim) |
| `app/api/metar/route.ts` | Server-Route zu aviationweather.gov (reicht das XML durch) |
| `app/api/iss/route.ts` | Server-Route zu wheretheiss.at |
| `app/api/systems/route.ts` | `POST`: prüft die Eingabe, vergibt die `id`, gibt das System zurück |
| `components/Dashboard.tsx` | Hält den State (Systeme, Suche, Sortierung) und setzt die Seite zusammen |
| `components/AddSystemForm.tsx` | Formular mit zwei controlled Inputs |
| `components/Tile.tsx`, `TileGrid.tsx` | Kachel und responsives Raster (1 / 2 / 3 Spalten) |
| `components/StatusBadge.tsx`, `StatusIcon.tsx` | Status als Icon + Wort (nie nur Farbe) |
| `components/StatusSummary.tsx` | Gesamtbild in der Kopfzeile (`reduce`) |
| `components/RemoteSection.tsx` | Bereich für eine Live-Quelle mit allen Zuständen |
| `components/WeatherSection.tsx`, `MetarSection.tsx`, `IssSection.tsx` | Die drei Live-Bereiche |
| `components/NoMatch.tsx` | Hinweis, wenn die Suche in einem Bereich nichts findet |
| `hooks/useRemoteData.ts` | Lädt Daten, verwaltet den Zustand, Polling, `refresh()` |
| `lib/status.ts` | `getStatus`, Zählen, schlimmster Status |
| `lib/systemLogic.ts` | Filtern, generisches `sortBy<T>`, URL-Parameter, Treffer hervorheben |
| `lib/http.ts` | `fetch` mit Timeout und typisierten Fehlern |
| `lib/weather.ts`, `lib/metar.ts`, `lib/iss.ts` | Antworten defensiv in Kacheln umwandeln (Tolerant Reader) |
| `lib/snapshot.ts` | Letzten erfolgreichen Stand im `localStorage` speichern und lesen |
| `lib/readings.ts` | Typ `Reading` + `toNumber` |
| `data/systems.ts` | Mock-Systemdaten + Typ `System` mit Grenzwerten |

## Qualität prüfen

**Responsiv:** In den Chrome-DevTools (F12 → Gerätewahl) bei genau diesen Breiten testen:

| Breite | Gerät | Spalten |
|---|---|---|
| 375 px | Smartphone | 1 |
| 1024 px | Tablet quer | 2 |
| 1440 px | Desktop | 3 |

**Barrierefreiheit:** F12 → Tab „Lighthouse" → nur „Accessibility" wählen → „Analyze page load".
Ziel ist ein Score von mindestens 90.

**Tastatur:** Mit Tab durch Suchfeld, Sortierung, Formular und Refresh-Buttons springen
(der blaue Rahmen zeigt den Fokus), mit Enter oder Leertaste auslösen.

**Fehlerfall:** Den Key in `.env.local` kurz umbenennen und den Server neu starten —
der Wetterbereich meldet „Degraded" oder „Down", der Rest der Seite läuft weiter.

**Typen und Abhängigkeiten:** `npx tsc --noEmit` und `npm audit` müssen ohne Befund durchlaufen.

## Tests

| Befehl | Was es prüft |
|---|---|
| `npm test` | Unit- und Integrationstests mit Vitest |
| `npm run test:watch` | dasselbe, testet bei jedem Speichern neu |
| `npm run test:e2e` | E2E-Tests mit Playwright: Login, geschützte Seite, Dashboard, dazu axe-core für Barrierefreiheit |
| `npm run audit:security` | prüft die laufende App aus Angreifersicht (Eingaben, XSS, Bundle, Header, Session, SSRF), Bericht in [SECURITY-AUDIT.md](SECURITY-AUDIT.md) |

**Welche Tests sind was:**

| Ebene | Dateien | Was geprüft wird |
|---|---|---|
| Unit (Logik ohne Netz und Browser) | `lib/status.test.ts`, `lib/systemLogic.test.ts`, `lib/bitcoin.test.ts` | `getStatus` knapp unter, genau auf und ohne Grenzen; Sortieren, Filtern und Zählen, auch mit leerer Liste; Parser mit kaputten Daten |
| Integration (Teile im Zusammenspiel, ohne Browser) | `app/api/systems/route.test.ts`, `app/api/bitcoin/route.test.ts` | Route-Handler: Unsinn → `400`, gültige Eingabe → `201`; Kraken antwortet 500, 429, Unsinn oder gar nicht → klarer Fehler (`502`, `429`) statt Absturz. `fetch` ist dabei durch einen Stub ersetzt, damit der Test nicht vom echten Server abhängt. |
| E2E (die App im echten Browser) | `e2e/dashboard.spec.ts`, `e2e/a11y.spec.ts` | ohne Login → `/login`; Login → geschützte Seite → Dashboard mit Kacheln; axe-core auf Login und Dashboard. In der Pipeline gegen den Container. |

Unit-Tests heissen `*.test.ts` und liegen neben der getesteten Datei. E2E-Tests heissen `*.spec.ts`
und liegen in `e2e/`. Für `npm run test:e2e` muss `APP_PASSWORD` in `.env.local` stehen; Playwright
baut und startet die App dann selbst. Beim ersten Mal einmalig `npx playwright install chromium`.

In der Pipeline laufen die Unit-Tests im Job „Prüfen", die E2E-Tests im Job „Docker" gegen genau
das Image, das ausgeliefert würde. Die Zugangsdaten dafür erzeugt die Pipeline bei jedem Lauf neu.

**Mutationsprobe:** Jeder dieser absichtlich eingebauten Fehler macht mindestens einen Test rot:

| Eingebauter Fehler | rot wird |
|---|---|
| `getStatus`: `>=` wird zu `>` | Grenzwert-Tests bei 75 / 90 und 65 / 80 |
| Sortierung ohne Kopie (`items.sort(...)`) | Sortier-Tests mit `Object.freeze` (TypeScript meldet es wegen `readonly` zusätzlich schon beim Typecheck) |
| Rang von `crit` und `warn` vertauscht | `worstStatus`, `severityRank`, Sortierung nach Schwere |
| Bitcoin-Grenze `>= 50 000` wird zu `> 50 000` | Grenzwert-Test bei 50 000 CHF |
| Krakens `error`-Feld nicht mehr geprüft | Route-Test „Fehler auch bei HTTP 200" |

## Qualität

Gemessen mit Lighthouse 12 (CLI, Desktop-Preset, Production-Build, Median aus 3 Läufen).
Die externen APIs waren dabei durch feste Testantworten ersetzt, damit die Werte nicht vom Netz abhängen.

| | Dashboard vorher | Dashboard nachher | Login vorher | Login nachher |
|---|---|---|---|---|
| Performance | 100 | 100 | 100 | 100 |
| Accessibility | 100 | 100 | 100 | 100 |
| LCP | 0,62 s | 0,58 s | 0,54 s | 0,41 s |
| CLS | 0,005 | 0,000 | 0,000 | 0,000 |

- **Performance:** Das Dashboard las Suche und Sortierung mit `useSearchParams` im Browser. Next.js
  verlangte dafür eine Suspense-Grenze, der Server schickte nur „Loading dashboard…", und das ganze
  Dashboard erschien erst nach dem JavaScript. Jetzt liest `app/page.tsx` die URL-Parameter auf dem
  Server und liefert das fertige Dashboard als HTML → kein Layout-Shift mehr (CLS 0), schnelleres LCP,
  und die Kacheln sind auch ohne JavaScript sichtbar.
- **Accessibility:** Lighthouse und axe-core finden nichts. Von Hand geprüft: Login und Dashboard nur
  mit `Tab`/`Enter` bedienbar, Fokus immer sichtbar; bei 200 % Zoom kein horizontales Scrollen und
  keine abgeschnittenen Texte; ein Screenreader liest pro Kachel Titel, Wert und Status
  (z. B. „CPU Load, 93 %, Critical").
- **Bekannt, nicht behoben:** Lighthouse meldet rund 13 KiB „Legacy JavaScript". Das sind Polyfills,
  die Next.js selbst mitliefert, nicht Code aus diesem Projekt.

## Betrieb

**Live:** https://sysdash-manuel.vercel.app
**Health-Check:** https://sysdash-manuel.vercel.app/api/health zeigt den Commit, der gerade läuft.

**So kommt eine Änderung live:** Push auf `main` → GitHub Actions (`.github/workflows/ci-cd.yml`):

| Job | Was passiert |
|---|---|
| Prüfen | Lint, Typen, Unit-Tests, `npm audit`, Build |
| Docker | Image bauen, Container starten, Health-Check, E2E-Tests gegen den Container |
| Deploy | nur wenn beide grün sind: `vercel build` und `vercel deploy --prod`, danach Health-Check der Live-URL |

**Dauer:** Ein ganzer Lauf bis inklusive Deploy dauerte 3:02 Minuten, solange Prüfen (36 s) und Docker (94 s)
noch nacheinander liefen. Jetzt laufen die beiden parallel, weil Docker nichts aus Prüfen braucht. Der
Deploy wartet weiterhin auf beide. Die längsten Schritte sind „Image bauen“ (34 s) und „Browser für
Playwright installieren“ (36 s), die bei jedem Lauf neu passieren. Mit einem Cache für beide liesse sich
noch etwa eine Minute sparen, das wäre der nächste Schritt.

Niemand deployt von Hand. Der automatische Git-Deploy von Vercel ist in `vercel.json` abgeschaltet,
damit nur geprüfter Code live geht. Wird ein Job rot, bleibt der letzte grüne Stand online.
Pull Requests werden nur geprüft, nicht deployt.

**Variablen:**

| Wo | Name | Wofür |
|---|---|---|
| Vercel (Production) | `OPENWEATHER_API_KEY`, `JWT_SECRET`, `APP_PASSWORD` | dieselben wie in `.env.example`, aber eigene Werte für Production. `APP_USER` fehlt, dann gilt `admin`. |
| GitHub Secrets | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | damit die Pipeline auf Vercel deployen darf. Der Token läuft ab und muss dann erneuert werden. |
| GitHub Variables | `PROD_URL` | Live-URL für den Health-Check nach dem Deploy |

In der Pipeline gibt es keine echten Zugangsdaten: Für die E2E-Tests erzeugt sie bei jedem Lauf
zufällige Wegwerf-Werte.

**Lokal als Container:**

```bash
docker build -t sysdash .
docker run -p 3000:3000 --env-file .env.local sysdash
```

## Entscheidungen

- **Kundenwunsch aus Tag 5 bewusst nicht umgesetzt.** Der Wunsch lautete, die wichtigsten Systeme
  automatisch zuoberst zu halten und den Stand von selbst aktuell zu halten. Ich habe ihn umgesetzt
  (Commits `e7a274b`, `46f4ea2`) und wieder zurückgenommen (`faf36b9`, `67e6d6a`), weil er für dieses
  Dashboard nicht sinnvoll ist: Die Server-Werte sind Mock-Daten, eine automatische Aktualisierung
  hätte nur simulierte Zufallswerte gezeigt. Die Sortierung nach Schwere ist ausserdem bereits der
  Standard, kritische Systeme stehen damit ohnehin zuoberst. Die echten Live-Quellen aktualisieren
  sich selbst.
- **API-Key auf dem Server.** Statt den Key mit `NEXT_PUBLIC_` ins Browser-Bundle zu legen, läuft
  jeder Aufruf über eine eigene Server-Route.
- **TypeScript 6 statt 7.** Die ESLint-Regeln für TypeScript (`typescript-eslint`) unterstützen
  TypeScript 7 noch nicht. Deshalb ist die offizielle Kompatibilitäts-Version
  `@typescript/typescript6` installiert; `tsc` und `next build` laufen damit gleich.
  Nebeneffekt: TypeScript 7 braucht eine Binärdatei pro Betriebssystem, TypeScript 6 nicht.
- **Sortieren über eine Schlüssel-Funktion.** `sortBy<T>` nimmt statt eines Feldnamens eine Funktion,
  damit auch nach berechneten Werten wie der Schwere sortiert werden kann.

## Arbeit mit KI

Das Projekt ist in Zusammenarbeit mit einem KI-Assistenten (Claude) entstanden. Die betroffenen
Commits tragen in der Nachricht den Vermerk `Assisted-by: Claude (AI assistant)`.
