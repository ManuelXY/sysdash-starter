# Check-in — Manuel Suter — Variante D

## 1. Status

Der Status wird in der reinen Funktion `getBitcoinStatus` berechnet, in
`lib/bitcoin.ts`, Zeilen 22–26:

```ts
export function getBitcoinStatus(price: number): Status {
  if (price >= 50_000) return "ok";
  if (price >= 30_000) return "warn";
  return "crit";
}
```

Die Schwellen entsprechen der Regel von Variante D: Ein Preis ab 50 000 CHF ist
`ok`, zwischen 30 000 und knapp unter 50 000 CHF `warn`, und alles unter
30 000 CHF `crit`. Weil die kritische Schwelle zuerst nicht geprüft wird,
sondern von oben nach unten durchgegangen wird, greift immer die erste
zutreffende Grenze. Die Funktion bekommt nur eine Zahl und gibt nur einen
Status zurück, hat also keinen Bezug zu React und ist dadurch rein.

## 2. Fehlerfall

Antwortet die API nicht oder liefert sie einen Fehler, bleibt das Dashboard
nutzbar statt eines weissen Screens. Mein Dashboard macht Graceful Degradation
(Tag 4): Hat es von einem früheren Abruf noch gültige Werte, zeigt es diese
weiter und markiert sie als veraltet. Das steht in `components/RemoteSection.tsx`,
Zeilen 143–157:

```tsx
case "stale":
  return (
    <>
      <div className="mb-4 rounded-md border border-warn bg-surface p-4">
        <p className="text-sm text-ink">
          <strong className="font-semibold">Stale values</strong> from{" "}
          {dateTimeFormat.format(state.updatedAt)}. {errorMessage(state.kind)}
        </p>
      </div>
      <ReadingTiles readings={state.readings} query={query} sortKey={sortKey} />
    </>
  );
```

Der Nutzer sieht dann oben das Badge „Degraded", den Hinweis „Stale values
from … The service reported an error." und darunter die letzten Werte (so auch
in `checkin-error.png`). Gibt es noch gar keine gespeicherten Werte, greift
stattdessen der reine Fehler-Zustand in den Zeilen 127–132 mit der Meldung
„Data could not be loaded":

```tsx
case "error":
  return (
    <div className="rounded-md border border-crit bg-surface p-6">
      <p className="font-semibold text-crit">Data could not be loaded</p>
      <p className="mt-2 text-sm text-ink">{errorMessage(state.kind)}</p>
    </div>
  );
```

Ausgelöst wird der Fehler in der Server-Route `app/api/bitcoin/route.ts`:
Kraken meldet Fehler im Feld `error`, auch bei HTTP-Status 200; das wird in den
Zeilen 19–22 abgefangen, der HTTP-Status in Zeile 13 (`if (!upstream.ok)`) und
Timeout bzw. fehlende Verbindung im `catch` in Zeile 25.

## 3. Fehlende Daten

Fehlt der Preis, zeigt die Kachel nichts Falsches an: `parseBitcoin` gibt dann
eine leere Liste zurück, und der Bereich zeigt den Leer-Zustand „No readings
available". Die abfangende Zeile ist `lib/bitcoin.ts`, Zeile 48:

```ts
if (last === null) return [];
```

Fehlt nur der Eröffnungspreis, bleibt der Hauptpreis sichtbar, und die
abgeleitete Kachel „Change since open" zeigt „–" (für Screenreader „No data").
Das steuert `changeSinceOpen` in `lib/bitcoin.ts`, Zeilen 30–33, die bei einem
fehlenden Wert `null` zurückgibt:

```ts
export function changeSinceOpen(last: number | null, open: number | null): number | null {
  if (last === null || open === null || open === 0) return null;
  return ((last - open) / open) * 100;
}
```

Die Umwandlung des `null` in die Anzeige „–" passiert in `components/Tile.tsx`,
Zeile 43 (`{value === null ? ...}`).
