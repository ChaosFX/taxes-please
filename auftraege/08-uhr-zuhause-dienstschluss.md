# Auftrag 08: Uhr, Zuhause-Karte, Ereigniskarte, Dienstschluss

Stand: 28.11.2026 · gehört zu SPEC 0.7.0, Abschnitte 3, 4, 7, 7.9, 9, 10 und 11 · baut auf Auftrag 07 auf · Inhalte: `akt1.json` 0.5.0, `ui.json` 0.7.0, `kalender.json` 0.1.0 unverändert

Die Inhalte liegen auf dem Branch `auftrag-08-uhr-zuhause`, weil der heutige Code `metagame`, `caseTime`, `time`, `condition` und `keep: "home"` nicht kennt (die Schemas sind strikt). Arbeite auf diesem Branch und merge erst, wenn alles grün ist.

## Ziel

Johanna und Mia sollen in Akt I spürbar werden, ohne dass schon Beurteilung, Vertrauen und Enden fertig sind. Dafür kommt die erste Stufe des Metagames „Dienst und Zuhause“:

1. **Wanduhr:** zeigt die Tageszeit. Sie läuft nicht in Echtzeit, sondern rückt vor, wenn eine Akte im Ausgangskorb liegt. Nachschlagen im Kodex kostet nie Zeit.
2. **Dienstschluss:** Ist es Zeit zum Gehen und liegen noch Akten da, entscheidet der Spieler: bleiben (Mia wartet) oder gehen (die Akten liegen morgen obenauf).
3. **Zuhause-Karte:** Mias Zeichnung aus der Aktentasche steckt am Rand der Unterlage. Wer zu spät war, findet am nächsten Morgen eine andere Zeichnung.
4. **Ereigniskarte an Tag 9:** Gerri rät, Brandl nicht zu bohren. Wer trotzdem genau prüfen will, verliert eine Stunde und kommt in den Dienstschluss.
5. **Bedingungen für Story-Ereignisse:** Merker, Stempel, beantwortete Fragen, Verspätung. In Akt I nutzt sie ein Satz von Gerri an Tag 10.

Bewertung, Lösungen, Pinnwand und Folgeakten ändern sich nicht. Wer richtig spielt und Gerri recht gibt, ist jeden Tag pünktlich. Der Konflikt entsteht nur durch eigene Entscheidungen.

**Grundgerüst vor Story:** Der Code kennt weder 7:30 noch 16:00 noch den Kindergarten. Zeiten, Texte und Bedingungen stehen nur im JSON. Alle neuen Story-Texte tragen `provisional: true`.

Sedlaks Karteikasten ist **nicht** Teil dieses Auftrags (kommt mit Akt II).

## Vorab lesen

- `SPEC.md` 0.7.0: Änderungen am Anfang, Abschnitt 3 („Metagame“, `Day.caseTime`, `Case.time`, `followUp.time`, `keep: "home"`, Ereigniskarte, „Bedingungen“), 4 (Punkte 2, 4b bis 4e, 5, 8), 7 („Freischaltung der Werkzeuge“), 7.9, 9 („Metagame“), 10 (Punkt 5), 11 (Block „Uhr, Zuhause und Dienstschluss“), 12.
- `content/akt1.json` 0.5.0: `metagame` (nach `meta`), `caseTime` an allen zehn Tagen, `time` an 9-6, Mias Zettel an Tag 1 mit `keep: "home"`, Ereigniskarte an Tag 9 mit neuen Effekten (`time` 0 und −4), Gerris Satz mit `condition` an Tag 10.
- `content/ui.json` 0.7.0: siehe unten.

## Aufgaben in dieser Reihenfolge

### 1. core

- Schema und Loader für alles Neue aus SPEC 3, mit allen Prüfungen.
- Reine Funktionen:
  - Dauer einer Akte (SPEC 3, „Metagame“) und Uhrzeit aus Spielstand und Inhalt (Ergebnisse des Tages, `eventChoices`).
  - Bedingungen auswerten (`flag`, `case`/`stamp`, `answered`, `late`, `not`, `all`, `any`).
  - Ereigniskarte wählen: Merker setzen, `meters` addieren, Uhr vorrücken.
  - Dienstschluss: wann gefragt wird, Bleiben, Gehen, zu spät ohne Frage.
  - Rückstand: Reihenfolge im Eingang am nächsten Tag, Folgeakten von Rückstand-Akten, `at: { case }` bei Rückstand, Übernahme über das Ende eines Akts.
  - `lateNote` zum Tagesbeginn nach einem verspäteten Tag.
- Spielstand um `flags`, `meters`, `eventChoices`, `late`, `backlog`, `closingAsked` (SPEC 9). Alte Stände laden, Sonderfall Tag 9 beachten.
- `npm run content:report`: Tagesende bei richtiger Lösung je Tag und je Option einer Ereigniskarte, Markierung bei Ende nach `clock.leave`, Bedingungen bei Ereignissen. Erwartete Werte für Akt I (vom Chat nachgerechnet, bitte mit dem Bericht vergleichen und Abweichungen melden):

| Tag | Ende bei richtiger Lösung |
| --- | --- |
| 1 | 14:15 |
| 2 | 14:30 |
| 3 | 14:45 |
| 4 | 14:30 |
| 5 | 15:15 |
| 6 | 14:30 |
| 7 | 14:30 |
| 8 | 14:15 |
| 9 | 15:45 (Option 1), 16:45 (Option 2, ohne Dienstschluss gerechnet) |
| 10 | 15:00 |

### 2. Uhr und Zuhause-Karte (SPEC 7.9)

- Uhr über dem Tisch, Zeiger aus `core`, Animation je Effekte-Einstellung, roter Rand ab `clock.leave`. In die Tabelle der Ablageflächen gehört sie nicht, aber in den Layout-Test der drei Fenstergrößen.
- Zuhause-Karte am Rand der Unterlage, Zoom wie ein Papier, Live-Meldung bei neuer Zeichnung.
- Lage im Bericht mit Maßen nennen. Weicht sie vom Vorschlag in SPEC 7.9 ab, begründen.

### 3. Ereigniskarte und Dienstschluss (SPEC 4 und 7.9)

- Ereigniskarte zum Tagesbeginn in der Folge der Story-Ereignisse, mit `at` am Tisch. Wahl mit Maus und Tastatur, Kringel, danach Weiter.
- Dienstschluss als Dialog am Tisch nach den Ereignissen des Zeitpunkts.
- Tageskarte mit `ui.intro.backlog`, Auswertung mit `ui.evaluation.leftAt`, Schlussbildschirm mit `ui.end.backlog`.

### 4. Tests und Screenshots

- Unit- und Loader-Tests nach SPEC 11, Block „Uhr, Zuhause und Dienstschluss“.
- Bestehende Tests an 0.5.0 anpassen und im Bericht nennen. Bekannt: Die Durchspieltests (`@long`) müssen an Tag 9 eine Option wählen (Option 1). Tests, die Story-Ereignisse an Tag 9 oder 10 zählen, bekommen die Ereigniskarte und Gerris bedingten Satz dazu.
- e2e kurz halten (SPEC 2), mit vorbereitetem Spielstand. `@smoke` bekommt: Uhr rückt nach dem Ablegen vor, Dienstschluss an Tag 9 mit „Gehen“.
- Screenshots: Tisch an Tag 1 mit Uhr und Zuhause-Karte, Uhr nach 16:00 mit rotem Rand, Zuhause-Karte vergrößert, Ereigniskarte an Tag 9 vor und nach der Wahl, Dienstschluss an Tag 9, Tageskarte von Tag 10 mit Rückstand, Tag 10 mit `lateNote` und neuer Zuhause-Karte, Auswertung mit Feierabend, Schlussbildschirm mit Rückstand.

## Oberflächentexte

Neu in `ui.json` 0.7.0 (vom Chat angelegt, bitte nicht ändern; fehlt etwas, im Bericht melden):

| Schlüssel | Text |
| --- | --- |
| `intro.backlog` | Von gestern liegen {count} Akten obenauf. |
| `intro.backlogOne` | Von gestern liegt eine Akte obenauf. |
| `desk.closingHeading` | Dienstschluss |
| `desk.homeStored` | Die Zeichnung steckt jetzt am Rand der Unterlage. |
| `evaluation.leftAt` | Feierabend um {time} |
| `end.backlog` | Liegen geblieben: {count} Akten |
| `end.backlogOne` | Liegen geblieben: eine Akte |
| `aria.clock` | Wanduhr, {time} Uhr |
| `aria.homeCard` | Zeichnung von zu Hause: {title} |
| `aria.eventCard` | Entscheidung |
| `aria.closing` | Dienstschluss |

Die Texte der Abfrage selbst (`closing.text`, `textOne`, `overtime`, `home`) stehen in `akt1.json` unter `metagame.closing`, weil sie Story sind (Mia, Kindergarten).

## Nicht Teil dieses Auftrags

- Sedlaks Karteikasten mit Personenkarten (Akt II).
- Anzeigen für Beurteilung und Vertrauen, Sonderliste, Wirkung auf Enden, Schwierigkeitsgrade.
- Zeitkosten für Pinnwand, Kodex, Rechner oder Kalender.
- Folgen des Rückstands über das Liegenbleiben hinaus (Beschwerden kommen später).
- Bilder der Zeichnungen und Porträts (Claude Design).

## Bericht

Pro Aufgabe: erledigt, offen, Abweichungen. Dazu die angepassten bestehenden Tests, die Lage von Uhr und Zuhause-Karte mit Maßen, der Vergleich der Tagesenden mit der Tabelle oben und die Screenshots.
