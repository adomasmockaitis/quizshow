'use strict';
/* ============================================================
   BEISPIELFRAGEN je Sprache
   cats: [name, [[frage, antwort], …]]   (5 Fragen je Kategorie)
   flags: Name der Flaggen-Kategorie + Antworten (Bilder kommen aus app.js)
   color: Fragen der Farb-Kategorie (Reihenfolge: Smiley, Frosch, Ente, Herz, Ballon)
   final: Finalfrage
   ============================================================ */
const EXAMPLES = {};
EXAMPLES.de = {
  cats: [
    ['Allgemeinwissen', [
      ['Wie viele Tage hat ein Schaltjahr?', '366'],
      ['Welches ist das größte Säugetier der Welt?', 'Der Blauwal'],
      ['Wie viele Knochen hat ein erwachsener Mensch ungefähr?', '206'],
      ['Welches chemische Element hat das Symbol „Au“?', 'Gold'],
      ['In welchem Jahr fiel die Berliner Mauer?', '1989'],
    ]],
    ['Geografie', [
      ['Wie heißt die Hauptstadt von Spanien?', 'Madrid'],
      ['Welcher Fluss fließt durch Köln?', 'Der Rhein'],
      ['Auf welchem Kontinent liegt Ägypten?', 'Afrika'],
      ['Welches ist das flächenmäßig größte Land der Welt?', 'Russland'],
      ['Wie heißt der höchste Berg Afrikas?', 'Kilimandscharo'],
    ]],
    ['Film & Musik', [
      ['Wie heißt der Schneemann in „Die Eiskönigin“?', 'Olaf'],
      ['Welche Band sang „Yellow Submarine“?', 'The Beatles'],
      ['Wie heißt der Zauberschüler mit der Blitznarbe?', 'Harry Potter'],
      ['Wer spielte Jack in „Titanic“?', 'Leonardo DiCaprio'],
      ['Wie viele Saiten hat eine normale Gitarre?', '6'],
    ]],
    ['Sport', [
      ['Wie viele Spieler einer Fußballmannschaft stehen auf dem Feld?', '11'],
      ['In welcher Sportart gibt es einen „Slam Dunk“?', 'Basketball'],
      ['Wie lang ist ein Marathon?', '42,195 km'],
      ['Alle wie viele Jahre finden Olympische Sommerspiele statt?', 'Alle 4 Jahre'],
      ['Aus welchem Land stammt Judo?', 'Japan'],
    ]],
    ['Essen & Trinken', [
      ['Aus welcher Frucht macht man Guacamole?', 'Avocado'],
      ['Aus welchem Land kommt die Pizza ursprünglich?', 'Italien'],
      ['Aus welchem Gemüse wird Sauerkraut gemacht?', 'Weißkohl'],
      ['Was ist die Hauptzutat von Hummus?', 'Kichererbsen'],
      ['Welches ist das teuerste Gewürz der Welt?', 'Safran'],
    ]],
  ],
  flags: ['Welches Land? 🏳️', ['Deutschland', 'Italien', 'Schweden', 'Belgien', 'Litauen']],
  color: [
    'Welche Farbe hat das Gesicht?',
    'Welche Farbe hat der Frosch?',
    'Welche Farbe hat der Schnabel?',
    'Welche Farbe hat das Herz-Logo?',
    'Welche Farbe hat der Ballon?',
  ],
  final: { cat: 'Weltraum', q: 'Wie heißt der größte Planet unseres Sonnensystems?', a: 'Jupiter' },
};
