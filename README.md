# Quizshow ⚡

Quizshow für Spieleabende, erreichbar unter https://showquiz.adomas-mockaitis.de: Kategorien × 100–500 Punkte, Teams mit Emojis, Klauen per Buzzer, Farbrätsel, Siegerbildschirm mit Feuerwerk.

Einfach die GitHub-Pages-Seite öffnen. Eigene Fragen und Bilder werden nur im eigenen Browser gespeichert; über **Export/Import** lassen sie sich sichern oder auf ein anderes Gerät bringen.

## Funktionen

- **Sprachen:** Deutsch, Englisch, Litauisch (Oberfläche und Beispielfragen)
- **Einstellungen (⚙️):** Musik, Lautstärken, Design-Themen mit Vorschau, Spielregeln
- **Zuschaltbare Regeln:** Antwort-Timer, Joker-Felder (doppelte Punkte), Finalrunde mit Einsatz
- **Handy-Steuerung (📱):** Teams scannen einen QR-Code und spielen mit dem eigenen Handy: Feld wählen, buzzern, Farbe einstellen, Einsatz und Antwort im Finale. Die Seite dafür ist `handy.html`, kurz erreichbar über `/play`.
- **Anleitung (❓):** Erklärt alle Funktionen direkt in der Seite, in allen drei Sprachen.

## Handy-Steuerung einrichten

Damit Handys sich über das Internet verbinden, braucht es eine Firebase Realtime Database. Die Zugangsdaten kommen in `firebase-config.js`. Ohne sie läuft ein Testmodus, der nur zwischen Tabs im selben Browser funktioniert.

## Updates veröffentlichen

GitHub Pages lässt Browser die Dateien 10 Minuten zwischenspeichern. Damit trotzdem jeder sofort die neue Version bekommt, vor jedem Push ausführen:

```bash
bash tools/bump-version.sh
```

Das setzt eine neue Versionsnummer in `index.html`, `handy.html` und `version.json`. Die Seite prüft beim Öffnen `version.json` und lädt sich selbst neu, wenn es eine neuere Version gibt (nie mitten in einer Frage).
