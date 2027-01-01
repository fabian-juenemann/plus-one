import { leseSchluessel } from '../kern/lesestellen.js'

// [Bild, Uhrzeit, Titel DE, Titel EN, [Stimme, Text DE, Text EN]]
const anfang = [
  ["p1","","Die letzte Adresse","The last address",[["","Ich will in Berlins coolsten Clubs auflegen. Gestern hat uns der letzte auf Karos Liste abgesagt.","I want to play Berlin’s coolest clubs. Yesterday the last one on Karo’s list turned us down."],["Karo","Eine Adresse hab ich noch. Deine.","I’ve got one address left. Yours."],["Mina","Wie weit ist es von deinem Fenster bis zur Wiese hinterm Haus?","How far is it from your window to the field out back?"]]],
  ["p2","","Bei offenem Fenster","With the window open",[["Karo","Bis zum Holzdach hinter der Scheune? Elf Meter Kabel.","To the shelter behind the barn? Eleven metres of cable."],["Mina","Scheiße. Ich hab zehn.","Shit. I’ve got ten."],["Herr Seidel","Von mir aus sind’s acht.","It’s eight from my window."]]],
  ["p3","","Die Gästeliste","The guest list",[["Karo","Wir machen’s privat. Alle dürfen eine Person mitbringen.","Let’s keep it private. Everyone can bring one guest."],["Karo","Sieben auf der Wiese. Wer ist der mit dem bunten Hemd?","Seven on the grass. Who’s the guy in the loud shirt?"],["Herr Seidel","Den hab ich mitgebracht. Der hat mir die Stühle tragen helfen.","I brought him. He helped me carry the chairs."]]],
  ["p4","","Einer mehr","Room for one more",[["Karo","Moment. Herr Seidel ist doch schon dein Gast.","Hang on. Mr Seidel’s already your guest."],["Du","Mein Plus One hat ein Plus One mitgebracht. Genau so soll’s doch sein.","My plus one brought a plus one. That’s the whole point, isn’t it?"],["Mina","Plus One. So heißen wir.","Plus One. That’s our name."]]],
  ["p6","","Der erste Soundcheck","The first soundcheck",[["","Auf der Wiese stehen zwei Leihboxen. Karo stellt die Kaffeebüchse auf die linke.","Two hired speakers in the meadow. Karo puts the coffee tin on the one on the left."],["","Beim ersten Schlag hüpft der Deckel.","The lid jumps on the first beat."],["Mina","Die Dose hör ich. Den Bass würd ich auch gern hören.","I can hear the tin. I’d quite like to hear the bass too."]]],
  ["00","","Plus One","Plus One",[["","Acht Leute vor mir. Zwei gemietete Boxen. Unser erster eigener Rave.","Eight people in front of me. Two hired speakers. Our first rave."],["Mina","Hältst du kurz? Ich muss noch an die Lampions.","Can you take this? I’ve got to get the lanterns up."],["","Ich dachte, sie meint das Kabel.","I thought she meant the cable."]]],
  ["p5","","Guck mal hoch","Look up",[["","Bis ich das F finde, hab ich Minas ganze Drehung verpasst.","By the time I find the F key, I’ve missed Mina’s entire spin."],["Mina","Für wen üb ich den Quatsch denn seit Dienstag?","Who do you think I’ve been practising that silly move for since Tuesday?"],["Du","Noch mal. Diesmal guck ich hin.","One more time. I’ll watch this time."]]]
]
const zweiterAbend = [
  ["b01","","Die Kaffeebüchse","The coffee tin",[["","Kein Eintritt. Wer was übrig hat, wirft’s in die Kaffeebüchse.","No cover charge. If you’ve got anything to spare, it goes in the coffee tin."],["Karo","Für den Strom reicht’s. Wenn wir die Boxen zurückschieben.","That’ll cover the electricity. If we wheel the speakers back."],["Herr Seidel","Der Strom geht auf mich. Das hier ist fürs nächste Mal.","Electricity’s on me. This is for next time."]]],
  ["w1","","Vorgestreckt","Out of pocket",[["Karo","Den Wagen hab ich bezahlt. Die Boxen auch. Könnt ihr mir das Geld heute geben?","I paid for the van. And the speakers. Can I have that money back today?"],["Mina","Scheiße, Karo. Ich dachte, das hätten wir längst.","Shit, Karo. I thought we’d paid you back."],["Karo","Und wer macht diesmal den Einlass? Beim letzten Mal hab ich kein Stück ganz gehört.","Who’s on the gate this time? Last time I never heard a single track all the way through."]]],
  ["w2","","Schichtwechsel","Changing shifts",[["Du","Bis zum ersten Stück mach ich die Tür, dann Mina. Du gehst tanzen.","I’ll do the gate till the music starts. Then Mina takes over. You go dancing."],["","Herr Seidels Gast hat Lou mitgebracht. Sie kennt die Leute, die für die Elise die DJs buchen.","Mr Seidel’s guest has brought a guest of his own. It’s Lou. She knows who books the DJs at Elise."],["Lou","In der Elise ist noch ein Set frei. Wenn’s heute passt, ruf ich da an. Tanzt du mit mir?","There’s a slot going at Elise. If tonight feels right, I’ll give them a call. Fancy a dance?"]]]
]
const plus = {
  1: [["x2","","Eine Decke","One blanket",[["","Wir teilen uns eine Decke. Mina findet meinen Daumenabdruck im Lack der linken Box.","We share a blanket. Mina finds my thumbprint in the varnish on the left speaker."],["Karo","Die Elise fragt, ob wir drinnen spielen. Ich hab extra nachgefragt. Wir alle drei.","Elise wants us to play indoors. I double-checked. All three of us."],["","Plus One auf dem Flyer. Zum ersten Mal teilen wir eine Gage statt einer Rechnung.","Plus One on the flyer. For once we’re splitting a fee instead of a bill."]]]],
  2: [["x3","","Wann kannst du?","When are you free?",[["","Noch Applaus in der Elise. Karo schickt den Mitschnitt ans Waterbridge. Mein Handy klingelt. Ich stell auf laut.","They’re still clapping at Elise. Karo sends our set to Waterbridge. My phone rings. I put it on speaker."],["Karo","Erst hieß es „Samstag oder gar nicht“. Und jetzt ruft Waterbridge an und fragt „Wann kannst du?“","First it was “Saturday or nothing.” Now Waterbridge is on the phone asking “When are you free?”"],["Mina","Siehst du das Fenster da oben? Da stell ich mich hin. Dann findest du mich gleich.","See that window up there? That’s where I’ll be. You’ll know where to look."]]]]
}
const davor = {
  "1":[["01","","Die erste Zusage","Our first yes",[["","Nach unserem zweiten Rave ruft Lou an. Ihr gehört der Club um die Ecke.","Lou calls after our second rave. She owns the club round the corner."],["Lou","Ich hab bei der Elise angerufen. Sie wollen, dass du drinnen den Abend eröffnest.","I made the call. They want you to open the indoor floor at Elise."],["Karo","Die wollen dich. Nur dich. Darf ich dein Plus One sein? Hier. Ich will hören, wie du Ja sagst.","They want you. Just you. Can I be your plus one? Here. I want to hear you say yes."]]]],
  "2":[["b02","","Die dritte","Take three",[["Du","Wenn ich die dritte Aufnahme abschick, kann der Club wirklich Nein sagen.","If I send them take three of my mix, they can actually turn me down."],["Mina","Soll ich rausgehen?","Want me to step outside?"],["Du","Nee. Halt mal meine linke Hand.","Stay. Hold my left hand."]]]],
  "3":[["b03","","Ein Samstag","One Saturday",[["","Die Leihboxen stehen noch im Wagen, da klingelt Karos Handy. „Waterbridge! Die wollen dich Samstag am Pult.“","The rental speakers are still in the van. Karo’s phone rings. “Waterbridge wants you solo this Saturday!”"],["Mina","Samstag? Da leimen wir doch die Box. Du hast versprochen, die andere Seite zu halten.","Saturday? We’re gluing the speaker cabinet then. You promised to hold the other side."],["","Die Stimme vom Waterbridge hallt durchs Treppenhaus. „Samstag oder gar nicht. Schickt mir was, wenn ihr wieder spielt.“","The voice from Waterbridge echoes in the stairwell. “Saturday or nothing. Send me something next time you play.”"]]]],
  "4":[["b04","","Hallo","Hello",[["Mina","Weißt du, wie du mich neuerdings begrüßt?","Know how you say hello to me lately?"],["Du","Na, wie denn?","How?"],["Mina","„Hast du noch ein Stück Kabel?“","“Got any spare cable?”"]]]],
  "5":[["b05","","Zwei Schrippen","Breakfast for two",[["Mina","Was ist kaputt?","What’s broken?"],["Du","Gar nichts. Ich dachte, wir frühstücken, bevor wir die Boxen tragen.","Nothing. I thought we could have breakfast before we carry the speakers down."],["Du","Der Trezor. Die haben die dritte Aufnahme gehört. Ich soll spielen!","It’s Trezor. They heard take three. They want me to play!"]]]],
  "6":[["b06","","Auf halber Treppe","Halfway up",[["","Nach meinem Set im Trezor hält mich auf der Treppe eine Frau im schwarzen Ledermantel an.","After my set at Trezor a woman in a black leather coat stops me on the stairs."],["Vera","Vera. Ich buche fürs Berghall. Wer im Trezor spielt, den buch ich nie. Ihr guckt ja nie hoch.","Vera. I book for Berghall. If you play Trezor, I’ll never book you. You lot never look up."],["Du","Hast du mir überhaupt zugehört?","Did you even listen to me?"]]]],
  "7":[["b07","","Sechs Nächte","Six nights",[["","Westlicht, das große Kollektiv. Sechs bezahlte Nächte. Ich auf dem Flyer. Karo als Plus One.","Westlicht, the big collective. Six paid nights. Me on the flyer. Karo down as my plus one."],["Karo","Lou vermietet uns den Saal! Machst du Samstag die Tür? Ich will mein erstes Soloset spielen.","Lou’s letting us hire the hall! Can you do the door on Saturday? I want to play my first solo set."],["Mina","Die zahlen gut. Aber solange du bei Westlicht bist, darfst du bei uns nicht spielen. Weiß Karo das?","Good money. But while you’re with Westlicht you can’t play with us. Does Karo know?"]]]],
  "8":[["b08","","Das Foto","The photo",[["","Karos Foto vom Samstag bei Lou. Voll bis zur Tür.","Karo’s photo from Saturday at Lou’s. Packed to the doors."],["Karo","Herr Seidel hat wieder zwei Stühle mitgebracht.","Mr Seidel brought two chairs again."],["","Auf keinem Foto sieht man, wer die letzte Box rausgetragen hat.","None of the photos show who carried the last speaker out."]]]],
  "9":[["b09","","Rückwärts","In reverse",[["","Sonntag, fünf vor sechs. Mit dem Transporter komm ich nie durch dieses Tor.","Five to six on Sunday morning. There’s no way I’m getting this van through that gate."],["Karo","Weiter. Weiter. Jetzt gerade. Sieh mich an, nicht das Tor.","Keep coming. Keep coming. Straight now. Watch me, not the gate."],["","Karo greift nach der ersten Box. Diesmal bin ich da. Am anderen Ende.","Karo reaches for the first speaker. This time I’m there. At the other end."]]]],
  "10":[["b10","","Doch","A change of heart",[["Vera","Du guckst mich an, grinst und triffst den Übergang blind. Wie machst du das?","You looked right at me, grinned and nailed that mix without looking down. How?"],["Du","Ich hab geübt. Ich wollte mal jemanden tanzen sehen.","I practised. There was someone I wanted to watch dance."],["Vera","Ich lag falsch. Sonntag um vier im Berghall? Wenn’s läuft, spielst du oben weiter.","I was wrong. Berghall, four on Sunday morning? If it goes well, you play upstairs too."]]]],
  "11":[["b11","","Der Absatz","The landing",[["Du","Ich glaub, ich hab vergessen, wie man geht.","I think I’ve forgotten how to walk."],["Mina","Drehen geht noch?","Can you still spin?"],["Du","Geht.","Turns out I can."]]]],
  "12":[["b12","","Besetzt","Taken",[["Herr Seidel","Runter da.","Off you get."],["Mina","Ich sitz doch gerade erst.","I’ve only just sat down."],["Herr Seidel","Ich rede mit der Kiste.","I’m talking to the toolbox."]]]]
}
// Die Kopfzeile benennt den aktuellen Schauplatz des Zwischenblatts.
// Die Clubnamen der Folgeseite stammen weiter aus ROUTE.
const zwischenort = [
  null,
  ['Nach dem zweiten Abend', 'After the second night'],
  ['Elise Indoor', 'Elise Indoor'],
  ['Vor dem Haus', 'Outside the house'],
  ['An der Spree', 'By the Spree'],
  ['Bei Mina', 'Mina’s place'],
  ['Nach dem Trezor-Set', 'After the Trezor set'],
  ['Am Imbiss', 'At the snack bar'],
  ['U-Bahn', 'U-Bahn'],
  ['Am Saal', 'Outside the hall'],
  ['Vor dem KissKat', 'Outside KissKat'],
  ['Berghall', 'Berghall'],
  ['Auf der Wiese', 'Back in the field']
]

export function ortDerSeite(nr, sprache, zusatz) {
  if (nr === 0 && zusatz === 2) return sprache === 'en' ? 'Behind the Barn · Second night' : 'Hinter der Scheune · Zweiter Abend'
  if (nr === 3 && zusatz === 1) return 'Elise Indoor'
  if (nr === 3 && zusatz === 2) return 'Waterbridge'
  return zwischenort[nr]?.[sprache === 'en' ? 1 : 0]
}

const folge = {"10":10,"11":10,"12":10}

export function seiten(nr, zusatz) {
  if (nr === 0) return zusatz === 2 ? zweiterAbend : anfang
  if (nr === 3 && (zusatz === 1 || zusatz === 2)) return plus[zusatz]
  return davor[nr] || []
}

export function einband(nr, wahl = {}) {
  // Bildnummern bleiben beim Motiv, auch wenn der Spielort wechselt.
  if (nr === 1) return '02'
  if (nr === 2) return 'hof'
  if (nr === 3 && wahl[3] !== 1) return 'x1'
  const original = String(nr).padStart(2, '0')
  return wahl[folge[nr]] === 1 ? original + 'b' : original
}

// Nur unterbrochene Kapitel belegen Platz. Das Nachtbuch ist die einzige
// Quelle für bestätigte Entscheidungen. Darum verfällt eine alte Vorschau,
// sobald die betreffende Wahl im Spiel feststeht.
const fluechtig = new Map()
export function lesestelle({ profil, nr, zusatz, archiv, offen, letzte, speicher, nurLesen = false }) {
  const fach = nr === 0 && zusatz === 2 ? 13
    : nr === 3 && (zusatz === 1 || zusatz === 2) ? 13 + zusatz : nr
  const key = profil && 'dj:comic:1:' + profil + ':' + leseSchluessel(fach, archiv)
  let wert = null
  if (key) {
    try { speicher ??= globalThis.localStorage } catch {}
    try { wert = fluechtig.has(key) ? fluechtig.get(key) : speicher.getItem(key) } catch {}
  }
  function schreibe(neu) {
    if (!key || wert === neu) return
    wert = neu
    try {
      if (neu === null) speicher.removeItem(key)
      else speicher.setItem(key, neu)
      fluechtig.delete(key)
    } catch {
      // Auch bei blockiertem Gerätespeicher bleibt der Rückweg übers Menü.
      fluechtig.set(key, neu)
    }
  }
  const loesche = () => schreibe(null)
  // Bildkennungen trennen die alten Stellen vor p4 bzw. p6 vom heutigen Prolog.
  const bild = i => fach === 0 && i >= 3 && i <= 5 ? anfang[i][0] : null
  function liesBild(i, id) {
    if (fach === 0) {
      if (i === 3 && id === null || i === 4 && id === '00') return 5
      if ((i === 4 || i === 5) && id === null) return 6
    }
    return id === bild(i) ? i : -1
  }
  let index = 0, antwort = 0
  if (wert != null) {
    let daten
    try { daten = JSON.parse(wert) } catch {}
    const [platz, id] = Array.isArray(daten) && daten.length === 2 ? daten : []
    if (Number.isInteger(platz)) {
      index = offen ? [0, 1].includes(id) ? platz : -1 : liesBild(platz, id)
      if (index >= 0 && index <= letzte) antwort = offen ? id : 0
      else { index = 0; if (!nurLesen) loesche() }
    } else if (!nurLesen) loesche()
  }
  function merke(seite, auswahl) {
    schreibe(seite || offen && auswahl ? JSON.stringify([seite, offen ? auswahl : bild(seite)]) : null)
  }
  return { index, antwort, merke, loesche }
}
