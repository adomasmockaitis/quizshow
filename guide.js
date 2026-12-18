'use strict';
/* Anleitung, die über den ❓-Knopf angezeigt wird. Pro Sprache eine Liste von Abschnitten [Symbol, Überschrift, HTML]. */
const GUIDE = {};
GUIDE.de = [
  ['🚀', 'Schnellstart', `
    <ol>
      <li>Laptop per HDMI an den Fernseher anschließen und mit <b>⛶</b> oben links auf Vollbild schalten.</li>
      <li>Anzahl der Teams mit <b>−</b> und <b>+</b> wählen, Namen eintippen und mit einem Klick aufs Emoji ein Team-Symbol aussuchen.</li>
      <li>Optional: <b>📱 Handys verbinden</b>, damit jedes Team mit dem eigenen Handy spielt.</li>
      <li><b>⚡ Spiel starten</b>: Ein zufälliges Team beginnt, danach geht es reihum.</li>
    </ol>`],
  ['🎯', 'So läuft eine Runde', `
    <ol>
      <li>Das Team, das <b>am Zug</b> ist, wählt ein Feld: eine Kategorie und eine Punktzahl. Je mehr Punkte, desto schwerer.</li>
      <li>Das Team sagt seine Antwort laut. Der Spielleiter klickt <b>✔ Richtig</b> oder <b>✘ Falsch</b>.</li>
      <li><b>Richtig:</b> Das Team bekommt die vollen Punkte.</li>
      <li><b>Falsch:</b> Das Team verliert die Hälfte der Punkte. Jetzt dürfen die anderen Teams <b>klauen</b>: Wer zuerst buzzert, darf antworten. Richtig gibt die vollen Punkte, falsch kostet die Hälfte, dann darf das nächste Team buzzern.</li>
      <li>Weiß es keiner, zeigt <b>Niemand – Lösung zeigen</b> die Antwort. Das Feld wird grau und das nächste Team ist dran.</li>
    </ol>
    <p>Sind alle Felder gespielt, kommt automatisch die Finalrunde (falls eingeschaltet) und danach der Siegerbildschirm.</p>`],
  ['🎨', 'Farbrätsel', `
    <p>In der Kategorie <b>Welche Farbe? 🎨</b> wird ein Bild gezeigt, bei dem ein Teil grau ist, zum Beispiel das Gesicht eines Smileys.</p>
    <ul>
      <li>Jedes Team stellt mit den Reglern <b>Farbton</b>, <b>Sättigung</b> und <b>Helligkeit</b> die Farbe ein, die es für richtig hält, und klickt <b>Farbe festlegen</b>.</li>
      <li>Ohne Handy sind die Teams nacheinander am Fernseher dran. Mit Handy stellt jedes Team gleichzeitig und geheim auf dem eigenen Handy ein.</li>
      <li>Am Ende werden alle Versuche neben dem Original gezeigt. Das Team, das am nächsten dran ist, bekommt die Punkte.</li>
    </ul>`],
  ['📱', 'Mit Handys spielen', `
    <ol>
      <li>Im Startmenü oder oben links auf <b>📱</b> klicken. Es erscheinen ein QR-Code und ein Raumcode aus 4 Buchstaben.</li>
      <li>Jedes Team scannt den QR-Code (oder öffnet die Adresse und tippt den Code ein) und wählt sein Team.</li>
      <li>Auf dem Handy erscheint immer nur das, was das Team gerade tun kann: ein Feld wählen, wenn es dran ist, der große <b>BUZZ</b>-Knopf zum Klauen, die Farbregler beim Farbrätsel und der Einsatz und die Antwort in der Finalrunde.</li>
    </ol>
    <p>Teams ohne Handy spielen ganz normal am Fernseher mit. Am Fernseher kann man trotzdem immer alles selbst klicken. Jedes Handy kann seine Sprache oben rechts selbst wählen.</p>`],
  ['⚙️', 'Einstellungen', `
    <ul>
      <li><b>Sprache:</b> Deutsch, Englisch oder Litauisch.</li>
      <li><b>Ton:</b> Hintergrundmusik auswählen, Lautstärke von Musik und Soundeffekten.</li>
      <li><b>Design:</b> Fünf Farbthemen, die Karten zeigen eine kleine Vorschau.</li>
    </ul>
    <p>Die <b>Spielregeln</b> sind alle freiwillig und lassen sich einzeln ausschalten:</p>
    <ul>
      <li><b>⏱ Antwort-Timer:</b> Ein Balken zählt die Zeit herunter und am Ende ertönt ein Signal. Ob die Antwort noch zählt, entscheidet der Spielleiter.</li>
      <li><b>🃏 Joker-Felder:</b> Bis zu drei zufällige Felder zählen doppelt, für Gewinn und für Abzug. Man erfährt es erst beim Aufdecken.</li>
      <li><b>🏆 Finalrunde mit Einsatz:</b> Nach dem letzten Feld setzt jedes Team geheim einen Teil seiner Punkte (höchstens so viele, wie es hat). Dann kommt eine letzte Frage: Richtig gibt den Einsatz dazu, falsch zieht ihn ab.</li>
    </ul>`],
  ['✏️', 'Eigene Fragen', `
    <ul>
      <li><b>✏️ Fragen bearbeiten</b> öffnet den Editor. Oben stellst du die Anzahl der Kategorien und der Fragen pro Kategorie ein.</li>
      <li>Jede Frage hat Punkte, Fragetext, Lösung und optional ein <b>Bild</b> (hochladen oder Link einfügen). Bei Bildfragen darf der Text auch leer bleiben.</li>
      <li><b>🎨 Farb-Kategorie:</b> Macht aus einer Kategorie ein Farbrätsel. Bild hochladen und dann im Bild auf die Farbe tippen, die erraten werden soll. Mit <b>Toleranz</b> stellst du ein, wie viel vom Bild grau wird.</li>
      <li><b>🏆 Finalfrage:</b> Ganz unten im Editor, wird nur gespielt, wenn die Finalrunde eingeschaltet ist.</li>
      <li><b>Punkte 100/200/300…</b> setzt die Punkte automatisch nach der Reihenfolge.</li>
      <li>Alles wird automatisch im Browser gespeichert. Mit <b>⬇ Export</b> sicherst du die Fragen als Datei, mit <b>⬆ Import</b> holst du sie auf einem anderen Gerät zurück.</li>
      <li><b>↺ Beispiele</b> ersetzt alles durch die Beispielfragen in der eingestellten Sprache.</li>
    </ul>`],
  ['🎛️', 'Knöpfe während des Spiels', `
    <ul>
      <li><b>🏠 Menü:</b> Zurück zum Startmenü. Das Spiel bleibt gespeichert und kann mit <b>Spiel fortsetzen</b> weitergehen.</li>
      <li><b>± Punkte korrigieren:</b> Zeigt bei jedem Team Knöpfe, um Punkte von Hand zu ändern.</li>
      <li><b>⏭ Team überspringen:</b> Das nächste Team ist dran.</li>
      <li><b>🏁 Spiel beenden:</b> Geht direkt zur Finalrunde oder zum Siegerbildschirm.</li>
      <li><b>Abbrechen</b> in einer Frage: Falls ein Feld aus Versehen geöffnet wurde, bleibt es so unbenutzt.</li>
    </ul>`],
  ['💡', 'Tipps', `
    <ul>
      <li>Vor dem Spielabend die eigenen Fragen exportieren, dann sind sie sicher, auch wenn der Browser-Speicher gelöscht wird.</li>
      <li>Läuft ein Spiel und der Browser wird geschlossen, geht es mit <b>Spiel fortsetzen</b> genau dort weiter.</li>
      <li>Die Seite aktualisiert sich selbst, wenn es eine neue Version gibt, aber nie mitten in einer Frage.</li>
    </ul>`],
];
GUIDE.en = [
  ['🚀', 'Quick start', `
    <ol>
      <li>Connect your laptop to the TV via HDMI and click <b>⛶</b> in the top left to switch to fullscreen.</li>
      <li>Choose the number of teams with <b>−</b> and <b>+</b>, type in their names, and click the emoji to pick a team icon.</li>
      <li>Optional: click <b>📱 Connect phones</b> so each team can play on their own phone.</li>
      <li><b>⚡ Start game</b>: A random team starts, then teams take turns in order.</li>
    </ol>`],
  ['🎯', 'How a round works', `
    <ol>
      <li>The team whose turn it is (<b>YOUR TURN</b>) picks a tile: a category and a point value. The more points, the harder the question.</li>
      <li>The team says their answer out loud. The host clicks <b>✔ Correct</b> or <b>✘ Wrong</b>.</li>
      <li><b>Correct:</b> The team gets the full points.</li>
      <li><b>Wrong:</b> The team loses half the points. Now the other teams can <b>steal</b>: whoever buzzes in first gets to answer. A right answer gives the full points, a wrong one costs half, and then the next team can buzz in.</li>
      <li>If nobody knows it, <b>Nobody – show answer</b> reveals the answer. The tile turns gray and it's the next team's turn.</li>
    </ol>
    <p>Once all tiles have been played, the final round starts automatically (if turned on), followed by the winner screen.</p>`],
  ['🎨', 'Color puzzle', `
    <p>In the <b>Which color? 🎨</b> category, a picture is shown with one part turned gray, such as a smiley's face.</p>
    <ul>
      <li>Each team uses the <b>Hue</b>, <b>Saturation</b>, and <b>Lightness</b> sliders to dial in the color they think is right and clicks <b>✔ Lock in color</b>.</li>
      <li>Without phones, teams take turns at the TV. With phones, each team adjusts the color at the same time in secret on their own phone.</li>
      <li>At the end, all guesses are shown next to the original. The team that gets closest wins the points.</li>
    </ul>`],
  ['📱', 'Playing with phones', `
    <ol>
      <li>In the start menu or in the top left, click <b>📱</b>. A QR code and a 4-letter room code appear.</li>
      <li>Each team scans the QR code (or opens the address and types in the code) and picks their team.</li>
      <li>Phones only show what the team can do right now: picking a tile on their turn, the big <b>BUZZ!</b> button for stealing, the color sliders during a color puzzle, and the wager and answer in the final round.</li>
    </ol>
    <p>Teams without a phone just play along on the TV as usual. You can still click everything directly on the TV at any time. Each phone can choose its own language in the top right.</p>`],
  ['⚙️', 'Settings', `
    <ul>
      <li><b>Language:</b> German, English, or Lithuanian.</li>
      <li><b>Sound:</b> Choose background music and adjust the volume of music and sound effects.</li>
      <li><b>Theme:</b> Five color themes—the cards show a small preview.</li>
    </ul>
    <p>The <b>Game rules</b> are all optional and can be turned off individually:</p>
    <ul>
      <li><b>⏱ Answer timer:</b> A bar counts down the time and a signal sounds at the end. The host decides whether the answer still counts.</li>
      <li><b>🃏 Joker tiles:</b> Up to three random tiles count double, for both gains and deductions. You only find out when you open them.</li>
      <li><b>🏆 Final round with wagers:</b> After the last tile, each team secretly wagers part of their points (at most as many as they have). Then comes one last question: right adds the wager, wrong subtracts it.</li>
    </ul>`],
  ['✏️', 'Your own questions', `
    <ul>
      <li><b>✏️ Edit questions</b> opens the editor. At the top, you set the number of categories and questions per category.</li>
      <li>Each question has points, question text, an answer, and optionally an <b>image</b> (upload or paste a link). For picture questions, the text can be left blank.</li>
      <li><b>🎨 Color category:</b> Turns a category into a color puzzle. Upload an image and then tap the color in the image that players should guess. With <b>Tolerance</b>, you adjust how much of the image turns gray.</li>
      <li><b>🏆 Final question:</b> At the very bottom of the editor; only played if the final round is turned on.</li>
      <li><b>Points 100/200/300…</b> sets the points automatically in order.</li>
      <li>Everything is saved automatically in the browser. With <b>⬇ Export</b> you back up your questions as a file, and with <b>⬆ Import</b> you bring them back on another device.</li>
      <li><b>↺ Examples</b> replaces everything with the example questions in the selected language.</li>
    </ul>`],
  ['🎛️', 'Buttons during the game', `
    <ul>
      <li><b>🏠 Menu:</b> Back to the start menu. The game stays saved and can continue with <b>▶ Resume game</b>.</li>
      <li><b>± Adjust points:</b> Shows buttons next to each team to change points by hand.</li>
      <li><b>⏭ Skip team:</b> Moves to the next team's turn.</li>
      <li><b>🏁 End game:</b> Goes straight to the final round or the winner screen.</li>
      <li><b>Cancel</b> inside a question: If a tile was opened by mistake, it stays unused.</li>
    </ul>`],
  ['💡', 'Tips', `
    <ul>
      <li>Export your own questions before game night so they stay safe even if the browser storage gets cleared.</li>
      <li>If a game is running and the browser gets closed, <b>▶ Resume game</b> picks up right where you left off.</li>
      <li>The page updates itself when a new version is available, but never in the middle of a question.</li>
    </ul>`],
];
GUIDE.lt = [
  ['🚀', 'Greita pradžia', `
    <ol>
      <li>Prijunk nešiojamąjį kompiuterį prie televizoriaus per HDMI ir viršuje kairėje paspausk <b>⛶</b>, kad įjungtum viso ekrano režimą.</li>
      <li>Mygtukais <b>−</b> ir <b>+</b> pasirink komandų skaičių, įrašyk pavadinimus ir spustelėjęs emoji išsirink komandos simbolį.</li>
      <li>Nebūtina: paspausk <b>📱 Prijungti telefonus</b>, kad kiekviena komanda žaistų savo telefonu.</li>
      <li><b>⚡ Pradėti žaidimą</b>: pradeda atsitiktinė komanda, vėliau komandos eina paeiliui.</li>
    </ol>`],
  ['🎯', 'Kaip vyksta raundas', `
    <ol>
      <li>Komanda, kuriai rodoma <b>JŪSŲ EILĖ</b>, pasirenka langelį: kategoriją ir taškų skaičių. Kuo daugiau taškų, tuo sunkesnis klausimas.</li>
      <li>Komanda garsiai pasako atsakymą. Vedėjas paspaudžia <b>✔ Teisingai</b> arba <b>✘ Neteisingai</b>.</li>
      <li><b>Teisingai:</b> komanda gauna visus taškus.</li>
      <li><b>Neteisingai:</b> komanda praranda pusę taškų. Dabar kitos komandos gali <b>perimti klausimą</b>: kas pirmas paspaudžia signalą, tas atsako. Teisingas atsakymas duoda visus taškus, neteisingas atima pusę, o tada gali spausti kita komanda.</li>
      <li>Jei niekas nežino, mygtukas <b>Niekas – rodyti atsakymą</b> parodo atsakymą. Langelis tampa pilkas ir ateina kitos komandos eilė.</li>
    </ol>
    <p>Sužaidus visus langelius, automatiškai prasideda finalinis raundas (jei įjungtas), o po jo – nugalėtojo ekranas.</p>`],
  ['🎨', 'Spalvų galvosūkis', `
    <p>Kategorijoje <b>Kokia spalva? 🎨</b> rodomas paveikslėlis, kurio dalis yra pilka, pavyzdžiui, šypsenėlės veidas.</p>
    <ul>
      <li>Kiekviena komanda slankikliais <b>Atspalvis</b>, <b>Sodrumas</b> ir <b>Šviesumas</b> nustato spalvą, kurią laiko teisinga, ir paspaudžia <b>✔ Užfiksuoti spalvą</b>.</li>
      <li>Be telefonų komandos prie televizoriaus eina paeiliui. Su telefonais kiekviena komanda spalvą nustato tuo pačiu metu ir slapta savo telefone.</li>
      <li>Pabaigoje visi bandymai parodomi šalia originalo. Komanda, kuri buvo arčiausiai, gauna taškus.</li>
    </ul>`],
  ['📱', 'Žaidimas su telefonais', `
    <ol>
      <li>Pradiniame meniu arba viršuje kairėje paspausk <b>📱</b>. Atsiras QR kodas ir 4 raidžių kambario kodas.</li>
      <li>Kiekviena komanda nuskanuoja QR kodą (arba atidaro adresą ir įveda kodą) bei pasirenka savo komandą.</li>
      <li>Telefone visada rodoma tik tai, ką komanda tuo metu gali daryti: pasirinkti langelį, kai jos eilė, didelis mygtukas <b>SPAUSK!</b> perėmimui, spalvų slankikliai spalvų galvosūkyje bei statymas ir atsakymas finaliniame raunde.</li>
    </ol>
    <p>Komandos be telefono žaidžia įprastai prie televizoriaus. Televizoriuje vis tiek bet kada galima viską spausti patiems. Kiekvienas telefonas viršuje dešinėje gali pasirinkti savo kalbą.</p>`],
  ['⚙️', 'Nustatymai', `
    <ul>
      <li><b>Kalba:</b> vokiečių, anglų arba lietuvių.</li>
      <li><b>Garsas:</b> foninės muzikos pasirinkimas, muzikos ir garso efektų garsumas.</li>
      <li><b>Dizainas:</b> penkios spalvų temos, kortelėse matoma maža peržiūra.</li>
    </ul>
    <p>Visos <b>Žaidimo taisyklės</b> yra neprivalomos ir jas galima atskirai išjungti:</p>
    <ul>
      <li><b>⏱ Laikmatis:</b> juosta skaičiuoja laiką atgal, o pabaigoje pasigirsta signalas. Ar atsakymas dar užskaitomas, sprendžia vedėjas.</li>
      <li><b>🃏 Džokerio langeliai:</b> iki trijų atsitiktinių langelių skaičiuojami dvigubai – tiek laimint, tiek prarandant taškus. Tai paaiškėja tik atidarius langelį.</li>
      <li><b>🏆 Finalinis raundas su statymais:</b> po paskutinio langelio kiekviena komanda slapta pastato dalį savo taškų (ne daugiau, nei turi). Tada laukia paskutinis klausimas: atsakius teisingai statymas pridedamas, suklydus – atimamas.</li>
    </ul>`],
  ['✏️', 'Savi klausimai', `
    <ul>
      <li><b>✏️ Redaguoti klausimus</b> atidaro redaktorių. Viršuje nustatai kategorijų ir klausimų skaičių kiekvienoje kategorijoje.</li>
      <li>Kiekvienas klausimas turi taškus, klausimo tekstą, atsakymą ir nebūtinai <b>paveikslėlį</b> (įkelti arba įklijuoti nuorodą). Klausimuose su paveikslėliu tekstą galima palikti tuščią.</li>
      <li><b>🎨 Spalvų kategorija:</b> paverčia kategoriją spalvų galvosūkiu. Įkelk paveikslėlį ir jame bakstelėk spalvą, kurią reikės atspėti. Su <b>Tolerancija</b> nustatai, kiek paveikslėlio taps pilka.</li>
      <li><b>🏆 Finalinis klausimas:</b> pačioje redaktoriaus apačioje, žaidžiamas tik tada, kai įjungtas finalinis raundas.</li>
      <li><b>Taškai 100/200/300…</b> automatiškai sudėlioja taškus iš eilės.</li>
      <li>Viskas automatiškai išsaugoma naršyklėje. Su <b>⬇ Eksportas</b> išsisaugai klausimus kaip failą, o su <b>⬆ Importas</b> perkeli juos į kitą įrenginį.</li>
      <li><b>↺ Pavyzdžiai</b> pakeičia viską pavyzdiniais klausimais pasirinkta kalba.</li>
    </ul>`],
  ['🎛️', 'Mygtukai žaidimo metu', `
    <ul>
      <li><b>🏠 Meniu:</b> grįžti į pradinį meniu. Žaidimas lieka išsaugotas ir jį galima tęsti su <b>▶ Tęsti žaidimą</b>.</li>
      <li><b>± Koreguoti taškus:</b> prie kiekvienos komandos parodo mygtukus taškams pakeisti ranka.</li>
      <li><b>⏭ Praleisti komandą:</b> ateina kitos komandos eilė.</li>
      <li><b>🏁 Baigti žaidimą:</b> iškart pereina prie finalinio raundo arba nugalėtojo ekrano.</li>
      <li><b>Atšaukti</b> klausime: jei langelis buvo atidarytas netyčia, jis lieka nepanaudotas.</li>
    </ul>`],
  ['💡', 'Patarimai', `
    <ul>
      <li>Prieš žaidimų vakarą eksportuok savo klausimus, kad jie liktų saugūs net išvalius naršyklės atmintį.</li>
      <li>Jei žaidimas vyksta ir naršyklė uždaroma, paspaudus <b>▶ Tęsti žaidimą</b> viskas tęsiasi lygiai iš tos pačios vietos.</li>
      <li>Puslapis atsinaujina pats, kai pasirodo nauja versija, bet niekada ne klausimo viduryje.</li>
    </ul>`],
];
