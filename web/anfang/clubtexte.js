// Wie im Comic erzählt das Ich. Die Geste zwischen den beiden Bildern
// blättert weiter. Nur bestätigte Entscheidungen verändern die Erinnerung.
export function clubtext(club, stand, en = false) {
  const wahl = stand?.buch?.wahl
  const t = (de, englisch) => en ? englisch : de
  const szene = (titel, anfang, aktion, ende) => ({ titel, aktion, absaetze: [anfang, ende] })

  switch (club) {
    case 'Elise':
      return szene(
        t('Beim Abschied', 'On the way out'),
        t('Unter der Lichterkette im Hof klebt mir Lou den Streifen mit meinem Namen auf den Ärmel. „Den brauchst du in der Elise nicht mehr.“',
          'Under the string lights in the yard, Lou sticks the tape with my name on it to my sleeve. “You won’t need that at Elise any more.”'),
        t('Lou hinterherrufen', 'Call after Lou'),
        t('„Wieso?“ Lou dreht sich um. „Ich wollte dich eigentlich nach deinem nächsten freien Samstag fragen. Aber wie wär’s mit jedem ersten Samstag im Monat?“',
          '“How come?” Lou turns round. “I was going to ask when you’ve got a Saturday free. But how about the first Saturday of every month?”'))

    case 'Waterbridge':
      return szene(
        t('Am Fenster', 'By the window'),
        t('Mina hält den Flyer übers Wasser. Mein Name steht kopfüber im Fluss. „Jeden zweiten Freitag“, sagt sie. „Und wo steh ich dann?“',
          'Mina holds the flyer out over the river. My name floats upside down in the water. “Every other Friday,” she says. “And where do I stand?”'),
        t('Zum Fenster zeigen', 'Point to the window'),
        wahl?.[3] === 0
          ? t('„Da hast du mich gleich gefunden, was?“ Mina zieht den Kragen hoch. „Da zieht’s wie Sau. Darf ich demnächst auch mal woanders tanzen?“',
              '“You spotted me straight away up there, didn’t you?” Mina pulls her collar up. “Hell of a draught. Can I dance somewhere else next time?”')
          : wahl?.[3] === 1
            ? t('„Beim ersten Set hab ich dauernd zur Tür geguckt.“ Mina nickt. „Und ich hab allein die Boxen gebaut. Diesmal holst du mich ab. Dritter Stock.“',
                '“That first set, I kept watching the door.” Mina nods. “And I was building the speakers on my own. This time come and get me. Third floor.”')
            : t('„Da oben seh ich dich sogar vom Pult aus.“ Mina schaut hoch. „Gut. Und wenn du mich gefunden hast, komm ich runter zum Tanzen.“',
                '“Up there I can see you even from the booth.” Mina looks up. “Good. Once you’ve spotted me, I’ll come down and dance.”'))

    case 'Trezor':
      return szene(
        t('Auf halber Höhe', 'Halfway up'),
        t('Ich häng den neuen Flyer ans Gitter. Karo kommt vom Globe runter und zählt laut die Stufen. Mitten auf der Treppe bleibt sie stehen und winkt.',
          'I put the new flyer up on the bars. Karo comes down from Globe, counting the steps out loud. Halfway down she stops and waves me over.'),
        t('Zu Karo hochgehen', 'Go up to Karo'),
        t('Hier hör ich beide Bässe. „Oben steht auch dein Name“, sagt Karo. „Wenn du jetzt auf beiden Floors fest spielst, krieg ich mal genau hier einen Übergang?“',
          'I can hear both basslines here. “Your name’s up there too,” says Karo. “Now you’re a regular on both floors, can you do me a mix right here on the stairs?”'))

    case 'RZO':
      return szene(
        t('Die Hallentür', 'The heavy door'),
        t('Der letzte Gast ist weg. Ich stemm mich gegen die schwere Tür vom Rombus. Karo hängt das Kabel an den Haken. „Seit wann bist du so höflich? Lass mal zugehen.“',
          'The last guest has gone. I lean into the heavy door at Rombus to hold it open. Karo hangs up the cable. “Since when are you so polite? Let it close.”'),
        t('Die Tür loslassen', 'Let go of the door'),
        t('Da hängt der neue Aushang. Unter meinem Namen eine Reihe Abreißzettel. Ich nehm einen. „Nimm alle“, sagt Karo. „Das sind deine Termine.“',
          'There’s a new poster on the door. A row of tear-off slips under my name. I take one. “Take the lot,” says Karo. “Those are all your dates.”'))

    case 'Fantastiphos':
      return szene(
        t('In der Jackentasche', 'In my coat pocket'),
        t('In der K-Street zieh ich meinen neuen Flyer aus der Tasche. Vom Regen vorm House Garden klebt hinten noch ein Stück Papier dran.',
          'At K-Street I pull my new flyer out of my pocket. After the rain outside House Garden, another scrap of paper’s stuck to the back.'),
        t('Das Papier ablösen', 'Peel the paper off'),
        wahl?.[7] === 0
          ? t('„Karo · Orga“. Der zweite Abschnitt fehlt. „Und wenn jemand wen mitbringt, der auch wen mitbringt?“ Karo zieht ihn aus ihrer Tasche. „Eben.“',
              '“Karo · Organiser”. The other stub’s missing. “What if someone brings a guest who brings a guest?” Karo pulls it out of her pocket. “Exactly.”')
          : wahl?.[7] === 1
            ? t('Die Gästeliste von Westlicht. „Karo · +1“. Kein Haken. „Ich wollte dich dabeihaben.“ Karo nickt. „Ich dich auch. Am anderen Ende der Box.“',
                'The Westlicht guest list. “Karo · +1”. No tick. “I wanted you there.” Karo nods. “I wanted you there too. At the other end of the speaker.”')
            : t('Ein Stück von der Gästeliste. „Bring eine Person mit.“ Karo hält es zwischen zwei Fingern. „Weißt du noch, als wir da alle draufgepasst haben?“',
                'A scrap of the guest list. “Bring one guest.” Karo holds it between two fingers. “Remember when we could fit everyone on a piece this size?”'))

    case 'KissKat':
      return szene(
        t('Der letzte Strich', 'The last mark'),
        wahl?.[7] === 0 || wahl?.[7] === 1
          ? t('Die silberne Platte steckt halb in der roten Hülle. Karo legt den Flyer drauf. Für jede Platte, die Vera im KissKat geblieben ist, ein Bleistiftstrich.',
              'The silver record’s halfway into its red sleeve. Karo lays the flyer on top. A pencil mark for every record Vera stayed for at KissKat.')
          : t('Auf der roten Hülle liegt mein neuer Flyer. Karo hat für jede Platte, die ich heute im KissKat gespielt hab, einen Strich an den Rand gemacht.',
              'My new flyer’s lying on the red sleeve. Karo’s made a mark in the margin for every record I played at KissKat tonight.'),
        t('Die Striche zählen', 'Count the marks'),
        wahl?.[7] === 0
          ? t('„Einer fehlt.“ Karo zeigt auf zwei kleine Dellen im Papier. „Bei der letzten hat Vera mitgeklopft. Mit meinem Stift.“',
              '“You missed one.” Karo points to two little dents in the paper. “On the last one Vera was tapping along. With my pencil.”')
          : wahl?.[7] === 1
            ? t('„Der letzte ist ja ganz krumm.“ Karo pfeift den schiefen Ton von der B-Seite. „Da musste ich lachen. Vera hat genau denselben Fehler gemacht.“',
                '“That last one’s all crooked.” Karo whistles the bum note from the B-side. “I had to laugh. Vera made exactly the same mistake.”')
            : t('„Du hast ja jede einzelne gehört.“ Karo grinst. „Weißt du noch, als ich die ganze Nacht die Tür gemacht hab? Da hab ich keine bis zum Ende gehört.“',
                '“You heard every single one.” Karo grins. “Remember when I was on the door all night and didn’t get to hear a single one all the way through?”'))

    case 'Berghall':
      return szene(
        t('Zum fünften Mal', 'For the fifth time'),
        t('Auf der Treppe zum Sunrise faltet Mina den Flyer zweimal und steckt ihn zu den Platten. „Jetzt hast du ihn viermal gelesen.“',
          'On the stairs up to Sunrise, Mina folds the flyer twice and slips it in with the records. “You’ve read it four times now.”'),
        t('Noch mal aufklappen', 'Unfold it again'),
        wahl?.[10] === 0 || wahl?.[10] === 1
          ? t('Vera lehnt am Geländer. „Du guckst schon wieder runter.“ „Ich spiel hier jeden Monat“, sag ich. „Da steht mein Name.“ „Ich weiß. Ich hab ihn da hingeschrieben.“',
              '“You’re looking down again,” says Vera, leaning on the rail. “I play here every month,” I say. “That’s my name.” “I know. I’m the one who wrote it.”')
          : t('„Fünf“, zählt Mina. „Ich spiel hier jeden Monat“, sag ich. Sie rückt näher. „Lies mal vor, was unter deinem Namen steht. Ich will’s auch hören.“',
              '“Five,” says Mina. “I play here every month,” I say. She moves closer. “Read me the bit under your name. I want to hear it too.”'))

    default:
      return null
  }
}
