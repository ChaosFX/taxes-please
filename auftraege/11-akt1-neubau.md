# Auftrag 11: Akt I neu – „Amt und Beisl“

Stand: 07.12.2026 · Entscheidungen von Dominik am 07.12.2026 (Bedingung `errors`, Zusatzakte als Ereigniskarte, Pernolds Anruf „liegen lassen“, q5 mit einer Zeile in 5-3) · gehört zu SPEC 0.9.2 (Änderungen gegenüber 0.9.0 und 0.9.1, Abschnitte 3, 4, 7.11, 9, 11, 12) · baut auf Auftrag 10 auf · Inhalte: `akt1.json` 0.8.0, `ui.json` 0.8.0 und `kalender.json` 0.1.0 unverändert

Die Inhalte liegen auf dem Branch `auftrag-11-akt1-neubau`. Der heutige Code lädt sie noch nicht, weil die Bedingung `errors` neu ist (sieben Ladefehler an Tag 9 und 10, alles andere lädt). Arbeite auf diesem Branch und merge erst, wenn alles grün ist.

## Ziel

Akt I spielt jetzt ganz in der Welt „Amt und Beisl“. Dominik will ihn danach selbst durchspielen und die Texte freigeben.

1. **Jeder Tag hat einen Abend:** kurze Abende (Tag 1, 3, 7, 8, 9, 10), Heimabende (Tag 2, 4), der große Abend (Tag 5) und die Stammtischfrage als besonderer Abend (Tag 6).
2. **Neue Bedingung `errors`:** Wallners Zwischengespräch an Tag 9 hat drei Fassungen, die Zusatzakte am Ende von Tag 9 kommt nur bei höchstens sechs Fehlern bis Tag 8, Wallners Urteil am Ende von Tag 10 hat drei Fassungen.
3. **Mosaik und Züge der Kanzlei:** M1 (Tag 5), M2 (Tag 6), M3 (Tag 7), M4 (Tag 9). Z1 ist ein Zettel nach der Folgeakte 7-3 an Tag 8, nur mit M3. Z2 ist Schmähtandlers Satz an Tag 8, nur mit M1 oder M2. Pernolds Anruf an Tag 10 hat eine Fassung mit M4.
4. **Kleine Codeänderungen:** Striche am Bierdeckel (SPEC 0.9.1), Bedingung `errors`, Ereigniskarten am Tagesende machen nicht zu spät (SPEC 0.9.2, Abschnitt 4).

Die Fälle, Regeln R1 bis R54 und alle Lösungen sind unverändert. Einzige Änderung an einer Akte: In 5-3, „Rechnung Eventservice GmbH“, steht die Ensemble-Zeile „Kunde seit: Dezember 2023“ (Hinweis für q5, ändert keine Entscheidung).

**Grundgerüst vor Story:** Der Code kennt weiterhin keine Figur, keinen Namen und keinen Text. Alles Neue ist Inhalt, bis auf `errors`, die Striche und die Regel zum Tagesende.

## Vorab lesen

- `SPEC.md` 0.9.2: Änderungen gegenüber 0.9.1 und 0.9.0 am Anfang, Abschnitt 3 („Bedingungen“ mit `errors`, „Bierdeckel“, `loose`, „Bedingungen im Abend“), 4 (Punkt 4d, 5a), 7.11, 9 („Abend“), 11 (Block „Neubau Akt I“ und die angepassten Kriterien zu Tag 9 und 10), 12.
- `content/akt1.json` 0.8.0, vor allem `prologue`, `metagame.closing` (ohne `home`), `hunches` (A1 bis A4), Tag 9 und Tag 10, die Abende aller Tage und die Fragen q2, q3, q5.
- `CHANGELOG.md`, Einträge vom 07.12.2026.

## Was sich am Inhalt geändert hat (Überblick)

| Bereich | Vorher (0.7.0) | Jetzt (0.8.0) |
| --- | --- | --- |
| Namen | Sedlak, Füllfiguren mit Alltagsnamen | Schweiger, sprechende Namen nach der Liste in `konzept/metagame.md` |
| Vorspann | Küche, Kühlschrank, Brief | Stiegenhaus mit Kehrwisch, Beisl mit Pepi, Brief |
| Gerri, Johanna, Mia | Zettel und Dialoge an Tag 1, 3 bis 10, Ereigniskarte Tag 9, `lateNote` | entfallen ganz, `metagame.home` entfällt |
| Dienstschluss | Kindergarten | Pepi stellt unten die Gläser hin |
| Tag 9 | Gerris Ereigniskarte | Zwischengespräch (3 Fassungen), Lade auf mit Notizbuch und Beurteilung, Zusatzakte am Tagesende |
| Tag 10 | Lade, Gerri, Pernold, Johanna am Tagesende | Pernold nach 10-5 (2 Fassungen), am Tagesende Urteil (3 Fassungen) und Plakat |
| Fragen | q1 bis q4 | q2 braucht zusätzlich A3, q3 zusätzlich A1, neu q5 (5-3 und A4) |
| Abende | Tag 4 und 5 | alle zehn Tage |

## Aufgaben in dieser Reihenfolge

### 1. core

- **Bedingung `errors`** nach SPEC 3 mit allen Loader-Prüfungen: `days` als zwei ganze Zahlen `von` ≤ `bis`, `max` ganze Zahl ≥ 0, `bis` vor dem Tag des Ereignisses oder derselbe Tag nur mit `at: "end"` oder in einem Abend. Gezählt werden die Fehler der Tagesauswertungen, für den laufenden Tag die bisher abgelegten Akten.
- **Striche am Bierdeckel:** Gespräche plus eins für das fünfte Achterl, sobald Daniel es angenommen oder über `fifth: true` bekommen hat, höchstens `glasses` plus eins.
- **Tagesende:** Zeit aus einer Ereigniskarte mit `at: "end"` verschiebt das Tagesende und die Ankunft im Beisl, macht aber nicht zu spät (SPEC 4d).
- **Inhaltsbericht:** `errors` lesbar ausgeben („Fehler an Tag 1 bis 8 höchstens 6“). Der Bericht spielt richtig, also ohne Fehler: Alle `errors`-Bedingungen sind dort erfüllt, die Fassungen für mehr Fehler stehen nur in der Liste der Bedingungen.

### 2. Tests anpassen

Inhaltsbezogene Tests gehören dir. Der Chat hat lokal mit einer Ersatzbedingung geprüft (`errors` ersetzt durch `{ "evening": 5 }`, nur zum Testen, nicht im Repo). Ergebnis: `content.test.ts` 101 grün. Rot, weil sie den alten Inhalt erwarten:

- `metagame.test.ts` lädt nicht (`metagame.home.lateNote` gibt es nicht mehr, Gerris Satz an Tag 10).
- `loader.test.ts`, 8 Tests: Lade an Tag 10, `at` mit Ereignissen von Tag 10, Ereigniskarte `e-tag9-gerri`, „Petra Lang“, Fixtures, die `hunches[0]` oder die Abende von Tag 4 und 5 verändern.
- `evening.test.ts`, 5 Tests: „ohne evening am Vortag“ (jetzt hat jeder Tag einen Abend), Ahnungen in der Hand ab Tag 7 (jetzt A1 bis A4), Bierdeckel von Tag 5 (A1 kommt dazu, siehe unten), Zuhause-Karte nach einem Heimabend (es gibt keine `keep: "home"`-Zettel mehr in Akt I).
- `timeline.test.ts`, 5 Tests: Gerri an Tag 10, Lade an Tag 10, Werkzeuge über Freischaltungen am Tagesende.
- `game.test.ts` und `board.test.ts` liefen lokal nicht innerhalb von vier Minuten durch und sind ungeprüft.

Tests, die einen Fixture-Inhalt brauchen, der vom echten Akt unabhängig ist (Lade am Tagesende, `lateNote`, Ereigniskarte mit zwei Optionen), bitte auf eigene Test-Inhalte umstellen, damit Textänderungen sie nicht mehr brechen. Neu: der Test aus SPEC 11, dass kein Spieltext Sedlak, Gerri, Johanna, Mia oder den Kindergarten nennt.

### 3. e2e

- Die Durchspieltests (`@long`) bekommen an jedem Tag die Abendkarte. Vorschlag: an allen Tagen „heim“, außer an Tag 5 und 9 „Beisl“ mit „Heimgehen“ gleich nach dem `opening`. An Tag 5 und 6 fragt „heim“ einmal nach (`missWarning`).
- Tag 9 mit Zusatzakte (vorbereiteter Spielstand ohne Fehler): Die Ereigniskarte kommt am Tagesende, „Die Mappe nehmen“ ergibt Ankunft 17:00. Ein kurzer Test.
- Bestehende Tests mit festen Texten oder Uhrzeiten von Tag 9 und 10 anpassen und im Bericht nennen.

### 4. Screenshots (SPEC 10) und Bericht

Zusätzlich zu den bisherigen: Vorspann (alle drei), Abendkarte an Tag 6 mit Nachfrage, Gaststube an Tag 6 um 18:00 mit Kehrwischs Frage, Gaststube an Tag 9 um 17:00 mit Schweigers Frage, Pernolds Anruf an Tag 10, das Plakat am Tagesende von Tag 10, Bierdeckel mit fünf Strichen nach angenommenem fünften Achterl ohne weiteres Gespräch.

## Erwartete Zahlen (vom Chat mit dem Inhaltsbericht gegengeprüft)

Tagesenden bei richtiger Lösung und Ankunft im Beisl:

| Tag | Abend | Ende (7:30) | Ankunft | Ende ausgeschlafen | Ankunft |
| --- | --- | --- | --- | --- | --- |
| 1 | kurz | 14:15 | 15:00 | – | – |
| 2 | daheim | 14:30 | 15:00 | 14:00 | 15:00 |
| 3 | kurz | 14:30 | 15:00 | 14:00 | 15:00 |
| 4 | daheim | 14:15 | 15:00 | 13:45 | 15:00 |
| 5 | groß | 15:00 | 16:00 | 14:30 | 15:00 |
| 6 | besonders | 14:15 | 15:00 | 13:45 | 15:00 |
| 7 | kurz | 14:15 | 15:00 | 13:45 | 15:00 |
| 8 | kurz | 14:15 | 15:00 | 13:45 | 15:00 |
| 9 | kurz | 15:30, mit Zusatzakte 16:30 | 16:00, mit Zusatzakte 17:00 | 15:00, mit Zusatzakte 16:00 | 16:00, mit Zusatzakte 17:00 |
| 10 | kurz | 15:00 | 16:00 | 14:30 | 15:00 |

Schwellen (nur im JSON, der Code kennt sie nicht): Zusatzakte und gute Fassung des Zwischengesprächs bei höchstens 6 Fehlern an Tag 1 bis 8, mittlere Fassung bei 7 bis 15, strenge darüber. Urteil an Tag 10: höchstens 8, 9 bis 20, darüber (Tag 1 bis 10). Zum Vergleich: Bis Tag 8 gibt es rund 138 bewertete Punkte, bis Tag 10 rund 188.

## Was die Story an welchen Stellen braucht (zum Prüfen beim Durchspielen)

- **Ahnungen:** A1 von Schmähtandler an Tag 3 (kurzer Abend, ab 15:00) oder an Tag 5 (Knoten c am Stammtisch). A2 wie bisher. A3 nur bei der richtigen Antwort auf Schweigers Rätsel an Tag 8. A4 von Pepi an Tag 9, nur bei Vertrauen 2.
- **Fragen:** q1 bleibt an Tag 7 lösbar. q2 hängt ab Tag 7, wird aber erst mit A3 (Tag 8) beantwortet. q3 braucht A1. q5 braucht A4 und die neue Zeile in 5-3, ihre Antwort ist selbst eine offene Frage.
- **Mosaik:** M2 fällt nur an Tag 6 bei Pepis zweitem Knoten ab 17:00, M3 an Tag 7 ab 16:00 (Schmähtandler kommt früher, der Bierdeckel von Tag 6 kündigt es an), M4 an Tag 9 nur um 17:00, also praktisch nur nach der Zusatzakte oder wer bis 17:00 wartet.
- **Stammtischfrage (Tag 6):** drei Fragen zu R2, R4 und R5 mit Antworten nach dem Kodex, Ertrag nur Vertrauen. Sie zählt nicht in der Auswertung.

## Abnahmekriterien

- [ ] `npm run content:report` läuft ohne Ladefehler und zeigt die Tagesenden und Ankünfte aus der Tabelle oben.
- [ ] Bedingung `errors` mit Unit-Tests (Grenze genau bei `max`, Rückstand zählt am Tag des Ablegens, laufender Tag am Tagesende, im Abend) und Loader-Tests mit je einem kaputten Beispiel (`von` > `bis`, `max` negativ oder nicht ganzzahlig, `bis` am selben Tag ohne `at: "end"`, `bis` an einem späteren Tag).
- [ ] An Tag 9 erscheint je nach Fehlern genau eine der drei Fassungen des Zwischengesprächs, danach die Lade mit Notizbuch und Beurteilung. Die Zusatzakte kommt am Tagesende nur bei höchstens 6 Fehlern bis Tag 8.
- [ ] Die Zusatzakte verschiebt das Tagesende um eine Stunde und die Ankunft auf 17:00, Tag 9 gilt dabei nicht als zu spät, keine Frage zum Dienstschluss.
- [ ] An Tag 10 erscheint nach 10-5 genau ein Anruf von Pernold (mit oder ohne M4), am Tagesende genau eine Fassung von Wallners Urteil und danach das Plakat. Danach Auswertung, Abendkarte, Abend, „Ende von Akt I“.
- [ ] Z1 erscheint an Tag 8 nach der Folgeakte 7-3 nur mit M3, Z2 (Knoten `a` in `t8-schmaehtandler`) nur mit M1 oder M2, sonst Knoten `a2`.
- [ ] Bierdeckel: fünf Striche, wenn Daniel das fünfte Achterl angenommen und danach nicht mehr geredet hat (Unit-Test und Screenshot).
- [ ] Alle zehn Tage haben einen Abend. Die Durchspieltests mit Maus und Tastatur laufen bis „Ende von Akt I“.
- [ ] Kein Spieltext nennt Sedlak, Gerri, Johanna, Mia oder den Kindergarten (Test über alle Inhaltsdateien).
- [ ] Alle Unit-Tests und e2e-Tests in Chromium und Firefox grün, WebKit `@smoke` grün in CI.
- [ ] Bericht mit: erledigt, offen, Abweichungen, angepasste Tests (Liste), fehlende oder widersprüchliche Texte im JSON (nicht im Code erfinden).

## Bekannt und gewollt

- **Vorläufige Texte:** Alle neuen Texte tragen `provisional: true`. Die Intros von Tag 3 und Tag 9 sind neu, haben aber kein Feld dafür (`Day.intro` kennt `provisional` nicht).
- **Tag 10 ohne Gespräch im Beisl:** Der Abend hat nur Pepis Begrüßung („Des hat mir des Festkomitee bracht“). Das ist der Schnitt am Ende des Akts.
- **Tag 2 und 4 im Beisl:** nur Begrüßung, keine Gespräche. Gedacht als Heimabend.
- **Falscher Rat in der Stammtischfrage** kostet nur Vertrauen. Eine Folge am nächsten Abend gibt es in dieser Version nicht (SPEC 12).
- **Zufallstreffer der Namen:** Der Chat hat zwölf der neuen Namen gesucht (Bohrer, Semmelrogg, Konditorei Zuckerl, Elektro Stecker, Gummiringer, Rebl, Elif Kazan, Krimskrams Handels GmbH, Gutshof Kukuruz, Dichtl, Paradeiser, Pulsinger), ohne Treffer auf eine echte Person oder Firma mit genau diesem Namen und Beruf. Die übrigen sind vor der Freigabe der Texte noch zu prüfen. Das ist Sache des Chats, nicht dieses Auftrags.
