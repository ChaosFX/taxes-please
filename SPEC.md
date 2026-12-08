# Taxes Please – Spezifikation Akt I (Tag 1 bis 10)

Stand: 07.12.2026 · Version 0.9.2 · passt zu `content/akt1.json` Version 0.8.0, `content/ui.json` Version 0.8.0 und `content/kalender.json` Version 0.1.0

Ein Lernspiel im Stil von Papers Please: Der Spieler sitzt als Sachbearbeiter Daniel Winkler in einem fiktiven Wiener Finanzamt, prüft Papierakten nach einem Steuerrechts-Kodex, der täglich wächst, und stempelt Entscheidungen. Ziel ist, österreichisches Steuerrecht für die Dienstprüfung zu lernen und anderen zu vermitteln.

Diese Version umfasst den ganzen Akt I: zehn Spieltage mit 48 Akten, 6 Folgeakten und 54 Kodexregeln (davon 5 Hinweise ohne eigenen Fall). Inhalt und Lösungen stehen in `content/akt1.json`, einer Datei für den ganzen Akt. Spätere Akte bekommen je eine eigene Datei (`akt2.json` usw.).

Änderungen gegenüber 0.9.1 (Auftrag 11, Neubau von Akt I):
- **Neue Bedingung `errors`** (Abschnitt 3): `{ "errors": { "days": [<von>, <bis>], "max": <Zahl> } }` ist erfüllt, wenn die Fehler der Tagesauswertungen dieser Tage zusammen höchstens `max` sind. Damit kommt Wallners Zusatzakte an Tag 9 nur bei guter Leistung, und ihr Zwischengespräch und ihr Urteil am Ende von Akt I haben Stufen.
- **Abende an allen zehn Tagen** von Akt I (nur Inhalt, Abschnitt 3 „Abend“ unverändert).
- **Zusatzakte in Akt I** ist eine Ereigniskarte am Tagesende von Tag 9 (eine Stunde, `rating` +1), keine echte Akte. Akten, die nur über eine Wahl in den Stapel kommen, folgen mit Akt II (Abschnitt 12).
- **Ereigniskarten am Tagesende machen nicht zu spät** (Abschnitt 4): Ihre Zeit verschiebt das Tagesende und die Ankunft im Beisl, zu spät ist Daniel nur, wenn der Stapel nach `clock.leave` leer wird.
- **Wallners Urteil über Akt I** steht als Dialog am Tagesende von Tag 10, in drei Fassungen über `errors`. Ein eigenes Feld am Schlussbildschirm gibt es nicht.
- Inhalt: `akt1.json` 0.8.0 (Neubau von Akt I), `ui.json` 0.8.0 unverändert.

Änderungen gegenüber 0.9.0 (Klärungen aus dem Bericht zu Auftrag 10, PR #3 am Tisch):
- **Spielstand:** Das `opening` steht als eigener Schritt `{ "opening": [<Index>, …] }` in `steps` (Abschnitt 9). Wer nach der letzten Antwort einer Figur neu lädt, steht im nächsten Platz.
- **`loose` ohne `leak` oder `mat`:** Es gelten die Werte der Antwort (Abschnitt 3).
- **Escape beim Angebot des fünften Achterls** heißt Ablehnen (Abschnitt 4).
- **Bedingungen im Abend** gelten mit dem Stand dieses Tages (Abschnitt 3).
- **Striche am Bierdeckel** zählen jedes Achterl, das Daniel bekommen hat, auch ein angenommenes fünftes ohne weiteres Gespräch (Abschnitte 3 und 7.11). Das braucht eine kleine Codeänderung (Auftrag 11).
- **Gaststube, angenommene Abweichungen aus Auftrag 10** (7.11): Dialogfenster bei y 462 und 334 hoch, rechts in der Leiste 190 Pixel frei, `stammtisch3` bei x 990, y 176, `aria.figureDone` nur, wenn mit der Figur an diesem Abend kein weiteres Gespräch frei ist, Vertrauen in `aria.trust` mit Dezimalkomma, freie Plätze werden nur mit der Uhrzeit vorgelesen.
- **Bankerlampe** steht seit PR #3 an der hinteren Tischkante oben links über dem Eingang, die linke Leiste beginnt dafür tiefer (7.1, 7.10). Am Titelbildschirm steht seit PR #2 das Stempel-Logo als Bild mit `ui.title.heading` als Alternativtext. Inhalt unverändert: `akt1.json` 0.7.0, `ui.json` 0.8.0.

Änderungen gegenüber 0.8.0 (Auftrag 10, Abend im Beisl, Metagame „Amt und Beisl“):
- **Abend nach dem Dienst** (`Day.evening`, Abschnitte 3, 4 und 7.11): Nach der Tagesauswertung eines Tages mit `evening` kommt die Abendkarte: ins Beisl oder heim. Tage ohne `evening` enden wie bisher. In Akt I haben vorerst nur Tag 4 (Heimabend) und Tag 5 (großer Abend) einen Abend.
- **Beisl-Bildschirm** (7.11): Gaststube mit Plätzen und Garderobe, Stunden-Plätze, Achterl, Dialogfenster mit Portrait-Platzhalter, Tonwörtern und Vertrauen als Kreidestriche, Bierdeckel und Hand. Vorlage ist der freigegebene Prototyp `auftraege/10-prototyp-beisl.html`.
- **Figuren, Ahnungen, Tonwörter** (Abschnitt 3): `figures` und `hunches` je Akt-Datei, `texts.tones`. Gespräche bestehen aus Knoten mit Antworten. Der Code kennt keine Figur.
- **Vertrauen, Mosaik und Verstoß** (Abschnitte 3 und 9): Vertrauen je Figur, Mosaik (`leak`) und Verstoß (`breach`) entstehen aus den Antworten. Mosaik und Verstoß sind verdeckt und haben in dieser Version nur über Bedingungen eine Wirkung.
- **Bierdeckel** (7.9, 7.11): Nach einem Abend im Beisl steckt am nächsten Morgen der Bierdeckel an der Stelle der Zuhause-Karte.
- **Uhr** (Abschnitt 3, die Zahlen in Akt I sind vorläufig und werden nach dem ersten Durchspielen eingestellt): `clock.startRested` (ausgeschlafen nach einem Heimabend), `clock.unnecessaryErgaenzungTime` (nur ein unnötiges Ergänzungsersuchen kostet Zeit, Akt I setzt `ergaenzungTime` auf 0), `clock.hangoverTime` (Kater nach dem fünften Achterl), `metagame.beisl` mit Heimweg und Stunden-Plätzen.
- **Bedingungen** um `trust`, `leak`, `hunch` und `evening` erweitert, im Abend zusätzlich `slot`, `listening` und `loose` (Abschnitt 3).
- **Ahnungen an der Pinnwand** (Abschnitte 3 und 7.6): Ahnungen liegen ab `unlock: pinboard` in der Hand. Fragen dürfen `{ "hunch": … }` als Hinweis haben, brauchen aber mindestens einen Hinweis aus einer Akte.
- Inhalt: `akt1.json` 0.7.0, `ui.json` 0.8.0 (neue Bereiche `evening` und `beisl`, neue `aria`-Schlüssel).

Änderungen gegenüber 0.7.0 (Auftrag 09, Look „Wiener Noir“):
- **Das Licht folgt der Wanduhr** (`metagame.light`, Abschnitte 3 und 7.10): Aus der Uhrzeit wird eine Lichtstufe zwischen 0 (Morgen) und 2 (Nacht). Die Raumfarben liegen stufenlos dazwischen. Die Kurve steht im JSON, je Akt eine eigene, damit die Jahreszeit mitspielt.
- **Neue Palette und Lichtebenen** (Abschnitte 7, 7.10 und 8): dunkles Holz, flaschengrüne Unterlage, vergilbtes Papier, Lampenkegel, Fensterlicht mit Schatten des Fensterkreuzes, Vignette, Körnung, Regen ab Stufe 1,5. Die Atmosphäre-Ebene ist kein Stub mehr.
- **Bedienung als Gegenstand** (Abschnitte 7, 7.8 und 7.9): Optionen im Prüfvermerk ohne Button-Fläche, Reiter und Papierlaschen statt Buttons am Tisch und auf Story-Bildschirmen, Dialogkarte statt Sprechblase, Handschrift Caveat (OFL).
- Referenz für Farben, Schriften und Bauteile ist das Design System „Taxes Please – Wiener Noir“ (Claude, Stand Entwurf 2). Die Werte liegen als `auftraege/09-wiener-noir-tokens.json` im Repo, die Vorschau als `auftraege/09-wiener-noir-vorschau.html`.
- Inhalt: `akt1.json` 0.6.0 (`metagame.light`), `ui.json` 0.7.0 unverändert.

Änderungen gegenüber 0.6.1 (Auftrag 08, erste Stufe des Metagames „Dienst und Zuhause“):
- **Uhr am Tisch** (`metagame.clock`, Abschnitte 3, 4, 7.9): Eine Wanduhr zeigt die Tageszeit. Sie läuft nicht in Echtzeit, sondern rückt in Viertelstunden vor, wenn eine Akte im Ausgangskorb liegt oder eine Ereigniskarte Zeit kostet. Wie lange eine Akte dauert, steht im JSON (`Day.caseTime`, `Case.time`, `followUp.time`).
- **Dienstschluss** (`metagame.closing`, Abschnitte 4 und 7.9): Ist nach dem Ablegen die Zeit zum Gehen erreicht und liegen noch Akten im Eingang, fragt das Spiel: bleiben oder gehen. Wer geht, lässt die Akten als Rückstand liegen, sie kommen am nächsten Morgen obenauf. Wer nach der Zeit zum Gehen fertig wird, kommt zu spät.
- **Zuhause-Karte** (`keep: "home"`, `metagame.home.lateNote`, Abschnitte 3 und 7.9): Mias letzte Zeichnung steckt am Rand der Unterlage. Nach einem Tag, an dem Daniel zu spät war, liegt am nächsten Morgen eine andere Zeichnung in der Tasche.
- **Ereigniskarte** (`event`, Abschnitte 3, 4 und 7.9): wird jetzt dargestellt. Die gewählte Option setzt Merker und kostet Zeit. `effects.time` ist jetzt eine Zahl ≤ 0 (Viertelstunden, die die Wahl kostet).
- **Bedingungen** (`condition`, Abschnitt 3): Story-Ereignisse können von Merkern, Stempeln, beantworteten Fragen und Verspätungen abhängen.
- **Uhr und Zuhause-Karte sind keine Werkzeuge** im Sinn von „höchstens ein neues Werkzeug je Tag“ (Abschnitt 7): Man schaut sie an, man arbeitet nicht mit ihnen. Sedlaks Karteikasten kommt erst mit Akt II.
- Spielstand um `flags`, `meters`, `eventChoices`, `late`, `backlog` und `closingAsked` (Abschnitt 9). Inhaltsbericht mit Tagesende bei richtiger Lösung (Abschnitt 10).
- Inhalt: `akt1.json` 0.5.0, `ui.json` 0.7.0.

Änderungen gegenüber 0.6.0: Auftrag 07 liegt jetzt auf Auftrag 06b (0.5.3). Dessen Änderungen sind eingearbeitet, siehe unten. Inhalt: `akt1.json` 0.4.1, `ui.json` 0.6.1.

Änderungen gegenüber 0.5.3 (Auftrag 07):
- **Vorspann** (`prologue`) je Akt-Datei: kurze Bildschirme vor dem ersten Tag des Akts, in Akt I nach „Neues Spiel“ (Abschnitte 3, 4, 7.8, 9).
- **Zeitpunkt von Story-Ereignissen** (`at`): zum Tagesbeginn (Standard), nach dem Ablegen einer bestimmten Akte (`{ "case": "…" }`) oder am Tagesende vor der Auswertung (`"end"`). Ereignisse im Lauf des Tages erscheinen am Tisch (Abschnitte 3, 4, 7.8, 9).
- **Zeitungsausschnitt** (`clipping` an `newspaper`): Datum und Randnotiz für Meldungen aus der Vergangenheit, damit die Morgenzeitung nur Aktuelles bringt (Abschnitte 3, 7.8).
- Inhalt: `akt1.json` 0.4.0 (Vorspann, Zeitungsausschnitte aus Sedlaks Mappe, Tag 10 über den Tag verteilt, neue Frage q4), `ui.json` 0.6.0 (Bereich `prologue`, `intro.clipping`, `intro.marginNote`, `intro.continue`, `aria.prologue`, `aria.deskEvent`).

Änderungen gegenüber 0.5.2 (Auftrag 06b, Feinschliff nach dem ersten Durchspielen):
- **Werkzeuge über Akt I verteilt** (Abschnitt 7, „Freischaltung der Werkzeuge“): höchstens ein neues Werkzeug je Tag, vorher ist es nicht am Tisch. Neue Freischaltung `unlock: marking` (Tag 5), Morgenzeitung schon ab Tag 2.
- **Widerspruch markieren wird zur Gegenüberstellung** beim Stempel „Ergänzungsersuchen“ (Abschnitt 4). Kein Dauer-Schalter mehr, Reihenfolge der Klicks egal, dasselbe Paar noch einmal ändert nichts.
- **Papiere lesbar** (Abschnitt 7, „Papier“): keine automatische Silbentrennung, linksbündig, Label und Wert als zwei Spalten, Beträge brechen nie um.
- **Tischrechner** mit Backspace und Numpad (Abschnitt 7, „Tischrechner“).
- **Nadel und Durchschläge** erst mit der ersten Frage mit `source: "pin"` (Abschnitt 7.6), in Akt I also nie.
- **Bleistift-Feedback** im Prüfvermerk (Abschnitt 7, „Feedback im Prüfvermerk“).
- Spielstände ab Tag 5 ohne `marking` bekommen die Freischaltung beim Laden (Abschnitt 9).
- Inhaltsbericht: Akt I hat sechs vorläufige Texte (neu die Zeitung an Tag 2).

Änderungen gegenüber 0.5.1:
- Nur Inhalt: `akt1.json` 0.3.6 (Intros aus Daniels Sicht, Ensemble-Zeilen in den Akten, ein neuer vorläufiger Dialog an Tag 3). Am Datenmodell ändert sich nichts.
- Inhaltsbericht: Akt I hat fünf vorläufige Texte (Gerris Dialog an Tag 3, q1 bis q3, `e-tag9-gerri`).

Änderungen gegenüber 0.5.0:
- `given` nur an Fragen mit `from`, der Loader meldet `given` ohne `from` als Fehler (Abschnitt 3).
- Inhaltsbericht: Akt I hat vier vorläufige Texte (q1 bis q3, `e-tag9-gerri`).

Änderungen gegenüber 0.4.1:
- **Pinnwand mit Fragen ab Tag 7** (`unlock: pinboard`, Abschnitte 3, 4 und 7.6, Auftrag 06), nach dem Vorbild des Case Boards in Alan Wake 2: An der Wand hängen offene Fragen. Hinweise sammeln sich in einer Hand. Der Spieler legt einen Hinweis auf die Frage, zu der er passt. Sind alle Hinweise einer Frage da, ist sie beantwortet, die Antwort erscheint, und Folgefragen können auftauchen. Falsch legen kostet nichts.
- **Hinweise kommen von selbst oder mit der Nadel:** Ein Hinweis kommt in die Hand, sobald seine Akte im Ausgangskorb liegt und die Frage an der Wand hängt (Standard), oder erst, wenn der Spieler die Stelle selbst mit der Nadel anheftet (`source: "pin"`). Vorgegebene Hinweise (`given`) hängen schon an der Frage. Damit lässt sich die Schwierigkeit jeder Frage über die Daten einstellen.
- Die Spuren (`traces`) mit freien Fäden entfallen und werden durch Fragen (`questions`) ersetzt.
- **Vorläufige Story-Texte:** `provisional: true` ist an jedem Story-Ereignis und an jeder Frage erlaubt. Es hat im Spiel keine Wirkung. `npm run content:report` listet alle vorläufigen Texte.
- Lade ab Tag 10 (`unlock: drawer`, Abschnitt 7.7): Zettel mit `keep: "drawer"` bleiben nach dem Tagesbeginn in der Lade und lassen sich jederzeit wieder lesen. Vorher klemmt die Lade.
- Regel-IDs in der Tagesauswertung öffnen den Lesemodus des Kodex an dieser Regel (Abschnitt 5).
- Spielstand um `board` erweitert (Abschnitt 9).
- Die Pinnwand erzeugt keine Fehler. Die Bewertung der Akten ändert sich nicht.
- **Grundsatz:** Der Code kennt keine Figur, keine Firma und keinen Story-Text. Fragen, Hinweise, Antworten und wer sie stellt, stehen nur in den Daten.

Änderungen gegenüber 0.3.2:
- Der Arbeitstisch wird zum Ablauf mit den Händen (Abschnitt 7.1 bis 7.5, Auftrag 05): links Eingang und Werkzeuge, in der Mitte die Unterlage, rechts Stempelhalter und Ausgangskorb. Die Akte ist eine Mappe, die man auf die Unterlage zieht und aufschlägt. Unterlagen werden herausgezogen und fliegen beim Schließen zurück. Stempel werden aufgenommen und aufgedrückt, die zugeklappte Akte wird in den Ausgangskorb gezogen. Es liegt immer nur eine Akte am Tisch.
- Der Kodex lässt sich auf die Unterlage ziehen und liegt dort aufgeschlagen neben der Akte. Das große Buch aus Auftrag 04 bleibt als Lesemodus (Taste K, Abschnitt 6).
- Neues Werkzeug Tischkalender ab Tag 4 (`unlock: calendar`) mit gesetzlichen Feiertagen aus der neuen Datei `content/kalender.json` (Abschnitte 3 und 7.5). `meta.kalenderStart` gibt den Monat an, mit dem der Kalender aufschlägt.
- Die Regel „Papiere im Raster, nicht übereinander“ entfällt. Der Spieler ordnet die Papiere selbst (Abschnitt 7).

Änderungen gegenüber 0.3.1:
- Der Kodex wird zu einem Buch: zugeklappt auf dem Tisch, aufgeschlagen als Doppelseite mit Inhaltsverzeichnis, Griffregister, Lesezeichenband, Blättern und Suche (Abschnitt 6, Auftrag 04). Neu im Spielstand: zuletzt gelesene Regel und gesehene Lieferung (Abschnitt 9).
- Entscheidungen aus Bericht 03 aufgenommen (Abschnitte 4, 5 und 7): Markierungen, Betrag 0, Rechner in Eingabereihenfolge, Fächern der Papiere, Pflichttexte nur bei Bedarf, Antwort der Nachfrage in der Auswertung.
- `aria.calcDisplay` heißt künftig „Rechneranzeige“ statt „Anzeige“.
- Der Schlussbildschirm hat vorerst nur „Zum Startbildschirm“. Das Weiterspielen mit Akt II kommt mit Akt II.

Änderungen gegenüber 0.3.0: Die beiden Inhaltsdateien von Akt I sind zu `content/akt1.json` zusammengeführt. `meta` hat zusätzlich `akt` (Nummer des Akts). Am Datenmodell und an den Abnahmekriterien ändert sich sonst nichts.

Änderungen gegenüber 0.2.2:
- Neuer Akten-Typ `entscheidungen` mit Auswahl- und Betragsentscheidungen, Widersprüchen, Nachfragen und Varianten (Abschnitt 3).
- Inhaltsdateien werden vollständig zusammengeführt, auch `texts` (Abschnitt 3).
- Neue Story-Ereignisse: Morgenzeitung, Anruf, Freischaltung, Abschluss eines Akts. Spuren für die Pinnwand und Ereigniskarten des Metagames werden geprüft, aber noch nicht dargestellt (Abschnitte 3 und 4).
- Tischrechner ab Tag 8, Widerspruch markieren, Nachfrage mit Auswahl (Abschnitt 4).
- Tag 4 ist ein normaler Spieltag. Der Schlussbildschirm kommt nach Tag 10 als „Ende von Akt I“ (Abschnitt 4).
- Bewertung für Beträge, Widersprüche und Nachfragen (Abschnitt 5).
- Kodex zeigt Hinweisregeln (Abschnitt 6).

## 1. Grundsätze

1. **Rechtliche Korrektheit vor Optik.** Die Spiellogik entscheidet ausschließlich anhand der Daten im JSON. Keine Steuerregel wird im Code nachgebaut oder geraten. Das gilt auch für Beträge: Das Spiel vergleicht die Eingabe mit `correct`, es rechnet nichts selbst nach.
2. **Alles, was gelesen oder angeklickt wird, ist HTML/CSS.** Akten, Kodex, Stempel, Zeitung, Rechner und Auswertung sind DOM-Elemente. Kein Text in Canvas oder WebGL.
3. **Logik und Darstellung sind getrennt.** `src/core` ist reines TypeScript ohne DOM-Zugriff und vollständig getestet. `src/ui` liest nur den Zustand aus `core` und ruft dessen Aktionen auf. Der Tischrechner rechnet in einer reinen Funktion in `core`.
4. **Inhalte sind Daten.** Neue Tage und Fälle entstehen durch neue JSON-Dateien, nicht durch Code. Das gilt für alle Texte, die ein Spieler liest oder die ein Screenreader vorliest: Spieltexte stehen in den Inhaltsdateien (`texts`, Akten, Tage, Regeln), Oberflächentexte in `content/ui.json`. Im Code stehen nur Schlüssel. **Ausnahme:** Meldungen des Loaders und andere Fehlermeldungen, die sich an Autoren der JSON-Dateien richten, bleiben im Code, weil sie auch lesbar sein müssen, wenn `ui.json` selbst fehlerhaft ist. Die Überschrift des Fehlerbildschirms kommt aus `ui.json`. Die Ausnahmen stehen in der begründeten Liste des Textliteral-Tests (Abschnitt 11).
5. **Fiktion.** Alle Personen und Firmen sind erfunden. Ein Startbildschirm weist darauf hin, dass Kodextexte vereinfacht sind und keine Rechtsauskunft darstellen.

## 2. Technischer Rahmen

- Vite mit TypeScript (strict), kein UI-Framework. Eine kleine eigene Render-Schicht genügt.
- GSAP für Animationen ist erlaubt (kostenlos unter der GSAP Standard License, alle Plugins einschließlich Flip), ebenso reine CSS-Transitions und die Web Animations API. Das Ziehen bleibt eigene Logik mit Pointer Events (Abschnitt 7). Kein Three.js; die Atmosphäre-Ebene (Abschnitt 8) trägt ab 0.8.0 die leichten Lichtebenen aus CSS und 2D-Canvas.
- Vitest für Unit-Tests von `core` und für die Inhaltsvalidierung.
- Playwright für Screenshots der Hauptansichten (siehe Abschnitt 10) und für die e2e-Tests.
- **Browser und Testzuschnitt in CI (seit 0.4.1):** Chromium und Firefox führen alle e2e-Tests aus. WebKit (Safari) führt nur die Tests mit dem Tag `@smoke` aus, mit 2 Minuten Zeitlimit und ohne Wiederholung. Lange Tests tragen `@long` (Durchspieltests mit Maus und mit Tastatur, Prüfung der Text-Herkunft) und laufen nur bei Push auf `main`, nicht bei Pull Requests oder manuellen Läufen. Der `@smoke`-Satz deckt mindestens ab: Start und Unterpfad, Akte ziehen, Unterlagen herausziehen, Stempeln mit Maus und Tastatur, Zeitung, Zoom, Touch und Kodex. Neue e2e-Tests werden kurz gehalten. Abnahmekriterien „in Chromium, Firefox und WebKit“ gelten in diesem Zuschnitt.
- Spielstand in `localStorage`, Zugriffe in `try/catch` gekapselt.
- Build als statische Seite, Veröffentlichung über GitHub Pages (Projektseite unter einem Unterpfad, daher relativer `base` in Vite).
- Sprache der Oberfläche: Deutsch (Österreich). Beträge im Format `1.200,00 €`.

### Ordnerstruktur

```
src/
  core/        Typen, Zustand, Regeln laden, Bewertung, Tagesablauf, Rechner, Speichern
  ui/          Schreibtisch, Papiere, Kodex, Stempel, Zeitung, Rechner, Auswertung, Startbildschirm
  ui/atmosphere/  vorbereitetes Modul für Licht und Partikel (Stub)
  audio/       Soundeffekte und Musik (Abschnitt 7)
content/       JSON-Inhalte (eine Datei pro Abschnitt) und ui.json
public/audio/  Klangdateien mit QUELLEN.md
tools/music/   Skripte, die die Musik synthetisch erzeugen
tests/         Vitest und Playwright
```

## 3. Datenmodell

Die Typen folgen exakt dem JSON in `content/`. Alles, was hier nicht als optional bezeichnet ist, ist Pflicht.

### Zusammenführen der Inhaltsdateien

- Der Loader liest alle `content/*.json` außer `ui.json` und `kalender.json`, sortiert nach Dateinamen, und führt sie zu einem Inhalt zusammen.
- Je Akt gibt es eine Datei (`akt1.json`, später `akt2.json` usw.). `meta` hat `version`, `akt`, `veranlagungsjahr`, `hinweis` und optional `kalenderStart` (Monat im Format `JJJJ-MM`, mit dem der Tischkalender in diesem Akt aufschlägt; ohne Angabe Jänner des Jahres nach `veranlagungsjahr`).
- `meta` kommt aus der ersten Datei. Jede Datei hat ein eigenes `meta.version`, die Versionen aller Dateien werden im Fehlerfall mit ausgegeben.
- Optional `prologue` je Datei (siehe unten). Es gehört zum Akt dieser Datei.
- `metagame` je Akt-Datei (siehe unten), Pflicht ab 0.7.0. Es gilt für die Tage dieser Datei.
- `figures` und `hunches` (ab 0.9.0, optional) werden aneinandergehängt. Doppelte IDs über alle Dateien sind ein Fehler. Eine Figur behält ihr Vertrauen über die Akte hinweg.
- `rules`, `days` und `cases` werden aneinandergehängt. Doppelte Regel-IDs, Akten-IDs oder Tagesnummern sind ein Fehler.
- `texts` wird schlüsselweise zusammengeführt. `texts.optionLabels` ist die Vereinigung aller Dateien. Kommt ein Schlüssel (auch in `optionLabels`) in zwei Dateien mit verschiedenem Wert vor, ist das ein Fehler. Pflichtschlüssel (`stampLabels`, `unnecessaryDelay`, `warning`, `emptyDay`) müssen nach dem Zusammenführen vorhanden sein, egal in welcher Datei.

### Vorspann (`prologue`)

Optional je Akt-Datei: eine Liste von Bildschirmen, die vor dem ersten Tag des Akts erscheinen. Jeder Bildschirm hat `text` und optional `title` und `provisional: true`. Mindestens ein Bildschirm, wenn das Feld da ist. Bilder kommen später (Porträts, Claude Design) und sind in dieser Version nicht vorgesehen.

### Metagame (`metagame`, ab 0.7.0)

Zeit wird in **Viertelstunden** gezählt (ganze Zahlen). Die Uhr kennt keine Sekunden und läuft nicht von selbst.

- `clock`:
  - `start` (`HH:MM`): Dienstbeginn, an jedem Tag gleich.
  - `leave` (`HH:MM`): Zeit zum Gehen. Wer danach fertig wird, ist an diesem Tag zu spät.
  - `caseTime`: Viertelstunden je Akte, wenn weder `Day.caseTime` noch `Case.time` etwas anderes sagen.
  - `followUpTime`: Viertelstunden je Folgeakte, wenn `followUp.time` nichts anderes sagt.
  - `ergaenzungTime`: zusätzliche Viertelstunden, wenn auf eine Akte das Ergänzungsersuchen gestempelt wird und die Akte laut Daten einen offenen Punkt hat (ein **nötiges** Ergänzungsersuchen). Akt I ab 0.7.0: 0.
  - `unnecessaryErgaenzungTime` (ab 0.9.0, optional, ganze Zahl ≥ 0, ohne Angabe wie `ergaenzungTime`): zusätzliche Viertelstunden für ein Ergänzungsersuchen bei einer Akte ohne offenen Punkt. Akt I: 1. Grundsatz „schnell heißt richtig“: Zeit kostet nur ein Fehler.
  - `startRested` (ab 0.9.0, optional, `HH:MM` auf einer Viertelstunde, vor `start`): Dienstbeginn an einem Tag, dessen Vortag einen Abend (`Day.evening`) hatte, an dem Daniel heimgegangen ist („ausgeschlafen“). Nach einem Abend im Beisl und nach einem Tag ohne `evening` gilt `start`.
  - `hangoverTime` (ab 0.9.0, optional, ganze Zahl ≥ 0, Standard 0): Viertelstunden, die die erste abgelegte Akte des Folgetags zusätzlich dauert, wenn Daniel am Vorabend das fünfte Achterl getrunken hat (Kater).
- `closing`: Texte für die Abfrage zum Dienstschluss: `text` (mit `{time}` und `{count}`), `textOne` (für eine Akte, mit `{time}`), `overtime` (bleiben), `home` (gehen), optional `provisional: true`. Andere Platzhalter sind ein Ladefehler.
- `home`: optional `lateNote`, ein Zettel (`type: "note"`, `from`, `text`, optional `title`, Pflicht `keep: "home"`, optional `provisional: true`). Er erscheint zum Tagesbeginn jedes Tages, dessen Vortag zu spät endete, als erstes Story-Ereignis.

Die Dauer einer Akte ist: `Case.time`, sonst `Day.caseTime` des Tages, an dem sie im Stapel liegt (bei Rückstand: des Tages, an dem sie ursprünglich kam), sonst `clock.caseTime`. Bei Folgeakten `followUp.time`, sonst `clock.followUpTime`. Dazu `clock.ergaenzungTime`, wenn das Ergänzungsersuchen gestempelt wurde.

- `light` (ab 0.8.0, optional): die Lichtkurve des Akts als Liste von Stützpunkten `[["HH:MM", Stufe], …]`. Die Stufe ist eine Zahl von 0 (Morgen) bis 2 (Nacht), Zwischenwerte erlaubt. Zwischen zwei Stützpunkten wird linear gerechnet, vor dem ersten und nach dem letzten gilt dessen Stufe. Fehlt `light`, ist die Stufe immer 0. Jeder Akt hat seine eigene Kurve, sie bildet die Jahreszeit ab (Akt I im April: hell bis Mittag, Akt IV im Dezember: dunkel bei Dienstbeginn und ab 16 Uhr).

- `beisl` (ab 0.9.0, Pflicht, sobald ein Tag der Datei einen `evening` mit `beisl` hat):
  - `commute`: Viertelstunden Heimweg zwischen Tagesende und Beisl (ganze Zahl ≥ 0).
  - `slots`: Uhrzeiten der Stunden-Plätze, `HH:MM` auf einer Viertelstunde, streng aufsteigend, mindestens einer.
  - `close`: `HH:MM` nach dem letzten Platz. Dann ist der Abend zu Ende.
  - `phases`: Liste `{ "from": "HH:MM", "label": Text }`, aufsteigend. Die erste beginnt am ersten Platz, jede `from` ist ein Platz. Die Phasen gliedern die Plätze in der Leiste.
  - `glasses`: Achterl je Abend (ganze Zahl ≥ 1).
  - optional `fifth`: das Angebot des fünften Achterls mit `from` (Figur), `text`, `accept` und `decline` (je `tone` und `text`), optional `provisional: true`. Ohne `fifth` gibt es kein fünftes Achterl, auch nicht über `fifth: true` an einer Antwort (Ladefehler).
  - `newspaper`: Text, der erscheint, wenn Daniel einen Platz mit der Zeitung an der Schank verbringt.
  - optional `provisional: true`.

**Ankunft im Beisl:** Daniel kommt am ersten Platz an, der nicht vor Tagesende plus `commute` liegt. Gibt es keinen solchen Platz, ist es für das Beisl zu spät (Abschnitt 4). Beispiel Akt I: Tagesende 14:30, Heimweg eine halbe Stunde, Ankunft 15:00. Tagesende 15:00, Ankunft 16:00.

Der Loader prüft: `start` vor `leave`, beide im Format `HH:MM` und auf einer Viertelstunde; `startRested` vor `start`; für `beisl` alle Formate, `close` nach dem letzten Platz, Phasen wie oben, `fifth.from` ist eine Figur; alle Zeiten ganze Zahlen ≥ 1 (`ergaenzungTime` ≥ 0); die Platzhalter in `closing`. Für `light`: mindestens zwei Stützpunkte, Uhrzeiten im Format `HH:MM` auf einer Viertelstunde und streng aufsteigend, Stufen zwischen 0 und 2.

**Grundsatz:** Die Zahlen stehen nur im JSON. Der Code kennt weder 7:30 noch 16:00 noch das Beisl, und auch nicht, wann es dunkel wird. Der Inhaltsbericht zeigt für jeden Tag, wann er bei richtiger Lösung endet (Abschnitt 10).

### Figuren (`figures`) und Ahnungen (`hunches`, ab 0.9.0)

- **Figur:** `id`, `name`, `short` (Name am Platz in der Gaststube), `role`, `initials` (für den Portrait-Platzhalter), `color` (`#rrggbb`, Farbe des Platzhalters), `trust` (Startwert von 0 bis 3 in Schritten von 0,5), optional `hat` (`shape`: `kappe`, `hut` oder `schirm`, und `label` für Screenreader und Tooltip), optional `listens: true`, optional `busy` (Text, wenn der Spieler sie anklickt und kein Gespräch mit ihr frei ist), optional `provisional: true`.
- **`listens`:** Solange der Hut einer Figur mit `listens` an der Garderobe hängt, zählt eine Antwort mit `leak` als Mosaikstein (Abschnitt „Abend“). Die Figur muss dafür einen `hat` haben. Was das in der Geschichte bedeutet, steht nur im Konzept, nie im Code.
- **Ahnung:** `id`, `from` (Figur), `text`, optional `provisional: true`. Eine Ahnung kommt über ein Gespräch in die Hand (Knoten oder Antwort mit `hunch`).

### Abend (`Day.evening`, ab 0.9.0)

Optional je Tag. Ohne `evening` endet der Tag wie bisher nach der Auswertung.

- `kind`: `gross`, `kurz`, `besonders` oder `daheim`. Nur Information für Inhaltsbericht und Optik der Abendkarte, ohne Wirkung auf den Ablauf.
- `card`: Text der Abendkarte (was der Abend bietet).
- optional `missWarning`: Wählt der Spieler „heim“, erscheint dieser Text mit `ui.evening.homeAnyway` und `ui.evening.back`, bevor es heim geht.
- `home`: der Heimabend mit `text` und optional `note` (ein Zettel unter der Tür, Form wie ein Story-Ereignis `note`, ohne `keep`).
- optional `beisl` (ohne `beisl` bietet die Abendkarte nur „heim“):
  - `board`: Text der Kreidetafel.
  - `present`: Liste je `figure`, `seat` (`schank`, `stammtisch1`, `stammtisch2`, `stammtisch3` oder `ecktisch`), `from` und `to` (Plätze, an denen die Figur an ihrem Platz sitzt), optional `hatFrom` und `hatTo` (Plätze, an denen ihr Hut an der Garderobe hängt, ohne Angabe wie `from` und `to`; der Hut kann früher kommen als die Figur, nie später gehen). Ein Platz (`seat`) ist zur selben Zeit nur einmal besetzt.
  - optional `ticker`: Liste je `at` (ein Platz) und `text`. Erscheint, wenn dieser Platz beginnt.
  - `opening`: Gespräch zur Ankunft (`figure`, `start`, `nodes`). Es kostet keinen Platz und kein Achterl.
  - `talks`: Liste der Gespräche (darf leer sein) je `id` (über alle Tage eindeutig), `figure`, `from` und `to` (Plätze, an denen das Gespräch möglich ist; die Figur sitzt dann im Raum), `start` und `nodes`.
  - optional `maxTalks`: höchstens so viele Gespräche an diesem Abend (kurzer Abend: 1).
  - `closeText`: Text, wenn der Abend mit dem letzten Platz endet.
  - optional `mat`: `note` und `noteFrom`, eine Zeile unten auf dem Bierdeckel (etwa die Ankündigung für den nächsten Abend).
- optional `provisional: true` am ganzen `evening`.

**Knoten** (`nodes` ist ein Objekt, Schlüssel ist die Knoten-ID):

- `text`: ein Text oder eine Liste von Fassungen `{ "if": Bedingung, "text": … }`. Es gilt die erste Fassung, deren Bedingung erfüllt ist. Die letzte Fassung hat kein `if`.
- `mood`: `neutral`, `freundlich` oder `verschlossen` (Miene des Portraits). Standard `neutral`.
- optional `mat` (Stichwort für den Bierdeckel), optional `hunch` (Ahnung, die beim Anzeigen in die Hand kommt).
- optional `skip` (Bedingung) mit `skipTo` (Knoten-ID): Ist die Bedingung erfüllt, wird stattdessen `skipTo` gezeigt.
- optional `answers`: ein bis vier Antworten. Ohne `answers` gibt es nur `ui.beisl.endTalk`.
- In Texten steht `*so*` für eine Regieanweisung (kursiv, ohne Sternchen dargestellt). Andere Auszeichnung gibt es nicht.

**Antwort:**

- optional `tone` (Schlüssel aus `texts.tones`, Pflicht außer im `opening`), `text` (was Daniel sagt).
- optional `if` (Bedingung): Die Antwort erscheint nur, wenn sie erfüllt ist.
- optional `loose`: andere Fassung, solange Daniel das fünfte Achterl getrunken hat, mit `text` und optional `leak` und `mat`, die dann statt der Werte der Antwort gelten. Fehlt `leak` oder `mat` in `loose`, gilt der Wert der Antwort (ab 0.9.1). Der gezeigte Text enthält, was Daniel preisgibt: Jeder Mosaikstein ist eine sichtbare eigene Wahl.
- optional `reply` (Text oder Fassungen wie bei `text`) und `mood` (Miene dazu): die Antwort der Figur.
- optional `next` (Knoten-ID). `reply` steht dann über dem Text des nächsten Knotens. Ohne `next` endet das Gespräch nach `reply` mit `ui.beisl.endTalk`, ohne beides sofort.
- optional `trust` (Vielfaches von 0,5 zwischen −3 und 3): Änderung des Vertrauens der Figur des Gesprächs. Das Vertrauen bleibt zwischen 0 und 3.
- optional `leak` (Mosaik-ID, frei wählbar), `mat` (Stichwort), `breach: true` (Verstoß), `fifth: true` (Daniel bekommt das fünfte Achterl, wenn er es noch nicht hat), `hunch` (Ahnung).

**Bedingungen im Abend:** zusätzlich zu den Formen aus „Bedingungen“: `{ "slot": "HH:MM" }` (der aktuelle Platz), `{ "listening": true | false }` (ein Hut einer Figur mit `listens` hängt jetzt), `{ "loose": true | false }` (fünftes Achterl getrunken). Diese drei gibt es nur in Knoten und Antworten. Alle Bedingungen im Abend gelten mit dem Stand dieses Tages: Vertrauen, Mosaik und Ahnungen zählen bis zu dem Schritt des Abends, an dem die Bedingung geprüft wird (ab 0.9.1).

**Mosaik und Verstoß:** Eine Antwort mit `leak` zählt als Mosaikstein nur, wenn zu diesem Zeitpunkt `listening` erfüllt ist. Jede Mosaik-ID zählt einmal, mit Tag und Platz des ersten Mals. Jede Antwort mit `breach` zählt als ein Verstoß. Beides ist verdeckt: Es wird nie angezeigt, auch nicht in der Auswertung. In dieser Version wirkt beides nur über Bedingungen (`leak`) und den Spielstand.

**Bierdeckel:** Nach einem Abend im Beisl entsteht ein Bierdeckel mit der Zahl der Achterl, die Daniel bekommen hat, und höchstens vier Stichworten. Ab 0.9.1 zählt jedes Achterl eines Gesprächs und das fünfte, sobald Daniel es angenommen oder über `fifth: true` bekommen hat, auch wenn danach kein Gespräch mehr kommt. Also: Gespräche plus eins für das fünfte, höchstens `glasses` plus eins. Die Stichworte kommen aus `mat` von Knoten und Antworten in der Reihenfolge des Abends, doppelte zählen einmal. Sind es mehr als vier, gehen vor: Stichworte einer Antwort mit gezähltem Mosaikstein, dann Stichworte eines Knotens mit `hunch`, dann der Rest.

Der Loader prüft: `figure`, `from` in `fifth` und `from` an Ahnungen sind Figuren; `seat` aus der Liste und je Platz nur einmal besetzt; `from`, `to`, `hatFrom`, `hatTo`, `ticker.at` und `slot` in Bedingungen sind Plätze aus `beisl.slots`, `from` nicht nach `to`, `hatFrom` nicht nach `from`, `hatTo` nicht vor `to`; ein Gespräch liegt in der Zeit, in der seine Figur sitzt; `start`, `next` und `skipTo` zeigen auf Knoten desselben Gesprächs, jeder Knoten ist erreichbar; die letzte Fassung eines Textes hat kein `if`; ein bis vier Antworten; `tone` ist ein Schlüssel in `texts.tones`; `trust` in Schritten von 0,5; `hunch` ist eine Ahnung; `fifth: true` nur mit `beisl.fifth`; `listens` nur an Figuren mit `hat`; Gesprächs-IDs eindeutig; Sternchen in Texten paarweise. Ein Tag mit `evening.beisl` braucht `metagame.beisl` in derselben Datei.

### `texts`

- `optionLabels`: Anzeigename je Option, die als Zeichenkette angegeben ist (Schlüssel = Optionswert). Jeder Schlüssel muss in mindestens einer Entscheidung vorkommen.
- `stampLabels`: Anzeigename je Stempel.
- `unnecessaryDelay`: Fehlertext „Ergänzungsersuchen bei vollständiger Akte“.
- `warning`: `minErrors`, `from`, `text` der Ermahnung.
- `emptyDay`: Text für einen Tag ohne Akten.
- `wrongInquiry`: Fehlertext für eine Nachfrage, die den offenen Punkt nicht klärt. Pflicht nur, wenn eine Akte eine `inquiry` hat.
- `missedDiscrepancy`: Fehlertext für einen nicht markierten Widerspruch. Pflicht nur, wenn eine Akte `discrepancies` hat.
- `tones` (ab 0.9.0): Anzeigename je Tonwort (Schlüssel wie in den Antworten, zum Beispiel `offen`, `neugierig`, `müde`, `witzig`, `verschlossen`). Pflicht, sobald ein Abend Antworten mit `tone` hat. Jeder Schlüssel wird verwendet.
- `falseDiscrepancy`: Fehlertext für eine Markierung, die kein Widerspruch ist. Pflicht nur, wenn eine Akte `discrepancies` hat.

### `Rule`

`id`, `day` (ab welchem Tag freigeschaltet), `title`, `text`, `source`, `sourceUrl`, optional `hint: true` für einen Kodex-Hinweis ohne eigenen Fall. Eine Hinweisregel darf trotzdem von Entscheidungen referenziert werden.

### `Day`

`day`, `intro`, `stamps` (verfügbare Stempel), `cases` (IDs in Reihenfolge, darf leer sein), `storyEvents` (Liste in Anzeigereihenfolge), optional `questions` (Fragen für die Pinnwand, siehe unten), optional `caseTime` (Viertelstunden je Akte an diesem Tag, ganze Zahl ≥ 1), optional `evening` (ab 0.9.0, siehe „Abend“).

### Story-Ereignisse (`storyEvents`)

Jedes Ereignis hat ein `type`. Jedes Ereignis außer `actSummary` darf zusätzlich `at` tragen, den Zeitpunkt im Tag:

- ohne `at` oder `"start"`: zum Tagesbeginn, wie bisher.
- `{ "case": "<Akten-ID>" }`: gleich nachdem diese Akte an diesem Tag im Ausgangskorb liegt. Gemeint ist die Akte im Stapel dieses Tages, auch eine Folgeakte. Liegt die Akte an diesem Tag nicht im Stapel (zum Beispiel weil keine Folgeakte kam), erscheint das Ereignis am Tagesende.
- `"end"`: am Tagesende, wenn die letzte Akte abgelegt ist, vor der Auswertung.

Innerhalb desselben Zeitpunkts gilt die Reihenfolge im JSON. `actSummary` hat kein `at` und kommt immer nach der Auswertung.

Die Felder je Typ:

| `type` | Felder | Darstellung |
| --- | --- | --- |
| `note` | `from`, `text`, optional `title`, optional `keep: "drawer"` oder `keep: "home"` | Zettel (wie bisher), `title` als Überschrift. Mit `keep: "drawer"` kommt der Zettel nach dem Anzeigen in die Lade (Abschnitt 7.7). Mit `keep: "home"` steckt er danach als Zuhause-Karte am Rand der Unterlage und löst die vorige ab (Abschnitt 7.9). |
| `dialog` | `from`, `text` | Dialogkarte (ab 0.8.0, vorher Sprechblase) |
| `newspaper` | `from` (Name der Zeitung), `headline`, `text`, optional `clipping` mit `date` (Text, zum Beispiel „17. Dezember 2025“), `note` und `noteFrom` | Ohne `clipping` die Morgenzeitung wie bisher. Mit `clipping` ein ausgeschnittener Artikel: Kopf `from`, darunter `ui.intro.clipping` mit dem Datum, Schlagzeile und Text, am Rand die Randnotiz `note` in Handschrift mit `ui.intro.marginNote` für Screenreader. |
| `call` | `from`, `text` | Telefonhörer mit „Anruf von {from}“ und Text |
| `unlock` | `feature`: `calculator`, `calendar`, `pinboard`, `drawer` oder `marking` | `calculator` schaltet ab diesem Tag den Tischrechner frei und zeigt `ui.intro.unlockCalculator`, `calendar` den Tischkalender mit `ui.intro.unlockCalendar`, `pinboard` die Pinnwand mit `ui.intro.unlockPinboard`, `drawer` die Lade mit `ui.intro.unlockDrawer`, `marking` die Gegenüberstellung beim Ergänzungsersuchen (Abschnitt 4) mit `ui.intro.unlockMarking`. |
| `event` | `id`, `text`, `options` (zwei bis drei, je `text`, `effects` mit `time`, `rating`, `gerri`, `home` als ganze Zahlen, `sets` als Liste von Merkern) | Ereigniskarte des Metagames (ab 0.7.0 dargestellt, Abschnitt 7.9). Der Spieler muss eine Option wählen. `effects.time` ist ≤ 0: Die Uhr rückt um so viele Viertelstunden vor. `rating`, `gerri` und `home` werden in `meters` aufaddiert und in dieser Version nicht angezeigt. `sets` setzt Merker. |
| `actSummary` | `act` (Zahl) | Nach der Tagesauswertung dieses Tages erscheint der Schlussbildschirm des Akts (Abschnitt 4). |

**Bedingungen (`condition`, ab 0.7.0):** Jedes Story-Ereignis außer `actSummary` und `unlock` darf `condition` tragen. Ist die Bedingung zum Zeitpunkt des Ereignisses nicht erfüllt, erscheint es nicht und gilt als erledigt (es kommt auch später nicht). Formen:

| Form | erfüllt, wenn |
| --- | --- |
| `{ "flag": "<Merker>" }` | der Merker gesetzt ist (über `sets` einer Ereigniskarte) |
| `{ "case": "<Akten-ID>", "stamp": "bescheid" \| "ergaenzung" }` | auf diese Akte dieser Stempel gedrückt wurde. Für eine Folgeakte `"<Akten-ID>/folge"`. |
| `{ "answered": "<Frage-ID>" }` | die Frage beantwortet ist |
| `{ "late": <Tag> }` | Daniel an diesem Tag zu spät war |
| `{ "trust": ["<Figur>", <Zahl>] }` (ab 0.9.0) | das Vertrauen der Figur mindestens diese Zahl ist |
| `{ "leak": "<Mosaik-ID>" }` (ab 0.9.0) | dieser Mosaikstein gezählt ist |
| `{ "hunch": "<Ahnungs-ID>" }` (ab 0.9.0) | die Ahnung in der Hand ist oder an einer Frage hängt |
| `{ "evening": <Tag> }` (ab 0.9.0) | Daniel an diesem Tag im Beisl war |
| `{ "errors": { "days": [<von>, <bis>], "max": <Zahl> } }` (ab 0.9.2) | die Fehler der Tage `von` bis `bis` zusammen höchstens `max` sind. Gezählt werden die Fehler, die in der Tagesauswertung dieser Tage stehen (Akten im Rückstand zählen erst an dem Tag, an dem sie abgelegt werden). Für den laufenden Tag zählen die bisher abgelegten Akten. |
| `{ "not": <Bedingung> }`, `{ "all": [ … ] }`, `{ "any": [ … ] }` | Verneinung, alle, mindestens eine |

Der Loader prüft: Jeder Merker in `flag` wird von einer Ereigniskarte an einem früheren oder demselben Tag gesetzt (am selben Tag nur vor dem Ereignis). Die Akte in `case` liegt an einem früheren Tag oder am selben Tag mit `at` nach dieser Akte im Stapel. Die Frage in `answered` steht an einem früheren oder demselben Tag. `late` nennt einen früheren Tag. `all` und `any` sind nicht leer. Ab 0.9.0: `trust` nennt eine Figur und eine Zahl von 0 bis 3; `leak` wird von einer Antwort an einem früheren Abend vergeben, `hunch` an einem früheren Abend oder (in einem Abend) an einem früheren oder demselben; `evening` nennt einen früheren Tag mit `evening.beisl`. Ab 0.9.2: `errors` hat zwei ganze Zahlen `von` ≤ `bis` (Tage dieser Akt-Datei) und eine ganze Zahl `max` ≥ 0; `bis` liegt vor dem Tag des Ereignisses oder ist derselbe Tag, dann nur mit `at: "end"` oder in einem Abend. Eine unbekannte Form ist ein Ladefehler.

Ein unbekannter `type` ist ein Ladefehler. Ebenso: `at` mit einem anderen Wert als `"start"`, `"end"` oder `{ "case": … }`; `at.case` mit einer Akte, die an diesem Tag weder im Stapel steht noch als Folgeakte kommen kann; `at` an `actSummary`; `clipping` ohne `date` oder mit `note` ohne `noteFrom`. Ein Zettel mit `keep: "drawer"` darf nicht vor dem `unlock: drawer` desselben Tages erscheinen, auch nicht über `at`. `keep` gibt es nur an `note`. `effects.time` über 0 ist ein Ladefehler, ebenso eine Ereigniskarte mit weniger als zwei oder mehr als drei Optionen und zwei Ereigniskarten mit derselben `id`. Jedes Story-Ereignis und jede Frage darf `provisional: true` tragen: Der Text ist eine Arbeitsfassung. Im Spiel hat das keine Wirkung, der Inhaltsbericht (Abschnitt 10) listet sie.

### Fragen (`questions`)

Eine Frage gehört zu dem Tag, unter dem sie steht. Dargestellt wird sie an der Pinnwand (Abschnitt 7.6).

- `id` (über alle Tage eindeutig), `text` (die Frage), `clues` (mindestens einer), `answer` (`text`, optional `from`), optional `from` (Figur, die die Frage stellt, ohne Angabe ist es Daniels eigene Frage), optional `group` (Überschrift der Spalte an der Wand, zum Beispiel ein Firmenname), optional `after` (ID einer Frage, die zuerst beantwortet sein muss), optional `provisional: true`.
- Ein Hinweis (`clues[]`) ist eine Fundstelle: `case` und entweder `document` mit `line` oder `field` (nur `representative`, der Kanzleistempel). Ab 0.9.0 auch eine Ahnung: `{ "hunch": "<ID>" }`. Sie kommt in die Hand, sobald Daniel sie bekommen hat und die Pinnwand freigeschaltet ist, und kann nicht `given` oder `pin` sein. Jede Frage braucht mindestens einen Hinweis aus einer Akte (Ahnungen allein reichen nicht). Dazu optional:
  - `given: true`: Der Hinweis hängt von Anfang an an der Frage, mit dem Vermerk `ui.pinboard.given` (Figur aus `from` der Frage). Nur an Fragen mit `from` erlaubt.
  - `source: "pin"`: Der Hinweis kommt nicht von selbst. Der Spieler muss die Stelle mit der Nadel anheften. Ohne Angabe gilt `source: "auto"`.
- **Wann eine Frage an der Wand hängt:** ab Beginn ihres Tages, mit `after` erst, wenn die vorige Frage beantwortet ist.
- **Wann ein Hinweis in die Hand kommt:** bei `auto`, sobald seine Akte im Ausgangskorb liegt und die Frage an der Wand hängt, egal in welcher Reihenfolge. Bei `pin`, wenn der Spieler die Stelle angeheftet hat. Ein Hinweis, der zu mehreren offenen Fragen gehört, liegt nur einmal in der Hand.
- **Beantwortet** ist eine Frage, wenn alle ihre Hinweise an ihr hängen (vorgegebene zählen mit).

**Grundsatz:** Der Code kennt keine Figur, keine Firma und keinen Story-Text. Wer fragt, was gefragt wird, welche Stellen antworten, wie viel vorgegeben ist und wie die Antwort lautet, steht nur in den Daten. Die Menge an `given` und `auto` je Frage ist der Schwierigkeitsregler (Akt I: viel Vorgabe, alles `auto`; später weniger Vorgabe und mehr `pin`).

Der Loader prüft:

- Jede Akte, jedes Dokument (Titel) und jede Zeile (Label) eines Hinweises existiert. Verlinkt werden nur die Unterlagen der Akte selbst, nicht die einer Folgeakte.
- `field` ist nur `representative`. Die Akte hat dann einen `representative` mit `stampVisible: true` und mindestens ein Dokument mit `stamp`.
- Jede Akte eines Hinweises kommt spätestens am Tag der Frage in den Stapel. Akten von Hinweisen mit `given` kommen vorher, damit die Wand nur zeigt, was der Spieler schon gesehen hat.
- Mindestens ein Hinweis je Frage ist nicht `given`.
- `given` nur an Fragen mit `from`. Ein vorgegebener Hinweis ohne `from` ist ein Ladefehler.
- `after` zeigt auf eine existierende Frage desselben oder eines früheren Tages, ohne Kreis.
- Ein Tag mit Fragen hat die Pinnwand an diesem oder einem früheren Tag freigeschaltet. Ein Zettel mit `keep: "drawer"` steht an einem Tag, an dem die Lade schon oder im selben Tag vorher freigeschaltet ist.

### `Case`

Gemeinsame Felder:

- `id`, `type`, optional `story: true`, optional `variantOf` (ID einer anderen Akte, nur Information, keine Wirkung im Spiel).
- `taxpayer`: `name`, optional `job`, optional `employer`. Ohne `job` zeigt der Kopf `ui.desk.akteNoJob`.
- optional `representative` mit `name` und `stampVisible`.
- `documents`: Liste von Papieren (`kind`: `erklaerung` oder `beleg`, `title`, `lines` als Label-Wert-Paare, optional `stamp`). Dokumenttitel sind je Akte eindeutig, Zeilen-Labels je Dokument eindeutig. Widersprüche und Hinweise verweisen über Titel und Label.
- `correctStamp`: `bescheid` oder `ergaenzung`.
- optional `followUp`: Unterlagen, die an einem späteren Tag als neue Akte eintreffen, mit eigener Lösung. Bei `werbungskosten` mit `positions`, bei `entscheidungen` mit `decisions`, jeweils mit `documents` und `correctStamp`. Optional `time` (Viertelstunden, ganze Zahl ≥ 1).
- optional `time`: Viertelstunden, die diese Akte dauert (ganze Zahl ≥ 1), statt `Day.caseTime`.

Typen:

- `werbungskosten`: `positions` mit `correct` aus `anerkennen`, `streichen` oder `offen` (wie bisher).
- `steuerpflicht`: `decision` mit `question`, `options`, `correct` (wie bisher).
- `entscheidungen` (neu): `decisions`, eine Liste von Entscheidungen. Jede hat `id`, `label`, `rules` (mindestens eine), `explanation`, optional `amount` (Betrag zur Anzeige in der Zeile) und eine der beiden Formen:
  - **Auswahl:** `options` (mindestens zwei) und `correct`. Eine Option ist entweder eine Zeichenkette (Anzeigename aus `texts.optionLabels`) oder ein Objekt `{ "value": …, "label": … }` (Anzeigename steht direkt dabei). `correct` ist ein Optionswert oder `offen`. `offen` heißt: keine Option ist richtig, der Punkt ist per Ergänzungsersuchen zu klären.
  - **Betrag:** `answerType: "amount"` und `correct` als Zahl in Euro (bis zu zwei Nachkommastellen). Der Spieler tippt den Betrag ein.
  - optional `discrepancies`: Liste von Widersprüchen, je `id`, `decision` (ID der betroffenen Entscheidung), `a` und `b` (je `document` und `line`, in verschiedenen Dokumenten der Akte), `explanation`.
  - optional `inquiry`: `decision` (ID einer Entscheidung mit `correct: "offen"`), `prompt`, `options` (je `id`, `label`, `answer`), `correct` (ID der richtigen Frage).

Der Loader prüft wie bisher alle Querverweise und zusätzlich:

- Jede Regel einer Entscheidung ist spätestens am Tag der Akte freigeschaltet, bei Folgeakten spätestens am Tag des Eintreffens.
- Hat eine Akte eine Entscheidung mit `offen`, ist `correctStamp` `ergaenzung`, und umgekehrt hat eine Akte mit `ergaenzung` mindestens eine Entscheidung oder Position mit `offen`.
- `discrepancies` und `inquiry` zeigen auf existierende Entscheidungen, Dokumente und Zeilen. Eine Akte mit `inquiry` hat einen `followUp`.
- `variantOf` zeigt auf eine existierende Akte.
- `marking` ist spätestens an dem ersten Tag freigeschaltet, an dem eine Akte mit `discrepancies` im Stapel liegt. Sonst ist es ein Ladefehler mit Akte und Tag.
- Jeder Schlüssel in `texts.optionLabels` kommt in einer Entscheidung vor, und jede Option als Zeichenkette hat einen Schlüssel.

### Tischkalender (`content/kalender.json`)

- Eigene Datei mit eigener Versionsnummer (`meta.version`), wie `ui.json` unabhängig von den Akt-Dateien. `meta` hat zusätzlich `quelle` und `hinweis` (nur für Autoren, wird nicht angezeigt).
- `holidays.fixed`: feste Feiertage, je `date` im Format `MM-TT` und `name`.
- `holidays.easter`: bewegliche Feiertage, je `offset` (Tage nach Ostersonntag, ganze Zahl) und `name`.
- Inhalt: die gesetzlichen Feiertage nach § 7 Abs. 2 ARG (Fassung BGBl. I Nr. 22/2019). Karfreitag und 24. Dezember stehen bewusst nicht drin: Sie sind keine gesetzlichen Feiertage, zählen aber für das Fristende nach § 108 BAO. Das soll der Spieler aus Regel R14 wissen, nicht vom Kalender ablesen.
- Das Datum des Ostersonntags rechnet `core` mit einer reinen Funktion (gregorianischer Kalender). Das ist Kalenderrechnung, keine Steuerregel. Welche Tage Feiertage sind, steht nur im JSON.
- Der Loader prüft die Datei mit einem Schema: gültige Monats- und Tageswerte, Namen nicht leer, keine doppelten Daten.

### Oberflächentexte (`content/ui.json`)

- Eigene Datei mit eigener Versionsnummer, unabhängig von den Akt-Dateien, weil die Texte an keinem Spieltag hängen.
- Aufbau: ein flaches, nach Bereichen gegliedertes Objekt, zum Beispiel `settings`, `desk`, `codex`, `calculator`, `evaluation`, `title`, `end`, `aria`. Jeder Eintrag ist ein String. Platzhalter stehen als `{name}`, zum Beispiel `„Tag {day}“`.
- Der Code greift über eine typisierte Funktion `t("bereich.schluessel", { name: wert })` zu. Der Schlüsselraum ist als Typ abgeleitet, ein unbekannter Schlüssel ist ein Kompilierfehler.
- Der Loader prüft `ui.json` mit einem Schema. Fehlt ein Schlüssel oder ist einer zu viel, bricht der Start mit einer klaren Fehlermeldung ab.
- Leerzeichen am Anfang oder Ende eines Textes gehören zur Darstellung und bleiben erhalten.
- `ui.json` enthält keine Rechtsaussagen. Kodextexte, Regeln und Erklärungen bleiben in den Inhaltsdateien.
- Das Betragsformat (`1.200,00 €`) und das Einlesen eingegebener Beträge bleiben im Code. Ebenso die Namen von Monaten und Wochentagen im Tischkalender: Sie kommen aus `Intl.DateTimeFormat` mit `de-AT` („Jänner“), nicht als Textliteral.

## 4. Spielablauf

1. **Startbildschirm:** Titel, Hinweis auf Fiktion und Vereinfachung, Buttons „Neues Spiel“ und „Fortsetzen“.
1a. **Vorspann:** Nach „Neues Spiel“ und vor dem ersten Tag eines Akts zeigt das Spiel den `prologue` dieses Akts, ein Bildschirm nach dem anderen (`ui.prologue.next`, am Ende `ui.prologue.start`). `ui.prologue.skip` überspringt den Rest. Gesehen wird im Spielstand vermerkt, danach erscheint er nicht wieder. Ein Akt ohne `prologue` beginnt direkt mit dem Tag.
2. **Tagesbeginn:** Karte mit „Tag N“ und `intro`-Text. Ab 0.9.0 beginnt die Uhr um `clock.startRested`, wenn Daniel am Vorabend heimgegangen ist (Abschnitt 3), und die erste abgelegte Akte dauert `clock.hangoverTime` länger nach dem fünften Achterl. Ein Spieldatum gibt es nicht, der Tag heißt nur „Tag N“. Daten in Belegen und Fristfällen sind Inhalt der Papiere und haben keine Wirkung auf den Ablauf. Danach, wenn der Vortag zu spät endete, `metagame.home.lateNote`, dann die Story-Ereignisse des Tages ohne `at` in ihrer Reihenfolge (Abschnitt 3), jeweils nur bei erfüllter `condition`.
3. **Schreibtisch:** Aufbau nach Abschnitt 7.1. Welches Werkzeug ab wann am Tisch ist, regelt Abschnitt 7, „Freischaltung der Werkzeuge“. Links der Eingang mit dem Aktenstapel und Zähler, darunter die Werkzeuge: Kodex (Abschnitt 6), ab `unlock: calendar` der Tischkalender, ab `unlock: calculator` der Tischrechner. In der Mitte die Unterlage, darunter der Griff der Lade. Rechts ab `unlock: pinboard` die Pinnwand, darunter Telefon, Stempelhalter und Ausgangskorb.
4. **Akte bearbeiten:**
   - Der Spieler zieht die oberste Akte aus dem Eingang auf die Unterlage (oder klickt sie an, oder Enter bei Fokus). Sie schlägt sich auf: innen links der Prüfvermerk, rechts die Unterlagen in der Tasche (Abschnitt 7.2). Es liegt immer nur eine Akte am Tisch.
   - Der Prüfvermerk listet je nach Typ die Positionen (anerkennen, streichen), die Frage mit Optionen oder die Entscheidungen. Bei `entscheidungen` hat jede Zeile entweder Schaltflächen für die Optionen oder ein Eingabefeld für den Betrag. Das Eingabefeld akzeptiert Eingaben wie `4236,7`, `4.236,70` und `4236.70` und zeigt den Betrag nach dem Verlassen des Felds im Format `4.236,70 €`.
   - Bei Entscheidungen oder Positionen mit `offen` ist keine Option richtig. Der Spieler lässt sie unentschieden und stempelt das Ergänzungsersuchen.
   - **Widerspruch markieren (Gegenüberstellung, ab `unlock: marking`):** Es gibt keinen eigenen Schalter. Nimmt der Spieler den Stempel „Ergänzungsersuchen“ auf, erscheint im Prüfvermerk über dem Stempelfeld der Bereich `ui.desk.markHeading` mit `ui.desk.markHint` und `ui.desk.markOptional`, bei jeder Akte, auch ohne `discrepancies`, damit er nichts verrät. Darin wählt der Spieler eine Zeile in einem herausgezogenen Papier und eine Zeile in einem anderen herausgezogenen Papier derselben Akte. Die Reihenfolge der beiden Klicks ist egal, für das Paar und für die Bewertung. Die erste gewählte Zeile trägt sofort den roten Bleistiftrahmen, bis die zweite kommt. Ein weiterer Klick im selben Papier verschiebt die erste Wahl dorthin, ein Klick auf die gewählte Zeile hebt sie auf. Dasselbe Paar noch einmal (in welcher Reihenfolge auch immer) ändert nichts, Paare verschwinden nur mit „aufheben“. Solange der Bereich offen ist, wählt ein Klick auf eine Zeile nur diese Zeile (kein Stempeln, kein Ziehen, kein Zoom, keine Nadel). Papiere in der Tasche sind dabei nicht anklickbar. Gegenüberstellen ist freiwillig, gestempelt werden darf auch ohne Paar. Legt der Spieler den Stempel zurück, schließt sich der Bereich, gebildete Paare bleiben, eine halbe Wahl verfällt. Paare stehen als Liste im Prüfvermerk mit „aufheben“ je Paar und „Markierungen aufheben“ für alle, auch wenn der Bereich zu ist. Alles auch per Tastatur: Enter oder Leertaste auf einer Zeile wählt sie und drückt nicht den Stempel. Vor `unlock: marking` gibt es weder Bereich noch Schalter.
   - **Nachfrage:** Hat die Akte eine `inquiry` und nimmt der Spieler den Stempel „Ergänzungsersuchen“ auf, erscheint im Prüfvermerk über dem Stempelfeld die Auswahl der Fragen (`prompt`, `options[].label`), unter der Gegenüberstellung. Das Stempelfeld nimmt den Stempel erst nach der Wahl an. Legt der Spieler den Stempel zurück, schließt sich die Auswahl wieder. Akten ohne `inquiry` stempeln wie bisher.
   - **Anheften (ab der ersten Frage mit `source: "pin"`, Abschnitt 7.6):** Jede Zeile eines herausgezogenen Papiers oder eines Durchschlags zeigt beim Darüberfahren und bei Fokus eine Nadel (`aria.pinnableLine`). Ein Klick oder Enter darauf legt die Stelle als Hinweis in die Hand (`ui.pinboard.pinned`). Ein Klick auf einen Kanzleistempel legt den Vertreter in die Hand (`field: representative`). Jede Zeile hat eine Nadel, damit sie nichts verrät. Selbst angeheftete Hinweise, die zu keiner Frage passen, kann der Spieler wieder weglegen (`ui.pinboard.discard`). Mit aufgenommenem Stempel (also auch während der Gegenüberstellung) gibt es keine Nadeln. Papiere in der Tasche haben keine Nadel.
   - **Ablegen bringt Hinweise:** Liegt eine Akte im Ausgangskorb und gehört eine ihrer Stellen als `auto`-Hinweis zu einer Frage an der Wand, kommt sie in die Hand. `ui.pinboard.newClue` erscheint in der Live-Region.
   - Der Spieler nimmt einen der verfügbaren Stempel aus dem Halter und drückt ihn auf das Stempelfeld des Prüfvermerks (Abschnitt 7.3). Dann schließt er die Akte, die Unterlagen kommen dabei zurück in die Mappe, und zieht sie in den Ausgangskorb. Erst dann lässt sich die nächste Akte aus dem Eingang nehmen. Der Stempel ist endgültig, danach sind Prüfvermerk, Markierungen und Nachfrage gesperrt.
4a. **Ereignisse im Lauf des Tages:** Ereignisse mit `at: { case }` erscheinen am Tisch, sobald die Akte im Ausgangskorb liegt (Abschnitt 7.8). Solange sie offen sind, lässt sich keine Akte aus dem Eingang nehmen.
4b. **Uhr (ab 0.7.0):** Jeder Tag beginnt um `clock.start` (ab 0.9.0 ausgeschlafen um `clock.startRested`). Liegt eine Akte im Ausgangskorb, rückt die Uhr um ihre Dauer vor (Abschnitt 3, „Metagame“). Eine Ereigniskarte rückt sie um `effects.time` der gewählten Option vor. Sonst steht die Uhr: Lesen im Kodex, Zoomen, Rechnen, Kalender und Pinnwand kosten in dieser Version keine Zeit, damit Nachschlagen nie bestraft wird. Die Uhrzeit ergibt sich in `core` aus dem Spielstand (reine Funktion).
4c. **Ereigniskarte:** Eine Karte zum Tagesbeginn erscheint in der Reihenfolge der Story-Ereignisse, eine mit `at` am Tisch. Weiter geht es erst nach einer Wahl. Die Wahl ist endgültig.
4d. **Dienstschluss:** Liegt eine Akte im Ausgangskorb, ist es danach `clock.leave` oder später und liegen noch Akten im Eingang (Folgeakten und Rückstand mitgezählt), fragt das Spiel einmal am Tag nach den Ereignissen dieses Zeitpunkts (Abschnitt 7.9):
   - **Bleiben** (`closing.overtime`): Der Tag geht normal weiter. Daniel ist an diesem Tag zu spät.
   - **Gehen** (`closing.home`): Alle Akten im Eingang werden Rückstand. Danach erscheinen die Ereignisse mit `at: "end"` und die Auswertung. Daniel ist pünktlich.
   - Wird der Stapel leer und ist es danach später als `clock.leave`, ist Daniel ebenfalls zu spät, ohne Frage. Maßgeblich ist die Uhr, wenn der Stapel leer wird: Zeit aus einer Ereigniskarte mit `at: "end"` verschiebt das Tagesende und die Ankunft im Beisl, macht aber nicht zu spät (ab 0.9.2).
4e. **Rückstand:** Akten aus dem Rückstand liegen am nächsten Tag ganz oben im Eingang, vor den Folgeakten, in ihrer bisherigen Reihenfolge. Die Tageskarte zeigt `ui.intro.backlog` beziehungsweise `ui.intro.backlogOne`. Bewertet wird eine Akte an dem Tag, an dem sie abgelegt wird. Ihre Folgeakte kommt am angegebenen Tag, frühestens aber am Tag nach dem Ablegen. Ein Ereignis mit `at: { case }`, dessen Akte in den Rückstand geht, erscheint am Tagesende (wie bisher bei einer Akte, die nicht im Stapel liegt). Der Rückstand hat in dieser Version keine weitere Folge.
5. **Tagesende:** Wenn der Stapel leer ist (oder nach „Gehen“), erscheinen zuerst die Ereignisse mit `at: "end"` am Tisch, danach die Auswertung. Die Auswertung zeigt `ui.evaluation.leftAt` mit der Uhrzeit.
5a. **Abend (ab 0.9.0):** Hat der Tag `evening`, folgt nach der Auswertung (und vor einem Schlussbildschirm des Akts) die Abendkarte (7.11) mit `card`, der Ankunftszeit (`ui.evening.arrival`) und zwei Wahlen: `ui.evening.toBeisl` und `ui.evening.goHome`. Ohne `beisl` oder ohne freien Platz (`ui.evening.tooLate`) gibt es nur „heim“. Mit `missWarning` fragt „heim“ einmal nach. Die Wahl ist endgültig.
   - **Heim:** Bildschirm `ui.evening.homeHeading` mit `home.text`, danach `home.note`, falls vorhanden. Weiter mit `ui.evening.nextMorning`. Der nächste Tag beginnt ausgeschlafen.
   - **Beisl:** Gaststube ab dem Ankunftsplatz. Zuerst das `opening`. Dann wählt der Spieler je Platz eine der folgenden Möglichkeiten, bis kein Platz mehr übrig ist (dann `closeText`) oder er heimgeht:
     - **Gespräch:** Klick auf eine anwesende Figur, mit der an diesem Platz ein Gespräch frei ist (je Gespräch einmal am Abend, höchstens `maxTalks`). Es kostet ein Achterl und füllt den Platz. Ist kein Achterl mehr da und gibt es `beisl.fifth` und wurde es noch nicht angeboten, kommt zuerst das Angebot (kostet keinen Platz). Annehmen gibt das fünfte Achterl, danach beginnt das Gespräch. Ablehnen (auch mit Escape, ab 0.9.1) oder kein Angebot: `ui.beisl.noGlass`. Ist kein Gespräch frei, erscheint `busy` der Figur oder `ui.beisl.notNow`, ohne Kosten.
     - **Zeitung** (`ui.beisl.newspaper`): füllt den Platz ohne Achterl, zeigt `beisl.newspaper`.
     - **Heimgehen** (`ui.beisl.goHome`, zweiter Klick bestätigt mit `ui.beisl.goHomeConfirm`): Die restlichen Plätze verfallen, `ui.beisl.leftEarly`.
     - Escape beendet ein laufendes Gespräch, der Platz ist dann verbraucht.
   - Danach der Bierdeckel des Abends (`ui.beisl.matHeading`), weiter mit `ui.evening.nextMorning`. Der nächste Tag beginnt nicht ausgeschlafen.
   - Ab dem fünften Achterl ist Daniels Zunge locker (`loose`), bis zum Ende des Abends. Am nächsten Morgen hat er einen Kater (`hangoverTime`).
   - Der Abend erzeugt keine Fehler, ändert keine Lösung und erscheint nicht in der Auswertung. Die Uhr des Amts ist am Abend ohne Bedeutung, der Abend rechnet in Plätzen.
6. **Folgeakten:** Eine Akte mit `followUp` kommt am angegebenen Tag zusätzlich in den Stapel, aber nur wenn der Spieler das Ergänzungsersuchen gestempelt hat. Sie kommt immer mit den Unterlagen aus `followUp.documents`, auch wenn die Nachfrage falsch gewählt war (der Fehler ist dann schon gezählt). Hat der Spieler einen Bescheid erlassen, kommt sie nicht. Folgeakten liegen im Stapel vor den Akten des Tages.
7. **Leere Tage:** Ist der Stapel eines Tages leer, zeigt das Spiel `texts.emptyDay` und geht direkt zur Auswertung.
8. **Abschluss eines Akts:** Nach der Auswertung eines Tages mit `actSummary` erscheint der Schlussbildschirm `ui.end` („Ende von Akt {act}“) mit der Übersicht Tag und Fehler. Gibt es Rückstand, steht darunter `ui.end.backlog` beziehungsweise `ui.end.backlogOne`. Der Rückstand bleibt im Spielstand und kommt am ersten Tag des nächsten Akts. Gibt es danach keinen weiteren Tag, bleibt das Spiel dort stehen. Der Schlussbildschirm „Ende des Prototyps“ nach Tag 4 entfällt.
9. **Pinnwand:** ab `unlock: pinboard` (Abschnitt 7.6). Sie läuft neben den Akten her und hat keinen Einfluss auf Stapel, Bewertung oder Tagesende. Zum Tagesbeginn erscheint jede neue Frage ohne `after` nach den Story-Ereignissen als Zettel (`ui.pinboard.questionNotice` beziehungsweise `ui.pinboard.questionNoticeOwn`).
10. **Lade:** ab `unlock: drawer` (Abschnitt 7.7).

## 5. Bewertung und Auswertung

- Jede falsch entschiedene Position, jede falsche Option, jeder falsche Betrag und jeder falsche Stempel zählt als ein Fehler.
- Eine Position oder Entscheidung, die nicht entschieden wurde, obwohl sie laut Daten nicht `offen` ist, zählt als falsch. Ein leeres Betragsfeld zählt als falsch. Ist der richtige Betrag 0, muss der Spieler 0 eintippen (zum Beispiel Akte 10-2, Entscheidung d3).
- Ein Betrag ist richtig, wenn er auf den Cent mit `correct` übereinstimmt. Verglichen wird in ganzen Cent, nicht mit Gleitkommazahlen.
- Eine Option bei einer Entscheidung mit `offen` zählt als falsch.
- Ein Ergänzungsersuchen bei einer Akte ohne `offen` zählt als Fehler mit dem Text `texts.unnecessaryDelay`.
- **Widersprüche** werden nur bewertet, wenn die Akte `discrepancies` hat und der Spieler das Ergänzungsersuchen stempelt. Jeder Widerspruch aus den Daten, der nicht als Paar markiert ist (Reihenfolge von `a` und `b` egal), zählt als ein Fehler mit `texts.missedDiscrepancy`. Jede markierte Paarung, die in den Daten nicht vorkommt, zählt als ein Fehler mit `texts.falseDiscrepancy`. Bei einem Bescheid werden Markierungen ignoriert (der falsche Stempel ist schon ein Fehler).
- **Nachfragen:** Eine gewählte Frage, die nicht `inquiry.correct` ist, zählt als ein Fehler mit `texts.wrongInquiry`.
- Die Tagesauswertung zeigt pro Akte: richtig oder falsch, die richtige Lösung (bei Beträgen den richtigen Betrag und den eingegebenen), die `explanation`, bei Widersprüchen deren `explanation`, bei Nachfragen die gewählte und die richtige Frage samt `answer` der gewählten Frage, und die verlinkten Kodexregeln mit Fundstelle.
- Ab `texts.warning.minErrors` Fehlern an einem Tag erscheint die Ermahnung (`from`, `text`). Das hat weiterhin keine Folgen.
- **Sprung in den Kodex:** Jede verlinkte Regel in der Tagesauswertung ist eine Schaltfläche (zugängliche Beschriftung `ui.evaluation.ruleJump`). Sie öffnet den Lesemodus (6.2) an dieser Regel und setzt `codex.lastRuleId`. Escape oder Schließen führt zurück in die Auswertung, der Fokus liegt wieder auf der Schaltfläche.
- **Die Pinnwand** erzeugt keine Fehler und erscheint nicht in der Fehlerzahl. Ein Hinweis, der nicht zur Frage passt, zählt nur in `board.misses` (Abschnitt 9) und hat in dieser Version keine Wirkung.
- Die Bewertung ist eine reine Funktion in `core` und vollständig getestet.

## 6. Kodex als Buch

Leitidee: Der Kodex ist eine Loseblattsammlung im Leinenband, wie sie in Amtsstuben steht. Jeden Tag kommt eine Ergänzungslieferung dazu, die in den Einband eingeordnet wird. Das Buch wird dadurch sichtbar dicker. Inhalt, Freischaltung, „neu“, Hinweis, Suche, „vereinfacht“ und Fundstelle bleiben wie bisher, nur Darstellung und Bedienung ändern sich.

### 6.1 Zugeklappt (auf dem Schreibtisch)

- Der Kodex liegt zugeklappt auf seinem Platz in der linken Werkzeugleiste (Abschnitt 7.1), um wenige Grad gedreht. Der Einband ist dunkelrotes Leinen mit Goldprägung: Titel „KODEX“ (`ui.codex.coverTitle`), darunter `ui.codex.coverSubtitle` und `ui.codex.coverStand` („Stand: Tag {day}“). Am Rücken sind Bünde angedeutet, am Schnitt sind die Blätter als feine Linien zu sehen.
- Die Dicke des Buchblocks wächst mit der Zahl der freigeschalteten Tage. Das ist ein reiner CSS-Wert aus der Anzahl, keine Bilddatei.
- Solange der Spieler die heutige Lieferung noch nicht aufgeschlagen hat, ragt ein Zettel „neu“ (`ui.codex.new`) aus dem Buch. Er verschwindet, sobald die erste Seite der heutigen Lieferung gesehen wurde.
- Klick, Enter, Leertaste oder Ziehen auf die Unterlage legen das Buch aufgeschlagen auf den Tisch (6.1a). Die Schaltfläche trägt `ui.codex.open`. Taste K öffnet von überall den Lesemodus (6.2).

### 6.1a Am Tisch aufgeschlagen

- Wird der Kodex auf die Unterlage gezogen, klappt beim Loslassen der Einband auf und das Buch liegt als kleine Doppelseite an der Stelle, an der es abgelegt wurde (Effekte „voll“: Einband dreht sich um den Rücken, etwa 500 ms; „reduziert“: Überblendung bis 120 ms; „aus“: sofort). Wird es angeklickt statt gezogen, gleitet es an einen freien Platz der Unterlage.
- Größe am Tisch etwa ein Drittel des Lesemodus, sodass Akte und Buch nebeneinander Platz haben (Richtwert im Prototyp: zwei Seiten zu je 230 × 300 Pixel auf einer Unterlage von 760 × 700). Der Seitenumbruch (6.8) läuft für diese Größe eigens, die Leseposition bleibt über die Regel-ID dieselbe wie im Lesemodus.
- Am Tisch: Blättern (Eckenschaltflächen, Pfeiltasten bei Fokus), Sprung aus dem Inhaltsverzeichnis, Lesezeichenband, Fußnote mit „vereinfacht“ und Fundstelle. Suche und Griffregister gibt es nur im Lesemodus.
- Schaltflächen am Buch: `ui.codex.readMode` öffnet den Lesemodus an derselben Stelle, `ui.desk.putBack` klappt das Buch zu und legt es auf seinen Platz zurück. Zurückziehen auf die linke Leiste tut dasselbe.
- Das Buch am Tisch lässt sich wie ein Papier verschieben und liegt nach dem Anfassen oben. Es darf die Akte überdecken.
- Gesperrte Regeln stehen auch am Tisch nirgends im DOM (6.4).

### 6.2 Lesemodus

- Taste K oder `ui.codex.readMode` öffnet das Buch als große Doppelseite, zentriert über dem Tisch, höchstens 1120 × 760 Pixel und mit dem Fenster skaliert. Der Tisch dahinter ist abgedunkelt. Beim Aufschlagen klappt der Einband auf (Effekte „voll“, etwa 400 ms), bei „reduziert“ blendet das Buch ein, bei „aus“ steht es sofort da.
- Schließen mit Escape, Klick neben das Buch, Taste K oder der Schaltfläche `ui.codex.close`. Der Fokus kehrt dorthin zurück, wo er vorher war (Buch in der Leiste, Buch am Tisch oder Akte). Lag das Buch am Tisch, liegt es danach weiter dort, an der zuletzt gelesenen Stelle.
- Unter 900 Pixel Fensterbreite zeigt das Buch eine Einzelseite statt einer Doppelseite. Blättern geht dann auch per Wischen.
- Hinter dem Buch steht der Tisch. Zum Vergleichen mit der Akte öffnet und schließt man das Buch schnell mit K, die Seite bleibt erhalten (6.7).

### 6.3 Seitenaufbau

- **Papier:** gebrochenes Weiß, feiner und dünner als die Akten, in der Mitte ein Schattenverlauf für den Falz. Die Blätter der heutigen Lieferung sind etwas heller (frisch eingelegt) und haben am Außenrand einen schmalen roten Streifen.
- **Schrift:** Antiqua mit Serifen, lokal eingebunden (Vorschlag EB Garamond, SIL OFL, Lizenz in `QUELLEN.md`). Die Zeitung bleibt bei Old Standard TT. Blocksatz mit automatischer Silbentrennung (`lang="de-AT"`), Überschriften in Kapitälchen.
- **Kopfzeile:** links `ui.codex.runningHeadLeft` („Kodex“), rechts `ui.codex.runningHeadRight` („Lieferung Tag {day}“) für die Lieferung, zu der die Seite gehört. Seitenzahl unten außen. Das Vorspann-Register ist mit römischen Zahlen nummeriert, die Regelseiten mit arabischen.
- **Regel:** In der Randspalte steht die Regel-ID (zum Beispiel R12) wie eine Randzahl. Daneben der Titel fett, darunter der Text. Am Ende der Regel eine Fußnotenzeile mit `ui.codex.simplified` und der Fundstelle (Link zu `sourceUrl`), klein und kursiv. Links sind in Buchfarbe, nicht im Browser-Blau, und haben einen sichtbaren Fokus.
- **Neue Regeln:** Regeln der heutigen Lieferung tragen den kleinen Vermerk `ui.codex.new` am Rand.
- **Hinweisregeln** (`hint: true`) stehen in einem Kasten mit feinem Rahmen und grauem Grund. Über dem Kasten steht `ui.codex.hint`, dazu ein kleines Zeigefinger-Symbol als SVG.
- **Lieferungen:** Jede Lieferung beginnt auf einer neuen Seite mit Lieferungskopf (`ui.codex.deliveryHeading`, „Lieferung Tag {day}“) und einer feinen Zierlinie. Eine Regel wird nicht über zwei Seiten zerrissen. Ist eine Regel länger als eine Seite (zum Beispiel R9), darf sie umbrechen.

### 6.4 Gliederung des Buchs

1. **Inhaltsverzeichnis** (`ui.codex.register`), eine oder mehrere Seiten. Gruppiert nach Lieferung, je Regel eine Zeile: Regel-ID, Titel, Punktlinie, Seitenzahl. Klick springt zur Regel. Hinweisregeln tragen ein kleines Hinweis-Symbol.
2. **Lieferung Tag 1 bis zum aktuellen Tag**, jede Regel an der Stelle ihres Tags.
3. **Gesperrte Lieferungen:** Für jeden noch gesperrten Tag folgt danach eine leere, nur liniierte Seite mit dem Aufdruck `ui.codex.locked` („Gesperrt – ab Tag {day}“) und mit `ui.codex.lockedSheet`. Im Inhaltsverzeichnis stehen gesperrte Tage als eine Zeile `ui.codex.locked` ohne Regel-IDs und Titel.
4. **Freischaltung:** Regeln mit `day` kleiner oder gleich dem aktuellen Tag sind lesbar. Der Text, der Titel und die Fundstelle gesperrter Regeln stehen nirgends im DOM, auch nicht versteckt.

### 6.5 Griffregister, Lesezeichen und Blättern

- **Griffregister** am rechten Buchschnitt: ein Reiter „Inhalt“ (`ui.codex.tabRegister`) und je ein Reiter pro Tag des Akts (`ui.codex.day`). Freigeschaltete Reiter springen zur ersten Seite der Lieferung, der Reiter der Lieferung, in der gerade gelesen wird, ist hervorgehoben (`aria-current`). Gesperrte Reiter sind blass, tragen ein Schloss, sind nicht anklickbar (`aria-disabled`) und haben die Beschriftung `ui.codex.locked`. Der Reiter der heutigen Lieferung trägt „neu“, bis sie gesehen wurde.
- **Lesezeichenband:** Ein Band am Rücken liegt auf der zuletzt gelesenen Seite. Beim erneuten Öffnen öffnet das Buch dort (6.7).
- **Blättern:** Pfeil-Schaltflächen an den unteren Seitenecken (`ui.codex.nextPage`, `ui.codex.prevPage`), Pfeiltasten links und rechts, Bild auf und ab, Pos1 und Ende (zum Inhaltsverzeichnis und zur letzten lesbaren Seite), Klick auf die Seitenränder, Wischen auf Touch-Geräten. Es wird immer eine ganze Doppelseite (beziehungsweise Einzelseite) weitergeblättert.
- **Animation je Effekt-Einstellung:** „voll“: Umblättern in 3D um den Falz mit wanderndem Schatten, etwa 350 bis 450 ms. „reduziert“: Überblendung, höchstens 120 ms. „aus“: sofort. Es werden nur `transform` und `opacity` animiert.
- **Ton:** Beim Aufschlagen und Blättern das vorhandene Papierrascheln, beim Zuklappen der vorhandene Ablageton. Keine neuen Klangdateien.

### 6.6 Suche

- Ein Suchfeld oben am Buch (`ui.codex.searchPlaceholder`, zugängliche Beschriftung `aria.codexSearch`).
- Beim Tippen ersetzt die Trefferliste das Inhaltsverzeichnis auf der linken Seite (bei Einzelseite die aktuelle Seite). Jeder Treffer zeigt Regel-ID, Titel, Lieferung und einen kurzen Ausschnitt mit markierter Fundstelle. Die Anzahl steht in `ui.codex.hits`, ohne Treffer steht `ui.codex.noHits`.
- Klick auf einen Treffer blättert zur Regel. Die gefundenen Wörter sind dort wie mit einem Textmarker hinterlegt, solange die Suche besteht. `ui.codex.searchClear` löscht die Suche, danach steht wieder das Inhaltsverzeichnis da.
- Gesucht wird in Titel und Text der freigeschalteten Regeln. Die Suche findet Teilwörter, ignoriert Groß- und Kleinschreibung und faltet Umlaute und ß (Suche „abzugsfahig“ findet „abzugsfähig“, „strasse“ findet „Straße“). Die Eingabe einer Regel-ID wie „R12“ findet diese Regel.
- Die Suchlogik ist eine reine Funktion in `core` (Abschnitt 6.8).

### 6.7 Merken der Seite

- Das Spiel merkt sich die zuletzt gelesene Regel (oder das Inhaltsverzeichnis) und den Tag, bis zu dem der Spieler die Lieferung gesehen hat (`codex.lastRuleId`, `codex.seenDay` im Spielstand, Abschnitt 9).
- Beim Öffnen am selben Tag öffnet das Buch an der gemerkten Stelle. Gibt es eine neue, ungesehene Lieferung, öffnet es stattdessen auf deren erster Seite.
- Gemerkt wird die Regel, nicht die Seitenzahl, weil sich Seitenzahlen mit der Fenstergröße ändern können.

### 6.8 Technische Umsetzung

- **core:** `src/core/codex.ts` mit reinen Funktionen: sichtbare Regeln für einen Tag, Gruppierung nach Lieferung, gesperrte Tage, `normalizeForSearch`, Suche mit Treffern und Ausschnitt, römische Zahlen. Kein DOM, vollständig getestet.
- **Seitenumbruch (ui):** Die Seiten entstehen durch CSS-Spalten, die auf die Seitengröße gesetzt und mit `translateX` weitergeschoben werden. Die Texte bleiben echtes HTML, daher sind Suche, Auswahl und Screenreader unverändert möglich. Der Umbruch wird neu berechnet beim Öffnen, bei Größenänderung, nach `document.fonts.ready` und wenn ein neuer Tag Regeln freischaltet. Nach einem Neuumbruch bleibt die Leseposition über die Regel-ID erhalten.
- **Nicht sichtbare Seiten** sind `inert`, damit der Fokus nie auf eine Seite fällt, die gerade nicht zu sehen ist, und Screenreader nur die sichtbare Seite lesen.
- **Rolle:** Das aufgeschlagene Buch ist ein `dialog` (`aria-modal`, Name `aria.codex`) mit Fokusfalle. Jede Seite ist eine Region mit Name `aria.codexPage` („Seite {n}“), eine gesperrte Seite trägt `aria.lockedPage`. Das Griffregister ist eine Navigation mit Name `aria.bookmarks`.
- **Texte:** Alle Beschriftungen stehen in `ui.json`. Die Regeltexte kommen aus den Inhaltsdateien.
- **Fallback:** Fällt die 3D-Animation aus oder werden die Effekte reduziert, funktioniert alles ohne Verlust (Überblendung oder sofortiger Wechsel).

## 7. Schreibtisch, Optik und Gefühl

Referenz ist ab 0.8.0 das Design System „Taxes Please – Wiener Noir“ (Werte in `auftraege/09-wiener-noir-tokens.json`, Vorschau in `auftraege/09-wiener-noir-vorschau.html`): ein altes Wiener Amtszimmer, in dem langsam das Licht ausgeht. Dunkles Nussholz, flaschengrüne Unterlage, leicht vergilbtes Papier mit Schreibmaschinenschrift (Courier Prime, OFL, lokal eingebunden). Laute Farben gibt es nur als Spur einer Handlung: Stempelblau und Stempelrot, der rote Prüferstift, der Kodex (Leinen und Gold). Was von zu Hause kommt, ist in Kugelschreiberblau geschrieben. Nichts am Tisch sieht nach Web-App aus: keine weißen Buttons, keine runden Ecken an Papier, keine Systemschrift.

- **Schriften:** Courier Prime für Akten, Belege, Prüfvermerk (auch die Optionen), Stempel, Reiter und Auswertung. EB Garamond nur im Kodex, Old Standard TT nur in der Zeitung. Caveat (OFL, lokal über `@fontsource/caveat`, Lizenz in `QUELLEN.md`) für alle Handschrift: Randnotizen, Zuhause-Karte, Zettel, Bleistift auf Ereigniskarten. Sie ersetzt die Schriftfolge `'Segoe Print', 'Bradley Hand', 'Comic Neue', cursive`. Die Systemschrift bleibt nur im Einstellungsmenü und in Loader-Meldungen.
- **Reiter statt Buttons:** Schritte, die eine Akte oder den Tag weiterbringen (`An den Schreibtisch`, `Akte schließen`, `Zur Auswertung`, `Neues Spiel`, `Fortsetzen`, Schlussbildschirm), sind Karton-Reiter aus Manila mit Großschrift. Leise Schritte im Vorspann und bei Ereignissen (`Weiter`, `Überspringen`) sind Papierlaschen. Technisch bleiben es `<button>`. Es gibt keinen grünen „primären“ Button mehr. Die Bedienelemente der Ereigniskarte und des Dienstschlusses folgen derselben Regel: Optionen wie im Prüfvermerk, Weiter als Reiter.

- **Ziehen:** Pointer Events für Maus und Touch. Beim Aufnehmen leicht vergrößern, Schatten weicher und länger, Neigung je nach Zugrichtung. Beim Loslassen kurze Ablege-Animation. Das zuletzt angefasste Papier liegt oben. Nur `transform` animieren. Ein Papier lässt sich nie so weit ablegen, dass ein Teil seiner Fläche, auch gedreht, vom Rand der Unterlage abgeschnitten wird.
- **Ziehen per Tastatur:** Ein fokussiertes Papier lässt sich mit den Pfeiltasten verschieben. Ziehen ist für keine Entscheidung nötig: Jeder Schritt des Ablaufs hat auch einen Weg per Klick und per Tastatur (Abschnitt 7.1 bis 7.5).
- **Papier:** feine Papierstruktur (SVG-Rauschfilter oder kleine Textur), zufällige Drehung von ein bis zwei Grad, Büroklammern bei Belegen. Papiere (Erklärungen, Belege, Zeitung, Zettel) sind linksbündig gesetzt und ohne automatische Silbentrennung, auch die Zeitung. Nur der Kodex behält Blocksatz und Silbentrennung. Belegzeilen stehen in zwei Spalten: links das Label, rechts der Wert. Ein Betrag (ein Wert, der nur aus einem Betrag wie `1.200,00 €` besteht) bricht nie um und steht rechtsbündig mit gleich breiten Ziffern (`tabular-nums`). Andere Werte (Adressen, Vermerke) und Labels brechen nur zwischen Wörtern um, an Leerzeichen und nach Bindestrichen. Die Spalten richten sich nach dem Inhalt. Passen das längste Wort des Labels und der längste Wert eines Papiers nicht nebeneinander, werden seine Zeilen um etwa 8 % kleiner, dann der Abstand zwischen den Spalten enger. Erst wenn auch das nicht reicht, teilt das Spiel die Breite so auf, dass möglichst wenige Wörter brechen, und nur ein Wort, das allein breiter ist als seine Spalte, bricht mitten im Wort (letzte Rettung, Beträge nie). Zum Lesen bleibt der Zoom, darin bricht in Akt I kein Wort. Papiere am Tisch sind 240 px breit (vorher 210 px), in der Tasche verkleinert.
- **Viele Papiere:** Akten haben bis zu sechs Papiere. In der Tasche der Mappe liegen sie leicht versetzt, sodass jeder Titel zu sehen ist. Herausgezogen ordnet der Spieler sie selbst, sie dürfen sich überdecken. Das zuletzt angefasste Papier liegt oben.
- **Stempel:** Aufschlag mit kurzer Skalierungs-Animation und leichtem Wackeln der Mappe (nur bei „voll“). Der Abdruck bleibt auf dem Stempelfeld des Prüfvermerks sichtbar, an der zugeklappten Mappe als kleiner Abdruck auf dem Deckel.
- **Kanzleistempel:** Dokumente mit `stamp` zeigen unten links einen blassen Kanzleistempel.
- **Morgenzeitung:** ein schmales Zeitungsblatt mit Kopfzeile in Antiqua-Anmutung (lokal eingebundene freie Schrift, Lizenz in `QUELLEN.md`), Schlagzeile groß, Text in Spalten. Es liegt beim Tagesbeginn auf dem Tisch und lässt sich wie ein Papier ziehen und zoomen, bis der Tag endet.
- **Anruf:** kurzes Klingeln (CC0, Quelle in `QUELLEN.md`), dann der Text als Dialogkarte neben dem Telefon (Abschnitt 7.10).
- **Tischrechner:** ein kleines Gerät mit Ziffern 0 bis 9, Komma, + − × ÷, =, C und `ui.calculator.backspace` (⌫, löscht die letzte eingegebene Ziffer oder das Komma der aktuellen Zahl, nach = oder einem Operator wirkungslos), per Maus und Tastatur bedienbar. Tastatur, Haupttastatur und Ziffernblock: Ziffern, `+`, `-`, `*`, `/` (auch über den Ziffernblock), `Enter`, Ziffernblock-Enter und `=` rechnen, `,`, `.` und das Komma des Ziffernblocks setzen das Komma, `Escape` und `Entf` entsprechen C, `Backspace` wie ⌫. Geprüft wird über `event.key` und, für den Ziffernblock, `event.code`, sodass deutsches und englisches Layout und ausgeschaltetes Num-Lock gehen. Der Rechner reagiert auf Tasten, solange er offen auf der Unterlage liegt und der Fokus nicht in einem Eingabefeld steht (Betragsfeld, Kodex-Suche). Enter und Escape gelten nur mit dem Fokus im Rechner oder auf nichts, das sie selbst nutzt. K und P bleiben frei. Die Anzeige nutzt das österreichische Zahlenformat. Der Rechner rechnet in Eingabereihenfolge wie ein einfacher Tischrechner (2 + 3 × 4 = 20) und überträgt nichts automatisch in den Prüfvermerk. Division durch null zeigt `ui.calculator.error`.
- **Markierungen:** Markierte Zeilen bekommen einen roten Bleistiftrahmen mit kleiner roter Nummer, je Paar dieselbe. Die erste Zeile einer Gegenüberstellung hat den Rahmen gestrichelt, bis die zweite kommt.
- **Feedback im Prüfvermerk:** Die gewählte Option (Auswahl, Position, Nachfrage) bekommt einen handgezeichneten Bleistift-Kringel als SVG. Bei „voll“ zeichnet er sich in etwa 200 ms ein (`stroke-dashoffset`), bei „reduziert“ blendet er ein, bei „aus“ steht er sofort. Beim Umentscheiden wird der alte Kringel bei „voll“ kurz durchgestrichen und verschwindet, sonst verschwindet er sofort. Der Kringel ist der sichtbare Zustand. Ab 0.8.0 haben die Optionen keine Button-Fläche und keinen Rahmen mehr: Jede Option ist eine Schreibmaschinenzeile mit kleinem Kästchen davor, die gewählte bekommt ein rotes Bleistiftkreuz im Kästchen und den Kringel. Nach dem Stempeln stehen die übrigen Optionen in `ink-muted`, ohne `opacity`. Er ist Dekoration (`aria-hidden`), die Quelle für Screenreader bleibt `aria-pressed`. Schaltflächen geben beim Drücken kurz nach (nur `transform`). Ein neuer Kringel macht ein kurzes Bleistiftgeräusch. Ein Betragsfeld, das mit gültigem Betrag verlassen wird, bekommt eine kurze Unterstreichung in Bleistift, ohne Ton.
- **Lesbarkeit:** Doppelklick auf ein Papier oder Enter beziehungsweise Leertaste bei Fokus zoomt es lesbar heran. Erneuter Doppelklick oder Escape legt es zurück.
- **Sound:** Stempel (3 Varianten), Papierrascheln (2), Ablage (2, auch beim Ausgangskorb), Bleistift (beim Kringel), Telefonklingeln und leises Büro-Ambiente. Das Blättern im Kodex nutzt das Papierrascheln, das Zuklappen den Ablageton. Alle Klangdateien sind CC0, Quellen und Bearbeitungen stehen in `public/audio/QUELLEN.md`. Ton startet erst nach der ersten Nutzeraktion. Fällt der Ton aus, läuft das Spiel unverändert weiter.
- **Musik (Akt 1):** Ein eigenes, synthetisch erzeugtes 16-Bit-Arrangement des Walzers Nr. 1 aus „G'schichten aus dem Wienerwald“ von Johann Strauß (Sohn, gemeinfrei) als nahtlose Schleife. Das Arrangement entsteht aus eigener Notation mit `tools/music/wienerwald16-loop.mjs`, nicht aus einer Aufnahme oder einer geschützten Notenausgabe. Die Musik hat einen eigenen Lautstärkeregler (Standard 0,5, 0 ist aus), getrennt vom Regler für die Effekte. Bei 0 wird sie weder geladen noch dekodiert; wird sie dabei abgeschaltet, blendet sie in 80 ms aus, und beim Wiedereinschalten setzt sie an derselben Stelle fort. Für spätere Akte ist ein eigenes Stück je Akt vorgesehen. Jede Musikquelle steht in `QUELLEN.md`.
- **Einstellungen:** Effekte aus, reduziert oder voll. `prefers-reduced-motion` setzt automatisch „reduziert“. Dazu Lautstärke (Soundeffekte) und Musiklautstärke. Lautstärke 0 und Musik 0 bedeuten aus.
- **Bedienbarkeit ohne Maus:** Alle Entscheidungen, Betragsfelder, Markierungen, Nachfragen, der Rechner, der Kalender, die Stempel, das Öffnen, Schließen und Ablegen der Akte sind per Tastatur erreichbar. Fokus ist sichtbar.

### Freischaltung der Werkzeuge

Höchstens ein neues Werkzeug je Tag. Ein Werkzeug ist am Tisch erst sichtbar, wenn es freigeschaltet ist, vorher hat es keinen Platz und keinen Eintrag im DOM. Ausnahmen sind der Griff der Lade, weil „die Lade klemmt“ ab Tag 1 zur Story gehört (Abschnitt 7.7), und das Telefon, das nur klingelt und nichts bedienen lässt. Ab 0.7.0 zählen auch die Wanduhr (ab Tag 1, Teil des Zimmers) und die Zuhause-Karte (ab dem ersten Zettel mit `keep: "home"`) nicht als Werkzeuge: Man schaut sie an, man arbeitet nicht mit ihnen. Bei der Story darf das Spiel an die Hand nehmen, bei den Fällen nie: Werkzeuge dürfen einfacher werden und später kommen, aber nichts am Tisch zeigt an, wo in einer Akte das Problem steckt.

Verteilung in Akt I (aus den Daten, nicht im Code):

| Tag | Neu |
| --- | --- |
| 1 | Mappe, Stempel „Bescheid“, Kodex (dazu Wanduhr und Zuhause-Karte, keine Werkzeuge) |
| 2 | Morgenzeitung |
| 3 | Stempel „Ergänzungsersuchen“ (`Day.stamps`) |
| 4 | Tischkalender (`unlock: calendar`) |
| 5 | Widerspruch markieren (`unlock: marking`, Gegenüberstellung, Abschnitt 4) |
| 6 | Nachfrage mit Auswahl (erste Akte mit `inquiry`) |
| 7 | Pinnwand, nur Fragen und Hand (`unlock: pinboard`) |
| 8 | Tischrechner mit Betragsfeldern (`unlock: calculator`, erste Akte mit Betrag) |
| 9 | Anruf |
| 10 | Lade (`unlock: drawer`) |
| ab der ersten Frage mit `source: "pin"` (Akt II) | Nadel und Durchschläge (Abschnitt 7.6) |

### 7.1 Tischplan

- Der Tisch ist eine Bühne mit fester logischer Größe, die als Ganzes auf das Fenster skaliert wird (wie im Prototyp `auftraege/05-prototyp-arbeitstisch.html`). Bei 1280 × 720 passt der ganze Tisch ohne Scrollen ins Fenster. Wo die Schrift dadurch klein wird, hilft der Zoom (Doppelklick).
- **Links, Werkzeugleiste:** ganz oben an der hinteren Tischkante die Bankerlampe (7.10), darunter der Eingang (Aktenstapel mit Zähler `ui.desk.stack`), darunter die Plätze für Kodex, Kalender und Rechner. Ein Werkzeug, das noch nicht freigeschaltet ist, hat keinen Platz in der Leiste und keinen Eintrag im DOM.
- **Mitte, Unterlage:** die grüne Schreibunterlage. Hier liegen die offene Akte, herausgezogene Papiere, Kodex, Kalender, Rechner und die Morgenzeitung. Nichts lässt sich so ablegen, dass es über den Rand der Unterlage ragt.
- **Rechts:** oben das Telefon für Anrufe, darunter der Stempelhalter mit den Stempeln des Tages (`Day.stamps`), unten der Ausgangskorb (`ui.desk.outbox`) mit Zähler.
- **Ablageflächen als Daten:** Eingang, Werkzeugplätze, Unterlage, Stempelhalter, Ausgangskorb, Pinnwand (ab Tag 7) und Lade stehen in einer einzigen Tabelle im Code (Name, Lage, was dort angenommen wird).
- **Pinnwand und Lade am Tisch (ab 0.5.0):** Die Pinnwand hängt als Korkfläche oben in der rechten Leiste über dem Telefon. Stempelhalter und Ausgangskorb dürfen dafür niedriger werden. Die Lade hat einen Griff an der Vorderkante des Tisches unter der Unterlage. Die Unterlage darf dafür unten etwas kürzer werden. Weicht die Lage ab, weil sonst etwas nicht passt, im Bericht begründen.
- **Ziehen zwischen Flächen:** Beim Loslassen entscheidet die Fläche unter dem Zeiger. Nimmt sie das Objekt nicht an, gleitet es an seinen letzten gültigen Platz zurück, mit kurzer Meldung, wenn es einen Grund gibt (zum Beispiel `ui.desk.oneAkteOnly`). Meldungen stehen in einer Live-Region.

### 7.2 Akte als Mappe

- **Zugeklappt** ist die Akte ein Aktendeckel aus Karton mit Reiter (Aktenzahl) und Name des Pflichtigen. So liegt sie im Eingang und nach dem Schließen auf der Unterlage.
- **Öffnen:** Ziehen aus dem Eingang auf die Unterlage, Klick oder Enter. Liegt schon eine Akte am Tisch (offen oder zugeklappt), wird die neue nicht angenommen (`ui.desk.oneAkteOnly`). Folgeakten liegen im Eingang oben (wie bisher).
- **Aufgeschlagen:** Beim Öffnen dreht sich der Deckel nach links (Effekte „voll“ etwa 500 ms). Innen links liegt der Prüfvermerk mit allen Entscheidungen, Markierungen und dem Stempelfeld (`ui.desk.stampField`) unten. Innen rechts die Tasche mit den Unterlagen (`ui.desk.pocket`), leicht versetzt. Oben am Deckel eine Leiste mit Aktenkopf und der Schaltfläche `ui.desk.closeAkte`. An dieser Leiste lässt sich die offene Mappe verschieben.
- **Größe:** Die Mappe wächst in der Höhe mit dem Prüfvermerk bis zur Höhe der Unterlage. Ist der Prüfvermerk länger, scrollt er in sich. Das Stempelfeld bleibt dabei immer sichtbar.
- **Unterlagen herausziehen:** Ziehen aus der Tasche auf die Unterlage, oder Klick (Enter) auf ein Papier in der Tasche legt es an einen freien Platz neben der Mappe. Zurück kommt ein Papier, indem man es auf die Tasche zieht. Enter bei einem herausgezogenen Papier zoomt es wie bisher. Per Tastatur kommen die Papiere mit `ui.desk.closeAkte` alle auf einmal zurück.
- **Schließen:** `ui.desk.closeAkte` lässt alle herausgezogenen Papiere in die Tasche zurückfliegen (Effekte „voll“ etwa 300 ms, gestaffelt), dann klappt der Deckel zu. Die zugeklappte Akte bleibt an ihrer Stelle auf der Unterlage. Klick oder Enter auf die zugeklappte Akte schlägt sie wieder auf, solange sie nicht im Ausgangskorb liegt.
- **Ablegen:** Die zugeklappte, gestempelte Akte wird in den Ausgangskorb gezogen. Alternativ trägt sie die Schaltfläche `ui.desk.outboxButton`. Ohne Stempel wird sie nicht angenommen (`ui.desk.stampFirst`). Eine offene Akte wird nicht angenommen (`ui.desk.closeFirst`).

### 7.3 Stempel nehmen und aufdrücken

- Klick oder Enter auf einen Stempel im Halter nimmt ihn auf: Der Stempel folgt dem Zeiger, sein Platz im Halter ist leer, das Stempelfeld ist hervorgehoben, `ui.desk.stampTaken` erscheint in der Live-Region.
- Klick auf das Stempelfeld drückt ihn auf. Per Tastatur drückt Enter den aufgenommenen Stempel aufs Stempelfeld der offenen Akte.
- Escape, Rechtsklick, ein Klick neben das Stempelfeld oder ein zweiter Klick auf den Halter legen den Stempel zurück. Während ein Stempel aufgenommen ist, lässt sich nichts ziehen.
- Ohne offene Akte lässt sich kein Stempel aufnehmen (`ui.desk.noOpenAkte`), bei einer gestempelten Akte auch nicht (`ui.desk.alreadyStamped`).

### 7.4 Werkzeuge

- Kodex, Kalender und Rechner haben je einen festen Platz in der Leiste. Ziehen auf die Unterlage, Klick oder Enter legen das Werkzeug aufgeschlagen auf die Unterlage. Zurückziehen auf die Leiste oder die Schaltfläche `ui.desk.putBack` legt es zugeklappt an seinen Platz zurück.
- Auf der Unterlage lassen sich Werkzeuge wie Papiere verschieben, das zuletzt angefasste liegt oben.
- Der Rechner bleibt wie in Abschnitt 7 beschrieben, nur sein Platz ändert sich.
- Am Tagesende und beim Neuladen liegen alle Werkzeuge wieder zugeklappt auf ihrem Platz.

### 7.5 Tischkalender

- Ab dem Tag mit `unlock: calendar` liegt in der Leiste ein Tischkalender (zugeklappt: Block mit Ringbindung, Jahr und Monat).
- Aufgeschlagen ein Monatsblatt: Kopf mit Monat und Jahr (`ui.calendar.monthYear`, Namen über `Intl.DateTimeFormat` mit `de-AT`), Schaltflächen `ui.calendar.prevMonth` und `ui.calendar.nextMonth`, Wochen von Montag bis Sonntag. Samstage und Sonntage sind getönt, Sonntage und Feiertage aus `content/kalender.json` haben rote Ziffern. Der Name eines Feiertags steht in der zugänglichen Beschriftung (`aria.calendarHoliday`) und als Tooltip.
- Es gibt keine Markierung für „heute“, weil das Spiel kein Datum kennt (Abschnitt 4).
- Der Kalender schlägt mit `meta.kalenderStart` des aktuellen Akts auf. Blättern geht beliebig weit vor und zurück.
- **Tage zählen:** Ein Klick auf einen Tag setzt den Beginn (`ui.calendar.countStart`), ein Klick auf einen zweiten Tag das Ende. Dazwischen liegende Tage sind hinterlegt, darunter steht der Abstand in Kalendertagen (`ui.calendar.countResult`, bei 1 `ui.calendar.countResultOne`). Ein dritter Klick beginnt neu. Ohne Auswahl steht `ui.calendar.countHint` da. Der Kalender rechnet keine Fristen aus und überträgt nichts in den Prüfvermerk.
- Monatswechsel und Auswahl werden nicht gespeichert.

### 7.6 Pinnwand

Vorbild ist das Case Board aus Alan Wake 2: offene Fragen an der Wand, Hinweise in einer Hand, Ablegen auf die passende Frage. Referenz für Ablauf und Gefühl ist der Prototyp `auftraege/06-prototyp-pinnwand.html`.

- **Am Tisch:** Vor `unlock: pinboard` hat die Pinnwand keinen Platz und keinen Eintrag im DOM. Danach zeigt die Korkfläche in der rechten Leiste, wie viele Hinweise neu in der Hand liegen (`ui.pinboard.newClues`), und die Marke `ui.pinboard.new`, solange eine neu beantwortete Frage noch nicht angesehen wurde. Klick, Enter oder Taste P öffnen die Pinnwand-Ansicht.
- **Pinnwand-Ansicht:** ein Dialog über dem Tisch wie der Lesemodus des Kodex. Oben die Korkwand, unten die Hand (`ui.pinboard.hand`) mit dem Hinweis `ui.pinboard.placeHint`. Schließen mit Escape, P oder `ui.pinboard.close`, der Fokus kehrt zurück.
- **Nadel und Durchschläge:** Die Seitenleiste mit den Durchschlägen und die Nadel an den Zeilen erscheinen erst, sobald an der Wand eine Frage hängt (offen oder beantwortet), die mindestens einen Hinweis mit `source: "pin"` hat. Danach bleiben sie. Das ergibt sich nur aus den Daten, es gibt keinen eigenen Schalter. In Akt I erscheinen sie also nie. Auch dann liegen die Durchschläge zuerst als geschlossener Ordner `ui.pinboard.carbonFolder` da und gehen erst auf Klick auf. Offen listet die Seitenleiste `ui.pinboard.archive` die Durchschläge abgelegter Akten nach Tag.
- **Wand:** Die Fragen stehen in Spalten nach `group` (Überschrift), innerhalb einer Spalte in der Reihenfolge, in der sie aufgetaucht sind. Eine Frage ist ein gelber Zettel mit blauer Nadel, Kopf `ui.pinboard.questionFrom` oder `ui.pinboard.questionOwn`, darunter der Fortschritt (zum Beispiel „1 von 2 Hinweisen“). Rechts daneben hängen die schon zugeordneten Hinweise, mit rotem Faden zur Frage, vorgegebene mit `ui.pinboard.given`. Die Lage an der Wand berechnet das Spiel, der Spieler muss nichts ordnen.
- **Hinweis-Karten** zeigen Akte und Name (`ui.pinboard.cardTitle`), Dokument und Zeile (`ui.pinboard.cardLine`) und den Wert, beim Vertreter `ui.pinboard.cardStamp`. Neue Karten tragen `ui.pinboard.new`, bis die Hand einmal offen war.
- **Zuordnen:** Eine Karte aus der Hand auf eine offene Frage ziehen (die Frage hebt sich beim Darüberziehen hervor). Ohne Ziehen: Karte anklicken oder mit Enter wählen (sie hebt sich, alle offenen Fragen sind als Ziel markiert), dann Frage anklicken oder Enter. Escape hebt die Wahl auf.
  - **Passt:** Die Karte wandert an die Frage, `ui.pinboard.placed`.
  - **Passt nicht:** Die Frage wackelt kurz (nur bei „voll“), die Karte bleibt in der Hand, `ui.pinboard.wrong`, `board.misses` steigt um eins. Sonst keine Folge.
- **Beantwortet:** Der Zettel wird grün mit Haken (`ui.pinboard.answered`), die Antwort (`answer.text`, Kopf `ui.pinboard.answer` und gegebenenfalls `answer.from`) hängt daneben, `ui.pinboard.solvedNotice`. Folgefragen mit `after` erscheinen sofort. Beantwortet bleibt beantwortet.
- **Leere Wand:** `ui.pinboard.empty`, leere Hand: `ui.pinboard.handEmpty`, keine Durchschläge: `ui.pinboard.archiveEmpty`.
- **Logik in `core`:** sichtbare Fragen, Inhalt der Hand, Prüfung beim Zuordnen, beantwortete Fragen, Durchschläge aus dem Spielstand. Alles reine Funktionen mit Tests.

**Ahnungen (ab 0.9.0):** Ahnungen aus dem Beisl liegen ab `unlock: pinboard` in der Hand, als Karte mit eigener Farbe (warmes Gelb statt Weiß, Kopf `{from}` mit dem `short` der Figur). Eine Ahnung, die zu keiner Frage an der Wand passt, bleibt in der Hand und lässt sich nicht weglegen. Zuordnen wie bei jedem Hinweis.

### 7.7 Lade

- Der Griff der Lade ist von Tag 1 an zu sehen (Ausnahme zur Regel „kein Platz vor der Freischaltung“, weil die Lade ein Teil des Tisches ist). Vor `unlock: drawer` zeigt ein Klick `ui.drawer.stuck`, die Lade ruckelt kurz (nur bei „voll“).
- Ab `unlock: drawer` öffnen Klick oder Enter die Lade-Ansicht (`ui.drawer.title`), ein Dialog wie die Pinnwand. Darin liegen alle Zettel mit `keep: "drawer"` der Tage bis heute in der Reihenfolge, in der sie kamen. Sie lassen sich lesen und zoomen, aber nicht anheften. Leer: `ui.drawer.empty`. Schließen mit Escape oder `ui.drawer.close`.
- Ein Zettel mit `keep: "drawer"` erscheint beim Tagesbeginn wie jeder Zettel. Danach steht `ui.drawer.stored` in der Live-Region.
- Die Lade braucht keinen eigenen Spielstand: Ihr Inhalt ergibt sich aus dem Inhalt und dem aktuellen Tag.

### 7.8 Vorspann und Ereignisse am Tisch

- **Vorspann:** ein ruhiger Bildschirm mit Titel und Text, groß gesetzt, ohne Tisch, im Look des Startbildschirms (ab 0.8.0: ein Blatt im Lampenlicht auf dunklem Grund, Lichtstufe 1). Weiter mit Klick, Enter oder Leertaste, Überspringen mit Escape oder `ui.prologue.skip`. Der Text steht vollständig im DOM, ohne Schreibmaschinen-Animation bei „Effekte aus“.
- **Ereignisse am Tisch:** Zettel, Dialogkarte, Anruf und Zeitung sehen aus wie zum Tagesbeginn, erscheinen aber als Overlay über dem Tisch (`aria.deskEvent`, Fokus auf das Ereignis, `ui.intro.continue` schließt es, Escape auch). Ein Anruf klingelt wie zum Tagesbeginn. `unlock` am Tisch zeigt seinen Freischaltungstext und schaltet das Werkzeug ab diesem Moment frei. Der Spieler kann vorher nichts am Tisch anfassen.
- **Zeitungsausschnitt:** schmaler, schief ausgeschnittener Streifen statt ganzer Seite, Datum über der Schlagzeile, Randnotiz in Bleistift-Handschrift daneben. Doppelklick vergrößert wie bei der Zeitung.

### 7.9 Uhr, Zuhause-Karte, Ereigniskarte und Dienstschluss (ab 0.7.0)

- **Wanduhr:** eine runde Amtsuhr (weißes Zifferblatt, schwarze Zeiger, dünner Metallrand) an der Wand über dem Tisch, von Tag 1 an. Vorschlag: oben über der Unterlage, links von der Pinnwand, etwa 80 px Durchmesser. Sie verdeckt keine Ablagefläche und nimmt nichts an. Sie zeigt die Zeit aus `core` mit Stunden- und Minutenzeiger. Zugänglich als Bild mit `aria.clock` (Uhrzeit als `H:MM`), nicht fokussierbar. Rückt sie vor, drehen sich die Zeiger bei „voll“ in etwa 600 ms, bei „reduziert“ springen sie mit kurzer Überblendung, bei „aus“ sofort. Ab `clock.leave` ist der Rand dezent rot (nur Farbe des Rands, kein Blinken). Uhrzeiten werden im Code als `H:MM` formatiert, das ist kein Text.
- **Zuhause-Karte:** Der jüngste Zettel mit `keep: "home"` steckt als kleines, schief eingeklemmtes Blatt am Rand der Unterlage (Vorschlag: linke untere Ecke, etwa 90 × 64 px, ragt nicht über die Unterlage hinaus und überdeckt keine Ablagefläche). Er zeigt den `title` und den Anfang des Textes in Caveat, Kugelschreiberblau (ab 0.8.0). Klick, Enter oder Doppelklick zoomen ihn wie ein Papier, Escape legt ihn zurück. Er lässt sich nicht ziehen und nicht anheften. Zugänglich mit `aria.homeCard`. Nach dem Anzeigen eines neuen Zettels mit `keep: "home"` steht `ui.desk.homeStored` in der Live-Region. Vor dem ersten solchen Zettel hat die Karte keinen Platz und keinen Eintrag im DOM. Bilder (Mias Zeichnungen) kommen später mit Claude Design.
- **Bierdeckel (ab 0.9.0):** Nach einem Abend im Beisl steckt am nächsten Morgen der Bierdeckel an der Stelle der Zuhause-Karte und löst sie ab (`ui.beisl.matStored` in der Live-Region). Ein späterer Zettel mit `keep: "home"` löst wiederum den Bierdeckel ab. Darstellung als kleiner runder Karton mit rotem Rand, schief eingeklemmt, Zoom wie die Zuhause-Karte (Strichliste, Stichworte in Caveat, Notiz). Zugänglich mit `aria.bierdeckel`.
- **Ereigniskarte:** sieht aus wie eine Karteikarte (liniert, oben der `text`), darunter die Optionen als Schaltflächen mit Bleistift-Kringel beim Wählen (wie im Prüfvermerk, Abschnitt 7). Dialog mit `aria.eventCard`, Fokus auf der ersten Option, Escape schließt nicht. Nach der Wahl bleibt die Karte kurz mit Kringel stehen (bei „voll“ etwa 400 ms), dann geht es mit `ui.intro.continue` weiter. Kostet die Option Zeit, rückt danach die Uhr vor.
- **Dienstschluss:** Dialog über dem abgedunkelten Tisch mit `aria.closing`, Überschrift `ui.desk.closingHeading`, darunter `closing.text` (oder `textOne`) mit Uhrzeit und Zahl der Akten, darunter zwei Schaltflächen mit `closing.overtime` und `closing.home`. Fokus auf der ersten, Escape schließt nicht. Der Tisch dahinter ist inert.
- **Keine Bewertung:** Uhr, Zuhause-Karte, Ereigniskarte und Dienstschluss erzeugen keine Fehler und ändern keine Lösung.

### 7.10 Licht und Raum (ab 0.8.0)

- **Lichtstufe:** `core` rechnet aus der Uhrzeit und `metagame.light` eine Zahl von 0 bis 2 (reine Funktion, Abschnitt 3). Die Oberfläche mischt daraus die Raumfarben zwischen den drei Stützpunkten `morgen` (0), `lampe` (1) und `nacht` (2) aus `auftraege/09-wiener-noir-tokens.json`: Stufe 0 bis 1 mischt `morgen` mit `lampe`, 1 bis 2 `lampe` mit `nacht`, linear je Farbkanal und Deckkraft. Gemischt werden nur die Raumfarben (`room`, `wall`, `window`, `wood-1`, `wood-2`, `pad`, `pad-edge`, `paper`, `paper-shade`, `manila`, `ink`, `ink-muted`, `label-wood`, `lamp-glow`, `window-light`, `vignette`). Akzentfarben (Stempel, Bleistift, Kodex, Kugelschreiber, Fokus) bleiben fest. Schatten nehmen die nächstgelegene Stufe.
- **Wann sich das Licht ändert:** nur, wenn die Uhr vorrückt (Ablegen einer Akte, Ereigniskarte). Nachschlagen, Zoom, Rechner, Kalender und Pinnwand ändern es nicht. Beim Laden eines Spielstands steht sofort die richtige Stufe. Der Übergang dauert bei „voll“ etwa 2 s, bei „reduziert“ 0,5 s, bei „aus“ springt er.
- **Ebenen über dem Tisch,** alle mit `pointer-events: none`, `aria-hidden`, unter Overlays, Dialogen und dem Fokusring:
  1. **Fensterlicht** von links: kaltes Licht (`window-light`) als Verlauf, darin der weiche Schatten eines Kastenfenster-Kreuzes, der schräg über den linken Teil des Tisches fällt. Es gibt kein gezeichnetes Fenster und keine neue Fläche am Tisch, das Fenster liegt außerhalb des Bildes.
  2. **Lampenkegel** (`lamp-glow`): eine Bankerlampe mit grünem Glasschirm und Messingfuß, von oben gesehen, steht am Tisch an einem Platz, der keine Ablagefläche überdeckt (seit PR #3 an der hinteren Tischkante oben links über dem Eingang, die linke Leiste beginnt dafür tiefer). Ihr Licht fällt als weicher, ovaler Kegel auf die Unterlage. Bei Stufe 0 ist er kaum zu sehen.
  3. **Vignette** (`vignette`) zu den Bildrändern.
  4. **Körnung:** das vorhandene Papierrauschen als feines Filmkorn über der ganzen Bühne, bei Stufe 2 etwas stärker. Bei „aus“ ohne Bewegung.
  5. **Regen** ab Stufe 1,5 und nur bei „voll“: langsam rinnende Tropfenschatten im Fensterlicht (2D-Canvas oder CSS, kein Three.js).
- **Schatten** fallen immer nach rechts unten, von der Lampe weg. Sie werden mit der Stufe länger und härter (`shadow-paper`, `shadow-lifted`).
- **Lesbarkeit geht vor:** Text steht immer auf `paper` oder `manila`. `ink` und `ink-muted` auf `paper` sowie `label-wood` auf `wood-2` halten in jeder Stufe und jedem Zwischenwert mindestens 4,5:1. Die Lichtebenen dürfen Papier im Lampenkegel nicht dunkler machen als `paper` bei Stufe 2. Der Fokusring ändert sich nie.
- **Dialogkarte:** Ein Satz einer Figur steht als Schreibmaschinentext auf einem Blatt, darüber der Name in Großbuchstaben. Keine Sprechblase, kein Pfeil. Links ist Platz für ein Porträt vorgesehen, es kommt später mit Claude Design. Bis dahin beginnt die Karte direkt mit dem Namen.
- **Stempelabdruck:** Doppelrahmen, Großschrift, leicht gedreht (zufällig zwischen −8° und +5°), ungleichmäßig eingefärbt (Rausch-Maske), ohne Fläche, sodass das Papier durchscheint.
- **Start- und Story-Bildschirme** (Startbildschirm, Vorspann, Tagesbeginn, Auswertung, Schluss) liegen im Lampenlicht auf dunklem Grund (`room`, Lichtstufe 1), nicht auf dem hellen Holz.

### 7.11 Abend im Beisl (ab 0.9.0)

Vorlage für Aufbau, Ablauf und Gefühl ist der freigegebene Prototyp `auftraege/10-prototyp-beisl.html` (Tag 5). Optik nach dem Design System „Wiener Noir“ (`auftraege/09-wiener-noir-tokens.json`), wärmer als das Amt: Holz, Ockerwand, Lampenlicht, Kreide auf Schiefer. Porträts kommen später mit Claude Design.

- **Abendkarte:** eine Karteikarte über dunklem Grund (wie die Ereigniskarte), Überschrift `ui.evening.heading`, `card`, darunter `ui.evening.arrival` mit Uhrzeit (oder `ui.evening.tooLate`), zwei Laschen `ui.evening.toBeisl` und `ui.evening.goHome`. Dialog mit `aria.eveningCard`, Fokus auf der ersten Wahl, Escape schließt nicht. `missWarning` erscheint auf derselben Karte statt der beiden Laschen, mit `ui.evening.homeAnyway` und `ui.evening.back`.
- **Heimabend:** Story-Bildschirm im Lampenlicht (wie der Vorspann) mit `ui.evening.homeHeading` und `home.text`, danach der Zettel unter der Tür wie ein Zettel zum Tagesbeginn.
- **Gaststube:** eigene Bühne 1440 × 810, skaliert wie der Tisch, mit `aria.beisl`.
  - **Leiste oben:** Tag, die Stunden-Plätze als Reihe von Feldern mit Uhrzeit, gruppiert nach `phases` mit deren `label` (`ui.beisl.slotsLabel`, `aria.beislSlots`). Plätze vor der Ankunft zeigen `ui.beisl.slotWork` und sind ausgegraut, freie Plätze werden nur mit der Uhrzeit vorgelesen, verbrauchte Plätze die Initialen der Figur (`ui.beisl.slotTalk`) oder `ui.beisl.slotNewspaper`, der aktuelle Platz ist hervorgehoben. Rechts die Achterl als Gläser: `glasses` volle, getrunkene leer, mit `fifth` ein gestricheltes fünftes Glas als Angebot (`aria.glasses`, `aria.glassOffer`).
  - **Raum:** Garderobe links (Haken mit den Hüten aller Figuren, deren Hut gerade hängt, und Daniels Mantel; `ui.beisl.garderobe`, jeder Hut mit `aria.hat` und Tooltip `hat.label`; Hüte erscheinen und verschwinden mit kurzer Überblendung), Kreidetafel mit `board` in Caveat, Schank, Stammtisch, Ecktisch mit Beschriftung aus `ui.beisl.seat…`, Fenster. Die Figuren sitzen an ihrem `seat` als Platzhalter (Kreis mit `initials` in `color`, Körper, Namensschild mit `short`), als Schaltflächen mit `aria.figure` oder `aria.figureDone` (nur, wenn mit der Figur an diesem Abend kein weiteres Gespräch frei ist). Lage ab 0.9.1 wie in Auftrag 10 umgesetzt, `stammtisch3` bei x 990, y 176. Rechts in der Leiste bleiben 190 Pixel frei. Figuren ohne freies Gespräch sind gedimmt, aber anklickbar (`busy`).
  - **Licht:** Die Lichtstufe kommt aus `metagame.light` zur Uhrzeit des aktuellen Platzes (Abschnitt 7.10). Fenster und Lampen folgen ihr, der Übergang beim Wechsel des Platzes wie im Amt.
  - **Ticker:** `ticker`-Texte erscheinen als schmale Zeile unter der Leiste mit Uhrzeit (Live-Region, höflich), ebenso `busy`, `ui.beisl.noGlass` und `beisl.newspaper`.
  - **Unten:** links der Bierdeckel des Abends, der mitwächst (Strichliste und Stichworte), in der Mitte `ui.beisl.newspaper` und `ui.beisl.goHome` als Laschen, rechts die Hand mit `ui.beisl.hand`, `ui.beisl.handNote` und den Ahnungen des ganzen Spiels (`ui.beisl.handEmpty`, wenn keine). Eine neue Ahnung fliegt sichtbar vom Dialog in die Hand (`ui.beisl.newHunch` in der Live-Region).
- **Dialogfenster:** legt sich unten über die Bühne (ab 0.9.1 bei y 462, 334 hoch; Dialog mit `aria.beislDialog`, die Gaststube dahinter inert). Links der Portrait-Platzhalter (schraffiertes Feld, Kreis mit `initials` in `color`, darunter `ui.beisl.portraitPlaceholder` und die Miene aus `ui.beisl.mood…`, zugänglich mit `aria.portrait`). Rechts Name, `role` und die **Schiefertafel mit Kreidestrichen**: drei Striche für Vertrauen 1 bis 3, ein halber Strich für jede halbe Stufe, daneben die Stufe aus `ui.beisl.trust0` bis `trust3` (`aria.trust`, Wert mit Dezimalkomma, etwa „1,5“). Ändert sich das Vertrauen, wird der Strich sichtbar gezogen oder weggewischt, mit leisem Kreideton. Darunter der Text (Antwort der Figur über dem nächsten Knoten, Regieanweisungen kursiv) und die Antworten als nummerierte Zeilen: Ziffer, Tonwort aus `texts.tones` in Akzentfarbe und kursiv, Daniels Satz (`aria.answer`). Ziffern 1 bis 4 wählen, Escape beendet das Gespräch, Tab läuft durch die Antworten. K öffnet den Kodex im Lesemodus und kostet nichts.
- **Bierdeckel am Ende:** groß in der Mitte über dunklem Grund mit `ui.beisl.matHeading`, `ui.beisl.matTitle` als Aufdruck, Strichliste (fünfter Strich quer, gezählt wie in Abschnitt 3), Stichworte und `mat.note` mit `noteFrom`, dazu `closeText` oder `ui.beisl.leftEarly`. Weiter mit `ui.evening.nextMorning`. Keine Werte von Vertrauen, Mosaik oder Verstoß.
- **Ton:** kurzer Glasklang beim Achterl, Kreideton beim Vertrauen, beides leise und synthetisch über das bestehende Audio-Modul, Lautstärke-Regler gilt. Eine eigene Musik für das Beisl kommt später, bis dahin läuft die Musik des Akts leiser.
- **Bedienung:** Jeder Schritt geht mit Maus, Touch und Tastatur (Tab durch Figuren und Laschen, Enter oder Leertaste). Bei „Effekte aus“ keine Animation (kein Kartenflug, Striche sofort, Hüte ohne Überblendung). Bei 1280 × 720, 1920 × 1080 und 1024 × 768 ist alles sichtbar und nichts überlappt.
- **Grundsatz:** Der Code kennt keine Figur, keinen Platz einer Figur, keine Uhrzeit und keinen Text des Beisl. Feste Größen im Code sind nur die Lage der fünf Sitzplätze, der Garderobe und der Bereiche der Bühne.

## 8. Atmosphäre

`src/ui/atmosphere` exportiert `mount(container)` und `setQuality(level)` und trägt ab 0.8.0 die Lichtebenen aus Abschnitt 7.10, in leichter Form (CSS und 2D-Canvas). Three.js bleibt optional für später. Das Spiel muss ohne diese Ebene vollständig funktionieren: Bei einem Fehler darin fehlen nur Licht und Regen, die Palette der Stufe bleibt.

## 9. Speichern

- Automatisches Speichern nach jeder gestempelten Akte und am Tagesende.
- Gespeichert werden: aktueller Tag, Ergebnisse je Akte (inklusive eingegebener Beträge, Markierungen und gewählter Nachfrage), Fehler je Tag, offene Folgeakten, freigeschaltete Werkzeuge, Einstellungen, Kodex-Lesestand (`codex.lastRuleId`: ID der zuletzt gelesenen Regel oder leer für das Inhaltsverzeichnis, und `codex.seenDay`: höchster Tag, dessen Lieferung der Spieler gesehen hat). Ein älterer Spielstand ohne `codex` bekommt `lastRuleId` leer und `seenDay` 0, der Rest bleibt erhalten.
- Die Einstellungen sind `effects` (aus, reduziert, voll), Lautstärke (0 = aus) und `music` (Musiklautstärke, Standard 0,5, 0 = aus). Ein älterer Spielstand ohne einzelne Felder bekommt für diese die Standardwerte aus `DEFAULT_SETTINGS`, ohne dass der übrige Spielstand verloren geht.
- **Spielstände aus Version 0.2:** Ein Spielstand, der an Tag 4 oder danach steht (Ende des Prototyps), wird so übernommen, dass der Spieler mit Tag 4 weiterspielt. Die Ergebnisse von Tag 1 bis 3 bleiben erhalten. Die Folgeakte von 3-4 kommt an Tag 4, wenn sie damals offen war. Ein Test deckt das ab.
- **Freischaltungen (ab 0.5.3):** Beim Laden bekommt ein Spielstand jede Freischaltung, die der Inhalt bis zum gespeicherten Tag vorsieht und die ihm fehlt. So bekommen Spielstände ab Tag 5 von vor 0.5.3 `marking`.
- **Pinnwand (ab 0.5.0):** `board` mit `placed` (je Frage-ID die Schlüssel der zugeordneten Hinweise), `pinned` (selbst angeheftete Stellen, die noch in der Hand liegen, je `{ case, document, line }` oder `{ case, field }`, bei Folgeakten zusätzlich `followUp: true`), `seenClues` und `seenAnswers` (für die Marke „neu“) und `misses`. Hand, sichtbare und beantwortete Fragen werden aus Inhalt und Spielstand berechnet, nicht gespeichert. Ein Spielstand ohne `board` bekommt eine leere Pinnwand. Einträge, deren Frage oder Fundstelle es im Inhalt nicht mehr gibt, fallen beim Laden still weg.
- Nicht gespeichert werden die Lage von Papieren und Werkzeugen und eine offene, noch nicht gestempelte Akte. Nach dem Neuladen liegt diese Akte wieder zugeklappt oben im Eingang, ihre Entscheidungen sind leer.
- **Vorspann und Ereignisse (ab 0.6.0):** `prologueSeen` (Liste der Akte, deren Vorspann gesehen ist) und `eventsShown` (je Tag die Positionen der schon gezeigten Ereignisse mit `at`). Nach dem Neuladen erscheint kein Ereignis doppelt und keines geht verloren: Ein Ereignis mit `at: { case }`, dessen Akte schon abgelegt war, aber das noch nicht gezeigt wurde, erscheint gleich beim Betreten des Tisches. Ein älterer Spielstand bekommt leere Listen, ein Spielstand nach Tag 1 gilt als „Vorspann von Akt 1 gesehen“.
- **Metagame (ab 0.7.0):** `flags` (Liste gesetzter Merker), `meters` (`rating`, `gerri`, `home`, Summen der Effekte), `eventChoices` (je Ereignis-`id` der Index der gewählten Option), `late` (Liste der Tage, an denen Daniel zu spät war), `backlog` (Akten-IDs im Rückstand, Folgeakten als `<id>/folge`, in Reihenfolge, mit dem Tag, an dem sie ursprünglich kamen) und `closingAsked` (Tag, an dem die Frage zum Dienstschluss schon beantwortet ist, mit der Antwort). Die Uhrzeit wird nicht gespeichert, sondern aus Ergebnissen des Tages und `eventChoices` berechnet. Ereignisse mit nicht erfüllter `condition` zählen in `eventsShown` als erledigt. Neuladen mitten in einer offenen Ereigniskarte oder Frage zum Dienstschluss zeigt sie wieder. Ein älterer Spielstand bekommt leere Listen und `meters` mit 0. Hat er an Tag 9 schon die Tageskarte hinter sich, gilt die Ereigniskarte als übersprungen (keine Wahl, keine Merker), damit niemand mitten im Tag zurückgeworfen wird.
- **Abend (ab 0.9.0):** `evenings` je Tag mit `choice` (`beisl` oder `home`) und bei `beisl` den `steps` des Abends in Reihenfolge: `{ "opening": [<Index>, …] }` (ab 0.9.1: das Gespräch zur Ankunft, immer der erste Schritt), `{ "talk": "<ID>", "answers": [<Index>, …], "escaped"?: true }` (Index der Antwort in der Liste im JSON, nicht in der gefilterten Anzeige), `{ "newspaper": true }`, `{ "fifth": "accept" | "decline" }`, `{ "left": true }`. Vertrauen, Mosaik, Verstöße, Ahnungen, Bierdeckel, Ankunft, ausgeschlafen und Kater werden daraus und aus dem Inhalt berechnet (reine Funktionen in `core`), nicht gespeichert. Neuladen mitten im Abend oder in einem Gespräch führt an dieselbe Stelle zurück. Wer nach der letzten Antwort einer Figur neu lädt, steht im nächsten Platz (ab 0.9.1). Ein Gespräch, dessen Knoten oder Antwort es im Inhalt nicht mehr gibt, gilt beim Laden als beendet. Ein älterer Spielstand bekommt leere `evenings`, Vertrauen aus den Startwerten.
- „Neues Spiel“ fragt vor dem Überschreiben nach.

## 10. Arbeitsweise für Claude Code

1. Zuerst `core`: Schema, Zusammenführen, Querprüfungen, Bewertung, Rechner, Spielstand-Übernahme, inklusive Tests.
2. Dann die Oberfläche für die neuen Teile ohne Animationen, danach Optik nach Abschnitt 7.
3. Nach jedem Oberflächen-Schritt Screenshots mit Playwright erstellen (Startbildschirm, Schreibtisch mit offener Akte vom Typ `entscheidungen` mit Betragsfeld, Gegenüberstellung mit einem Paar, Nachfrage-Auswahl, Morgenzeitung, Rechner, Kodex offen mit Hinweisregel, Tagesauswertung mit Betrag und Widerspruch, dazu für den Arbeitstisch: leerer Tisch an Tag 1, offene Mappe mit Unterlagen in der Tasche, offene Mappe mit drei herausgezogenen Papieren und Kodex am Tisch, aufgenommener Stempel über dem Stempelfeld, zugeklappte gestempelte Akte, Tisch an Tag 8 mit Kalender und Rechner aufgeschlagen, Kalender April 2026 mit Auswahl, Schlussbildschirm Akt I, ab 0.8.0 der Tisch bei Lichtstufe 0, 1 und 2 und dieselbe offene Akte bei Stufe 0 und 2, ab 0.9.0 Abendkarte, Heimabend, Gaststube um 15:00 und 18:00 an Tag 5, Dialog mit Kreidestrichen vor und nach einer Änderung, Bierdeckel am Ende und am nächsten Morgen am Tisch, Hand mit Ahnung, dazu die Kodex-Ansichten aus Abschnitt 6: zugeklappt an Tag 1 und an Tag 10, aufgeschlagen mit Inhaltsverzeichnis, aufgeschlagen mit Hinweisregel, aufgeschlagen mit Suchtreffern und markiertem Wort, gesperrte Seite, schmale Ansicht mit Einzelseite) und selbst prüfen: Ist der Text lesbar, überlappt nichts, sind alle Bedienelemente sichtbar?
4. Inhalte nie im Code ändern. Fällt ein Fehler im JSON auf, im Bericht melden statt stillschweigend anzupassen. Fehlt ein Spieltext im JSON, ebenfalls melden und nicht im Code erfinden. Für fehlende Oberflächentexte gilt die Regel des jeweiligen Auftrags.
5. **Inhaltsbericht:** `npm run content:report` gibt für alle Inhaltsdateien eine Liste aus: Tage mit Akten, Regeln und Fragen, dazu alle Texte mit `provisional: true` mit Tag und Fundort. Er dient dem Chat beim Überarbeiten der Story und läuft ohne Browser. Ab 0.7.0 zeigt er je Tag zusätzlich, wann der Tag bei richtiger Lösung aller Akten endet (Folgeakten nach richtigem Ergänzungsersuchen mitgerechnet, kein Rückstand), bei Ereigniskarten je Option, und markiert Tage, die dabei nach `clock.leave` enden. Ereignisse mit `condition` werden mit ihrer Bedingung aufgelistet. Ab 0.9.0 je Tag mit `evening`: Art, Ankunft bei richtiger Lösung (normal und ausgeschlafen), Anwesenheit je Platz, Gespräche mit Plätzen, vergebene Ahnungen und Mosaik-IDs, vorläufige Texte der Abende mit Gespräch und Knoten.
6. Änderungen an `src/core`, die ein Auftrag nicht vorsieht, nur machen, wenn sie zwingend sind, und im Bericht begründen.

## 11. Abnahmekriterien

- [ ] Die Tage 1 bis 10 sind von Anfang bis Ende spielbar, auch mit Neuladen zwischendurch.
- [ ] Wer alle Akten laut JSON richtig entscheidet (inklusive richtiger Beträge, Markierungen und Nachfragen), hat an allen Tagen null Fehler. Ein e2e-Test spielt Akt I so durch.
- [ ] Ein Test prüft für jede Akte, dass alle referenzierten Regeln spätestens am Tag der Akte freigeschaltet sind, bei Folgeakten am Tag des Eintreffens.
- [ ] Ein Test prüft, dass jede Position und jede Entscheidung eine `explanation` und mindestens eine Regel hat.
- [ ] Alle Querprüfungen aus Abschnitt 3 sind als Loader-Tests mit je einem kaputten Beispiel abgedeckt (doppelte Texte mit verschiedenem Wert, unbekannte Zeile in `discrepancies`, unbekannter Story-Typ, `inquiry` ohne `followUp`, Regel zu früh referenziert).
- [ ] Die Folgeakten erscheinen nur nach einem Ergänzungsersuchen, auch nach falscher Nachfrage.
- [ ] Betragseingaben `4236,7`, `4.236,70`, `4236.70` und `4 236,70` werden als derselbe Betrag erkannt. Ein Unit-Test deckt Grenzfälle ab (leer, Buchstaben, negativ, mehr als zwei Nachkommastellen).
- [ ] Der Rechner liefert für eine Testliste von Rechnungen die richtigen Ergebnisse (Unit-Test), auch mit Komma.
- [ ] Gegenüberstellung (Widerspruch markieren) und Nachfrage funktionieren mit Maus und Tastatur.
- [ ] Morgenzeitung, Anruf und Freischaltung des Rechners erscheinen an den Tagen laut JSON.
- [ ] Nach Tag 10 erscheint „Ende von Akt I“ mit der Übersicht aller zehn Tage.
- [ ] Ein Spielstand vom Ende des Prototyps (0.2) lädt und geht mit Tag 4 weiter.
- [ ] Im Code steht kein Text, den ein Spieler liest oder ein Screenreader vorliest. Der Textliteral-Test und der e2e-Test zur JSON-Herkunft decken auch Zeitung, Rechner, Gegenüberstellung und Nachfrage ab.
- [ ] Jeder Schlüssel in `ui.json` wird im Code verwendet, jeder im Code verwendete Schlüssel steht in `ui.json`, und die Platzhalter passen.
- [ ] Der Startbildschirm zeigt den Hinweis auf Fiktion, Vereinfachung und fehlende Rechtsauskunft.
- [ ] Jedes Bedienelement hat eine zugängliche Beschriftung.
- [ ] Gesperrte Kodexseiten zeigen keinen Inhalt. Ein Test prüft an Tag 1, dass Titel, Text und Fundstelle einer Regel von Tag 10 nirgends im DOM stehen.
- [ ] Der Kodex ist zugeklappt ein Buch auf dem Tisch und lässt sich mit Klick, Enter, Leertaste und K öffnen und mit Escape, K und der Schaltfläche schließen. Der Fokus kehrt zurück.
- [ ] Aufgeschlagen zeigt er Inhaltsverzeichnis, Lieferungen je Tag, Griffregister mit gesperrten Reitern und Lesezeichenband. Jede freigeschaltete Regel ist in der Doppelseite vollständig lesbar und wird an keinem Rand abgeschnitten, bei 1280 × 720, 1920 × 1080 und in der schmalen Einzelseiten-Ansicht.
- [ ] Blättern geht mit Schaltflächen, Pfeiltasten, Bild auf und ab, Pos1, Ende und Wischen. Bei „Effekte aus“ gibt es keine Animation. Der Fokus fällt nie auf eine nicht sichtbare Seite.
- [ ] Die Suche findet Teilwörter, ignoriert Groß- und Kleinschreibung, Umlaute und ß, findet eine Regel-ID, zeigt die Trefferzahl, springt zur Regel und markiert dort die Fundstelle. Ein Unit-Test deckt die Suche in `core` ab.
- [ ] Der Kodex merkt sich die Leseposition über Neuladen. Ein Spielstand ohne `codex` lädt weiterhin. An einem neuen Tag öffnet das Buch auf der ersten Seite der neuen Lieferung.
- [ ] Der Kodex bleibt mit allen 54 Regeln bedienbar, auch mit Tastatur und Screenreader-Struktur (Dialog, Seiten, Griffregister).
- [ ] Papiere lassen sich mit Maus und Touch ziehen, bei „Effekte aus“ ohne Animation, und werden an keinem Rand abgeschnitten.
- [ ] Der Build läuft auf GitHub Pages (Unterpfad, Neuladen und alle Assets werden gefunden).
- [ ] Arbeitstisch: Der e2e-Durchspieltest von Akt I läuft über den neuen Ablauf (Akte aus dem Eingang ziehen, Unterlagen herausziehen, entscheiden, Stempel aufnehmen und aufdrücken, schließen, in den Ausgangskorb ziehen), einmal mit Maus-Ziehen und einmal nur mit Tastatur. Beide enden mit null Fehlern an allen Tagen.
- [ ] Es liegt nie mehr als eine Akte am Tisch. Eine zweite wird mit `ui.desk.oneAkteOnly` abgewiesen und gleitet in den Eingang zurück.
- [ ] Nach `ui.desk.closeAkte` liegen alle Papiere der Akte wieder in der Tasche, keines bleibt auf der Unterlage. Eine offene oder ungestempelte Akte nimmt der Ausgangskorb nicht an.
- [ ] Der Kodex lässt sich auf die Unterlage ziehen, schlägt dort auf, lässt sich verschieben, blättern und zurücklegen. `ui.codex.readMode` und K öffnen den Lesemodus an derselben Regel. An Tag 1 stehen auch am Tisch keine Inhalte gesperrter Regeln im DOM.
- [ ] Der Kalender erscheint ab Tag 4 und nicht vorher. Er schlägt im April 2026 auf. Unit-Test: Ostersonntag 2024 bis 2030 richtig, Feiertage 2026 laut `kalender.json` (unter anderem 6. April Ostermontag), Karfreitag 3. April 2026 und 24. Dezember sind keine Feiertage. e2e: Auswahl 21. März bis 3. April 2026 zeigt 13 Tage Abstand.
- [ ] Bei 1280 × 720, 1920 × 1080 und 1024 × 768 passt der ganze Tisch ins Fenster, nichts ist abgeschnitten, Akte, Kodex und Kalender lassen sich nebeneinander auf die Unterlage legen.
- [ ] Bei „Effekte aus“ gibt es beim Aufschlagen, Zurückfliegen, Stempeln und Ablegen keine Animation.

### Pinnwand mit Fragen und Lade (ab 0.5.0)

- [ ] Die Pinnwand erscheint an Tag 7 und nicht vorher, die Lade klemmt bis Tag 10 (`ui.drawer.stuck`) und geht dann auf.
- [ ] Frage q1 an Tag 7: Nach dem Ablegen von 7-3 liegt ES-2025-118 in der Hand. Auf q1 gelegt ist q1 beantwortet, die Antwort erscheint, q2 taucht auf. Der Hinweis zu q2 (Arbeitgeber aus 2-4) liegt sofort in der Hand, weil 2-4 schon abgelegt ist. Frage q3 an Tag 10 mit dem Kanzleistempel aus 10-4. Je ein kurzer e2e-Test, der mit einem Spielstand am jeweiligen Tag beginnt.
- [ ] Ein Hinweis auf der falschen Frage bleibt in der Hand, erhöht `board.misses` und ändert die Fehlerzahl nicht.
- [ ] Unit-Tests in `core`: sichtbare Fragen (Tag, `after`, Kette), Inhalt der Hand (`auto` vor und nach dem Ablegen, Akte vor der Frage abgelegt, `pin`, Hinweis zu zwei Fragen nur einmal), Zuordnen, beantwortet, Durchschläge inklusive Folgeakten.
- [ ] Ein Unit-Test zeigt, dass der Code keine Figur kennt: Eine Test-Inhaltsdatei mit anderer Figur, anderer Gruppe und einer Frage mit `source: "pin"` wird ohne Codeänderung dargestellt und lässt sich lösen.
- [ ] Loader-Tests mit je einem kaputten Beispiel: Hinweis auf eine Akte nach dem Tag der Frage; `given` mit einer Akte vom selben Tag; alle Hinweise `given`; `field` ungleich `representative`; Vertreter ohne sichtbaren Stempel; doppelte Frage-ID; `after` auf unbekannte oder spätere Frage; Kreis über `after`; `given` an einer Frage ohne `from`; Frage vor `unlock: pinboard`; `keep: "drawer"` vor `unlock: drawer`; `keep` an einem anderen Typ als `note`.
- [ ] Zuordnen, Anheften, Weglegen, Durchschlag öffnen und die Lade gehen auch nur mit der Tastatur. Mit aufgenommenem Stempel gibt es keine Nadeln.
- [ ] Die Pinnwand übersteht Neuladen (zugeordnete und angeheftete Hinweise, beantwortete Fragen). Ein Spielstand ohne `board` lädt weiterhin.
- [ ] Die Zettel von Tag 10 mit `keep: "drawer"` liegen nach dem Anzeigen in der Lade und sind nach Neuladen noch dort (ab 0.6.0 am Tagesende).
- [ ] In der Tagesauswertung öffnet jede Regel-ID den Lesemodus an dieser Regel, Escape führt zurück, der Fokus liegt wieder auf der Regel.
- [ ] An Tag 7 stehen keine Inhalte von Akten oder Fragen im DOM, die erst später kommen.
- [ ] Bei 1280 × 720, 1920 × 1080 und 1024 × 768 passen Pinnwand-Platz und Lade-Griff auf den Tisch, und Pinnwand-Ansicht (Wand und Hand) und Lade-Ansicht sind vollständig sichtbar.
- [ ] Bei „Effekte aus“ gibt es beim Zuordnen, beim Wackeln, beim Erscheinen der Antwort und beim Öffnen der Lade keine Animation.
- [ ] `npm run content:report` listet alle vorläufigen Texte, auch Vorspann-Bildschirme und Ereignisse mit `at` (mit Zeitpunkt).

### Feinschliff (ab 0.5.3, Auftrag 06b)

- [ ] Akt I ist mit Maus und mit Tastatur von Tag 1 bis 10 durchspielbar, mit der Gegenüberstellung beim Ergänzungsersuchen.
- [ ] Ein e2e-Test prüft je Tag 1 bis 10, welche Werkzeuge am Tisch sichtbar sind, gegen die Tabelle in „Freischaltung der Werkzeuge“.
- [ ] Vor Tag 5 gibt es keinen Markier-Schalter und keine Gegenüberstellung. Ab Tag 5 erscheint sie bei jedem Ergänzungsersuchen, auch bei Akten ohne `discrepancies`.
- [ ] 5-3 mit umgekehrter Klickreihenfolge markiert und mit Ergänzungsersuchen gestempelt ergibt keinen Widerspruchsfehler. Die erste Wahl lässt sich im selben Papier verschieben.
- [ ] Auf keinem Papier ist `hyphens: auto` wirksam, Beträge brechen nie um.
- [ ] Rechner: Backspace und alle Tasten aus Abschnitt 7 per Unit- und e2e-Test, kein Auslösen bei Fokus im Betragsfeld.
- [ ] In Akt I gibt es an keiner Zeile eine Nadel und keine Durchschläge (Tag 7 und 10). Ein Unit-Test mit einer Frage mit `source: "pin"` zeigt beides.
- [ ] Kringel bei „voll“, „reduziert“ und „aus“ wie beschrieben, `aria-pressed` korrekt.
- [ ] Spielstände von vor 0.5.3 laden ohne Fehler (Tag 3, 6 und 9).

### Vorspann und Tagesablauf (ab 0.6.0)

- [ ] Nach „Neues Spiel“ erscheinen die drei Vorspann-Bildschirme von Akt I, danach Tag 1. Überspringen geht jederzeit. „Fortsetzen“ zeigt den Vorspann nicht noch einmal.
- [ ] Tag 10 (Inhalt ab 0.9.2): Gleich nach dem Ablegen von 10-5 erscheint Pernolds Anruf am Tisch, in der Fassung mit oder ohne M4. Am Tagesende erscheinen Wallners Urteil (eine von drei Fassungen) und das Plakat zum Grätzlfest. Danach die Auswertung, die Abendkarte, der Abend und „Ende von Akt I“.
- [ ] Die Lade klemmt bis Tag 8 und geht an Tag 9 nach Wallners Zwischengespräch auf (Inhalt ab 0.9.2, vorher Tag 10).
- [ ] Zeitungsausschnitte an Tag 4, 5 und 7 zeigen Datum und Randnotiz, die Morgenzeitung an Tag 6, 8, 9 und 10 nicht.
- [ ] Neuladen mitten an Tag 10 (nach 10-5, vor dem Tagesende) zeigt Pernolds Anruf nicht noch einmal und verliert kein Ereignis am Tagesende.
- [ ] Loader-Tests mit je einem kaputten Beispiel für jede neue Prüfung aus Abschnitt 3 (`at`-Werte, `at.case` ohne Akte, `at` an `actSummary`, `clipping` ohne `date`, `note` ohne `noteFrom`, `keep` vor `unlock: drawer` über `at`).
- [ ] Ein Unit-Test zeigt, dass der Code keine Figur kennt: Eine Test-Inhaltsdatei mit anderem Vorspann und anderen Ereignissen mit `at` läuft ohne Codeänderung.
- [ ] Vorspann und Ereignisse am Tisch gehen nur mit der Tastatur, bei „Effekte aus“ ohne Animation, und sind bei 1280 × 720, 1920 × 1080 und 1024 × 768 vollständig sichtbar.

### Uhr, Zuhause und Dienstschluss (ab 0.7.0)

- [ ] Wer Akt I richtig spielt, ist an keinem Tag zu spät, auch mit Wallners Zusatzakte an Tag 9 (Inhalt ab 0.9.2) und bekommt nie die Frage zum Dienstschluss. Die Tagesenden stimmen mit dem Inhaltsbericht überein (Unit-Test über alle zehn Tage).
- [ ] Dienstschluss mit vorbereitetem Spielstand (Inhalt ab 0.9.2: ein Tag mit so vielen unnötigen Ergänzungsersuchen, dass nach 16:00 noch eine Akte im Eingang liegt): „Bleiben“ macht den Tag zu spät, „Gehen“ legt die Akte für morgen ganz oben hin, mit `ui.intro.backlogOne`. Akt I hat ab 0.8.0 keine `lateNote` mehr, also kommt am nächsten Morgen kein Zettel. Je ein kurzer e2e-Test.
- [ ] Pernolds Anruf mit `condition: { leak: "M4" }` erscheint an Tag 10 nur, wenn Daniel an Tag 9 Schweiger bei hängendem Hut die Lade bestätigt hat, sonst die Fassung ohne M4 (Inhalt ab 0.9.2).
- [ ] Ein Ergänzungsersuchen kostet `ergaenzungTime` zusätzlich, auch ein unnötiges. Kodex, Zoom, Rechner, Kalender und Pinnwand bewegen die Uhr nicht (Unit-Test über die reine Funktion).
- [ ] Unit-Tests für jede Form von `condition`, für `late` und Rückstand über zwei Tage (Rückstand vor Folgeakten, Folgeakte einer Rückstand-Akte frühestens am Tag nach dem Ablegen, `at: { case }` einer Rückstand-Akte am Tagesende).
- [ ] Rückstand am letzten Tag eines Akts: „Gehen“ an Tag 10 zeigt danach Abend-Ereignisse, Auswertung und „Ende von Akt I“ mit `ui.end.backlog`.
- [ ] Loader-Tests mit je einem kaputten Beispiel: `leave` vor `start`; Uhrzeit nicht auf einer Viertelstunde; `caseTime` 0; `effects.time` über 0; Ereigniskarte mit einer Option; doppelte Ereignis-`id`; unbekannter Platzhalter in `closing.text`; `lateNote` ohne `keep: "home"`; `keep: "home"` an einem `dialog`; `flag` ohne setzende Karte davor; `case` in `condition` an einem späteren Tag; `late` mit demselben oder späteren Tag; leeres `all`; unbekannte Form; `condition` an `unlock`.
- [ ] Ein Unit-Test zeigt, dass der Code keine Figur und keine Uhrzeit kennt: Eine Test-Inhaltsdatei mit anderem Dienstbeginn, anderer Zeit zum Gehen, anderen Texten und einer anderen `lateNote` läuft ohne Codeänderung.
- [ ] Spielstände von vor 0.7.0 laden (Tag 3, Tag 9 vor und nach der Tageskarte, Tag 10). Neuladen bei offener Ereigniskarte und bei offener Frage zum Dienstschluss zeigt sie wieder, nach der Wahl nicht mehr.
- [ ] Uhr, Zuhause-Karte, Ereigniskarte und Dienstschluss gehen mit Tastatur, haben zugängliche Beschriftungen, sind bei „Effekte aus“ ohne Animation und bei 1280 × 720, 1920 × 1080 und 1024 × 768 vollständig sichtbar, ohne eine Ablagefläche zu überdecken.
- [ ] Der e2e-Test zu den sichtbaren Werkzeugen je Tag (Feinschliff) bleibt grün, die Uhr ist an allen Tagen da.

### Wiener Noir (ab 0.8.0)

- [ ] Unit-Tests für die Lichtstufe: vor dem ersten Stützpunkt, genau auf einem, zwischen zweien, nach dem letzten, ohne `light` (immer 0). Die Stufe hängt nur von Uhrzeit und Inhalt ab: Kodex, Zoom, Rechner, Kalender und Pinnwand ändern sie nicht.
- [ ] Loader-Tests mit je einem kaputten Beispiel: ein Stützpunkt; Uhrzeit nicht auf einer Viertelstunde; Uhrzeiten nicht aufsteigend; Stufe unter 0 oder über 2.
- [ ] Ein Unit-Test zeigt, dass der Code keine Lichtzeiten kennt: Eine Test-Inhaltsdatei mit anderer Kurve ändert die Stufe ohne Codeänderung.
- [ ] Unit-Test für das Mischen: Stufe 0, 1 und 2 ergeben genau die Werte der Stützpunkte, 0,5 und 1,5 den Mittelwert. Akzentfarben ändern sich nie.
- [ ] Kontrast-Test (Unit, ohne Browser): `ink` und `ink-muted` auf `paper`, `label-wood` auf `wood-2` bei den Stufen 0 bis 2 in Schritten von 0,1 mindestens 4,5:1.
- [ ] Der Inhaltsbericht zeigt je Tag die Lichtstufe am Tagesende bei richtiger Lösung.
- [ ] Am Tisch rückt das Licht beim Ablegen sichtbar weiter (Screenshots Tag 1 um 7:30, Tag 7 gegen 14:30, Tag 9 nach „Bleiben“ um 17:00). Bei „aus“ ohne Übergang, Regen nur bei „voll“.
- [ ] Keine weiße Button-Fläche mehr am Tisch und auf Start-, Vorspann-, Tages- und Auswertungsbildschirm. Alle Optionen, Reiter und Laschen gehen weiter per Tastatur, mit sichtbarem Fokus und unveränderten zugänglichen Namen. Bestehende e2e-Tests, die Schaltflächen über Rolle und Namen finden, bleiben grün.
- [ ] Caveat ist lokal eingebunden und in `QUELLEN.md` eingetragen. Am Tisch kommt außerhalb des Einstellungsmenüs keine Systemschrift vor.
- [ ] Die Lampe und alle Lichtebenen überdecken keine Ablagefläche und nehmen keine Klicks an (Test bei 1280 × 720, 1920 × 1080 und 1024 × 768).
- [ ] Ein Spielstand von 0.7.0 lädt und zeigt die Stufe passend zur gespeicherten Uhrzeit.

### Abend im Beisl (ab 0.9.0)

- [ ] Uhr: Ein nötiges Ergänzungsersuchen kostet in Akt I keine Zeit, ein unnötiges eine Viertelstunde. Die Tagesenden bei richtiger Lösung stimmen mit dem Inhaltsbericht überein (Unit-Test über alle zehn Tage, erwartete Werte in Auftrag 10). Die Tests aus 0.7.0 mit festen Uhrzeiten sind auf die neuen Werte angepasst.
- [ ] Tag 4 → Abendkarte → „heim“: Tag 5 beginnt um 7:00, endet bei richtiger Lösung um 14:30, Ankunft im Beisl 15:00. Tag 4 → Beisl: Tag 5 beginnt um 7:30, Ankunft 16:00. Mit einem Fehler mehr an Tag 5 (unnötiges Ergänzungsersuchen) und ausgeschlafen: Ankunft 16:00. Tag ohne `evening` davor: kein „ausgeschlafen“.
- [ ] Tag 5 im Beisl, Ankunft 15:00: Schweiger und Pepi sitzen da, kein Hut einer Figur mit `listens`. Um 17:00 hängt Schmähtandlers Hut, er selbst sitzt nicht, Schweigers Gespräch überspringt die Frage nach der Lade. Ab 18:00 ist Schweiger weg, Schmähtandler sitzt am Stammtisch, ab 19:00 Kehrwisch. Die Ticker-Zeilen erscheinen.
- [ ] Mosaik: Pepis offene Antwort um 15:00 zählt nicht, um 17:00 zählt sie als M1 (Tag 5, 17:00). M1 zählt nur einmal. Nach dem fünften Achterl zeigt die witzige Antwort an Schmähtandler die lockere Fassung mit „Wirte“ und zählt als M1. Der Verstoß bei Pepi erhöht die Verstöße, sonst sichtbar nur durch Pepis Antwort.
- [ ] Achterl: vier Gespräche kosten vier Achterl. Schmähtandlers Runde gibt das fünfte. Sind die Achterl leer, bietet Pepi das fünfte an (einmal). Nach dem fünften Achterl beginnt Tag 6 mit Kater (erste Akte eine Viertelstunde länger).
- [ ] Pepis Ahnung A2 kommt am Stammtisch nur bei Vertrauen 2 und fliegt in die Hand. Sie liegt an Tag 7 in der Hand der Pinnwand und lässt sich nicht weglegen.
- [ ] Bierdeckel: Strichliste und höchstens vier Stichworte nach der Regel aus Abschnitt 3 (mit M1 steht „Wirte“ immer drauf), Notiz von Pepi. Am Morgen von Tag 6 steckt er an der Stelle der Zuhause-Karte.
- [ ] „Zeitung“ füllt einen Platz ohne Achterl, „Heimgehen“ fragt einmal nach, Escape beendet ein Gespräch und verbraucht den Platz. Um 21:00 erscheint `closeText`.
- [ ] Unit-Tests in `core`: Ankunft, ausgeschlafen, Kater, Anwesenheit und Hüte je Platz, freie Gespräche, Achterl und fünftes, Knoten mit `skip`, Fassungen mit `if`, `loose`, Vertrauen mit Grenzen 0 und 3, Mosaik nur bei `listening`, Bierdeckel mit Vorrang, alle neuen Bedingungsformen, Wiederherstellen aus `steps`.
- [ ] Ein Unit-Test zeigt, dass der Code keine Figur, keinen Platz und keine Uhrzeit des Beisl kennt: Eine Test-Inhaltsdatei mit anderen Figuren, anderen Plätzen (zum Beispiel 17:00 bis 22:00), anderem `listens` und anderen Texten läuft ohne Codeänderung.
- [ ] Loader-Tests mit je einem kaputten Beispiel für jede neue Prüfung aus Abschnitt 3 (unter anderem: unbekannte Figur, Platz doppelt besetzt, `hatFrom` nach `from`, Gespräch außerhalb der Sitzzeit, `next` ins Leere, unerreichbarer Knoten, Fassung mit `if` am Ende, fünf Antworten, unbekanntes Tonwort, `trust` 0,3, `fifth: true` ohne `beisl.fifth`, `listens` ohne `hat`, ungerade Sternchen, Frage nur mit Ahnungen, `leak` in einer Bedingung vor dem Abend, der es vergibt).
- [ ] Neuladen mitten im Abend, mitten in einem Gespräch und auf dem Bierdeckel führt an dieselbe Stelle, ohne Achterl oder Vertrauen doppelt zu zählen. Spielstände von 0.8.0 laden (Tag 4, 5, 6).
- [ ] Abendkarte, Heimabend, Gaststube, Dialog und Bierdeckel gehen nur mit Tastatur, haben zugängliche Beschriftungen, sind bei „Effekte aus“ ohne Animation und bei 1280 × 720, 1920 × 1080 und 1024 × 768 vollständig sichtbar.
- [ ] Kein Text des Abends steht im Code (Textliteral-Test und e2e-Test zur JSON-Herkunft decken Gaststube, Dialog und Bierdeckel ab). Jeder neue Schlüssel aus `ui.json` 0.8.0 wird verwendet.
- [ ] Ein e2e-Test spielt Tag 5 mit Ankunft 15:00 bis zum Bierdeckel (vorbereiteter Spielstand), einer mit Ankunft 16:00 nur mit Tastatur.

### Neubau Akt I (ab 0.9.1 und 0.9.2, Auftrag 11)

- [ ] Bedingung `errors` in `core` mit Loader-Prüfungen aus Abschnitt 3 und Unit-Tests (Grenze `max` genau, Rückstand, laufender Tag am Tagesende, im Abend).
- [ ] Striche am Bierdeckel zählen ein angenommenes fünftes Achterl auch ohne weiteres Gespräch (Unit-Test, höchstens `glasses` plus eins).
- [ ] Alle zehn Tage von Akt I enden mit Abendkarte, Heimabend oder Abend im Beisl. Ein Durchspieltest geht jeden Abend heim, einer geht an Tag 5 und 9 ins Beisl.
- [ ] Der Inhaltsbericht zeigt für Tag 9 mit Zusatzakte das Tagesende 16:30 (ausgeschlafen 16:00) und die Ankunft 17:00.
- [ ] Kein Spieltext nennt Sedlak, Gerri, Johanna, Mia oder den Kindergarten (Test über alle Inhaltsdateien).

## 12. Nicht Teil dieser Version

Porträts (kommen mit Claude Design), ein gezeichnetes Fenster oder eine Wand über dem Tisch (die Bühne bleibt, wie sie ist), eine Verschiebung der Lichtkurve je Tag, Weiterspielen am Schlussbildschirm (kommt mit Akt II), Schweigers Karteikasten mit Personenkarten und Suche (kommt mit Akt II, zusammen mit der ersten Frage mit `source: "pin"`), Anzeigen für Beurteilung (Wallner) und `meters.gerri` (Vertrauen gibt es ab 0.9.0 je Figur im Beisl), ab 0.9.0 außerdem: Heimabend mit Wahl (Lernen, Nachdenken, Notizbuch), Rat geben mit Bewertung (die Stammtischfrage an Tag 6 bringt nur Vertrauen), ab 0.9.2 außerdem: Akten, die nur über eine Wahl in den Stapel kommen (echte Zusatzakte), Wallners Urteil als eigenes Feld am Schlussbildschirm, Verwarnung und Suspendierung nach einem Verstoß, Game Over, Neustart und Übungsmodus, Beweiskarten nur aus richtiger Arbeit, Kater nach zwei Abenden hintereinander, Rückläufer bei falschem Bescheid, Schrammelmusik, Porträts der Stammgäste, Folgen von Rückstand und Verspätung über `lateNote` und Bedingungen hinaus, Schwierigkeitsgrade (locker, normal, streng), Zeitkosten für Pinnwand oder Kodex, freie Fäden zwischen Karten, Personenkarten nach dem Profiling in Alan Wake 2, eigener Aktenvermerk des Spielers an der Pinnwand, Wirkung von `board.misses` (kommt mit dem Metagame), Begründung beim Stempel (Auswahl der Regel-ID), Fristen im Spielablauf (der Tischkalender ist nur ein Werkzeug), Three.js-Atmosphäre (die leichte Atmosphäre aus 7.10 ist drin), Akte ab Akt II, weitere Musikstücke.
