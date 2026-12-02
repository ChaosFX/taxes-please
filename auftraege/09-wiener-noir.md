# Auftrag 09: Wiener Noir – Licht nach der Uhr, Palette, Bedienung als Gegenstand

Stand: 02.12.2026 · gehört zu SPEC 0.8.0, Abschnitte 2, 3 („Metagame“, `light`), 7, 7.8, 7.9, 7.10, 8, 10, 11 und 12 · baut auf Auftrag 08 auf · Inhalte: `akt1.json` 0.6.0, `ui.json` 0.7.0 und `kalender.json` 0.1.0 unverändert

Die Inhalte liegen auf dem Branch `auftrag-09-wiener-noir`, weil der heutige Code `metagame.light` nicht kennt (strikte Schemas). Arbeite auf diesem Branch und merge erst, wenn alles grün ist.

## Ziel

Der Tisch sieht heute aus wie eine freundliche Holz-App: Alles ist gleich hell, die Farben sind satt, die Bedienung besteht aus weißen Web-Buttons. Gewünscht ist ein altes Wiener Amtszimmer, in dem langsam das Licht ausgeht („Wiener Noir“): am Anfang trockener Amtshumor, am Ende Thriller.

1. **Das Licht folgt der Wanduhr.** Aus der Uhrzeit wird eine Lichtstufe zwischen 0 (Morgen) und 2 (Nacht), die Raumfarben liegen stufenlos dazwischen. Mit jeder abgelegten Akte wird es sichtbar später. Wer nach Dienstschluss bleibt, sitzt im Dunkeln.
2. **Neue Palette und Lichtebenen:** dunkles Holz, flaschengrüne Unterlage, vergilbtes Papier, Lampenkegel, kaltes Fensterlicht mit dem Schatten eines Fensterkreuzes, Vignette, Körnung, Regen.
3. **Bedienung als Gegenstand:** Optionen mit Kästchen und Bleistift statt Button-Flächen, Reiter und Papierlaschen statt Buttons, Dialogkarte statt Sprechblase, Handschrift Caveat.

Bewertung, Lösungen, Uhr, Pinnwand und Spielablauf ändern sich nicht. Die Bühne (1440 × 810) und die Lage aller Ablageflächen bleiben, wie sie sind.

**Grundgerüst vor Story:** Der Code kennt keine Lichtzeiten. Die Kurve steht in `metagame.light`, jeder Akt hat seine eigene (Akt I: April).

## Vorab lesen

- `SPEC.md` 0.8.0: Änderungen am Anfang, Abschnitt 3 („Metagame“, `light`), 7 (Einleitung, Schriften, Reiter, Feedback im Prüfvermerk, Anruf), 7.8, 7.9 (Zuhause-Karte), 7.10 (neu), 8, 10 (Punkt 3), 11 (Block „Wiener Noir“), 12.
- `auftraege/09-wiener-noir-tokens.json`: alle Farben (je Lichtstufe `morgen`, `lampe`, `nacht`), Schriften, Abstände, Radien und Schatten. Das ist die Quelle für die Werte. Nicht nachmischen, nicht schätzen.
- `auftraege/09-wiener-noir-vorschau.html` lokal im Browser öffnen: Licht mit Schieberegler, die drei Stützpunkte, Optionen, Reiter, Stempelabdruck, Dialogkarte, Handschrift, jeweils mit den Regeln darunter. Das ist Referenz zum Ansehen, kein Code zum Übernehmen.
- `content/akt1.json` 0.6.0: neu ist nur `metagame.light`.

## Aufgaben in dieser Reihenfolge

### 1. core

- Schema und Loader für `metagame.light` mit allen Prüfungen aus SPEC 3.
- Reine Funktion `lightLevel(content, quarters)`: Stufe aus Uhrzeit und Kurve, linear zwischen zwei Stützpunkten, Randwerte davor und danach, ohne `light` immer 0.
- Inhaltsbericht: je Tag die Lichtstufe am Tagesende bei richtiger Lösung.
- Tests aus SPEC 11, Block „Wiener Noir“ (Lichtstufe, Loader, anderer Inhalt, Spielstand 0.7.0).

### 2. Palette und Licht (`src/ui`, `src/ui/atmosphere`)

- Die Werte aus `09-wiener-noir-tokens.json` als Daten in `src/ui` übernehmen (zum Beispiel als TypeScript-Konstante, die ein Test mit der JSON-Datei abgleicht). Die alten Variablen am Anfang von `style.css` laufen auf die neuen Namen um. Zuordnung:

  | alt | neu |
  | --- | --- |
  | `--wood-1`, `--wood-2`, `--wood-3` | `wood-1`, `wood-2` |
  | `--pad`, `--pad-edge` | `pad`, `pad-edge` |
  | `--paper`, `--paper-beleg` | `paper` |
  | `--ink`, `--ink-muted` | `ink`, `ink-muted` |
  | `--red-ink` | `stamp-red` (Stempel), `pencil-red` (Bleistift) |
  | `--blue-ink` | `stamp-blue` (Stempel), `ink-blue` (Zuhause) |
  | `--linen`, `--gilt` | `linen`, `gilt` |
  | `--manila` | `manila` |
  | `--q-note` | `note-yellow` |
  | `--ui` am Tisch | `type` |

- Mischfunktion für die Raumfarben nach SPEC 7.10 (reine Funktion mit Unit-Tests, auch für den Kontrast über alle Zwischenstufen). Sie setzt die gemischten Werte als CSS-Variablen auf die Bühne, wenn die Uhr vorrückt und beim Laden.
- Lichtebenen in `src/ui/atmosphere` nach SPEC 7.10: Fensterlicht mit Fensterkreuz-Schatten, Bankerlampe mit Lampenkegel, Vignette, Körnung, Regen ab Stufe 1,5 nur bei „voll“. Alle `pointer-events: none` und `aria-hidden`.
- Platz für die Lampe so wählen, dass sie keine Ablagefläche überdeckt. Weicht er vom Vorschlag (linke Leiste unten) ab, im Bericht begründen.
- Start- und Story-Bildschirme auf dunklen Grund im Lampenlicht stellen (SPEC 7.10).

### 3. Bedienung als Gegenstand

- Caveat lokal über `@fontsource/caveat` einbinden, Lizenz in `QUELLEN.md`. Alle Stellen mit der alten Handschrift-Schriftfolge umstellen.
- Optionen im Prüfvermerk, auf der Ereigniskarte und im Dienstschluss: Schreibmaschinenzeile mit Kästchen, gewählt mit Bleistiftkreuz und dem vorhandenen Kringel (`pencil.ts`), ohne Fläche und Rahmen (SPEC 7, „Feedback im Prüfvermerk“).
- Reiter und Papierlaschen statt Buttons (SPEC 7, „Reiter statt Buttons“). Rolle, Name und Tastaturbedienung bleiben gleich, damit die e2e-Tests ihre Schaltflächen weiter finden.
- Dialogkarte statt Sprechblase, auch beim Anruf (SPEC 7.10). Noch ohne Porträt.
- Stempelabdruck nach SPEC 7.10.
- Das Einstellungsmenü bleibt in der Systemschrift mit normalen Bedienelementen.

Nach jedem Schritt Screenshots nach SPEC 10 Punkt 3, dazu die neuen aus SPEC 11 (Tag 1 um 7:30, Tag 7 gegen 14:30, Tag 9 nach „Bleiben“ um 17:00), und selbst prüfen: Text lesbar, nichts überlappt, alles bedienbar, das Licht ändert sich beim Ablegen.

## Abnahmekriterien

- [ ] Alle Punkte aus SPEC 11, Block „Wiener Noir“.
- [ ] Alle bisherigen Abnahmekriterien bleiben erfüllt. `npm test`, `npm run test:e2e` und `npm run build` laufen grün, CI in allen drei Browsern grün.
- [ ] Der Text-Herkunftstest bleibt grün. Es gibt keine neuen Spieltexte. Fehlt ein Oberflächentext, im Bericht melden statt ihn im Code zu erfinden.
- [ ] Bei „Effekte aus“ gibt es keine Animation, keinen Regen und keine Übergänge. Das Licht springt.
- [ ] `prefers-reduced-motion` setzt weiter „reduziert“: Übergang 0,5 s, kein Regen.
- [ ] Bericht mit Screenshots: Tisch bei Stufe 0, 1 und 2, dieselbe offene Akte bei Stufe 0 und 2, Startbildschirm, Vorspann, Tagesauswertung, Ereigniskarte, Dienstschluss.

## Nicht Teil dieses Auftrags

Porträts und Mias Zeichnungen (kommen mit Claude Design), ein gezeichnetes Fenster oder eine Wand über dem Tisch, eine Verschiebung der Lichtkurve je Tag, Three.js, neue Spieltexte, Änderungen an Bewertung, Uhr oder Spielablauf, die Lage der Ablageflächen.
