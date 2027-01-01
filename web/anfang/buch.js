/** Die Nummern entsprechen ROUTE. Wahl 3 bestimmt auch die nächsten
 * Auftritte. Beide Wege führen über Waterbridge zum Globe. */
const fragen = new Map([
  [3, [
    ['Mit der Gage im Waterbridge zahlst du die Miete. Mina rollt das Maßband ein. Was sagst du?', 'The Waterbridge fee would cover your rent. Mina reels in the tape measure. What do you say?'],
    ['Mit Mina bauen · zwei Sets als Plus One', 'Build with Mina · two sets as Plus One'],
    ['Im Waterbridge spielen', 'Play Waterbridge']
  ]],
  [7, [
    ['Westlicht will dich exklusiv. Samstag ist euer erster Abend in Lous Club. Was sagst du Karo?',
      'Westlicht wants you exclusively. Saturday’s your first night at Lou’s club. What do you tell Karo?'],
    ['Bei Plus One bleiben', 'Stay with Plus One'],
    ['Wechseln und Karo Neid vorwerfen', 'Join Westlicht and call Karo jealous']
  ]],
  [10, [
    ['Mina hat frei. Wie willst du den Morgen im Sunrise spielen?',
      'Mina’s off duty. How do you want to play the morning set at Sunrise?'],
    ['Mit Mina am Pult', 'Back to back with Mina'],
    ['Solo, für Mina', 'Solo, for Mina']
  ]]
])

const fragenPlus = {
  7: ["In der Elise stand Plus One auf dem Flyer. Westlicht will dich exklusiv. Was sagst du Karo?","At Elise, Plus One was on the flyer. Westlicht wants you exclusively. What do you tell Karo?"],
  10: ["In der Elise wart ihr drei. Mina hat frei. Spielst du im Sunrise mit ihr oder für sie?","At Elise there were three of you. Mina’s off duty. At Sunrise, will you play with her or for her?"]
}

export function angebot(nr, sprache = 'de', wahl = {}) {
  const frage = fragen.get(nr)
  if (!frage) return null
  const i = sprache === 'en' ? 1 : 0
  const text = wahl[3] === 0 && fragenPlus[nr] || frage[0]
  return { frage: text[i], antworten: [frage[1][i], frage[2][i]] }
}

// Alte Spielstände ohne Entscheidung lesen jeweils die erste Fassung.
const nach = (nr, a, b) => wahl => wahl?.[nr] === 1 ? b : a

const seiten = [
  [['Plus One', 'Plus One'],
    ['boxen', '', 'Acht Leute vor mir. Zwei gemietete Boxen. Unser erster eigener Rave.',
      'Eight people in front of me. Two hired speakers. Our first rave.'],
    ['mina', 'Mina', 'Hältst du kurz? Ich muss noch an die Lampions.',
      'Can you take this? I’ve got to get the lanterns up.'],
    ['lampe', '', 'Ich dachte, sie meint das Kabel.',
      'I thought she meant the cable.']],

  [['Zwei Kerben', 'Two ridges'],
    ['lampe', '', 'Eine Minute vor meinem ersten Clubset liegt Minas Zeichnung am Pult. Die Sonne hinter den Jalousien.',
      'A minute before my first club set, I find Mina’s sketch on the mixer. Sunlight through the blinds.'],
    ['heft', 'Du', 'Sunrise. Bis dahin tipp ich mit zehn Fingern. Und seh dir beim Tanzen zu.',
      'Sunrise. By then I’ll be typing with all ten fingers and watching you dance.'],
    ['mina', 'Mina', 'Spürst du die Kerben auf F und J? Guck mal hoch, ich dreh mich gleich.',
      'Feel the ridges on F and J? Look up. I’m about to spin.']],

  [['Draußen', 'Outside'],
    ['lampe', '', 'Die dritte ist raus. Die Elise hat mich noch mal gefragt. Diesmal für den Hof.',
      'I sent take three. Elise asked me back. This time for the courtyard.'],
    ['karo', 'Karo', 'Weißt du, wie oft ich schon überlegt hab, was ich als Erstes spielen würde?',
      'You know how many times I’ve thought about what I’d play first?'],
    ['platte', 'Du', 'Na los. Such mal die erste aus.',
      'Go on, then. Pick the first one.']],

  [nach(3, ['Zwei linke Seiten', 'Two left sides'], ['Die Gage', 'The fee']),
    nach(3,
      ['boxen', '', 'Der Samstag im Waterbridge ist weg. Um elf haben wir zwei linke Seiten gesägt.',
        'Waterbridge gives the slot to someone else. By eleven we’ve cut two left sides.'],
      ['platte', '', 'Die Gage vom Waterbridge kommt vorab. Die Miete ist drin. Der Rest liegt unter Minas Klebeband.',
        'Waterbridge pays my fee up front. Rent’s covered. I slip the rest under Mina’s roll of tape.']),
    nach(3,
      ['mina', 'Mina', 'Gut, dass wir zwei bauen. Dann fehlen bloß noch zwei rechte.',
        'Good thing we’re building two. We just need two right sides.'],
      ['ferne', 'Mina', 'Danke. Im dritten Stock hab ich dich vermisst. Am anderen Ende vom Brett.',
        'Thanks. By the third floor I really missed you. At the other end of that board.']),
    nach(3,
      ['lampe', '', 'Die Wiese ist voll. Mina hebt die Dose von unserer Box. „Jetzt hör ich den Bass.“',
        'The meadow’s packed. Mina lifts the tin off our speaker. “Now I can hear the bass.”'],
      ['lampe', '', 'Mein erster Abend im Waterbridge. Ich seh dauernd zum Eingang. Mina kommt nicht.',
        'My first night at Waterbridge. I keep looking at the door. Mina never comes.'])],

  [['An der Tür', 'At the door'],
    nach(3,
      ['boxen', '', 'Im Globe hält mir Mina die alte Kaffeebüchse ans Ohr. Ich spiel mit. „Hallo?“',
        'At Globe, Mina holds the coffee tin to my ear. I play along. “Hello?”'],
      ['kabel', '', 'Im Globe liegt das geflickte Kabel auf der Box. Mina lässt die Jacke an.',
        'At Globe, the patched cable rests on the speaker. Mina keeps her coat on.']),
    nach(3,
      ['mina', 'Mina', 'Hier ist dein freier Samstag. Kennst du mich noch?',
        'It’s your Saturday off calling. Remember me?'],
      ['ferne', 'Mina', 'Ich wollte dir die Boxen zeigen. Und jetzt reden wir wieder über Kabel.',
        'I wanted to show you the speakers. And here we are talking about cables again.']),
    nach(3,
      ['band', 'Du', 'Nächsten Samstag komm ich einfach so. Ich bring Frühstück mit.',
        'Next Saturday I’ll come by just to see you. I’ll bring breakfast.'],
      ['band', 'Du', 'Tut mir leid, Mina. Morgen um neun bin ich da. Wir tragen die Dinger zusammen.',
        'I’m sorry, Mina. I’ll be there at nine tomorrow. We’ll carry them together.'])],

  [['Stromausfall', 'Blackout'],
    ['lampe', '', 'Stromausfall im Trezor. Ich greif mit der linken Hand nach Mina. Ins Leere.',
      'Blackout at Trezor. I reach for Mina with my left hand. Nothing.'],
    ['band', '', 'Ich klopf zweimal ans Gitter. Minas Ring antwortet. Karo pfeift schief.',
      'I knock twice on the bars. Mina taps back with her ring. Karo whistles off-key.'],
    ['kabel', 'Mina', 'Na, wach? F und J fürs Licht. Links, dann rechts. Ich bleib hier.',
      'Awake now? F and J for the lights. Left, then right. I’ll stay here.']],

  [['Die erste Platte', 'Our first record'],
    ['platte', '', 'Mina hat im Dunkeln mitgeschnitten. Vier Wochen später halten wir die Testpressung in den Händen.',
      'Mina recorded us in the dark. Four weeks later we’re holding the test pressing.'],
    ['mina', 'Mina', 'Auf A dein Bass und mein Klopfen. Schreib meinen Namen mit drauf.',
      'Your bass, my knock. Put my name on side A too.'],
    ['karo', 'Karo', 'Auf B mein Pfiff. Sogar der schiefe Ton. Und guck mal, wer da hinten tanzt.',
      'My whistle’s on side B. Even the bum note. Look who’s dancing at the back.']],

  [['Der Schlüssel', 'The key'],
    nach(7,
      ['platte', 'Du', 'Ich hab Westlicht abgesagt. Ich nehm mehr Schichten. Du legst auf. Ich mach die Tür.',
        'I turned Westlicht down. I’ll pick up extra shifts. You play. I’ll do the door.'],
      ['platte', 'Du', 'Ich hab bei Westlicht unterschrieben. Karo, du stehst auf der Gästeliste. Zum Abbau bin ich da.',
        'I signed with Westlicht. Karo, you’re on the guest list. I’ll be there to help pack up.']),
    nach(7,
      ['karo', 'Karo', 'Und wenn zu meiner ersten Platte keine Sau kommt?',
        'What if I put the first record on and nobody shows up?'],
      ['karo', 'Karo', 'Früher war das unser Abend. Jetzt bin ich dein Plus One?',
        'It used to be our night. Now I’m your plus one?']),
    nach(7,
      ['ferne', '', 'Im House Garden regnet’s aufs Glas. Mina hält das Mikro hoch. Ich halte ihr das Kabel.',
        'Rain on the glass at House Garden. Mina holds the mic up. I hold the cable for her.'],
      ['ferne', '', '„Du bist doch nur neidisch“, sag ich. Im House Garden nimmt Mina den Regen auf.',
        '“You’re just jealous,” I say. At House Garden Mina records the rain on the glass.'])],

  [['An der Wand', 'By the wall'],
    nach(7,
      ['karo', 'Karo', 'Wie lang war die Schlange bei meiner ersten Platte? Ich hab mich nicht getraut hinzugucken.',
        'How long was the queue when I started? I couldn’t bring myself to look.'],
      ['karo', 'Karo', 'Ich war neidisch. Ich hab mich auch für dich gefreut. Den Wagen hab ich allein beladen.',
        'I was jealous. I was happy for you too. I still had to load the van on my own.']),
    nach(7,
      ['heft', 'Du', 'Bis zur nächsten Ecke. Ich hab an der Tür getanzt. Guck mal, wie die Stempel alle verschmiert sind.',
        'The queue went round the corner. I was dancing so hard I smudged every stamp.'],
      ['heft', 'Du', 'Das mit dem Neid war mies. Hier, dein Schlüssel. Wann ist Abbau?',
        'I was out of line calling you jealous. Here’s your key back. When do you pack up?']),
    nach(7,
      ['karo', 'Karo', 'Nächstes Mal mach ich die Tür. Kannst du den Wagen holen?',
        'I’ll do the door next time. Can you pick up the van?'],
      ['karo', 'Karo', 'Sonntag um sechs. Sag mir diesmal vorher Bescheid, wenn du nicht kommst.',
        'Six on Sunday morning. If you can’t make it, tell me before I get there this time.'])],

  [['Die letzte Platte', 'The last record'],
    nach(7,
      ['platte', '', 'Im KissKat leg ich A auf. An der Bar klopft eine Hand zurück. Dann die ganze Bar.',
        'I play side A at KissKat. Someone at the bar taps back. Then the whole bar joins in.'],
      ['platte', '', 'Im KissKat leg ich die B-Seite auf. Karos Pfiff ist da. Beim letzten Ton pfeift sie selber mit.',
        'I play side B at KissKat. There’s Karo’s whistle. On the last note she joins in.']),
    ['mina', 'Mina', 'Im Rombus hat Vera an uns vorbeigeschaut. Jetzt schaut sie dir auf die Finger.',
      'Vera looked right past us at Rombus. Now she’s watching your hands.'],
    ['heft', 'Karo', 'Vera bleibt. Wenn sie dich bucht, machen wir im Berghall die Generalprobe.',
      'Vera’s staying. If she books you, we’ll have our dress rehearsal at Berghall.']],

  [['Freitag bis Sonntag', 'Friday to Sunday'],
    nach(7,
      ['kabel', '', 'Freitag bei Lou. Minas erstes Set unter eigenem Namen. Ich mach den Ton.',
        'Friday at Lou’s. Mina’s first set under her own name. I’m doing sound.'],
      ['kabel', '', 'Freitag bei Lou. Mein Vertrag ist abgelaufen. Mina spielt unter eigenem Namen. Ich mach die Tür.',
        'Friday at Lou’s. My contract’s up. Mina plays under her own name. I’m on the door.']),
    nach(10,
      ['platte', 'Du', 'Spielst du oben mit mir? Eine Platte du, eine ich?',
        'Will you play upstairs with me? One record each, taking turns?'],
      ['band', 'Du', 'Oben spiel ich für dich. Wo find ich dich, wenn ich hochgucke?',
        'Upstairs I’m playing for you. Where will you be when I look up?']),
    nach(10,
      ['mina', 'Mina', 'Die erste hab ich seit Dienstag in der Tasche.',
        'I’ve had the first one in my bag since Tuesday.'],
      ['mina', 'Mina', 'Unterm Fenster. Lass bitte den Regen bis zum Ende laufen.',
        'Under the window. And please, let the rain play all the way through.'])],

  [['Erstes Licht', 'First light'],
    nach(10,
      ['platte', '', 'Mina legt „Plus One“ auf. Ihre Hände zittern. Meine auch.',
        'Mina puts on Plus One. Her hands are shaking. So are mine.'],
      ['lampe', '', 'Ich lass den Regen bis zum letzten Tropfen laufen. Die Jalousien gehen auf. Meine Hände finden die Tasten allein.',
        'I let the rain play down to the last drop. The blinds go up. My hands find the keys on their own.']),
    nach(10,
      ['heft', '', 'Mina zählt lautlos mit. Bei vier verzieht sie den Mund. Das ist mir noch nie aufgefallen.',
        'Mina’s counting along. She pulls a face on four. I never noticed that before.'],
      ['heft', 'Mina', 'Du hast hochgeguckt. Die ganze Drehung lang.',
        'You looked up. All the way through my spin.']),
    nach(10,
      ['mina', 'Mina', 'Ich weiß, du bist dran. Darf ich noch eine?',
        'I know it’s your turn. Can I play one more?'],
      ['tanz', 'Du', 'Noch mal. Ich hab’s gesehen. Ich mag’s bloß.',
        'One more time. I saw it. I just like it.'])],

  [['Wieder im Gras', 'Back in the grass'],
    nach(3,
      ['boxen', '', 'Ich schieb das Kabel am roten Griff zur Seite. Mein Daumen passt noch in die Delle.',
        'I move the cable aside below the red handle. My thumb still fits the dent.'],
      ['kabel', '', 'Unser geflicktes Kabel hält. Die Box tragen wir immer noch zu zweit.',
        'Our patched cable’s holding. We still carry the speaker together.']),
    nach(7,
      ['karo', '', 'Karo klopft mit ihrem Schlüssel ans Holz. „Nächsten Samstag mach ich die Tür. Ihr spielt.“',
        'Karo knocks on the wood with her key. “Next Saturday I’ll do the door. You two play.”'],
      ['karo', '', 'Beim dritten Abbau gibt Karo mir den Schlüssel zurück. Sie pfeift. „Samstag spiel ich.“',
        'After three nights packing up, Karo hands me back the key. She whistles. “Saturday I play.”']),
    nach(10,
      ['tanz', 'Mina', 'Hältst du kurz? Nur das Kabel. Mach mal Licht. Diesmal guck ich hin.',
        'Can you take this? Just the cable. Light us up. I’ll watch this time.'],
      ['mina', 'Du', 'Ich mach die Lampen, Mina. Heute legst du auf. Diesmal guck ich hin.',
        'I’ve got the lights, Mina. The decks are yours. I’ll watch this time.'])]
]

export function kapitel(nr, sprache = 'de', wahl = {}) {
  const [titel, ...bilder] = seiten[nr]
  const en = sprache === 'en'
  const titelzeile = typeof titel === 'function' ? titel(wahl) : titel
  return { titel: titelzeile[Number(en)], bilder: bilder.map(bild => {
    const [motiv, wer, de, englisch] = typeof bild === 'function' ? bild(wahl) : bild
    return { motiv, wer: en && wer === 'Du' ? 'You' : wer, text: en ? englisch : de }
  }) }
}
