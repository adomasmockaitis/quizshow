'use strict';
/* ============================================================
   SPRACHEN – Deutsch, Englisch, Litauisch
   t('key', {var}) liefert den Text in der aktuellen Sprache.
   HTML: data-i18n (Text), data-i18n-title, data-i18n-ph (placeholder), data-i18n-aria
   ============================================================ */
const LANGS = [
  { id: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { id: 'en', name: 'English', flag: '🇬🇧' },
  { id: 'lt', name: 'Lietuvių', flag: '🇱🇹' },
];
const I18N = {};
I18N.de = {
  'app.title': 'Quizshow',
  'ui.mute': 'Ton an/aus', 'ui.fullscreen': 'Vollbild', 'ui.settings': 'Einstellungen', 'ui.guide': 'Anleitung', 'g.title': '❓ Anleitung', 'g.close': '✔ Verstanden', 'setup.guide': '❓ Anleitung',
  'ui.music': 'Hintergrundmusik', 'ui.musicVol': 'Lautstärke der Musik',
  'd.cancel': 'Abbrechen', 'd.ok': 'OK',

  'setup.who': 'Wer spielt mit?', 'setup.teams': 'Teams', 'setup.start': '⚡ Spiel starten',
  'setup.resume': '▶ Spiel fortsetzen', 'setup.edit': '✏️ Fragen bearbeiten', 'setup.phones': '📱 Handys verbinden',
  'setup.hint': '{cats} Kategorien · {qs} Fragen', 'setup.teamPh': 'Team {n}', 'setup.emoji': 'Emoji wählen',

  'ed.cats': 'Kategorien', 'ed.qs': 'Fragen pro Kategorie', 'ed.autopoints': 'Punkte 100/200/300…',
  'ed.autopointsTitle': 'Setzt die Punkte auf 100, 200, 300 …', 'ed.export': '⬇ Export', 'ed.exportFile': 'quizshow-fragen.json', 'ed.import': '⬆ Import',
  'ed.reset': '↺ Beispiele', 'ed.done': '✔ Fertig',
  'ed.hint': 'Alles wird automatisch in diesem Browser gespeichert. Für Bilder-Fragen einfach bei der Frage ein Bild hochladen oder einen Bild-Link einfügen (der Fragetext darf dann leer sein).',
  'ed.catPh': 'Kategorie {n}', 'ed.colorCat': '🎨 Farb-Kategorie', 'ed.points': 'Punkte', 'ed.question': 'Frage',
  'ed.aImage': 'Lösungsbild', 'setup.empty': '{n} ohne Inhalt', 'q.empty': 'Für diese Frage ist noch nichts eingetragen.',
  'cg.shown': '🎨 Das haben die Teams eingestellt. Wer ist am nächsten dran?', 'cg.reveal': 'Lösung zeigen ➜',
  'h.colorShown': 'Gleich kommt die Lösung …', 'l.colorShown': 'Der Fernseher zeigt die Farben der Teams, noch ohne Lösung.', 'l.ansImg': '🖼 Mit Lösungsbild auf dem Fernseher',
  'lobby.noNet': 'Keine Verbindung zum Internet. Bitte WLAN prüfen und die Seite neu laden.',
  'ed.answer': 'Antwort', 'ed.image': 'Bild', 'ed.qPh': 'Fragetext (optional bei Bildfragen)', 'ed.aPh': 'Lösung',
  'ed.upload': '📁 Hochladen', 'ed.link': '🔗 Link', 'ed.colorQPh': 'z. B. Welche Farbe hat die Mütze?',
  'ed.otherImg': '📁 Anderes Bild', 'ed.uploadImg': '📁 Bild hochladen', 'ed.newCat': 'Neue Kategorie',
  'ed.delCat': 'Kategorie „{name}“ mit allen Fragen löschen?', 'ed.delQs': 'Die jeweils letzte Frage jeder Kategorie löschen?',
  'ed.resetAsk': 'Alle Fragen durch die Beispielfragen ersetzen? Deine eigenen Fragen gehen verloren (vorher am besten exportieren).',
  'ed.linkPrompt': 'Link zum Bild einfügen (muss mit http/https beginnen):', 'ed.badLink': 'Das sieht nicht wie ein Bild-Link aus.',
  'ed.imgFail': 'Das Bild konnte nicht geladen werden.', 'ed.badFile': 'Diese Datei ist keine gültige Quizshow-Datei.',
  'ed.final': '🏆 Finalfrage', 'ed.finalHint': 'Wird nur gespielt, wenn die Finalrunde in den Einstellungen an ist.',
  'ed.finalCat': 'Kategorie', 'ed.finalCatPh': 'z. B. Geschichte',

  'ce.hintUpload': 'Bild hochladen, dann darin auf die Farbe tippen, die erraten werden soll.',
  'ce.pick': 'Original – auf die Farbe tippen', 'ce.preview': 'So sehen es die Spieler', 'ce.tol': 'Toleranz',
  'ce.loadFail': 'Bild konnte nicht geladen werden.', 'color.defaultQ': 'Welche Farbe fehlt?', 'color.catName': 'Welche Farbe? 🎨',

  'store.full': 'Speicher voll – bitte kleinere oder weniger Bilder verwenden.', 'store.fail': 'Speichern fehlgeschlagen (Speicher voll?).',

  'b.more': 'Spiel-Menü', 'b.menu': '🏠 Menü', 'b.adjust': '± Punkte korrigieren', 'b.skip': '⏭ Team überspringen', 'b.end': '🏁 Spiel beenden',
  'b.endAsk': 'Spiel wirklich beenden und den Sieger auswerten?', 'b.turnNow': 'Jetzt dran', 'b.whoStarts': 'Wer fängt an?',
  'b.starts': '🎉 Es beginnt 🎉', 'b.onTurn': 'AM ZUG',
  'b.running': 'Es gibt noch ein laufendes Spiel. Neues Spiel starten und das alte verwerfen?',
  'b.noQs': 'Es gibt keine Fragen. Bitte erst Fragen anlegen.',

  'q.points': '{n} Punkte', 'q.solution': 'LÖSUNG', 'q.isTurn': '{team} ist dran', 'q.steals': '⚡ {team} klaut die Frage!',
  'q.right': '✔ Richtig', 'q.wrong': '✘ Falsch', 'q.cancel': 'Abbrechen (versehentlich geöffnet)',
  'q.whoSteal': 'Wer will klauen? Buzzer drücken!', 'q.nobody': 'Niemand – Lösung zeigen', 'q.next': 'Weiter ➜',
  'q.rightMsg': '✅ Richtig! +{pts} für {team}', 'q.wrongMsg': '❌ Falsch! −{pts} für {team}',
  'q.noneKnew': 'Keiner wusste es.', 'q.noSteal': 'Keiner wollte klauen.',
  'q.joker': '🃏 JOKER!', 'q.jokerSub': 'Doppelte Punkte', 'q.timeUp': '⏰ Zeit abgelaufen!',
  'q.noImg': 'Für diese Frage ist noch kein Bild hinterlegt.', 'q.close': 'Schließen',

  'cg.turn': '🎨 {team} ist dran', 'cg.hue': 'Farbton', 'cg.sat': 'Sättigung', 'cg.light': 'Helligkeit',
  'cg.lock': '✔ Farbe festlegen', 'cg.skip': 'Team auslassen', 'cg.closest1': '🏆 {teams} ist am nächsten dran: +{pts}',
  'cg.closestN': '🏆 {teams} sind am nächsten dran: +{pts}', 'cg.nobody': 'Kein Team hat getippt.', 'cg.original': 'ORIGINAL',
  'cg.onPhone': '📱 {team} stellt auf dem Handy ein …', 'cg.orHere': 'oder hier einstellen',

  'w.winner': 'SIEGER', 'w.tie': 'UNENTSCHIEDEN', 'w.with': 'mit {n} Punkten', 'w.withOne': 'mit 1 Punkt',
  'w.back': '↩ Zurück zum Board', 'w.new': '⚡ Neues Spiel',

  's.title': '⚙️ Einstellungen', 's.lang': '🌐 Sprache', 's.sound': '🔊 Ton', 's.music': 'Musik', 's.musicVol': 'Musik-Lautstärke',
  's.sfxVol': 'Soundeffekte', 's.design': '🎨 Design', 's.rules': '🎮 Spielregeln', 's.timer': '⏱️ Antwort-Timer',
  's.off': 'Aus', 's.on': 'An', 's.jokers': '🃏 Joker-Felder (doppelte Punkte)',
  's.jokerHint': 'Versteckte Felder zählen doppelt – bei richtig und bei falsch. Gilt ab dem nächsten Spiel.',
  's.final': '🏆 Finalrunde mit Einsatz',
  's.finalHint': 'Nach dem letzten Feld setzt jedes Team geheim Punkte auf eine Finalfrage. Die Frage legst du im Editor fest.',
  's.timerHint': 'Countdown für jede Antwort. Am Ende entscheidest trotzdem du, ob die Antwort zählt.',
  's.close': '✔ Fertig',

  'm.off': 'Keine Musik', 'm.jazz': '🎷 Jazz', 'm.elevator': '🛗 Fahrstuhl', 'm.rock': '🎸 Rock', 'm.show': '📺 Quizshow',
  'th.lila': 'Lila & Gold', 'th.ozean': 'Ozean', 'th.feuer': 'Feuer', 'th.smaragd': 'Smaragd', 'th.neon': 'Neon',

  'f.title': '🏆 FINALRUNDE', 'f.category': 'Kategorie: {cat}', 'f.wagerPhase': 'Jedes Team setzt geheim Punkte.',
  'f.wagerFor': 'Einsatz von {team}', 'f.max': 'max. {n}', 'f.set': '✔ Einsatz festlegen', 'f.enter': 'Einsatz eingeben',
  'f.showQ': 'Frage zeigen ➜', 'f.reveal': 'Auflösen ➜', 'f.judge': 'Wer hatte recht?', 'f.wager': 'Einsatz: {n}',
  'f.toWinner': 'Zum Sieger 🏆', 'f.answer': 'Antwort: „{a}“', 'f.writeDown': 'Schreibt eure Antwort auf (oder tippt sie ins Handy).',

  'p.title': '📱 Handys verbinden', 'p.scan': 'QR-Code scannen oder diese Seite öffnen:', 'p.code': 'Raumcode',
  'p.connected': 'Verbunden', 'p.none': 'Noch kein Handy verbunden.',
  'p.local': 'Testmodus: Firebase ist noch nicht eingerichtet. Handys funktionieren nur als weiterer Tab in diesem Browser.',
  'p.newCode': '↻ Neuer Code', 'p.close': '✔ Fertig',
  'p.info': 'Jedes Team öffnet die Seite auf einem Handy und wählt sein Team. Mit dem Handy kann man Felder wählen, buzzern, Farben einstellen und in der Finalrunde setzen.',

  'h.hostGone': 'Der Fernseher ist gerade nicht verbunden …', 'h.join': 'Beitreten', 'h.codePh': 'Raumcode', 'h.pickTeam': 'Welches Team seid ihr?', 'h.wrongCode': 'Raum nicht gefunden. Code prüfen.',
  'h.connecting': 'Verbinde …', 'h.offline': 'Verbindung weg – verbinde neu …', 'h.wait': 'Warte auf das Spiel …',
  'h.yourPick': 'Ihr seid dran! Wählt ein Feld:', 'h.otherPick': '{team} wählt ein Feld …', 'h.answering': '{team} antwortet …',
  'h.youAnswer': 'Ihr seid dran – sagt eure Antwort laut!', 'h.buzz': 'BUZZ!', 'h.buzzed': 'Gebuzzert!',
  'h.tooLate': '{team} war schneller.', 'h.done': 'Ihr hattet schon euren Versuch.', 'h.colorSend': '✔ Farbe abschicken',
  'h.colorSent': 'Abgeschickt! Warte auf die anderen …', 'h.wager': 'Euer Einsatz', 'h.wagerSend': '✔ Einsatz abschicken',
  'h.wagerSent': 'Einsatz abgegeben.', 'h.answerPh': 'Eure Antwort', 'h.answerSend': '✔ Antwort abschicken',
  'h.answerSent': 'Antwort abgegeben.', 'h.changeTeam': 'Team wechseln', 'h.gameOver': 'Spiel vorbei!',
  'h.winner': '🏆 {team} gewinnt!', 'h.lookTv': 'Schaut auf den Fernseher 📺', 'h.taken': 'verbunden',
  'h.menu': 'Das Spiel ist gerade im Menü.', 'h.final': 'Finalrunde!',

  /* Hauptmenü, Lobby, Leiter */
  'home.new': '▶ Neues Spiel', 'home.settings': '⚙️ Einstellungen', 'home.local': 'Ohne Handys spielen (Notfall, alles am Laptop)',
  'setup.localHint': 'Notfall-Modus: Alles wird hier am Laptop gesteuert, Handys sind aus.',
  'lobby.join': 'Mit dem Handy mitspielen', 'lobby.teams': 'Teams', 'lobby.back': '← Zurück', 'lobby.leader': 'Leiter',
  'lobby.leadOn': 'Leiter ist verbunden', 'lobby.leadOff': 'Noch kein Leiter – auf einem Handy „Ich bin der Leiter“ tippen',
  'lobby.noTeams': 'Noch keine Teams. Auf dem Handy „Neues Team“ tippen.',
  'lobby.hintLead': 'QR-Code scannen – zuerst wählt einer „Ich bin der Leiter“.', 'lobby.hintTeams': 'Jetzt gründen die Teams auf ihren Handys ein Team.',
  'lobby.hintStart': 'Alle drin? Der Leiter startet das Spiel auf seinem Handy.',
  'p.newCodeAsk': 'Neuen Code erstellen? Alle verbundenen Handys müssen dann neu scannen.',
  'b.undo': '↩ Rückgängig', 'b.endFinalAsk': 'Spiel beenden: erst die Finalrunde spielen oder direkt zum Sieger?', 'b.toFinal': '🏆 Zur Finalrunde', 'b.toWinner': '👑 Direkt zum Sieger',
  'f.showQAnyway': 'Ohne fehlende Einsätze weiter (zählen als 0)', 'cg.allPhones': '🎨 Alle Teams stellen die Farbe auf ihrem Handy ein …',
  'h.localMode': 'Der Fernseher spielt gerade ohne Handys.', 'h.newTeam': '＋ Neues Team', 'h.teamNamePh': 'Teamname', 'h.pickEmoji': 'Emoji wählen',
  'h.createTeam': '✔ Team gründen', 'h.back': '← Zurück', 'h.iAmLead': 'Ich bin der Leiter', 'h.leadTaken': 'Ist schon vergeben',
  'h.leadInfo': 'Steuert das Spiel und sieht die Lösungen – spielt nicht mit', 'h.orJoin': 'oder einem Team beitreten:',
  'h.firstTeam': 'oder ein Team gründen:', 'h.waitLobby': 'Warte, bis der Leiter eine neue Runde öffnet …',
  'h.inTeam': 'Ihr seid {team}!', 'h.waitStart': 'Wartet, bis der Leiter das Spiel startet.', 'h.all': 'Alles',
  'h.lookImg': '📺 Schaut aufs Bild', 'h.rolling': 'Es wird ausgelost, wer anfängt …',
  'l.title': 'Leiter', 'l.release': 'Rolle wechseln', 'l.home': 'Hauptmenü', 'l.newRound': '⚡ Neue Runde (Teams anmelden)',
  'l.newAsk': 'Sicher? Altes Spiel weg!', 'l.teams': 'Teams ({n})', 'l.kick': 'Team entfernen', 'l.kickAsk': 'Weg?',
  'l.noTeams': 'Noch keine Teams. Die Teams scannen den QR-Code und tippen „Neues Team“.', 'l.start': '⚡ Spiel starten',
  'l.rTimer': '⏱ Timer (s)', 'l.rJokers': '🃏 Joker', 'l.rFinal': '🏆 Finale',
  'l.turn': '{team} ist dran', 'l.open': '{n} von {total} Feldern offen', 'l.pause': '🏠 Pause (Hauptmenü)',
  'l.imgQ': '🖼 Bildfrage – siehe Fernseher', 'l.resolve': 'Farben zeigen ➜', 'l.resolveAsk': 'Noch nicht alle – trotzdem?',
  'l.tPause': '⏸ Timer anhalten', 'l.tResume': '▶ Timer weiter', 'l.tRestart': '↻ Neu',
  'l.answers': '🎤 {team} antwortet', 'l.steals': '⚡ {team} klaut', 'l.stealHint': 'Buzzern die Teams am Handy, geht es automatisch weiter. Ohne Handy: Team antippen.',
  'l.wagers': 'Die Teams setzen auf ihren Handys …', 'l.showQAsk': 'Fehlende = 0. Weiter?',
  'ed.left': 'Nach links', 'ed.right': 'Nach rechts', 'ed.delCatBtn': 'Kategorie löschen', 'ed.up': 'Nach oben (Punkte bleiben)', 'ed.down': 'Nach unten (Punkte bleiben)',
  'ed.clear': 'Leeren', 'ed.clearAsk': 'Diese Frage leeren?', 'ed.autoAsk': 'Alle Punkte auf 100/200/300 … zurücksetzen?', 'ed.importAsk': 'Fragen aus einer Datei laden? Die jetzigen Fragen werden ersetzt.',
};

let LANG = localStorage.getItem('qs-lang') ||
  (/^lt/i.test(navigator.language) ? 'lt' : /^de/i.test(navigator.language) ? 'de' : 'en');
if (!LANGS.some(l => l.id === LANG)) LANG = 'de';

function t(key, vars) {
  let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.de[key] ?? key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  root.querySelectorAll('[data-i18n-title]').forEach(el => el.title = t(el.dataset.i18nTitle));
  root.querySelectorAll('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
  root.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.documentElement.lang = LANG;
  document.documentElement.style.setProperty('--on-turn', JSON.stringify(t('b.onTurn')));
}
function setLang(id) {
  LANG = id; localStorage.setItem('qs-lang', id);
  applyI18n();
}
