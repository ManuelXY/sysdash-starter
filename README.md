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
