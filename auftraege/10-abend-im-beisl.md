# Auftrag 10: Abend im Beisl

Stand: 07.12.2026 · freigegeben von Dominik am 07.12.2026 (Kehrwisch als Figur ja, Zeitkosten vorläufig) · gehört zu SPEC 0.9.0, Abschnitte 3, 4, 7.6, 7.9, 7.11, 9, 10, 11 und 12 · baut auf Auftrag 09 auf · Inhalte: `akt1.json` 0.7.0, `ui.json` 0.8.0, `kalender.json` 0.1.0 unverändert

Die Inhalte liegen auf dem Branch `auftrag-10-abend-im-beisl`, weil der heutige Code `evening`, `figures`, `hunches`, `texts.tones`, `metagame.beisl` und die neuen Felder von `clock` nicht kennt (die Schemas sind strikt). Arbeite auf diesem Branch und merge erst, wenn alles grün ist.

## Ziel

Das Metagame heißt seit dem 05.12.2026 „Amt und Beisl“: tagsüber das Amt, abends das Beisl im Erdgeschoß des Zinshauses, in dem Daniel wohnt. Dieser Auftrag baut den Abend:

1. **Abendkarte** nach der Tagesauswertung: ins Beisl oder heim. Wer heimgeht, ist am nächsten Morgen ausgeschlafen und beginnt eine halbe Stunde früher.
2. **Gaststube** mit Stunden-Plätzen von 15 bis 20 Uhr, Achterln, Figuren an ihren Plätzen und Hüten an der Garderobe. Jedes Gespräch kostet ein Achterl und füllt einen Platz.
3. **Dialogfenster** mit Portrait-Platzhalter, Tonwörtern als Antworten und Vertrauen als Kreidestriche auf einer Schiefertafel.
4. **Verdeckte Werte:** Vertrauen je Figur, Mosaiksteine (nur, solange der Hut einer zuhörenden Figur hängt) und Verstöße. Sie entstehen aus den Antworten und wirken in dieser Version nur über Bedingungen.
5. **Bierdeckel** am Ende des Abends, am nächsten Morgen an der Stelle der Zuhause-Karte. **Ahnungen** fliegen in die Hand und liegen ab Tag 7 an der Pinnwand.
6. **Uhr:** Nur ein unnötiges Ergänzungsersuchen kostet noch Zeit („schnell heißt richtig“), dazu „ausgeschlafen“ und „Kater“. Die Zahlen in `akt1.json` sind vorläufig. Dominik stellt sie nach dem ersten Durchspielen ein, der Code darf deshalb keine dieser Zahlen voraussetzen.

In Akt I haben vorerst nur zwei Tage einen Abend: Tag 4 (Heimabend, im Beisl ist nichts los) und Tag 5 (großer Abend mit Pepi, Schweiger, Schmähtandler und Kehrwisch). Die übrigen Abende kommen mit dem Neubau von Akt I. Die neuen Texte sind alle `provisional`. Andere Texte von Akt I nennen noch Sedlak, Gerri, Johanna und Mia, das ist bekannt und wird mit dem Neubau ersetzt.

**Vorlage ist der Prototyp `auftraege/10-prototyp-beisl.html`.** Dominik hat ihn am 06.12.2026 freigegeben. Aufbau, Ablauf, Bedienung und Gefühl sollen ihm folgen, die Optik dem Design System „Wiener Noir“. Was im Prototyp unter „Prototyp-Werte“ (Taste D) steht, ist nur zum Testen da und kommt nicht ins Spiel. Die Daten des Prototyps sind in `akt1.json` übertragen; bei Abweichungen gilt `akt1.json`.

**Grundgerüst vor Story:** Der Code kennt keine Figur, keinen Sitzplatz einer Figur, keine Uhrzeit und keinen Text des Beisl. Fest im Code sind nur die fünf Sitzplätze der Bühne, die Garderobe und die Bereiche der Bühne.

## Vorab lesen

- `SPEC.md` 0.9.0: Änderungen am Anfang, Abschnitt 3 („Metagame“ mit `clock` und `beisl`, „Figuren und Ahnungen“, „Abend“, `texts.tones`, `Day.evening`, „Bedingungen“, Hinweise mit `hunch`), 4 (Punkte 2, 4b, 5a), 7.6 (Ahnungen), 7.9 (Bierdeckel), 7.11, 9 („Abend“), 10, 11 (Block „Abend im Beisl“), 12.
- `content/akt1.json` 0.7.0: `metagame.clock` (`startRested`, `ergaenzungTime` 0, `unnecessaryErgaenzungTime`, `hangoverTime`), `metagame.beisl`, `figures`, `hunches`, `texts.tones`, `evening` an Tag 4 und Tag 5.
- `content/ui.json` 0.8.0: siehe unten.
- `auftraege/10-prototyp-beisl.html` im Browser durchspielen (beide Ankunftszeiten).

## Aufgaben in dieser Reihenfolge

### 1. core

- Schema und Loader für alles Neue aus SPEC 3, mit allen Prüfungen.
- Uhr: `ergaenzungTime` nur für nötige, `unnecessaryErgaenzungTime` für unnötige Ergänzungsersuchen, `startRested`, `hangoverTime`.
- Reine Funktionen für den Abend: Ankunftsplatz, Anwesenheit und Hüte je Platz, `listening`, freie Gespräche (Platz, einmal je Abend, `maxTalks`, Achterl), fünftes Achterl, Knoten mit `skip` und Fassungen, sichtbare Antworten mit `if` und `loose`, Antwort anwenden (Vertrauen, Mosaik, Verstoß, Ahnung, Stichwort), Bierdeckel mit Vorrang.
- Den ganzen Zustand des Abends und aller früheren Abende aus `evenings` und dem Inhalt berechnen (Vertrauen, Mosaik, Verstöße, Ahnungen, Bierdeckel, ausgeschlafen, Kater). Gespeichert werden nur die Wahlen (SPEC 9).
- Neue Bedingungsformen (`trust`, `leak`, `hunch`, `evening`, im Abend `slot`, `listening`, `loose`).
- Ahnungen in der Hand der Pinnwand und als Hinweis an Fragen.
- Spielstand um `evenings`, alte Stände laden.
- `npm run content:report` nach SPEC 10. Er spielt jeden Abend mit „Beisl“ und ohne fünftes Achterl, also ohne „ausgeschlafen“ und ohne Kater. Erwartete Tagesenden bei richtiger Lösung (vom Chat nachgerechnet, bitte mit dem Bericht vergleichen und Abweichungen melden):

| Tag | Ende bisher (0.8.0) | Ende neu | Ankunft im Beisl |
| --- | --- | --- | --- |
| 1 | 14:15 | 14:15 | – |
| 2 | 14:30 | 14:30 | – |
| 3 | 14:45 | 14:30 | – |
| 4 | 14:30 | 14:15 | 15:00 |
| 5 | 15:15 | 15:00 (ausgeschlafen 14:30) | 16:00 (ausgeschlafen 15:00) |
| 6 | 14:30 | 14:15 | – |
| 7 | 14:30 | 14:15 | – |
| 8 | 14:15 | 14:15 | – |
| 9 | 15:45 (Option 2: 16:45) | 15:30 (Option 2: 16:30) | – |
| 10 | 15:00 | 15:00 | – |

Folge für Tests aus Auftrag 08: An Tag 9 mit Option 2 kommt die Frage zum Dienstschluss weiterhin nach 9-5, jetzt um 16:00 statt 16:15 (das Ergänzungsersuchen bei 9-2 kostet keine Zeit mehr). Tests mit festen Uhrzeiten bitte anpassen und im Bericht nennen.

### 2. Abendkarte und Heimabend (SPEC 4, Punkt 5a, und 7.11)

- Abendkarte nach der Auswertung, vor einem Schlussbildschirm des Akts. Ankunftszeit, `tooLate`, `missWarning`.
- Heimabend als Story-Bildschirm, danach der nächste Morgen.

### 3. Gaststube und Dialog (SPEC 7.11)

- Bühne, Leiste mit Plätzen, Phasen und Gläsern, Raum mit Garderobe, Kreidetafel, Sitzplätzen und Figuren, Ticker, Bierdeckel, Laschen, Hand.
- Lage der fünf Sitzplätze und der Garderobe nach dem Prototyp. Im Bericht mit Maßen nennen.
- Dialogfenster mit Portrait-Platzhalter, Schiefertafel mit Kreidestrichen (ziehen und wegwischen), Text mit Regieanweisungen, Antworten mit Ziffer und Tonwort.
- Licht aus `metagame.light` zur Uhrzeit des Platzes.
- Flug einer Ahnung in die Hand.
- Klänge für Achterl und Kreide.

### 4. Bierdeckel und Pinnwand (SPEC 7.6, 7.9, 7.11)

- Bierdeckel am Ende des Abends und am nächsten Morgen am Tisch (statt der Zuhause-Karte, Zoom).
- Ahnungen in der Hand der Pinnwand ab `unlock: pinboard`, eigene Farbe, nicht weglegbar.

### 5. Tests und Screenshots

- Unit-, Loader- und e2e-Tests nach SPEC 11, Block „Abend im Beisl“.
- Die Durchspieltests (`@long`) wählen an Tag 4 „heim“ und an Tag 5 „Beisl“ und spielen den Abend mit „Heimgehen“ sofort nach dem `opening` zu Ende (oder mit einem kurzen festen Weg). Tests, die die Bildschirme nach der Auswertung von Tag 4 und 5 erwarten, bekommen Abendkarte und Abend dazu.
- e2e kurz halten (SPEC 2), mit vorbereitetem Spielstand. `@smoke` bekommt: Abendkarte an Tag 5, ein Gespräch mit Ziffern, Bierdeckel.
- Screenshots: Abendkarte Tag 5 (mit und ohne `missWarning`), Heimabend Tag 4, Gaststube Tag 5 um 15:00, 17:00 (Hut hängt) und 19:00, Dialog mit Schweiger vor und nach einem Kreidestrich, Dialog mit lockerer Fassung nach dem fünften Achterl, Flug der Ahnung, Bierdeckel am Ende und am Morgen von Tag 6 am Tisch, Hand der Pinnwand an Tag 7 mit Ahnung, dazu je eine Gaststube bei 1280 × 720 und 1024 × 768.

## Oberflächentexte

Neu in `ui.json` 0.8.0 (vom Chat angelegt, bitte nicht ändern; fehlt etwas, im Bericht melden):

| Schlüssel | Text |
| --- | --- |
| `evening.heading` | Feierabend |
| `evening.arrival` | Ins Beisl käme ich um {time}. |
| `evening.tooLate` | Für das Beisl ist es heute zu spät. |
| `evening.toBeisl` | Ins Beisl |
| `evening.goHome` | Heim |
| `evening.homeAnyway` | Trotzdem heim |
| `evening.back` | Doch ins Beisl |
| `evening.homeHeading` | Daheim |
| `evening.nextMorning` | Zum nächsten Morgen |
| `beisl.slotsLabel` | Stunden-Plätze |
| `beisl.slotWork` | im Amt |
| `beisl.slotNewspaper` | Zeitung |
| `beisl.slotTalk` | {initials} |
| `beisl.newspaper` | Zeitung lesen an der Schank |
| `beisl.goHome` | Heimgehen |
| `beisl.goHomeConfirm` | Wirklich heim? Restliche Plätze verfallen |
| `beisl.leftEarly` | Daniel geht um {time} hinauf. Die restlichen Plätze verfallen. |
| `beisl.endTalk` | Gespräch beenden |
| `beisl.noGlass` | Kein Achterl mehr. Zeitung lesen oder heimgehen. |
| `beisl.notNow` | Gerade nicht. |
| `beisl.trust0` | fremd |
| `beisl.trust1` | bekannt |
| `beisl.trust2` | Stammgast |
| `beisl.trust3` | Verbündeter |
| `beisl.moodNeutral` | neutral |
| `beisl.moodFreundlich` | freundlich |
| `beisl.moodVerschlossen` | verschlossen |
| `beisl.portraitPlaceholder` | Portrait-Platzhalter |
| `beisl.seatSchank` | Schank |
| `beisl.seatStammtisch` | Stammtisch |
| `beisl.seatEcktisch` | Ecktisch |
| `beisl.garderobe` | Garderobe |
| `beisl.hand` | Hand |
| `beisl.handNote` | Ahnungen kommen an die Pinnwand. |
| `beisl.handEmpty` | noch leer |
| `beisl.newHunch` | Neue Ahnung in der Hand: {text} |
| `beisl.matHeading` | Bierdeckel des Abends |
| `beisl.matTitle` | Beisl |
| `beisl.matStored` | Der Bierdeckel steckt jetzt am Rand der Unterlage. |
| `aria.eveningCard` | Feierabend: Beisl oder heim |
| `aria.beisl` | Gaststube |
| `aria.beislSlots` | Stunden-Plätze, jetzt {time} |
| `aria.slot` | {time}, {state} |
| `aria.glasses` | {drunk} von {max} Achterl getrunken |
| `aria.glassOffer` | fünftes Achterl, nur als Angebot |
| `aria.figure` | {name} ansprechen |
| `aria.figureDone` | {name}, schon gesprochen |
| `aria.hat` | An der Garderobe: {label} |
| `aria.beislDialog` | Gespräch mit {name} |
| `aria.portrait` | {name}, {mood} |
| `aria.trust` | Vertrauen {value} von 3, {stage} |
| `aria.answer` | Antwort {n}: {tone} {text} |
| `aria.bierdeckel` | Bierdeckel: {count} Achterl, {words} |
Story-Texte (Abendkarte, Heimabend, Gespräche, Ticker, Kreidetafel, `busy`, Zeitung, Angebot des fünften Achterls, Bierdeckel-Notiz, Tonwörter) stehen in `akt1.json`.

## Nicht Teil dieses Auftrags

- Heimabend mit Wahl (Lernen, Nachdenken, Notizbuch), Rat geben mit Bewertung, Stammtischfrage, Schweigers Rätsel als eigene Form (geht schon über Antworten).
- Abende an weiteren Tagen, Züge der Kanzlei (die Bedingungen sind da, die Inhalte kommen mit dem Neubau von Akt I).
- Verwarnung und Suspendierung nach einem Verstoß, Game Over, Neustart, Übungsmodus.
- Beweiskarten nur aus richtiger Arbeit, Kater nach zwei Abenden hintereinander, Rückläufer, Wallners Zusatzakte.
- Porträts der Stammgäste und eine eigene Musik für das Beisl (Claude Design, später).
- Anzeigen von Mosaik, Verstößen oder Vertrauenszahlen.

## Bericht

Pro Aufgabe: erledigt, offen, Abweichungen. Dazu die angepassten bestehenden Tests, die Lage von Sitzplätzen und Garderobe mit Maßen, der Vergleich der Tagesenden und Ankunftszeiten mit der Tabelle oben, Widersprüche oder Lücken in SPEC und JSON und die Screenshots.
