'use strict';
/* Firebase-Zugang (Projekt quizshow-1e7a4, Realtime Database in Belgien).
   null = Testmodus (Handys nur als Tab im selben Browser).
   Die Datenbank braucht ohne Anmeldung nur ihre Adresse. Geschützt wird über die Datenbank-Regeln:
   nur rooms/<4 Großbuchstaben> ist les- und schreibbar, eine Liste aller Räume gibt es nicht. */
window.FIREBASE_CONFIG = {
  projectId: 'quizshow-1e7a4',
  databaseURL: 'https://quizshow-1e7a4-default-rtdb.europe-west1.firebasedatabase.app',
};
