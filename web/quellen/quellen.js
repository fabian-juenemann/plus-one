(() => {
  'use strict'

  const en = new URLSearchParams(location.search).get('lang') !== 'de'
  const lang = en ? 'en' : 'de'
  const t = (de, english) => en ? english : de
  const get = selector => document.querySelector(selector)
  const element = (tag, text, klasse) => {
    const node = document.createElement(tag)
    node.textContent = text
    if (klasse) node.className = klasse
    return node
  }
  const zeichen = wert => typeof wert === 'string' ? wert.trim() : ''
  const lese = wert => zeichen(wert) || zeichen(wert?.[lang]) || zeichen(wert?.[en ? 'de' : 'en'])
  const suche = get('input')
  const kategorie = get('#typ')
  const lizenz = get('#lizenz')
  const status = get('[role=status]')
  const reset = get('button')
  const eigenePlatten = []
  // Credit 35 is an archived entry without a recording.
  const bestand = Array.isArray(window.NACHWEISE) ? window.NACHWEISE : []
  const dabei = new Set(bestand.flatMap((credit, i) =>
    credit.typ === 'musik' && i + 1 !== 35 ? [i + 1] : []))
  const weitere = {
  "69": [
    "Die sechs Klangpakete beschreiben den früheren Einsatz. Einzelne Aufnahmen wurden auch in weiteren Klangpaketen verwendet. Zu weiteren Aufnahmen siehe Nr. 103 und 170.",
    "The six sound banks describe earlier use. Some recordings also appear in other banks. See credits 103 and 170 for additional recordings."
  ],
  "103": [
    "Am 27. Dezember 2026 entstanden mit ElevenLabs vier weitere Publikumseffekte. Sie sind direkt im Spiel eingebettet. Für diese separate Gruppe sind die damaligen Bedingungen noch zu klären.",
    "Four other crowd effects made with ElevenLabs on 27 December 2026 are embedded directly in the game. The terms for this separate group still need verification."
  ],
  "115": [
    "Zusätzlich sind drei Pultgeräusche und sieben Comiceffekte aus der ElevenLabs-Produktion vom 27. Dezember 2026 eingebettet. Für die vier Publikumseffekte desselben Tages siehe Nr. 103. Den Klang des Dosendeckels im Comic haben wir selbst synthetisiert.",
    "Three console sounds and seven comic effects made with ElevenLabs on 27 December 2026 are also embedded. See credit 103 for four crowd effects from the same day. We synthesised the sound of the can lid in the comic."
  ],
  "126": [
    "Für die Räume insgesamt werden die Quellen weiterer Requisiten noch einzeln geprüft. Die Angaben zu den Materialien beziehen sich jeweils auf das genannte Material.",
    "Individual sources for additional props across the venues are still under review. Each material credit refers to the named material."
  ],
  "130": [
    "Diese Fassung enthält 40 Comicseiten. Die Prüfung der Bildvorlagen und der Weitergabe ist noch offen. Das zusätzliche Plakat steht unter Nr. 131.",
    "This build includes 40 comic panels. The review of the reference images and redistribution is still open. See credit 131 for the additional poster."
  ],
  "241": [
    "Die beiden Sprachaufnahmen von Mina sind vom früheren Dialogsatz in Nr. 243 getrennt.",
    "Mina’s two voice recordings are separate from the earlier dialogue recordings in credit 243."
  ]
}
  const intro = element('div', '', 'info')
  intro.append(element('strong', t('Musik · ' + (dabei.size + eigenePlatten.length) + ' Titel enthalten', 'Music · ' + (dabei.size + eigenePlatten.length) + ' tracks included')),
    element('p', t('Am Mischpult sind ' + (dabei.size - 1 + eigenePlatten.length) + ' Titel wählbar. Nr. 26 läuft nur im Hofradio. Nr. 35 steht ohne Aufnahme im Archiv.',
      (dabei.size - 1 + eigenePlatten.length) + ' tracks are available at the decks. No. 26 plays only on the courtyard radio. No. 35 is listed in the archive without audio.')),
    element('p', t(...["Für Fremdbeiträge und Medien gelten die jeweiligen Nachweise. Das betrifft auch Musik, Stimmen und eingebettete Geräusche.","Consult the individual credits for third-party contributions and media, including music, voices and embedded sound effects."]), 'info'))
  intro.prepend(element('p', t('Kostenlos für alle, die Zehnfingerschreiben lernen möchten. Mit den enthaltenen Medien nur zur nichtkommerziellen Nutzung.', 'Free for everyone learning to touch type. For non-commercial use only with the included media.')))
  intro.append(element('p', t(
    'Eigener Spielcode unter GPLv3 · Eigene 3D-Modelle, Grafiken und Comics unter CC BY-NC 4.0 · Musik je Titel · Salt Engine unter Apache 2.0',
    'Original game code under GPLv3 · Original 3D models, graphics and comics under CC BY-NC 4.0 · Music by track · Salt Engine under Apache 2.0')))
  get('.kopf').after(intro)
  const typen = {
    musik: t('Musik', 'Music'), archiv: t('Archiv', 'Archive'), ton: t('Ton', 'Sound'), bild: t('Bild', 'Art'),
    schrift: t('Schrift', 'Fonts'), code: 'Code', sonstiges: t('Sonstiges', 'Other')
  }
  document.documentElement.lang = lang
  document.title = t('Quellen & Lizenzen', 'Sources & licenses') + ' · +One'
  if (!en) {
    get('.marke > span').textContent = 'Nichtkommerziell'
    get('nav').setAttribute('aria-label', 'Sprache')
    get('nav [lang=en]').removeAttribute('aria-current')
    get('nav [lang=de]').setAttribute('aria-current', 'page')
    get('h1').replaceChildren('Quellen ', element('span', '&'), ' Lizenzen')
    get('footer a').textContent = 'Nach oben ↑'
  }
  if (!Array.isArray(window.NACHWEISE) || !window.NACHWEISE.length) {
    status.textContent = t('Keine Nachweise verfügbar.', 'No credits available.')
    return
  }

  function extern(url) {
    if (!/^https:\/\/[^/\\\s]/i.test(url) || /[\s\\]/.test(url)) return null
    try {
      const ziel = new URL(url)
      return ziel.username || ziel.password ? null : ziel.href
    } catch { return null }
  }
  function lokal(pfad) {
    if (pfad === '../licenses/GPL-3.0.txt' || pfad === '../licenses/CC-BY-NC-4.0.txt') return pfad
    return /^lizenzen\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.txt$/i.test(pfad) ? pfad : null
  }
  function verweis(url, label, titel, lokal = false) {
    const link = element('a', label + (lokal ? '' : ' ↗'))
    link.href = url
    let beschreibung = label + ' · ' + titel
    if (!lokal) {
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      beschreibung += t(' (neuer Tab)', ' (new tab)')
    }
    link.setAttribute('aria-label', beschreibung)
    return link
  }
  function normal(text) {
    return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ß', 'ss').replace(/[()]/g, ' ')
  }
  const vermerke = {"1":["Archivangabe im Spielkatalog · CC BY-SA 3.0\nhttps://archive.org/details/MNS006_VA--Colores_Paralelos","Archive entry in the game catalog · CC BY-SA 3.0\nhttps://archive.org/details/MNS006_VA--Colores_Paralelos"],"5":["Titel im Spielkatalog · Ai Chous de Mun (Miks 2)","Title in the game catalog · Ai Chous de Mun (Miks 2)"],"7":["Das Label verlinkt auf CC BY-NC-SA 4.0. Das Archiv nennt abweichend CC BY-SA 4.0.","The label links to CC BY-NC-SA 4.0. The archive instead lists CC BY-SA 4.0."],"9":["Das Label verlinkt auf CC BY-NC-SA 4.0. Das Archiv nennt abweichend CC BY-SA 4.0.","The label links to CC BY-NC-SA 4.0. The archive instead lists CC BY-SA 4.0."],"19":["Das Label verlinkt auf CC BY-NC-SA 4.0. Das Archiv nennt abweichend CC BY-SA 3.0.","The label links to CC BY-NC-SA 4.0. The archive instead lists CC BY-SA 3.0."],"23":["Das Label verlinkt auf CC BY-NC-SA 4.0. Das Archiv nennt abweichend CC BY-SA 4.0.","The label links to CC BY-NC-SA 4.0. The archive instead lists CC BY-SA 4.0."],"36":["Das Label verlinkt auf CC BY-NC-SA 4.0. Das Archiv nennt abweichend CC BY-SA 4.0.","The label links to CC BY-NC-SA 4.0. The archive instead lists CC BY-SA 4.0."],"69":["Für diese 35 Aufträge verwendete das Team am 25. und 26. Dezember 2026 ElevenLabs Sound Effects v2.","The team used ElevenLabs Sound Effects v2 for these 35 requests on December 25 and 26, 2026."],"103":["Die vier „wuhu“-Rufe entstanden mit ElevenLabs Sound Effects v2. Unter „aufschrei“ bezeichnet „bar_1“ einen anderen Ruf.","The four “wuhu” cheers were generated with ElevenLabs Sound Effects v2. Under “aufschrei”, “bar_1” refers to a different cheer."],"125":["Körpermodelle · MakeHuman Community (Nr. 123)\nHautvorlage der Figur mit Zopf · OnlyTheGhosts (Nr. 124)\nTanzfolgen · siehe Nr. 117","Body models · MakeHuman Community (credit 123)\nSkin texture for the character with the braid · OnlyTheGhosts (credit 124)\nDance sequences · see credit 117"],"126":["Holz, Boden und Rinde · Nr. 138 bis 143\nSturmlaterne · tevy (Nr. 144)\nBesen · Balen (Nr. 145)\nHimmel · Greg Zaal mit Beiträgen von Jarod Guest (Nr. 146 bis 148)","Wood, ground and bark · credits 138 to 143\nLantern · tevy (credit 144)\nBroom · Balen (credit 145)\nSkies · Greg Zaal with contributions from Jarod Guest (credits 146 to 148)"],"127":["Mischer und Plattenspieler · Blender-Modell mit Astra (Codex, OpenAI)\nOberflächen · Nr. 149 bis 156","Mixer and turntables · Modeled in Blender with Astra (Codex, OpenAI)\nSurface materials · credits 149 to 156"],"129":["Gehäuse · Blender-Modell mit Astra (Codex, OpenAI)","Housing · Modeled in Blender with Astra (Codex, OpenAI)"],"130":["Auch die PNG-Vorlagen für die Seiten 00, 01, 02, b01, p1 bis p6, w1 und w2 nennen in ihren Herkunftsfeldern ChatGPT und OpenAI.","The source metadata for the PNG files for pages 00, 01, 02, b01, p1 through p6, w1 and w2 also names ChatGPT and OpenAI."],"134":["Angaben zum Publikum und zur Bühne stehen unter Nr. 125 und 127.","Credits 125 and 127 cover the crowd and stage."],"137":["Seite 02 in Kapitel 1 · PNG-Vorlage mit den Herkunftsangaben ChatGPT und OpenAI. Für das Spiel in WebP mit 1964 × 801 Pixeln umgewandelt.","Page 02 in chapter 1 · The PNG source metadata names ChatGPT and OpenAI. The image was converted to a 1964 × 801 pixel WebP for the game."],"163":["Salt Engine 2.3.0 · Copyright 2026 Fabian Juenemann (Nr. 161)\nThree.js 0.187.0 · Copyright © 2010-2026 three.js authors (Nr. 162)\nDie vollständigen Hinweise stehen in den beiden Lizenztexten.","Salt Engine 2.3.0 · Copyright 2026 Fabian Juenemann (credit 161)\nThree.js 0.187.0 · Copyright © 2010-2026 three.js authors (credit 162)\nSee the two license files for the full notices."],"166":["Tatoeba · Die Beilage zu Nr. 164 ordnet 230 Sätze einzeln 66 Mitwirkenden zu.\nDeutsche Wortliste · 3.989 Wörter aus FrequencyWords 2018 von Hermit Dave auf Grundlage von OpenSubtitles 2018 (Nr. 165).","Tatoeba · The file in credit 164 links each of the 230 sentences to one of 66 contributors.\nGerman word list · 3,989 words from FrequencyWords 2018 by Hermit Dave, based on OpenSubtitles 2018 (credit 165)."],"167":["Kopfhörerprofil Denon PerL Pro · Das Team verglich Messungen von SoundGuys und von DHRME über AutoEq und legte die Filter selbst fest.","Denon PerL Pro headphone profile · The team compared measurements from SoundGuys and from DHRME via AutoEq and chose the filter settings."],"243":["Mina · Stimme Pauli auf Deutsch und Englisch","Mina · Pauli voice in both German and English"]}
  function eintrag(daten, index) {
    if (index === 242) {
      daten = { ...daten,
        titel: t('Comicstimmen · nicht enthalten', 'Comic voices · not included'),
        aenderungen: t(
          'Die Comicdialoge erscheinen als Text. Minas Weckruf „Na, geträumt?“ bleibt hörbar. Die folgenden Angaben beziehen sich auf die frühere Vertonung in Fassung 951.',
          'Comic dialogue appears as text. You can still hear Mina say “Dreaming, were you?” The details below refer to the earlier voice tracks in build 951.')
      }
    }
    if (index === 131) daten = { ...daten, aenderungen: t(
      'Die Raumwahl nutzt jetzt die WebP-Bilder aus Nr. 133, 134 und 172. Die zwölf früheren JPEGs sind nicht enthalten. Die folgenden Angaben betreffen die alten Bilder. ',
      'Venue selection now uses the WebP images in credits 133, 134 and 172. The twelve earlier JPEGs are not included. The following details describe those earlier images. ') + lese(daten.aenderungen) }
    if (index === 135) daten = { ...daten, aenderungen: t(
      'Das Nachtbuch nutzt jetzt die WebP-Bilder aus Nr. 133, 134 und 172. Die sieben früheren JPEGs sind nicht enthalten. Die folgenden Angaben betreffen die alten Bilder. ',
      'The night book now uses the WebP images in credits 133, 134 and 172. The seven earlier JPEGs are not included. The following details describe those earlier images. ') + lese(daten.aenderungen) }
    if (index === 132) daten = { ...daten, aenderungen: t(
      'Die Spielkamera hat die Scheune vom DJ-Pult aus aufgenommen. Das Menü zeigt das Standbild als WebP. Siehe Nr. 125 und 126.',
      'The in-game camera captured the barn from the DJ booth. The menu uses the still as a WebP image. See credits 125 and 126.') }
    if (index === 133) daten = { ...daten, aenderungen: t(
      'Die Spielkamera hat die Bühne von Elise Indoor vom DJ-Pult aus aufgenommen. Das Menü zeigt das Standbild als WebP.',
      'The in-game camera captured the Elise Indoor stage from the DJ booth. The menu uses the still as a WebP image.') }
    if (index === 171) daten = { ...daten, aenderungen: t(
      'Die Spielkamera hat die zehn weiteren Räume vom DJ-Pult aus aufgenommen. Diese Aufnahmen und die aus Nr. 133 und 134 ersetzen die zwölf alten JPEGs im Menü durch WebP-Bilder.',
      'The in-game camera captured the ten other venues from the DJ booth. These stills and those in credits 133 and 134 replace the twelve old menu JPEGs with WebP images.') }
    if (index === 160) daten = { ...daten, autor: 'Salt Engine · Copyright 2026 Fabian Juenemann' }
    if (index === 163) daten = { ...daten, aenderungen: lese(daten.aenderungen) + t(' Die internen Ortskennungen wurden aktualisiert.', ' Internal venue identifiers were updated.') }
    const vermerk = vermerke[index+1]?.[en ? 1 : 0] || ''
    if (index === 122) daten = { ...daten, aenderungen: t(...["Körpernetz, Formziele, Skelett, Gewichte und shoes01 angepasst. Für alle 14 Figuren haben wir die Augennetze angepasst und mit den Gesichtsbildern texturiert. Acht Systemhäute gehörten zu früheren Renderfassungen. MPFB (GPL) und MakeHuman (AGPL) dienten als Werkzeuge.","We adapted the body mesh, morphs, skeleton, weights and shoes01. We also adapted the eye meshes of all 14 characters and textured them using the face images. Earlier renders used eight system skins. MPFB (GPL) and MakeHuman (AGPL) served as tools."]) }
    if (index === 123) daten = { ...daten, aenderungen: t(...["Für frühere Renderfassungen der Figur mit Zopf wurde diese Hauttextur angepasst. Die aktuellen Gesichtstexturen sind unter Nr. 125 beschrieben.","This skin texture was adapted for earlier renders of the character with a braid. See credit 125 for the current face textures."]) }
    const typ = daten.typ === 'musik' && index < window.NACHWEISE.length && !dabei.has(index + 1) ? 'archiv'
      : Object.hasOwn(typen, daten?.typ) ? daten.typ : 'sonstiges'
    const beleg = index === 25 ? t('Nur im Hofradio. Dieser Titel ist am Mischpult nicht wählbar.', 'Courtyard radio only. This track cannot be selected at the decks.')
      : index === 34 ? t('Inaktiv. Keine Aufnahme und keine Vorschau in dieser Ausgabe.', 'Inactive. No recording or preview in this edition.')
      : typ === 'musik' ? t('In dieser Fassung enthalten', 'Included in this build')
      : typ === 'archiv' ? t('Früherer Titel · keine Audiodatei in dieser Fassung', 'Earlier track · no audio file in this build')
      : weitere[index + 1] ? t(...weitere[index + 1]) : ''
    const titel = lese(daten?.titel) || t('Titel offen', 'Title pending')
    const autor = en && (index === 145 || index === 147)
      ? 'Greg Zaal (original), Jarod Guest (sky)'
      : lese(daten?.autor) || t('Urheberschaft offen', 'Creator pending')
    const rechte = lese(daten?.lizenz) || t('Lizenz offen', 'License pending')
    const aenderungen = index === 25 ? t(
      'Für das Spiel in Schlagzeug, Bass und übrige Klänge aufgeteilt und in der Lautheit angeglichen. Für Ausgabe B als Stereomischung in Ogg Opus aufbereitet.',
      'Split into drums, bass and other sounds and loudness-matched for the game. Prepared as an Ogg Opus stereo mix for edition B.'
    ) : index === 34 ? t(
      'Diese Aufnahme ist im Spiel und in der Vorschau gesperrt. Für v2230 wurden Schlagzeug, Bass und übrige Klänge getrennt, in der Lautheit angeglichen und als Opus in WebM gespeichert. Das Spieltempo wurde auf 130 BPM angepasst. Für Ausgabe B entstanden eine Stereomischung in Ogg Opus, separate Steuerdaten für das Mischpult und ein kurzer PCM-Ausschnitt für die Tür.',
      'This recording is disabled in the game and in the preview. For v2230, the team separated drums, bass and other sounds, matched their loudness and encoded them as Opus in WebM. The tempo was adjusted to 130 BPM. For edition B, the team prepared an Ogg Opus stereo mix, separate DJ mixer control data and a short PCM door preview.'
    ) : lese(daten?.aenderungen) || t('Angaben offen', 'Pending')
    const hinweis = (index === 242 ? t("124 Dialogaufnahmen mit ElevenLabs v3 vom 30. Dezember 2026. In jeder Sprache sind es 62 Aufnahmen. Auf Mina entfallen 29, auf Karo 23, auf Herrn Seidel 5, auf Vera 3 und auf Lou 2. ", "124 dialogue recordings generated with ElevenLabs v3 on 30 December 2026. Each language has 62 recordings. Mina has 29, Karo 23, Mr Seidel 5, Vera 3 and Lou 2. ") : "") + lese(daten?.hinweis)
    const quelle = extern(zeichen(daten?.quelle))
    const vertrag = extern(zeichen(daten?.lizenzUrl))
    const datei = lokal(zeichen(daten?.text))

    const zeile = document.createElement('article')
    const medium = element('p', typen[typ], 'kategorie')
    const nummer = element('span', String(index + 1).padStart(2, '0'))
    nummer.setAttribute('aria-hidden', 'true')
    zeile.setAttribute('aria-label', t('Nachweis ', 'Credit ') + (index + 1) + ' · ' + titel)
    medium.prepend(nummer)
    const werk = document.createElement('div')
    werk.append(element('h2', titel), element('p', autor, 'autor'),
      ...(daten.typ === 'musik' ? [element('strong', beleg, 'info')] : []),
      element('p', t('Änderungen · ', 'Changes · ') + aenderungen, 'info'))
    if (beleg && daten.typ !== 'musik') werk.append(element('p', beleg, 'info'))
    if (hinweis) werk.append(element('p', hinweis, 'info'))

    if (vermerk) werk.append(element('p', vermerk, 'info'))
    const nachweis = element('div', '', 'rechte')
    const links = element('div', '', 'links')
    links.append(quelle ? verweis(quelle, t('Quelle', 'Source'), titel)
      : ([69,103,115,125,126,127,128,129,130,131,132,133,134,135,136,137,163,166,167,170,171,172,173,174,175,241,243].includes(index+1)
        ? verweis('../NOTICE.txt',t('Projektangaben','Project notices'),titel,true)
        : element('span', t('Quelle offen', 'Source pending'), 'offen')))
    if (index === 48) links.append(verweis('https://temiongrecordings.bandcamp.com/track/qayllakuy', t('Labelhinweis', 'Label notice'), titel))
    if (vertrag) links.append(verweis(vertrag, t('Lizenz', 'License'), titel))
    if (datei) links.append(verweis(datei, t('Lizenztext (TXT)', 'License text (TXT)'), titel, true))
    nachweis.append(element('strong', rechte), links)
    zeile.append(medium, werk, nachweis)
    const indextext = normal([titel, autor, beleg, rechte, aenderungen, hinweis, vermerk, typen[typ], quelle, vertrag, datei].join(' '))
    return { zeile, typ, rechte, indextext, nr: index + 1 }
  }

  // Keep the original credit numbers when an edition omits a recording.
  const eintraege = [...window.NACHWEISE, ...eigenePlatten].flatMap((data, index) =>
    data.typ === 'reserviert' ? [] : [eintrag(data, index)])
  const arten = new Set(eintraege.map(e => e.typ))
  const lizenzen = new Set(eintraege.map(e => e.rechte))
  const liste = document.createDocumentFragment()
  for (const e of eintraege) liste.append(e.zeile)
  get('#liste').append(liste)

  suche.placeholder = t('Werk, Name, Lizenz oder Nr. 243', 'Work, name, license or credit 243')
  suche.setAttribute('aria-label', t('Nachweise durchsuchen', 'Search credits'))
  kategorie.setAttribute('aria-label', t('Kategorie', 'Category'))
  lizenz.setAttribute('aria-label', t('Lizenz', 'License'))
  kategorie.add(new Option(t('Alle Kategorien', 'All categories'), ''))
  kategorie.add(new Option(t('Ohne Archiv', 'Hide archive'), 'ohne-archiv'))
  for (const key of Object.keys(typen)) {
    if (arten.has(key)) kategorie.add(new Option(typen[key], key))
  }
  lizenz.add(new Option(t('Alle Lizenzen', 'All licenses'), ''))
  for (const wert of [...lizenzen].sort((a, b) => a.localeCompare(b, lang))) {
    lizenz.add(new Option(wert, wert))
  }
  get('[role=search]').hidden = false
  reset.textContent = t('Zurücksetzen', 'Reset')
  function filter() {
    const text = normal(suche.value).trim()
    const ziel = /^(?:#|nr\.?|no\.?|credit|nachweis)\s*(\d+)(?:\s+|$)/.exec(text)
    const woerter = text.slice(ziel?.[0].length ?? 0).split(/\s+/).filter(Boolean)
    const typ = kategorie.value
    const rechte = lizenz.value
    let anzahl = 0
    for (const e of eintraege) {
      const passt = (!ziel || e.nr === Number(ziel[1])) && (typ === 'ohne-archiv' ? e.typ !== 'archiv' : !typ || e.typ === typ) && (!rechte || e.rechte === rechte) &&
        woerter.every(w => e.indextext.includes(w))
      if (e.zeile.hidden === passt) e.zeile.hidden = !passt
      if (passt) anzahl++
    }
    status.textContent = anzahl
      ? anzahl + t(' von ', ' of ') + eintraege.length + (eintraege.length === 1
        ? t(' Nachweis', ' credit') : t(' Nachweisen', ' credits'))
      : t('Keine Treffer', 'No results')
    reset.hidden = !suche.value && !typ && !rechte
  }
  suche.addEventListener('input', filter)
  for (const feld of [kategorie, lizenz]) feld.addEventListener('change', filter)
  reset.addEventListener('click', () => {
    suche.value = kategorie.value = lizenz.value = ''
    filter()
    suche.focus()
  })
  filter()
})()
