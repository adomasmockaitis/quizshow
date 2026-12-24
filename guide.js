'use strict';
/* Anleitung, die über den ❓-Knopf angezeigt wird. Pro Sprache eine Liste von Abschnitten [Symbol, Überschrift, HTML]. */
const GUIDE = {};
GUIDE.de = [
  ['🚀', 'Schnellstart', `
    <ol>
      <li>Laptop per HDMI an den Fernseher anschließen und mit <b>⛶</b> oben links auf Vollbild schalten. Der Fernseher ist nur die <b>Anzeige</b>, gesteuert wird alles mit Handys.</li>
      <li><b>▶ Neues Spiel</b> klicken: Ein großer QR-Code und ein Raumcode aus 4 Buchstaben erscheinen.</li>
      <li>Einer scannt den Code und tippt <b>👑 Ich bin der Leiter</b>. Der Leiter ist der Quizmaster: Er sieht die Lösungen, entscheidet richtig oder falsch und spielt selbst nicht mit.</li>
      <li>Alle anderen scannen den Code. Ein Handy pro Team tippt <b>＋ Neues Team</b> (Name und Emoji), die übrigen treten dem Team bei.</li>
      <li>Der Leiter stellt auf seinem Handy die Regeln ein und tippt <b>⚡ Spiel starten</b>. Ein zufälliges Team beginnt.</li>
    </ol>
    <p>Kein Internet oder keine Handys? Im Startmenü unten <b>Ohne Handys spielen</b> wählen. Dann wird alles wie früher am Laptop geklickt.</p>`],
  ['🎯', 'So läuft eine Runde', `
    <ol>
      <li>Das Team, das <b>am Zug</b> ist, wählt auf seinem Handy ein Feld: eine Kategorie und eine Punktzahl. Je mehr Punkte, desto schwerer. (Der Leiter kann auch für das Team wählen.)</li>
      <li>Die Frage erscheint groß am Fernseher. Das Team sagt seine Antwort laut, der Leiter tippt <b>✔ Richtig</b> oder <b>✘ Falsch</b>.</li>
      <li><b>Richtig:</b> Das Team bekommt die vollen Punkte.</li>
      <li><b>Falsch:</b> Das Team verliert die Hälfte der Punkte. Jetzt dürfen die anderen Teams <b>klauen</b>: Wer zuerst auf dem Handy <b>BUZZ</b> drückt, darf antworten. Richtig gibt die vollen Punkte, falsch kostet die Hälfte, dann darf das nächste Team buzzern.</li>
      <li>Weiß es keiner, tippt der Leiter <b>Niemand – Lösung zeigen</b>. Das Feld wird grau und das nächste Team ist dran.</li>
    </ol>
    <p>Hat sich der Leiter vertippt, macht <b>↩ Rückgängig</b> den letzten Schritt ungeschehen. Sind alle Felder gespielt, kommt die Finalrunde (falls eingeschaltet) und danach der Siegerbildschirm.</p>`],
  ['🎨', 'Farbrätsel', `
    <p>In der Kategorie <b>Welche Farbe? 🎨</b> wird ein Bild gezeigt, bei dem ein Teil grau ist, zum Beispiel das Gesicht eines Smileys.</p>
    <ul>
      <li>Jedes Team stellt mit den Reglern <b>Farbton</b>, <b>Sättigung</b> und <b>Helligkeit</b> die Farbe ein, die es für richtig hält, und klickt <b>Farbe festlegen</b>.</li>
      <li>Ohne Handy sind die Teams nacheinander am Fernseher dran. Mit Handy stellt jedes Team gleichzeitig und geheim auf dem eigenen Handy ein.</li>
      <li>Sind alle fertig, zeigt der Fernseher zuerst nur die Farben der Teams. Erst <b>Lösung zeigen</b> deckt das Original auf. Das Team, das am nächsten dran ist, bekommt die Punkte.</li>
    </ul>`],
  ['📱', 'Handys: Leiter und Teams', `
    <ul>
      <li><b>Leiter-Handy:</b> Es gibt genau einen Leiter. Ist die Rolle vergeben, ist der Knopf bei allen anderen ausgegraut. Verliert der Leiter die Verbindung, kann ein anderes Handy übernehmen.</li>
      <li><b>Team-Handys:</b> Auf dem Handy erscheint immer nur das, was das Team gerade tun kann: ein Feld wählen, der große <b>BUZZ</b>-Knopf zum Klauen, die Farbregler beim Farbrätsel und Einsatz und Antwort in der Finalrunde.</li>
      <li><b>Team wechseln</b> geht nur vor dem Spielstart (Knopf <b>⇄</b> oben). Während des Spiels bleibt jeder in seinem Team.</li>
      <li>Mehrere Handys können im selben Team sein. Jedes Handy wählt seine Sprache oben rechts selbst.</li>
      <li><b>↻ Neuer Code</b> in der Lobby erstellt einen neuen Raum. Dann müssen alle neu scannen.</li>
    </ul>`],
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
      <li><b>🏆 Finalrunde mit Einsatz:</b> Nach dem letzten Feld setzt jedes Team geheim einen Teil seiner Punkte (höchstens so viele, wie es hat, mindestens aber bis zum Wert des teuersten Feldes). Dann kommt eine letzte Frage: Richtig gibt den Einsatz dazu, falsch zieht ihn ab.</li>
    </ul>`],
  ['✏️', 'Eigene Fragen', `
    <ul>
      <li><b>◀ ▶</b> verschieben eine Kategorie, <b>✕</b> löscht sie. <b>↑ ↓</b> tauschen eine Frage mit der darüber oder darunter (die Punkte bleiben stehen), <b>Leeren</b> löscht nur den Inhalt.</li>
      <li><b>✏️ Fragen bearbeiten</b> öffnet den Editor. Oben stellst du die Anzahl der Kategorien und der Fragen pro Kategorie ein.</li>
      <li>Jede Frage hat Punkte, Fragetext, Lösung und optional ein <b>Bild</b> (hochladen oder Link einfügen). Bei Bildfragen darf der Text auch leer bleiben. Mit <b>Lösungsbild</b> erscheint bei der Lösung ein eigenes Bild.</li>
      <li><b>🎨 Farb-Kategorie:</b> Macht aus einer Kategorie ein Farbrätsel. Bild hochladen und dann im Bild auf die Farbe tippen, die erraten werden soll. Mit <b>Toleranz</b> stellst du ein, wie viel vom Bild grau wird.</li>
      <li><b>🏆 Finalfrage:</b> Ganz unten im Editor, wird nur gespielt, wenn die Finalrunde eingeschaltet ist.</li>
      <li><b>Punkte 100/200/300…</b> setzt die Punkte automatisch nach der Reihenfolge.</li>
      <li>Alles wird automatisch im Browser gespeichert. Mit <b>⬇ Export</b> sicherst du die Fragen als Datei, mit <b>⬆ Import</b> holst du sie auf einem anderen Gerät zurück.</li>
      <li><b>↺ Beispiele</b> ersetzt alles durch die Beispielfragen in der eingestellten Sprache.</li>
    </ul>`],
  ['🎛️', 'Knöpfe des Leiters', `
    <ul>
      <li><b>⏭ Team überspringen:</b> Das nächste Team ist dran.</li>
      <li><b>± Punkte korrigieren:</b> Punkte jedes Teams von Hand ändern.</li>
      <li><b>↩ Rückgängig:</b> Macht den letzten Schritt ungeschehen, auch mehrmals hintereinander.</li>
      <li><b>🏁 Spiel beenden:</b> Fragt, ob zuerst die Finalrunde kommt oder direkt der Sieger.</li>
      <li><b>⏸ Timer anhalten</b> und <b>↻ Neu</b>: Den Antwort-Timer pausieren oder neu starten.</li>
      <li><b>Abbrechen</b> in einer Frage: Falls ein Feld aus Versehen geöffnet wurde, bleibt es so unbenutzt.</li>
      <li><b>🏠 Pause:</b> Zurück zum Hauptmenü. Das Spiel bleibt gespeichert und kann mit <b>Spiel fortsetzen</b> weitergehen.</li>
    </ul>
    <p>Wichtige Knöpfe fragen einmal nach: erst antippen, dann noch einmal zum Bestätigen.</p>`],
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
      <li>Connect the laptop to the TV via HDMI and switch to full screen with <b>⛶</b> at the top left. The TV only <b>displays</b> the game; everything is controlled with phones.</li>
      <li>Click <b>▶ New game</b>: a big QR code and a 4-letter room code appear.</li>
      <li>One person scans the code and taps <b>👑 I'm the host</b>. The host is the quizmaster: they see the answers, decide right or wrong and don't play themselves.</li>
      <li>Everyone else scans the code. One phone per team taps <b>＋ New team</b> (name and emoji), the others join that team.</li>
      <li>The host sets the rules on their phone and taps <b>⚡ Start game</b>. A random team begins.</li>
    </ol>
    <p>No internet or no phones? Choose <b>Play without phones</b> at the bottom of the start menu. Then everything is clicked on the laptop like before.</p>`],
  ['🎯', 'How a round works', `
    <ol>
      <li>The team whose <b>turn</b> it is picks a tile on its phone: a category and a point value. More points means harder. (The host can also pick for the team.)</li>
      <li>The question appears big on the TV. The team says its answer out loud, the host taps <b>✔ Right</b> or <b>✘ Wrong</b>.</li>
      <li><b>Right:</b> the team gets the full points.</li>
      <li><b>Wrong:</b> the team loses half the points. Now the other teams may <b>steal</b>: whoever presses <b>BUZZ</b> on their phone first may answer. Right gives the full points, wrong costs half, then the next team may buzz.</li>
      <li>If nobody knows, the host taps <b>Nobody – show answer</b>. The tile turns grey and the next team's turn begins.</li>
    </ol>
    <p>If the host taps the wrong thing, <b>↩ Undo</b> takes back the last step. When all tiles are played, the final round follows (if turned on), then the winner screen.</p>`],
  ['🎨', 'Color puzzle', `
    <p>In the <b>Which color? 🎨</b> category, a picture is shown with one part turned gray, such as a smiley's face.</p>
    <ul>
      <li>Each team uses the <b>Hue</b>, <b>Saturation</b>, and <b>Lightness</b> sliders to dial in the color they think is right and clicks <b>✔ Lock in color</b>.</li>
      <li>Without phones, teams take turns at the TV. With phones, each team adjusts the color at the same time in secret on their own phone.</li>
      <li>When everyone is done, the TV first shows only the teams' colors. <b>Show the answer</b> then reveals the original. The team that gets closest wins the points.</li>
    </ul>`],
  ['📱', 'Phones: host and teams', `
    <ul>
      <li><b>Host phone:</b> there is exactly one host. Once the role is taken, the button is greyed out for everyone else. If the host loses the connection, another phone can take over.</li>
      <li><b>Team phones:</b> a phone only shows what the team can do right now: pick a tile, the big <b>BUZZ</b> button for stealing, the colour sliders in the colour puzzle and the wager and answer in the final round.</li>
      <li><b>Changing teams</b> only works before the game starts (the <b>⇄</b> button at the top). During the game everyone stays in their team.</li>
      <li>Several phones can be in the same team. Each phone picks its own language at the top right.</li>
      <li><b>↻ New code</b> in the lobby creates a new room. Then everyone has to scan again.</li>
    </ul>`],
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
      <li><b>🏆 Final round with wagers:</b> After the last tile, each team secretly wagers part of their points (at most as many as they have, but always at least up to the value of the most expensive tile). Then comes one last question: right adds the wager, wrong subtracts it.</li>
    </ul>`],
  ['✏️', 'Your own questions', `
    <ul>
      <li><b>◀ ▶</b> move a category, <b>✕</b> deletes it. <b>↑ ↓</b> swap a question with the one above or below (the points stay put), <b>Clear</b> only empties its content.</li>
      <li><b>✏️ Edit questions</b> opens the editor. At the top, you set the number of categories and questions per category.</li>
      <li>Each question has points, question text, an answer, and optionally an <b>image</b> (upload or paste a link). For picture questions, the text can be left blank. An <b>answer image</b> appears together with the answer.</li>
      <li><b>🎨 Color category:</b> Turns a category into a color puzzle. Upload an image and then tap the color in the image that players should guess. With <b>Tolerance</b>, you adjust how much of the image turns gray.</li>
      <li><b>🏆 Final question:</b> At the very bottom of the editor; only played if the final round is turned on.</li>
      <li><b>Points 100/200/300…</b> sets the points automatically in order.</li>
      <li>Everything is saved automatically in the browser. With <b>⬇ Export</b> you back up your questions as a file, and with <b>⬆ Import</b> you bring them back on another device.</li>
      <li><b>↺ Examples</b> replaces everything with the example questions in the selected language.</li>
    </ul>`],
  ['🎛️', 'Host buttons', `
    <ul>
      <li><b>⏭ Skip team:</b> moves to the next team's turn.</li>
      <li><b>± Adjust points:</b> change each team's points by hand.</li>
      <li><b>↩ Undo:</b> takes back the last step, several times in a row if needed.</li>
      <li><b>🏁 End game:</b> asks whether the final round comes first or the winner straight away.</li>
      <li><b>⏸ Pause timer</b> and <b>↻ Restart</b>: pause or restart the answer timer.</li>
      <li><b>Cancel</b> inside a question: if a tile was opened by mistake, it stays unused.</li>
      <li><b>🏠 Pause:</b> back to the main menu. The game stays saved and can continue with <b>Resume game</b>.</li>
    </ul>
    <p>Important buttons ask once: tap, then tap again to confirm.</p>`],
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
      <li>Prijunkite kompiuterį prie televizoriaus HDMI laidu ir viršuje kairėje paspauskite <b>⛶</b> (visas ekranas). Televizorius tik <b>rodo</b> žaidimą, viskas valdoma telefonais.</li>
      <li>Paspauskite <b>▶ Naujas žaidimas</b>: atsiras didelis QR kodas ir 4 raidžių kambario kodas.</li>
      <li>Vienas nuskenuoja kodą ir paspaudžia <b>👑 Aš esu vedėjas</b>. Vedėjas veda viktoriną: mato atsakymus, sprendžia, ar teisingai, ir pats nežaidžia.</li>
      <li>Visi kiti nuskenuoja kodą. Vienas telefonas kiekvienoje komandoje paspaudžia <b>＋ Nauja komanda</b> (pavadinimas ir jaustukas), kiti prisijungia prie tos komandos.</li>
      <li>Vedėjas savo telefone nustato taisykles ir paspaudžia <b>⚡ Pradėti žaidimą</b>. Pradeda atsitiktinė komanda.</li>
    </ol>
    <p>Nėra interneto ar telefonų? Pradžios meniu apačioje pasirinkite <b>Žaisti be telefonų</b>. Tada viskas spaudžiama kompiuteryje kaip anksčiau.</p>`],
  ['🎯', 'Kaip vyksta raundas', `
    <ol>
      <li>Komanda, kurios <b>eilė</b>, savo telefone pasirenka langelį: kategoriją ir taškų skaičių. Kuo daugiau taškų, tuo sunkiau. (Vedėjas taip pat gali pasirinkti už komandą.)</li>
      <li>Klausimas didelis pasirodo televizoriuje. Komanda garsiai atsako, vedėjas paspaudžia <b>✔ Teisingai</b> arba <b>✘ Neteisingai</b>.</li>
      <li><b>Teisingai:</b> komanda gauna visus taškus.</li>
      <li><b>Neteisingai:</b> komanda praranda pusę taškų. Dabar kitos komandos gali <b>perimti</b>: kas pirmas telefone paspaudžia <b>BUZZ</b>, tas atsako. Teisingai duoda visus taškus, neteisingai kainuoja pusę, tada gali spausti kita komanda.</li>
      <li>Jei niekas nežino, vedėjas paspaudžia <b>Niekas – rodyti atsakymą</b>. Langelis tampa pilkas, eilė pereina kitai komandai.</li>
    </ol>
    <p>Jei vedėjas suklydo, <b>↩ Atšaukti</b> atšaukia paskutinį žingsnį. Sužaidus visus langelius, vyksta finalinis raundas (jei įjungtas), o tada nugalėtojo ekranas.</p>`],
  ['🎨', 'Spalvų galvosūkis', `
    <p>Kategorijoje <b>Kokia spalva? 🎨</b> rodomas paveikslėlis, kurio dalis yra pilka, pavyzdžiui, šypsenėlės veidas.</p>
    <ul>
      <li>Kiekviena komanda slankikliais <b>Atspalvis</b>, <b>Sodrumas</b> ir <b>Šviesumas</b> nustato spalvą, kurią laiko teisinga, ir paspaudžia <b>✔ Užfiksuoti spalvą</b>.</li>
      <li>Be telefonų komandos prie televizoriaus eina paeiliui. Su telefonais kiekviena komanda spalvą nustato tuo pačiu metu ir slapta savo telefone.</li>
      <li>Kai visi baigia, televizorius pirmiausia rodo tik komandų spalvas. Tik paspaudus <b>Rodyti atsakymą</b> parodomas originalas. Komanda, kuri buvo arčiausiai, gauna taškus.</li>
    </ul>`],
  ['📱', 'Telefonai: vedėjas ir komandos', `
    <ul>
      <li><b>Vedėjo telefonas:</b> vedėjas yra tik vienas. Kai vaidmuo užimtas, kitiems mygtukas pilkas. Jei vedėjas atsijungia, kitas telefonas gali perimti.</li>
      <li><b>Komandų telefonai:</b> telefone rodoma tik tai, ką komanda tuo metu gali daryti: pasirinkti langelį, didelis <b>BUZZ</b> mygtukas perimti, spalvų slankikliai galvosūkyje ir statymas bei atsakymas finale.</li>
      <li><b>Keisti komandą</b> galima tik prieš žaidimo pradžią (mygtukas <b>⇄</b> viršuje). Žaidimo metu visi lieka savo komandoje.</li>
      <li>Toje pačioje komandoje gali būti keli telefonai. Kiekvienas telefonas kalbą renkasi pats viršuje dešinėje.</li>
      <li><b>↻ Naujas kodas</b> laukimo kambaryje sukuria naują kambarį. Tada visi turi nuskenuoti iš naujo.</li>
    </ul>`],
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
      <li><b>🏆 Finalinis raundas su statymais:</b> po paskutinio langelio kiekviena komanda slapta pastato dalį savo taškų (ne daugiau, nei turi, bet visada bent iki brangiausio langelio vertės). Tada laukia paskutinis klausimas: atsakius teisingai statymas pridedamas, suklydus – atimamas.</li>
    </ul>`],
  ['✏️', 'Savi klausimai', `
    <ul>
      <li><b>◀ ▶</b> perkelia kategoriją, <b>✕</b> ją ištrina. <b>↑ ↓</b> sukeičia klausimą su esančiu aukščiau ar žemiau (taškai lieka vietoje), <b>Išvalyti</b> ištrina tik turinį.</li>
      <li><b>✏️ Redaguoti klausimus</b> atidaro redaktorių. Viršuje nustatai kategorijų ir klausimų skaičių kiekvienoje kategorijoje.</li>
      <li>Kiekvienas klausimas turi taškus, klausimo tekstą, atsakymą ir nebūtinai <b>paveikslėlį</b> (įkelti arba įklijuoti nuorodą). Klausimuose su paveikslėliu tekstą galima palikti tuščią. <b>Atsakymo paveikslėlis</b> parodomas kartu su atsakymu.</li>
      <li><b>🎨 Spalvų kategorija:</b> paverčia kategoriją spalvų galvosūkiu. Įkelk paveikslėlį ir jame bakstelėk spalvą, kurią reikės atspėti. Su <b>Tolerancija</b> nustatai, kiek paveikslėlio taps pilka.</li>
      <li><b>🏆 Finalinis klausimas:</b> pačioje redaktoriaus apačioje, žaidžiamas tik tada, kai įjungtas finalinis raundas.</li>
      <li><b>Taškai 100/200/300…</b> automatiškai sudėlioja taškus iš eilės.</li>
      <li>Viskas automatiškai išsaugoma naršyklėje. Su <b>⬇ Eksportas</b> išsisaugai klausimus kaip failą, o su <b>⬆ Importas</b> perkeli juos į kitą įrenginį.</li>
      <li><b>↺ Pavyzdžiai</b> pakeičia viską pavyzdiniais klausimais pasirinkta kalba.</li>
    </ul>`],
  ['🎛️', 'Vedėjo mygtukai', `
    <ul>
      <li><b>⏭ Praleisti komandą:</b> eilė pereina kitai komandai.</li>
      <li><b>± Taisyti taškus:</b> ranka pakeisti kiekvienos komandos taškus.</li>
      <li><b>↩ Atšaukti:</b> atšaukia paskutinį žingsnį, jei reikia, ir kelis kartus iš eilės.</li>
      <li><b>🏁 Baigti žaidimą:</b> klausia, ar pirmiau finalinis raundas, ar iškart nugalėtojas.</li>
      <li><b>⏸ Sustabdyti laikmatį</b> ir <b>↻ Iš naujo</b>: pristabdyti arba iš naujo paleisti atsakymo laikmatį.</li>
      <li><b>Atšaukti</b> klausimo lange: jei langelis atidarytas per klaidą, jis lieka nepanaudotas.</li>
      <li><b>🏠 Pauzė:</b> atgal į pagrindinį meniu. Žaidimas išsaugomas ir jį galima tęsti mygtuku <b>Tęsti žaidimą</b>.</li>
    </ul>
    <p>Svarbūs mygtukai klausia vieną kartą: paspauskite, tada dar kartą patvirtinkite.</p>`],
  ['💡', 'Patarimai', `
    <ul>
      <li>Prieš žaidimų vakarą eksportuok savo klausimus, kad jie liktų saugūs net išvalius naršyklės atmintį.</li>
      <li>Jei žaidimas vyksta ir naršyklė uždaroma, paspaudus <b>▶ Tęsti žaidimą</b> viskas tęsiasi lygiai iš tos pačios vietos.</li>
      <li>Puslapis atsinaujina pats, kai pasirodo nauja versija, bet niekada ne klausimo viduryje.</li>
    </ul>`],
];
