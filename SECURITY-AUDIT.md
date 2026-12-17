# Security-Selbstaudit SysDash

Stand: 17. Dezember 2026. Geprüft wurde nur die eigene App auf `localhost`.

## Hands-on 2: die sechs Punkte

| # | Punkt | Geprüft mit | Ergebnis |
|---|---|---|---|
| 1 | Secrets im Browser | DevTools Network/Sources, Audit-Skript durchsucht alle JS-Dateien nach `NEXT_PUBLIC_…KEY`, `appid=` und den echten Werten aus `.env.local` | Kein Fund. Der Wetter-Key wird nur in `app/api/weather/route.ts` am Server gelesen, der Browser ruft `/api/weather` auf. |
| 2 | XSS (Ausgabe) | `<img src=x onerror=alert(1)>` in Suche und Formular, Codesuche nach `dangerouslySetInnerHTML` und `innerHTML` | Kein Alert, React gibt den Text escaped aus. Im Code gibt es weder `dangerouslySetInnerHTML` noch `innerHTML`. Neu als zweites Netz: Content-Security-Policy. |
| 3 | Server-Vertrauen | ungültige Daten an `POST /api/systems` und `POST /api/login` | Leerer Titel, Text statt Zahl, Wert ausserhalb des Bereichs, zu langer Titel, kaputtes JSON: alles `400`. Falsches Passwort: `401`. |
| 4 | Proxy / SSRF | Routen mit `?url=http://169.254.169.254/…` aufgerufen | Keine Route holt eine URL vom Client. Wetter, METAR, ISS und Bitcoin haben feste Zieladressen im Server-Code. |
| 5 | localStorage | DevTools → Application → Local Storage | Dort liegen nur die letzten öffentlichen Messwerte (`sysdash:last-good:…`) für den Offline-Fall. Das Login-Token steckt in einem `HttpOnly`-Cookie, JavaScript kommt nicht heran. |
| 6 | Repo & Abhängigkeiten | `git log -p \| grep -iE "appid=\|NEXT_PUBLIC\|[0-9a-f]{32}"`, `git ls-files`, `npm audit` | Die History enthält keinen Key (die Treffer sind nur Commit-Hashes und Prüfsummen aus dem Lockfile). Eingecheckt ist nur `.env.example`, `.env*.local` steht in `.gitignore`. `npm audit`: 0 Lücken. Dependabot ist aktiv. |

## Hands-on 3: Audit-Skript

Das Skript `scripts/security-audit.mjs` wurde mit KI gebaut und prüft die laufende App von aussen,
so wie ein Angreifer sie sieht:

```bash
npm run dev                  # oder npm run build && npm start
npm run audit:security       # in einem zweiten Terminal
```

| Check | Was er testet | Warum |
|---|---|---|
| Eingabe-Validierung | schickt kaputte Daten an `POST /api/systems` und ein falsches Passwort an `/api/login` | Der Server darf dem Client nie vertrauen, Müll muss mit `400` oder `401` abgewiesen werden. |
| XSS | setzt die Payload in `?q=` und in den Titel eines neuen Systems und sucht sie unescaped im HTML | Landet sie roh im HTML, kann fremder Code im Browser laufen. |
| JS-Bundle | lädt alle Skripte, die der Browser bekommt, und sucht nach `NEXT_PUBLIC_…KEY`, `appid=` und den Werten aus `.env.local` | Alles im Bundle kann jeder lesen. Ein Key dort gilt als verbrannt. |
| Security-Header | liest CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-Powered-By` | Header sind das Netz, falls trotzdem etwas durchrutscht. |
| Session | ruft `/api/protected` ohne und mit gefälschtem Token (`alg: none`) auf und prüft die Cookie-Flags nach dem Login | Ohne gültige Signatur kein Zugriff. `HttpOnly` schützt das Token vor XSS, `SameSite` vor CSRF. |
| SSRF | hängt `?url=` mit einer internen Adresse an die Proxy-Routen | Der Server darf nicht beliebige Adressen für den Client abrufen. |

Das Skript endet mit Exit-Code 1, wenn ein Check fehlschlägt. So könnte es auch in der Pipeline laufen.

### Vorher / Nachher (Production-Build, `npm start`)

**Vorher:** 21 ok · 2 Warnungen · 1 Fehler

```text
✘ Header content-security-policy   missing
! Header strict-transport-security missing
! Header x-powered-by              reveals the framework, can be switched off
```

**Fix in `next.config.mjs`:**

- `Content-Security-Policy`: Skripte, Styles, Bilder und Requests nur von der eigenen Adresse,
  keine Einbettung in fremde Frames (`frame-ancestors 'none'`), keine Plugins. Der Dev-Server bekommt
  zusätzlich `'unsafe-eval'`, weil Hot Reload es braucht.
- `Strict-Transport-Security`: nur im Production-Build, der Browser nutzt dann zwei Jahre lang nur HTTPS.
- `poweredByHeader: false`: verrät nicht mehr, dass Next.js läuft.

**Nachher:** 23 ok · 0 Warnungen · 0 Fehler

Nachgeprüft: Dashboard, Suche, Formular und Login funktionieren mit der neuen CSP, der Browser meldet
keine CSP-Verstösse, alle 71 Unit-Tests und 4 E2E-Tests sind grün.

**Grenze:** `'unsafe-inline'` für Skripte bleibt nötig, weil Next.js kleine Inline-Skripte ins HTML
schreibt. Eine strengere CSP bräuchte pro Request eine Nonce (Middleware). Für SysDash ist das
Aufwand ohne grossen Gewinn, weil ohnehin keine Nutzerdaten als HTML gerendert werden.

## Etablierte Werkzeuge für dasselbe

- `npm audit`: bekannte Lücken in den Abhängigkeiten (läuft auch über Dependabot).
- OWASP ZAP Baseline-Scan gegen die lokale App:
  `docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:3000`
- Nikto: `nikto -h http://localhost:3000`

Alle drei nur gegen die eigene App verwenden. Fremde Systeme zu scannen ist strafbar (Art. 143bis StGB).
