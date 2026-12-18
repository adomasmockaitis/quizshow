# Quizduell ⚡

Kleine Quizshow für den Familienabend (Kategorien × 100–500 Punkte, Teams, Klauen per Buzzer, Siegerbildschirm mit Feuerwerk).

Einfach `index.html` öffnen oder die GitHub-Pages-Seite nutzen. Eigene Fragen und Bilder werden nur im eigenen Browser gespeichert; über **Export/Import** lassen sie sich sichern oder auf ein anderes Gerät bringen.

## Updates veröffentlichen

GitHub Pages lässt Browser die Dateien 10 Minuten zwischenspeichern. Damit trotzdem jeder sofort die neue Version bekommt, vor jedem Push ausführen:

```bash
bash tools/bump-version.sh
```

Das setzt eine neue Versionsnummer in `index.html` und `version.json`. Die Seite prüft beim Öffnen `version.json` und lädt sich selbst neu, wenn es eine neuere Version gibt (nie mitten in einer Frage).
