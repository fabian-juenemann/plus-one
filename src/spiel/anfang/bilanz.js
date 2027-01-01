import { speichereSprache } from './sprache.js'
import { clubszene } from './clubszene.js'
import { clubdruck } from './sammlung.js'
import { kapitel } from './buch.js'

// Ein letzter Blick nach dem Abspann. Die Fassung vom Pult bleibt erhalten,
// auch wenn man am Plakat später die Sprache oder den Spielstand wechselt.
function blick(raum, wahl, wechsel, en) {
  const s = (de, englisch) => en ? englisch : de
  switch (raum) {
    case 'barn': return wechsel ? [
      s('Mina nimmt meine linke Hand und hebt sie an.', 'Mina takes my left hand and lifts it up.'),
      s('Sie dreht sich im feuchten Gras. Diesmal seh ich hin.', 'She spins in the damp grass. This time I’m watching.')] : [
      s('Mina dreht sich noch mal im feuchten Gras.', 'Mina spins again in the damp grass.'),
      s('Diesmal seh ich, wie sie sich auf die Lippe beißt.', 'This time I catch her biting her lip.')]
    case 'elise-indoor': return [
      s('Mina faltet den Zettel mit meinem Ziel.', 'Mina folds the note with my goal on it.'),
      s('„Den heb ich auf.“', '“I’m keeping this.”')]
    case 'elise-yard': return [
      s('Karo dreht den Flyer um.', 'Karo turns the flyer over.'),
      s('„Wo würdest du meinen Namen hinsetzen?“', '“Where would you put my name?”')]
    case 'waterbridge': return wahl[3] === 1 ? [
      s('Am nächsten Morgen zieht Mina das Klebeband von der Rolle.', 'The next morning Mina pulls out a strip of tape.'),
      s('Ich halt ihr das lose Ende fest.', 'I hold the loose end for her.')] : [
      s('Mina legt am Fenster ihre Hand an die Scheibe.', 'Mina puts her hand on the window.'),
      s('Ich leg meine daneben. Unter uns zieht die Spree vorbei.', 'I put mine next to hers. The river slips past below us.')]
    case 'globe': return wahl[3] === 1 ? [
      s('Mina reicht mir das geflickte Kabel.', 'Mina hands me the patched cable.'),
      s('„Morgen um neun“, sag ich. „Mit Frühstück.“', '“Nine tomorrow,” I say. “I’ll bring breakfast.”')] : [
      s('„Ich dachte, du schleifst meinen Abdruck noch weg“, sag ich. Mina streicht über die Delle.', '“I thought you’d sand out my thumbprint,” I say. Mina runs a finger over the dent.'),
      s('„Dann sieht doch keiner mehr, dass wir die zusammen gebaut haben.“', '“Then how would anyone know we built them together?”')]
    case 'trezor': return [
      s('Ich klopf zweimal ans Gitter. Minas Ring antwortet.', 'I tap the bars twice. Mina’s ring taps back.'),
      s('Karo pfeift. Beim letzten Ton müssen wir alle lachen.', 'Karo whistles. The last note makes us all laugh.')]
    case 'rombus': return [
      s('Karo dreht die Platte in der Hülle um.', 'Karo turns the record over in its sleeve.'),
      s('„Wartet. Ich will meinen Pfiff noch mal hören.“', '“Wait. I want to hear my whistle again.”')]
    case 'housegarden': return wahl[7] === 1 ? [
      s('Ich streich mit dem Finger über die Gästeliste von Westlicht.', 'I run a finger down Westlicht’s guest list.'),
      s('„Karo · +1“. Ohne sie gäb’s den Abend bei Lou gar nicht.', '“Karo · +1”. Without her there’d be no night at Lou’s.')] : [
      s('Karo schiebt mir das Stempelkissen rüber.', 'Karo slides the ink pad over to me.'),
      s('„Du machst die Tür. Dann kann ich spielen.“', '“You take the door. That means I can play.”')]
    case 'kstreet': return wahl[7] === 1 ? [
      s('Karo steckt den Schlüssel ein.', 'Karo pockets the key.'),
      s('Ich stell den Wecker. Sonntag, fünf Uhr. Für den Abbau.', 'I set my alarm. Sunday, five in the morning. For load-out.')] : [
      s('Karo zeigt auf den verwischten Stempelabdruck.', 'Karo points at the smudged stamp.'),
      s('„An der Tür hast du besser getanzt als alle drin.“', '“You danced better at the door than anyone inside.”')]
    case 'kisskat': return wahl[7] === 1 ? [
      s('Karo pfeift den letzten Ton noch einmal.', 'Karo whistles the last note again.'),
      s('Die Platte steht schon still.', 'The record has already stopped.')] : [
      s('Die ganze Bar klopft zweimal.', 'The whole bar taps twice.'),
      s('Mina antwortet auf meinem Handrücken.', 'Mina taps her answer on my hand.')]
    case 'berghall': return wahl[10] === 1 ? [
      s('Mina zeichnet ein Fenster in die Luft.', 'Mina draws a window in the air.'),
      s('Ich weiß, wo ich gleich hingucke.', 'I know where to look.')] : [
      s('Mina macht die Plattentasche auf.', 'Mina opens her record bag.'),
      s('Eine Ecke guckt schon seit Dienstag raus.', 'One corner’s been sticking out since Tuesday.')]
    case 'sunrise': return wahl[10] === 1 ? [
      s('Mina legt mir beide Hände auf die Schultern.', 'Mina puts both hands on my shoulders.'),
      s('„Jetzt drehst du dich.“', '“Your turn to spin.”')] : [
      s('Ich schieb Mina die nächste Platte hin.', 'I slide the next record over to Mina.'),
      s('Bei vier verzieh ich auch den Mund.', 'On four, I pull the same face.')]
    default: return wechsel ? [
      s('Mina tippt erst links, dann rechts.', 'Mina taps left, then right.'),
      s('„So hast du das gemacht.“', '“That’s how you did it.”')] : [
      s('Mina reicht mir das Kabel.', 'Mina hands me the cable.'),
      s('Wir wickeln es zusammen auf.', 'We wind it up together.')]
  }
}

const bestaetigt = b => b.regulaer === true && b.letzte === true && b.applaus === true &&
  b.ergebnis?.regulaer === true

// Der Stand des Clubs ist eine Zugabe. Die Einladung und das Nachspiel
// behalten ihre eigene Zeile, auch beim dritten Set auf dem ersten Floor.
function clubstand(ort, k, neu, en) {
  if (!ort?.club) return ''
  if (neu) return 'Resident · ' + ort.club + (k.alleResident
    ? en ? '   /   Encore · B-side' : '   /   Zugabe · B-Seite'
    : en ? '   /   New in “My flyers”' : '   /   Neu bei „Meine Flyer“')
  if (ort.gemeistert || !Number.isInteger(ort.clubSets)) return ''
  const offen = k.orte.filter(v => ort.clubOffen?.includes(v.raum))
    .map(v => en && v.nameEn || v.name).join(' · ')
  const stand = ort.clubSets < 3 ? ort.clubSets + (en ? '/3 sets' : '/3 Sets') : ''
  return [en ? 'Optional residency' : 'Residency auf Wunsch', ort.club, stand,
    offen && (en ? 'Still to play · ' : 'Noch offen · ') + offen].filter(Boolean).join('   /   ')
}

export function bilanzText({ beleg, heft, karte, sprache }, lang) {
  const en = lang === 'en', s = (de, englisch) => en ? englisch : de
  const { raum, ergebnis: e } = beleg, k = karte(lang)
  const ort = k.orte.find(v => v.raum === raum)
  const name = v => en && v?.nameEn || v?.name
  const ganz = bestaetigt(beleg)
  const club = ganz ? clubstand(ort, k, e.resident, en) : ''
  // Die Meldung nennt den Stand NACH dem Auftritt, auch wenn ein
  // Wiederbesuch in einem anderen Raum den nächsten Schritt offen lässt.
  if (e?.plus && (raum === 'barn' || raum === 'elise-indoor')) {
    const wiese = raum === 'barn', nr = wiese ? 1 : 2
    const ortname = name(ort)
    if (e.plus === nr || e.ruf && e.plus === nr + 1) {
      const kopf = s('Crewabend ', 'Crew night ') + nr + '/2  ·  ' + ortname
      if (!ganz || !e.ruf) return {
        kopf, club,
        geste: wiese ? s('Mina hält den Griff der Box.', 'Mina holds the speaker by its handle.')
          : s('Karo legt den Flyer auf das Pult.', 'Karo lays the flyer on the decks.'),
        antwort: s('„Noch mal. Wir drei.“', '“One more time. All three of us.”'),
        weg: ortname,
        ziel: !ganz ? s('Spiel bis zum letzten Ton und zum Applaus.', 'Play through the last note and the applause.')
          : s('In zwei Dritteln je 12 Buchstaben mit Wechsel.', 'In two thirds, type 12 letters with a change in each.')
      }
      const [geste, antwort] = wiese ? [
        s('Karo stellt die Kaffeebüchse zurück auf die Box.', 'Karo puts the coffee tin back on the speaker.'),
        s('Der Deckel hüpft. Diesmal tanzt die ganze Wiese mit.', 'The lid jumps. This time the whole meadow dances with it.')] : [
        s('Mina hält den Finger über der Stopptaste.', 'Mina’s finger hovers over the stop button.'),
        s('„Warte. Ich will uns noch lachen hören.“', '“Wait. I want to hear us laughing on there.”')]
      return { kopf, club, geste, antwort,
        weg: wiese ? s('Crewabend 2/2 im Hauptmenü', 'Crew night 2/2 in the main menu')
          : s('Einladung im Hauptmenü', 'Invitation in the main menu'),
        ziel: wiese ? 'Elise Indoor' : 'Waterbridge' }
    }
  }
  const zweiteWiese = ganz && raum === 'barn' && !e.zweiterBarn &&
    (e.einladung === 'Elise Indoor' || k.barn === 2 && ort?.nr === k.ruf?.bis)
  const [geste, antwort] = zweiteWiese
    ? [s('Karo kommt außer Atem ans Pult.', 'Karo comes up to the decks, out of breath.'),
       s('„Ein ganzes Set. Ich hab ein ganzes Set durchgetanzt.“', '“A whole set. I danced the whole set.”')]
    : ganz && raum === 'sunrise' && e.schluss === true && k.buch.wahl[10] === 0
      ? [s('Mina und ich wechseln uns ab.', 'Mina and I take turns.'),
         s('Bei vier schau ich zu ihr rüber.', 'On four, I look over at her.')]
      : ganz ? blick(raum, k.buch.wahl, heft.wechsel, en) : blick('', {}, heft.wechsel, en)
  const kopf = [name(ort), ganz ? s('Nach dem Applaus', 'After the applause') :
    s('Ausklang', 'Closing time')].filter(Boolean).join('  ·  ')
  const zeile = (weg, ziel) => ({ kopf, club, geste, antwort, weg, ziel })
  if (ganz && raum === 'sunrise' && e.schluss === true) return {
    ...zeile(s('Kapitel 13', 'Chapter 13'), kapitel(12, lang, k.buch.wahl).titel),
    nachspiel: true, platte: s('Deine Platte liegt bei „Meine Flyer“.', 'Your record is in “My flyers”.')
  }
  if (ganz && raum === 'barn' && e.zweiterBarn === true)
    return zeile(s('Zweiter Abend im Hauptmenü', 'Second night in the main menu'), name(ort))
  const einladung = s('Einladung im Hauptmenü', 'Invitation in the main menu')
  if (ganz && e.einladung) return zeile(einladung, e.einladung)
  const karriere = s('Karriere', 'Career')
  if (ganz && e.fertig) return zeile(karriere, s('Kapitel 13 im Comic · Deine Platte bei „Meine Flyer“',
    'Chapter 13 in the comic · Your record in “My flyers”'))
  if (e?.lernziel && !e.lernziel.erreicht) {
    const probe = e.ziel === 'sunrise' && !e.ueben
    if (probe) return zeile(karriere, s('Generalprobe', 'Dress rehearsal'))
    const ziel = k.orte.find(v => v.raum === e.ziel)
    const tipp = lang === sprache ? e.hinweis : ziel?.lernziel?.hinweis
    return zeile(s('Zum Üben', 'To practise'), tipp || e.ueben?.toUpperCase() || karriere)
  }
  if (!ganz) return zeile(name(ort) || karriere, s('Spiel bis zum letzten Ton und zum Applaus.',
    'Play through the last note and the applause.'))
  const weiter = k.naechster
  // Das Hauptmenü nennt den Eintrag bis zum ersten Besuch „Einladung“,
  // auch nach einer weiteren Buchung im bisherigen Club.
  if (weiter && !weiter.besucht) return zeile(k.begonnen ? einladung : karriere, name(weiter))
  if (e.hinweis) {
    if (sprache === lang) return zeile(karriere, e.hinweis)
    if (k.ruf?.gut) return zeile(karriere, s('Spiele 12 Buchstaben mit einem Wechsel bis zum Applaus.',
      'Play 12 letters with a change before the applause.'))
    if (ort?.nr === k.ruf?.bis) return zeile(karriere, s('Spiele in zwei Dritteln des Sets je 12 Buchstaben mit einem Wechsel.',
      'Play 12 letters with a change in two different thirds of the set.'))
  }
  return zeile(karriere, name(weiter) || name(ort))
}

// Vor der normalen Spieleingabe am selben Tor anmelden. Dessen Abbruchsignal
// entfernt den Listener. Erst der Abspann gibt diesem Dialog die Tasten.
export function bilanz({ addEventListener, zurueck, speichere = speichereSprache,
                         dialog = fenster, szene = clubszene, jetzt = () => performance.now(), ...daten }) {
  let tafel, abend, leben, belegt = false, vorbei = false, wartet = false, fehler = false
  let nachspiel = false, sichtbarAb = 0
  let lang = daten.sprache
  function zeige() {
    const text = bilanzText(daten, lang)
    nachspiel = text.nachspiel === true
    tafel.zeige(text, lang, fehler)
  }
  function wechsel(neu) {
    if (wartet || vorbei || !tafel) return
    lang = neu
    speichere(lang)
  }
  function sprache() {
    if (wartet || vorbei || !tafel || abend) return
    wechsel(lang === 'en' ? 'de' : 'en')
    zeige()
  }
  async function heim(lesen = false) {
    if (wartet || vorbei || !tafel) return
    wartet = true
    let ok
    const b2252 = daten.beleg
    const spaeter2252 = !lesen && !fehler && b2252?.raum === 'sunrise' &&
      bestaetigt(b2252) && b2252.ergebnis.schluss === true
    try { ok = await zurueck(lesen && nachspiel, spaeter2252) } catch { ok = false }
    if (vorbei) return
    if (ok) return ende()
    wartet = false
    fehler = true
    zeige()
  }
  // Ein zweiter Druck auf „Weiter“ am Flyer darf die gerade eingeblendete
  // Seite nicht gleich mitnehmen. Esc bleibt auch in der Blende frei.
  function bestaetige(lesen) {
    if (jetzt() >= sichtbarAb) heim(lesen)
  }
  function ende() {
    vorbei = true
    leben?.abort()
    abend?.schliesse()
    abend = null
    tafel?.ende()
    tafel = null
  }
  addEventListener('keydown', e => {
    if (!belegt || vorbei || ['F9', 'ArrowUp', 'ArrowDown', 'ArrowLeft'].includes(e.code)) return
    e.stopImmediatePropagation()
    if (e.altKey || e.ctrlKey || e.metaKey || e.key === 'Tab') return
    if (e.key === ' ' && !abend && !e.repeat && !wartet && tafel?.knopfAktiv?.()) return
    e.preventDefault()
    if (!tafel || e.isComposing || e.repeat || wartet) return
    if (abend) return abend.taste(e.key, e.code)
    if (e.key === 'F2' || e.key === 'Enter' && tafel.spracheAktiv()) sprache()
    else if (e.key === 'Escape') heim()
    else if (e.key === 'Enter') bestaetige(!tafel.menueAktiv?.())
  }, true)
  return {
    async auf(beleg, schliesse) {
      if (belegt || vorbei) return
      belegt = true
      daten.beleg = beleg
      try { await schliesse() } catch { fehler = true }
      if (vorbei) return
      tafel = dialog(() => bestaetige(false), sprache, () => bestaetige(true))
      const club = bestaetigt(beleg) && beleg.ergebnis.resident
      if (club) {
        leben = new AbortController()
        abend = szene({ club, name: daten.name, karte: daten.karte(lang), sprache: lang,
          zuMina2015: club === 'Berghall' && beleg.raum === 'sunrise' && beleg.ergebnis.schluss === true,
          signal: leben.signal, wechsel, clubdruck, ende: direkt => {
            if (vorbei || !abend) return
            abend = null
            if (direkt) return heim()
            sichtbarAb = jetzt() + 350
            zeige()
          } })
        if (abend) return
      }
      zeige()
    },
    ende
  }
}

function fenster(heim, sprache, lesen) {
  const d = document.createElement('dialog')
  d.className = 'letzter-blick'
  d.setAttribute('aria-labelledby', 'blick-kopf blick-antwort')
  d.setAttribute('aria-describedby', 'blick-geste blick-weg blick-platte blick-club')
  d.innerHTML = `<article>
    <header id="blick-kopf"></header>
    <p id="blick-geste"></p>
    <h1 id="blick-antwort"></h1>
    <p id="blick-weg"><span></span> <strong></strong></p>
    <p id="blick-platte"></p>
    <p id="blick-club"></p>
    <p role="alert"></p>
    <footer><button type="button"></button><button type="button"></button><button type="button"></button></footer>
  </article>`
  const [weiter, plakat, f2] = d.querySelectorAll('button')
  weiter.onclick = lesen
  plakat.onclick = heim
  f2.onclick = sprache
  d.addEventListener('cancel', e => { e.preventDefault(); heim() })
  return {
    zeige({ kopf, geste, antwort, weg, ziel, club, platte, nachspiel }, lang, fehler) {
      const en = lang === 'en'
      d.lang = lang
      d.querySelector('header').textContent = kopf
      d.querySelector('#blick-geste').textContent = geste
      d.querySelector('h1').textContent = antwort
      d.querySelector('span').textContent = weg
      d.querySelector('strong').textContent = ziel
      d.querySelector('#blick-platte').textContent = platte || ''
      d.querySelector('#blick-club').textContent = club
      d.querySelector('[role=alert]').textContent = fehler
        ? en ? 'Could not save. Try again.' : 'Speichern fehlgeschlagen. Versuch es noch einmal.' : ''
      weiter.hidden = !nachspiel
      weiter.textContent = en ? 'Back to Mina   ·   Enter' : 'Zu Mina   ·   Enter'
      plakat.textContent = (en ? 'Main menu' : 'Hauptmenü') + (nachspiel ? '   ·   Esc' : '   ·   Enter / Esc')
      f2.textContent = en ? 'F2   Deutsch' : 'F2   English'
      f2.lang = en ? 'de' : 'en'
      if (!d.open) { document.body.append(d); d.showModal() }
      const primaer = nachspiel ? weiter : plakat
      primaer.focus({ preventScroll: true })
    },
    knopfAktiv: () => d.contains(document.activeElement),
    menueAktiv: () => document.activeElement === plakat,
    spracheAktiv: () => document.activeElement === f2,
    ende() { d.close(); d.remove() }
  }
}
