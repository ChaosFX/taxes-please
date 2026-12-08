# Test-Fixtures

`content/` hier ist eine eingefrorene Kopie von `content/` (akt1.json 0.8.0, ui.json 0.8.0, SPEC 0.9.2).
Unit- und e2e-Tests prüfen die Spielmechanik gegen diese Kopie, damit eine neue Fassung der
Geschichte im Chat keine Tests bricht. Die echten Inhalte prüft `tests/unit/content.test.ts`
(laden, lösbar, durchspielbar, verbotene Namen) sowie `no-hardcoded-text.test.ts`.

Eigentümer: Claude Code. Neu kopieren nur, wenn eine neue Mechanik oder ein neues Schemafeld
im Test gebraucht wird – dann Version oben nachtragen.
