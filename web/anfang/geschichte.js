import { ROUTE } from '../kern/karriere.js'
import { text as innenText } from './sprache.js'
import { angebot, kapitel } from './buch.js'
import { seiten, einband, ortDerSeite, lesestelle } from './roman.js'

function element(el, tag, klasse, text) {
  const e = document.createElement(tag)
  e.className = klasse
  if (text) e.textContent = text
  el.append(e)
  return e
}

function einsprung({ nr, zusatz, fertig857, archiv, profil, speicher, wahl, nurLesen }) {
  const gastspiel = nr === 3 && (zusatz === 1 || zusatz === 2)
  const offen = !gastspiel && !!angebot(nr) && ![0, 1].includes(wahl?.[nr])
  const davor = seiten(nr, zusatz)
  const letzte = nr && !gastspiel ? davor.length : davor.length - 1
  const marke = lesestelle({ profil, nr, zusatz, archiv, offen, letzte, speicher, nurLesen })
  if (nr === 11 && (!archiv || fertig857 !== true))
    return { davor, letzte: 0, offen, marke: { ...marke, index: 0 } }
  return { davor, letzte, offen, marke }
}

// Im Verzeichnis das Blatt zeigen, das Enter öffnen wird. Beim Durchblättern
// keine alten Lesezeichen bereinigen und keinen Auftritt vorbereiten.
export function archivblatt({ nr, zusatz, fertig857, sprache, profil, speicher, wahl = {} }) {
  const { davor, letzte, offen, marke } = einsprung({ nr, zusatz, archiv: true, fertig857, profil, speicher, wahl, nurLesen: true })
  const { index, antwort } = marke
  const seite = davor[index], en = sprache === 'en'
  const w = offen ? { ...wahl, [nr]: antwort } : wahl
  const zweig = nr >= 10 ? 10 : nr
  const spur = offen ? (en ? 'Preview' : 'Vorschau') : angebot(zweig, sprache)?.antworten[wahl[zweig]]
  return {
    bild: seite ? seite[0] : einband(nr, w),
    titel: seite ? seite[2 + Number(en)] : kapitel(nr, sprache, w).titel,
    zeile: [(en ? 'Page ' : 'Seite ') + (index + 1) + ' / ' + (letzte + 1), spur].filter(Boolean).join(' · ')
  }
}

// Jede Seite behält ihren Platz, auch beim Sprachwechsel. Erst der Übergang
// zum Pult übernimmt die Entscheidung. Bis dahin bleibt sie korrigierbar.
export function erzaehle({ el, nr, zusatz, fertig857, sprache, ziel, signal, profil, speicher, wahl = {}, wechsel, ende, umgeblaettert }) {
  const schluss = nr === ROUTE.length
  const ort = ROUTE[schluss ? 0 : nr]
  const wieder = nr === 3 && !zusatz && ziel?.plus === 1 && wahl[3] === 0
  // Im Archiv ist ein offener Zweig nur eine Vorschau. Die Wahl wird
  // ausschließlich beim tatsächlichen Übergang zum Auftritt weitergegeben.
  const { davor, letzte, offen, marke } = einsprung({ nr, zusatz, archiv: !ziel, fertig857, profil, speicher, wahl })
  const wahlseite = Math.max(0, letzte - 1)
  let { index, antwort } = marke
  const anfang857 = schluss && !ziel && fertig857 === true && zusatz === 'applaus857' ? -1 : 0
  if (anfang857 < 0) index = anfang857
  if (wieder) index = letzte
  let fertig = false
  let frageBedient = false
  const rueckblick = nr === 7 && offen && ziel?.rueckblick === true
  // Ein Lesezeichen ist keine Zustimmung. Frühere Fassungen konnten
  // die Folgeseite sogar ohne einen einzigen Druck auf 1 oder 2 merken.
  // Nur im Archiv ist die Voreinstellung eine unverbindliche Vorschau.
  let gewaehlt = !ziel || !offen
  if (!gewaehlt && index > wahlseite) index = wahlseite
  const knoepfe = new Map()
  const blatt = element(el, 'section', 'comic')
  blatt.setAttribute('role', 'dialog')
  blatt.setAttribute('aria-modal', 'true')
  blatt.setAttribute('aria-labelledby', 'comictitel')
  const satz = element(blatt, 'div', 'comic-seite')

  function knopf(eltern, klasse, aktion, kuerzel) {
    const b = element(eltern, 'button', klasse)
    b.type = 'button'
    if (kuerzel) b.setAttribute('aria-keyshortcuts', kuerzel)
    b.addEventListener('click', aktion)
    knoepfe.set(b, aktion)
    return b
  }

  const kopf = element(satz, 'header', 'comic-kopf')
  const titelblock = element(kopf, 'div', 'comic-beschriftung')
  const ortzeile = element(titelblock, 'div', 'comic-ort')
  const titel = element(titelblock, 'h1', 'comic-titel')
  titel.id = 'comictitel'
  const sprachen = element(kopf, 'div', 'comic-sprache')
  const spracheKnopf = ['de', 'en'].map(code => {
    const b = knopf(sprachen, 'comic-sprache-wahl', () => { wechsel?.(code); weiter.focus({ preventScroll: true }) })
    b.lang = code
    b.textContent = code.toUpperCase()
    b.setAttribute('aria-label', code === 'de' ? 'Deutsch' : 'English')
    return b
  })

  const rahmen = element(satz, 'div', 'comic-foto')
  // Jeder Streifen bekommt genau eine URL. Beim Blättern kann der Browser
  // so keine Figur der alten Seite über dem neuen Dialog stehen lassen.
  let foto
  const streifen = new Map()
  function vergesse(name) {
    streifen.get(name)?.removeEventListener?.('error', bildfehler)
    streifen.delete(name)
  }
  function bildfehler({ currentTarget: bild }) {
    const { blatt: name, ersatz } = bild.dataset
    if (fertig || streifen.get(name) !== bild) return
    vergesse(name)
    if (bild !== foto) return
    // Der Rahmen reserviert die Höhe auch bei zwei fehlenden Dateien.
    if (ersatz === 'ja') bild.remove()
    else ladeBild(name, true, true)
  }
  function ladeBild(name, zeigen, ersatz = false) {
    let bild = streifen.get(name)
    const neu = !bild
    if (neu) {
      bild = document.createElement('img')
      bild.className = 'comic-streifen'
      bild.draggable = false
      bild.alt = ''
      bild.dataset.blatt = name
      bild.dataset.raum = name === '11' || name === '11b' ? ROUTE[11].raum : name === 'x1' ? 'barn' : name === 'x2' ? 'elise-indoor' : ort.raum
      bild.dataset.ersatz = ersatz ? 'ja' : 'nein'
      bild.addEventListener('error', bildfehler)
      streifen.set(name, bild)
    }
    if (zeigen && bild !== foto) {
      foto?.remove()
      foto = bild
      rahmen.append(bild)
    }
    if (neu) bild.src = ersatz ? '/anfang/orte/' + bild.dataset.raum + '.webp'
      : '/anfang/roman/' + name + '.webp'
  }
  const bilder = element(satz, 'div', 'comic-bilder')
  bilder.setAttribute('aria-live', 'polite')
  bilder.setAttribute('aria-atomic', 'true')
  const zeichne = [0, 1, 2].map(() => {
    const feld = element(bilder, 'article', 'comic-feld')
    const figur = element(feld, 'b', 'comic-stimme')
    const zeile = element(feld, 'p', 'comic-zeile')
    return ({ wer, text }) => {
      figur.hidden = !wer
      figur.textContent = wer
      // Nur der Satz im Bild bleibt zusammen. Buch, Suche und Lesestellen behalten den Originaltext.
      zeile.textContent = text.replace(/\b(?:Plus One|House Garden|Elise Indoor|Elise Yard)\b/g, name => name.replace(' ', '\u00a0'))
      feld.dataset.form = wer ? 'rede' : 'stimme'
    }
  })
  const fragen = element(satz, 'div', 'comic-frage')
  // Erst Minas Angebot und Karos Blick, danach die Frage.
  if (offen) fragen.setAttribute('style', 'order: 0')
  const frage = element(fragen, 'p', 'comic-fragetext')
  frage.id = 'comicfrage'
  fragen.setAttribute('role', 'group')
  fragen.setAttribute('aria-labelledby', frage.id)
  const antworten = offen ? [0, 1].map(i => {
    const b = knopf(fragen, 'comic-antwort', () => waehle(i), String(i + 1))
    element(b, 'kbd', '', String(i + 1))
    return { b, text: element(b, 'span', '') }
  }) : []
  const fuss = element(satz, 'footer', 'comic-fuss')
  // Der zweite Druck beim Wechsel vom Soundcheck kann auf dem freien
  // Streifen zwischen den Knöpfen landen. Dort den Lesefokus behalten.
  fuss.addEventListener('mousedown', e => {
    if (e.button === 0 && e.target === fuss) e.preventDefault()
  })
  const zurueck = knopf(fuss, 'comic-weg', () => beenden(false), 'Escape')
  element(zurueck, 'kbd', '', 'Esc')
  const abbruch = element(zurueck, 'span', '')
  const vor = knopf(fuss, 'comic-vorher', () => auf(index - 1), 'ArrowLeft')
  element(vor, 'kbd', '', '←')
  const vorher = element(vor, 'span', '')
  const zahl = element(fuss, 'span', 'comic-nr')
  const sprung = knopf(fuss, 'comic-sprung', auslassen, 'S')
  const springen = element(sprung, 'span', '')
  element(sprung, 'kbd', '', 'S')
  let folge1474
  function weiter1474(e) {
    // Tastatur, Hilfstechnik und einzelne Klicks bleiben sofort wirksam.
    // Nur eine Klickserie am selben Knopf, die schon umgeblättert hat.
    const maus = e?.currentTarget === weiter && e.button === 0 &&
      e.detail > 0 && Number.isFinite(e.timeStamp)
    if (maus && e.detail > 1 && folge1474?.seite === index &&
        e.timeStamp >= folge1474.zeit && e.timeStamp - folge1474.zeit <= 250) return
    const vorher = index
    folge1474 = null
    naechste()
    if (maus && !fertig && index === vorher + 1)
      folge1474 = { seite:index, zeit:e.timeStamp }
  }
  const weiter = knopf(fuss, 'comic-weiter', weiter1474, 'Enter')
  const start = element(weiter, 'span', '')
  element(weiter, 'kbd', '', 'Enter ↵')

  function drucken() {
    const en = sprache === 'en', ende = index === letzte
    const l = Number(en)
    const w = offen ? { ...wahl, [nr]: antwort } : wahl
    const seite = davor[index]
    const nr857 = index < 0 ? 11 : nr
    const buch = seite ? {
      titel: seite[2 + l],
      bilder: seite[4].map(([wer, de, englisch]) => ({
        wer: en ? ({ Du: 'You', 'Herr Seidel': 'Mr Seidel' }[wer] || wer) : wer, text: en ? englisch : de
      }))
    } : kapitel(nr857, sprache, w)
    const name = seite ? seite[0] : einband(nr857, w)
    if (!seite && nr857 === 4 && name === '04' && w[3] === 0) {
      const dose1164 = buch.bilder[0]
      if (dose1164.wer === '' && dose1164.motiv === 'boxen' &&
          dose1164.text === (en
            ? 'At Globe, Mina holds the coffee tin to my ear. I play along. “Hello?”'
            : 'Im Globe hält mir Mina die alte Kaffeebüchse ans Ohr. Ich spiel mit. „Hallo?“')) {
        dose1164.text = en ? dose1164.text.replace('to my ear', 'to her ear')
                           : dose1164.text.replace('hält mir Mina', 'hält sich Mina')
      }
    }
    // Nur ein Blatt vorausladen, bei offener Wahl erst nach der Eingabe.
    // Beim Zurückblättern das vorangehende Bild wiederverwenden.
    const davorName = davor[index - 1]?.[0]
    const danach = index === letzte || !gewaehlt ? null : davor[index + 1]?.[0] || einband(nr, w)
    for (const alt of streifen.keys()) {
      if (alt !== name && alt !== davorName && alt !== danach) vergesse(alt)
    }
    if (foto?.dataset.blatt !== name) ladeBild(name, true)
    if (danach) ladeBild(danach, false)
    const platz857 = index < 0 ? ROUTE[11] : ort
    const ortName = platz857.club && platz857.club !== platz857.name && !platz857.name.startsWith(platz857.club)
      ? platz857.club + '  ·  ' + platz857.name : platz857.name
    const scheune2214 = nr === 0 && zusatz === 2
    const hier = scheune2214 && name === 'b01' ? (en ? 'Behind the Barn · after night one' : 'Hinter der Scheune · nach Abend eins')
      : scheune2214 && name === 'w1' ? (en ? 'Our kitchen · before night two' : 'WG-Küche · vor Abend zwei')
      : name === 'p1' ? (en ? 'Our kitchen' : 'WG-Küche')
      : name === 'p2' ? (en ? 'At the window' : 'Am Fenster')
      : name === 'x1' ? (en ? 'Behind the Barn' : 'Hinter der Scheune') : seite && (seite[1] || ortDerSeite(nr, sprache, zusatz))
    const ortTitel = schluss && index >= 0 ? (en ? 'Epilogue' : 'Nachspiel')
      : en && platz857.nameEn ? platz857.nameEn : ortName
    const hinweis = offen && !ziel ? (en ? '  ·  Preview' : '  ·  Vorschau') : ''
    const ortsangabe = rueckblick ? (en ? 'Flashback' : 'Rückblick') : 'Berlin'
    ortzeile.textContent = ortsangabe + '  /  ' + (name === 'x3' && nr === 3 && zusatz === 2 ? (en ? 'Elise Indoor · later at Waterbridge' : 'Elise Indoor · später im Waterbridge') : hier || ortTitel) + hinweis
    titel.textContent = buch.titel
    const tragen886 = nr === 9 && name === 'b09' && w?.[7] === 0
    buch.bilder.forEach((bild, i) => {
      if (tragen886 && i === 2 && bild.wer === '' && bild.text === (en
        ? 'Karo reaches for the first speaker. This time I’m there. At the other end.'
        : 'Karo greift nach der ersten Box. Diesmal bin ich da. Am anderen Ende.')) {
        zeichne[i]({ ...bild, text: en
          ? 'Karo reaches for the first speaker. I take the other end.'
          : 'Karo greift nach der ersten Box. Ich pack am anderen Ende an.' })
      } else if (scheune2214 && name === 'w2' && i === 1 && bild.wer === '' &&
          buch.bilder[0].wer === (en ? 'You' : 'Du') && buch.bilder[2]?.wer === 'Lou' &&
          bild.text === (en
            ? 'Mr Seidel’s guest has brought a guest of his own. It’s Lou. She knows who books the DJs at Elise.'
            : 'Herr Seidels Gast hat Lou mitgebracht. Sie kennt die Leute, die für die Elise die DJs buchen.')) {
        const tanz2443 = en
          ? 'Mr Seidel’s guest introduces Karo to his plus one, Lou. She knows who books DJs at Elise.'
          : 'Herr Seidels Gast stellt Karo sein Plus One vor. Lou weiß, wer für die Elise DJs bucht.'
        zeichne[i]({ ...bild, text: tanz2443 })
      } else zeichne[i](bild)
    })
    blatt.dataset.seite = String(wieder ? 1 : index + 1 - anfang857)
    const jetztWaehlen = offen && index === wahlseite
    blatt.dataset.frage = jetztWaehlen ? 'ja' : 'nein'
    fragen.hidden = !jetztWaehlen
    antworten.forEach(({ b }, i) => {
      b.hidden = fragen.hidden
      b.setAttribute('aria-pressed', String(gewaehlt && i === antwort))
    })
    vor.disabled = wieder || index === anfang857
    zahl.textContent = wieder ? '1 / 1' : (index + 1 - anfang857) + ' / ' + (letzte + 1 - anfang857)
    sprung.hidden = ende || rueckblick || jetztWaehlen && !gewaehlt
    start.textContent = jetztWaehlen && !gewaehlt ? (en ? 'Choose 1 or 2' : 'Wähle 1 oder 2')
      : !ende ? (en ? 'Next' : 'Weiter')
      : rueckblick ? (en ? 'On to KissKat' : 'Weiter zum KissKat')
      : !ziel ? (en ? 'Close' : 'Schließen')
      : nr === 0 && name === 'p5' && ziel.zumToncheck === true ? (en ? 'Soundcheck' : 'Zum Toncheck')
      : name === 'x1' ? (en ? 'Play the meadow' : 'Auf der Wiese spielen')
      : name === 'x2' ? (en ? 'Play Elise' : 'In der Elise spielen')
      : nr === 3 ? (en ? 'Play Waterbridge' : 'Im Waterbridge spielen')
      : schluss && ziel.geschichte?.bseite ? (en ? 'Play the lights' : 'Licht spielen')
      : (en ? 'Play set' : 'Auflegen')
  }

  function aktualisiereSprache(neu) {
    if (fertig) return
    sprache = neu === 'en' ? 'en' : 'de'
    blatt.lang = sprache
    const en = sprache === 'en'
    const herkunft = el.dataset?.seite
    abbruch.textContent = ['comic', 'karriere', 'hilfe', 'runde'].includes(herkunft)
      ? innenText(sprache, 'titel.' + herkunft) : en ? 'Menu' : 'Menü'
    vorher.textContent = en ? 'Back' : 'Zurück'
    springen.textContent = ziel?.einstieg && nr === 0 && zusatz !== 2 ? (en ? 'Skip intro' : 'Intro überspringen')
      : ziel && !offen && ort.raum === 'sunrise'
      ? en ? 'Play set' : 'Zum Set'
      : en ? 'Skip' : 'Überspringen'
    for (const b of spracheKnopf) b.setAttribute('aria-pressed', String(b.lang === sprache))
    if (offen) {
      const auswahl = angebot(nr, sprache, wahl)
      frage.textContent = auswahl.frage
      antworten.forEach(({ text }, i) => { text.textContent = auswahl.antworten[i] })
    }
    drucken()
    if (antworten.some(({ b }) => b === document.activeElement)) zeigeFrage()
  }

  function auf(i) {
    if (fertig || wieder || i < anfang857 || i > letzte || i === index) return
    index = i
    if (gewaehlt && index >= 0) marke.merke(index, antwort)
    drucken()
    umgeblaettert?.(index)
    // Zurück aus der Vorschau bleibt die korrigierbare Antwort bei Weiter.
    blatt.scrollTop = fragen.hidden ? 0 : blatt.scrollHeight
    weiter.focus({ preventScroll: true })
  }
  function naechste() {
    if (!fragen.hidden && !gewaehlt) return frageZeigen()
    // Beim ersten Weiter müssen auch Leser ohne Kenntnis der Ziffern
    // die Frage sehen. Nur einmal anhalten, auch bei sehr großer Schrift.
    if (!fragen.hidden && !frageBedient && blatt.getBoundingClientRect) {
      const sicht = blatt.getBoundingClientRect()
      const verdeckt = [frage, ...antworten.map(a => a.b)].some(e => {
        const r = e.getBoundingClientRect()
        return r.top < sicht.top - 1 || r.bottom > sicht.bottom + 1
      })
      if (verdeckt) {
        frageBedient = true
        blatt.scrollTop = blatt.scrollHeight
        antworten[antwort].b.focus({ preventScroll: true })
        return zeigeFrage()
      }
    }
    if (index < letzte) auf(index + 1)
    else beenden(true)
  }
  function frageZeigen() {
    // Auch das nächste Enter muss neutral bleiben. Eine Antwort erhält
    // erst auf Tab, Pfeil hoch/runter oder direkte Auswahl den Fokus.
    if (index !== wahlseite) auf(wahlseite)
    weiter.focus({ preventScroll: true })
    zeigeFrage()
  }
  function auslassen() {
    if (!gewaehlt) return frageZeigen()
    if (ziel && offen) auf(letzte)
    else beenden(true)
  }
  function zeigeFrage() {
    if (!fragen.hidden) fragen.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }
  function waehle(i) {
    if (!offen || fertig || index !== wahlseite) return
    frageBedient = gewaehlt = true
    antwort = i
    marke.merke(index, antwort)
    drucken()
    antworten[i].b.focus({ preventScroll: true })
    zeigeFrage()
  }
  function aufraeumen() {
    fertig = true
    signal?.removeEventListener('abort', aufraeumen)
    for (const name of streifen.keys()) vergesse(name)
    blatt.remove()
  }
  function beenden(abgeschlossen) {
    if (fertig) return
    if (abgeschlossen && ziel && offen && (!gewaehlt || index !== letzte)) return frageZeigen()
    aufraeumen()
    // Beim Aufbruch können Lichtfrage und Laden noch abgebrochen werden.
    // Erst das geöffnete Tor darf die Lesestelle der Kampagne löschen.
    if (abgeschlossen && !ziel && (nr !== 11 || fertig857 === true)) marke.loesche()
    const spielen = abgeschlossen && !!ziel
    if (spielen && offen) ende(true, { nr, antwort })
    else ende(spielen)
  }
  function tab(rueck) {
    if (fertig) return
    const alle = [...knoepfe.keys()].filter(b => !b.hidden && !b.disabled)
    const i = alle.indexOf(document.activeElement)
    alle[(i + alle.length + (rueck ? -1 : 1)) % alle.length].focus()
  }
  function taste(k, code) {
    if (fertig) return
    if (k === 'Escape') return beenden(false)
    if (k === 'PageDown' || k === 'PageUp') {
      blatt.scrollTop += blatt.clientHeight * (k === 'PageDown' ? .85 : -.85)
      return
    }
    if ((k === 's' || k === 'S' || code === 'KeyS') && (!sprung.hidden || !gewaehlt)) return auslassen()
    if (offen && index === wahlseite) {
      if (k === '1' || code === 'Digit1' || code === 'Numpad1') return waehle(0)
      if (k === '2' || code === 'Digit2' || code === 'Numpad2') return waehle(1)
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        const fokus = antworten.findIndex(a => a.b === document.activeElement)
        const i = fokus >= 0 ? 1 - fokus : k === 'ArrowDown' ? 0 : 1
        antworten[i].b.focus({ preventScroll: true })
        return zeigeFrage()
      }
    }
    if (k === 'ArrowLeft') return auf(index - 1)
    if (k === 'ArrowRight' && index < letzte) return naechste()
    if (k === 'Enter' || k === ' ') {
      const fokus = document.activeElement
      if (gewaehlt && k === 'Enter' && fokus === antworten[antwort]?.b) return naechste()
      if (knoepfe.has(fokus) && !fokus.hidden && !fokus.disabled) return knoepfe.get(fokus)()
      naechste()
    }
  }

  if (signal?.aborted) aufraeumen()
  else {
    signal?.addEventListener('abort', aufraeumen, { once: true })
    aktualisiereSprache(sprache)
    weiter.focus({ preventScroll: true })
  }
  return { art: 'comic', zusatz, taste, tab, aktualisiereSprache, get index() { return index },
    get foto() { return foto }, get antwort() { return !gewaehlt ? undefined : offen ? antwort : wahl?.[nr] },
    uebergeben(tor) {
      speicher?.uebernahme?.(tor)
      marke.loesche()
    } }
}
