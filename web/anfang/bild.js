/** Das Plakat steht. Nur Auswahl, Anschlag, Foto, Sprache oder Fenstergröße
 * machen einen neuen Abzug. Die Treffflächen sind echte Schalter. */
import { TITEL, RUSS, PAPIER, GELB, LEISE, druckstock } from './druck.js'
import { seitentitel, zahlen, trifft, uebung, reihe, finger } from './menue.js'
import { uebersetzer } from './sprache.js'
import { RAEUME } from '../raumliste.js'

const mono = 'Consolas, "Liberation Mono", monospace', fett = 'Arial, "Liberation Sans", sans-serif'
function ort(m, raum) {
  if (typeof m.raumtitel === 'function') return m.raumtitel(raum)
  const ziel = RAEUME.find(r => r.raum === raum)
  return (m.sprache === 'en' && ziel?.nameEn) || ziel?.name || ''
}
export function mass(b, h) {
  const klein = Math.max(26, h * .024), wort = Math.max(48, Math.min(h * .0515, b * .033))
  const links = Math.round(b * (b <= 1150 ? .49 : b <= 1500 || h <= 900 ? .39 : .36))
  return { b, h, links, klein, wort, kopf: Math.round(h * .34), rand: Math.round(b * (b > 1500 ? .025 : .02)) }
}
function beschriftung(m, titel, u) {
  const s = m.seite
  if (['ort', 'takt', 'endlos', 'zahlen'].includes(s)) return ort(m, m.raum)
  if (s === 'nacht') return m.marke.text
  if (s === 'buch' && m.marke || s === 'eintrag') return ort(m, m.raum) || u.t('druck.buch')
  if (s === 'einstellungen') return ({
    licht: u.t('druck.licht'),
    bildbreite: u.sprache === 'en' ? 'Graphics' : 'Grafik',
    layout: u.t('druck.layout'),
    sprache: u.t('druck.sprache'),
    ohneKombo: u.t('druck.ohneKombo'),
    ohneLichter: u.t('druck.ohneLichter')
  })[m.f.id] ?? u.t('druck.klang')
  if (['hilfe', 'bedienung', 'finger'].includes(s)) return u.t('druck.hilfe')
  if (s === 'runde') return u.t('druck.runde')
  if (['neu', 'spieler', 'umbenennen', 'frage'].includes(s)) return u.t('druck.wer')
  return titel
}
export function kontext(m, u) {
  const s = m.seite, id = m.f.id, w = m.weiter
  const stand = a => [u.wochentag(a?.tag), ort(m, a?.raum), a?.uhr].filter(Boolean).join(' · ')
  if (m.f.fehler && ['start', 'ort', 'endlos', 'takt', 'zahlen', 'eintrag'].includes(s)) return m.f.fehler
  if (['ort', 'endlos', 'takt', 'zahlen', 'eintrag'].includes(s) && m.istGesperrt?.(m.raum)) {
    return m.sperrInfo(m.raum)
  }
  if (s === 'start') {
    if (m.f.extra) return u.t(m.f.extra === 'endlos' ? 'kontext.start.extraEndlos' : 'kontext.start.extraMarathon')
    if (m.f.abend) return u.t('kontext.start.abend', { name: m.stand.abende.find(a => a.wort === m.f.abend).name })
    const gesperrt = m.stand.orte.filter(o => o.gesperrt).length
    return ({
      tutorial: u.t(m.stand.uebt ? 'kontext.start.tutorialUebt' : 'kontext.start.tutorialNeu'),
      soundcheck: u.t('kontext.start.soundcheck'),
      weiter: w.art === 'marathon' ? stand(w) : !w.fortsetzen && m.stand.amPult ? u.t('kontext.start.weiterAmPult') : '',
      nacht: u.t(m.gefuehrt && !m.frei2944 ? 'kontext.start.touren' : 'kontext.start.nacht'),
      ort: gesperrt ? u.t('kontext.start.ortFortschritt', { offen: m.stand.orte.length - gesperrt, gesamt: m.stand.orte.length }) : u.t('kontext.start.ort'),
      endlos: u.t('kontext.start.endlos'),
      marathon: m.stand.marathon ? stand(m.stand.marathon) : u.t('kontext.start.marathon'),
      takt: u.t('kontext.start.takt'),
      buch: u.t('kontext.start.buch'),
      hilfe: u.t('kontext.start.hilfe'),
      einstellungen: u.t('kontext.start.einstellungen'),
      spieler: u.t('kontext.start.spieler')
    })[id]
  }
  if (s === 'einstellungen') return ({
    licht: u.t('einstellungen.kontext.licht'),
    bildbreite: u.sprache === 'en' ? 'Applies next time you start at the decks. Text on the board stays the same.' : 'Beim nächsten Start am Pult. Die Schrift auf der Tafel bleibt gleich.',
    laut: u.t('einstellungen.kontext.laut'),
    koerper: u.t('einstellungen.kontext.koerper'),
    raum: u.t('einstellungen.kontext.raum'),
    anlage: u.t('einstellungen.kontext.anlage'),
    ohneLichter: u.t('einstellungen.kontext.ohneLichter'),
    ohneKombo: u.t('einstellungen.kontext.ohneKombo'),
    layout: u.t(m.v.layout === 'de' ? 'einstellungen.kontext.layoutDe' : 'einstellungen.kontext.layoutUs'),
    sprache: u.t(m.v.sprache === 'de' ? 'einstellungen.kontext.spracheDe' : 'einstellungen.kontext.spracheEn')
  })[id]
  if (s === 'endlos') return u.t('orte.endlosKontext')
  if (s === 'takt') return u.t('orte.taktKontext')
  if (s === 'ort' && m.frei2944 === true) return u.sprache === 'en' ? 'Use ↑ ↓ or type a room name. No story progress.' : 'Mit ↑ ↓ wählen oder Namen tippen. Kein Story-Fortschritt.'
  if (s === 'ort') return u.t('orte.minuten', { minuten: RAEUME.find(r => r.raum === m.raum).minuten })
  if (s === 'zahlen') return u.t(m.f.blatt ? 'orte.zahlenBlatt1' : 'orte.zahlenBlatt0')
  if (s === 'nacht') {
    const ab = m.stand.abende.find(a => a.wort === id)
    return ab ? u.abendZeile(ab) : u.t('modi.standardZeile')
  }
  if (s === 'buch' && m.marke) return m.stand.buch[+id]?.platte
  if (s === 'spieler') {
    if (id === 'neu') return u.t('spieler.kontextNeu')
    if (id === 'umbenennen') {
      const o = m.gaeste.find(g => g.namenlos)
      return o ? u.t('spieler.kontextUmbenennen', { name: o.name }) : ''
    }
    const g = m.gaeste[+id]
    return g ? (g === m.gast ? u.t('spieler.kontextAktiv') : u.t('spieler.kontextWechsel', { name: g.name })) : ''
  }
  if (s === 'neu') return u.t('spieler.neuKontext')
  if (s === 'umbenennen') return m.f.altName
    ? u.t('spieler.umbenennenKontextMit', { altName: m.f.altName })
    : u.t('spieler.umbenennenKontextOhne')
  return ''
}

export function plakat(c, m, foto, groesse, name = TITEL) {
  const { b, h, links, klein, wort, rand, kopf } = groesse
  const u = uebersetzer(m.sprache)
  const knoepfe = [], s = m.seite, f = m.f, mitte = links - rand * 2
  const feld = (x, y, w, h, label, was, aktiv = false, gesperrt = false) =>
    knoepfe.push(gesperrt ? { x, y, w, h, label, was, aktiv, gesperrt: true } : { x, y, w, h, label, was, aktiv })
  const grund = (x, y, w, h, farbe) => { c.fillStyle = farbe; c.fillRect(x, y, w, h) }
  const schrift = (px, art, dick) => {
    c.font = (dick ? '700 ' : '400 ') + px + 'px ' + art
    c.letterSpacing = (art === fett && dick ? -.05 : -.036) * px + 'px'
  }
  const text = (t, x, y, w, px = klein, farbe = PAPIER, rechts = false, art = mono, dick = false, marke = 0, an = false) => {
    if (!t || w <= 0) return
    schrift(px, art, dick)
    const breite = c.measureText(t).width, faktor = Math.min(1, w / Math.max(1, breite))
    c.save()
    c.translate(x + (rechts ? w - breite * faktor : 0), y)
    c.scale(faktor, 1)
    c.fillStyle = farbe; c.fillText(t, 0, 0)
    if (marke) {
      const bis = c.measureText(t.slice(0, marke)).width
      grund(-1, -.49 * px, bis + 2, px, an ? RUSS : GELB)
      c.beginPath(); c.rect(-1, -px, bis + 2, 2 * px); c.clip()
      c.fillStyle = an ? GELB : RUSS; c.fillText(t, 0, 0)
    }
    c.restore()
  }
  c.save()
  c.textBaseline = 'middle'; c.textAlign = 'left'
  grund(0, 0, b, h, RUSS)
  const rechts = b - links, hohe = h - kopf
  druckstock(c, beschriftung(m, name, u), links, rechts, kopf)
  if (foto && foto.width && foto.height) {
    const k = Math.max(rechts / foto.width, hohe / foto.height), x = links + rechts / 2, y = h - 190 * k
    c.save()
    c.beginPath(); c.rect(links, kopf, rechts, hohe); c.clip()
    c.drawImage(foto, x - foto.width * k / 2, h - foto.height * k, foto.width * k, foto.height * k)
    c.restore()
    const griff = f.griff ?? uebung[f.schritt]
    let anzeige = s === 'start' && f.id === 'weiter' ? m.weiter.uhr : u.t(m.v.sanft ? 'anzeige.sanft' : 'anzeige.voll')
    if (['ort', 'endlos', 'takt', 'zahlen', 'eintrag'].includes(s) && m.istGesperrt?.(m.raum)) anzeige = u.t('gesperrt.anzeige')
    if (s === 'einstellungen') anzeige = m.marke.info
    if (s === 'start' && f.id === 'tutorial') anzeige = 'F  J'
    if (s === 'start' && f.id === 'soundcheck') anzeige = 'L  R'
    if (s === 'runde' || f.griff) anzeige = griff === ' ' ? u.t('anzeige.leer') : griff?.toUpperCase() ?? 'JA'
    const bw = Math.max(112, 122 * k), bh = Math.max(33, 28 * k)
    grund(x - bw / 2, y - bh / 2, bw, bh, '#080705')
    const px = Math.max(26, 22 * k)
    schrift(px, mono, true)
    const w = Math.min(bw - 5, c.measureText(anzeige).width)
    text(anzeige, x - w / 2, y, w, px, '#ffe0a2', false, mono, true)
  }
  if (s === 'start') feld(links, 0, rechts, kopf, u.t('aktion.oeffnen', { text: m.marke.text }), { taste: 'Enter' })
  const info = kontext(m, u) ?? ''
  const zeile = Math.max(44, klein * 1.8)
  const streifen = (t, y, farbe, hinter) => {
    schrift(klein, mono, true)
    const w = Math.min(rechts, Math.ceil(c.measureText(t).width + 1.5 * klein))
    grund(links, y, w, zeile, hinter)
    text(t, links + .75 * klein, y + zeile / 2, w - 1.5 * klein, klein, farbe, false, mono, true)
    return w
  }
  if (info) streifen(info, h - zeile, PAPIER, RUSS)
  if (!['ort', 'nacht', 'endlos', 'zahlen', 'takt'].includes(s)) {
    const y = h - (info ? 2 : 1) * zeile
    const ortstext = 'Berlin · ' + ort(m, m.raum)
    const w = streifen(ortstext, y, RUSS, GELB)
    if (s === 'start') feld(links, y, w, zeile, u.t('aktion.ortWaehlen'), { auf: f.id === 'takt' ? 'takt' : 'ort' })
  }
  const oben = kopf * 92 / 300, unten = Math.max(52, h * .092)
  const kopfzeile = s === 'start' ? u.t('titel.start').toUpperCase() : '← ' + seitentitel(s, m.sprache).toUpperCase()
  const wer = m.frei2944 === true || m.gast?.namenlos === true ? (u.sprache === 'en' ? 'Guest' : 'Gast') : m.stand.name || ''
  const l = Math.min(mitte * (s === 'einstellungen' ? .7 : .57), kopfzeile.length * klein * .61)
  text(kopfzeile, rand, oben / 2, l, klein, GELB, false, mono, true)
  if (s !== 'start') feld(0, 0, rand + l, oben, u.t('aktion.zurueck'), { taste: 'Escape' })
  text(wer, rand + l + 12, oben / 2, mitte - l - 12, klein, PAPIER, true, mono, true)
  if (!m.frei2944 && !['spieler', 'neu', 'umbenennen', 'frage'].includes(s)) feld(rand + l, 0, links - rand - l, oben, u.t('aktion.spielerWechseln'), { auf: 'spieler' })
  let y = oben
  const zeilen = (t, px = klein, farbe = PAPIER, dick = false) => {
    schrift(px, fett, dick)
    let rest = ''
    const zeig = () => { text(rest, rand, y + px * .6, mitte, px, farbe, false, fett, dick); y += px * 1.16 }
    for (const w of t.split(' ')) {
      if (rest && (c.measureText(rest + ' ' + w).width > mitte || rest.length + w.length > 58)) { zeig(); rest = '' }
      rest += (rest ? ' ' : '') + w
    }
    if (rest) zeig()
    y += px * .55
  }
  const aktion = (t, was, px = wort) => {
    const dh = Math.max(48, px * 1.32)
    grund(0, y, links, dh, GELB)
    text(t, rand, y + dh / 2, mitte, px, RUSS, false, fett, true)
    feld(0, y, links, dh, t, was, true); y += dh + klein * .55
  }
  if (s === 'spieler') {
    zeilen(u.t('spieler.frageTitel'), wort, PAPIER, true)
    const hinweis = f.fehler
      || (f.wort ? u.t(f.id === 'neu' ? 'spieler.neuVorschau' : 'spieler.sucheVorschau', { wort: f.wort })
        : m.gaeste.length ? u.t('spieler.suchHinweis') : u.t('spieler.leerHinweis'))
    zeilen(hinweis, klein, f.fehler || f.wort ? GELB : LEISE)
  }
  if (s === 'frage') {
    zeilen(f.name, wort, GELB, true)
    zeilen(u.t('spieler.fragePrompt'))
  }
  if (s === 'eintrag') {
    const n = f.blatt
    zeilen(u.t('buch.meta', { datum: u.datum(n.von, false), minuten: n.minuten ?? 0 }), klein, LEISE)
    if (n.zeile) zeilen(u.t('buch.zitat', { zeile: n.zeile }), Math.max(48, wort * .84), PAPIER, true)
    if (n.platte) zeilen(n.platte)
  }
  const liste = m.liste, platz = h - unten - y, haupt = s === 'start'
  const reiheH = Math.min(kopf * 58 / 300, (platz - (haupt ? h * .062 + 44 : s === 'zahlen' ? 65 : 0)) / Math.max(liste.length, 1))
  const viele = liste.length > 0 && reiheH < 47 && !haupt && s !== 'zahlen'
  const je = viele ? Math.max(1, Math.floor((platz - 54) / 50)) : liste.length
  // Bei langen Spielerlisten bleibt "+ Neuer Spieler" immer als erste Zeile sichtbar.
  const fixNeu = s === 'spieler' && viele && je >= 2 && liste[0]?.id === 'neu'
  const basis = fixNeu ? liste.slice(1) : liste
  const proSeite = fixNeu ? je - 1 : je
  const nr = basis.findIndex(x => x.id === f.id)
  const bezug = nr >= 0 ? nr : fixNeu ? Math.min(Math.max(0, f.anker ?? 0), Math.max(0, basis.length - 1)) : 0
  const von = viele ? Math.floor(bezug / proSeite) * proSeite : 0
  const sichtbar = fixNeu ? [liste[0], ...basis.slice(von, von + proSeite)] : basis.slice(von, von + proSeite)
  const listeY = y
  for (const [i, o] of sichtbar.entries()) {
    const an = f.id === o.id, hoch = viele ? 50 : reiheH
    if (haupt && i === 4) y += h * .021
    if (haupt && i === 7) { y += h * .02; grund(rand, y, mitte, 1, '#625f55'); y += h * .02 }
    if (an) grund(0, y, links, hoch + .35, GELB)
    const zahl = s === 'einstellungen' && zahlen.includes(o.id), nur = s === 'zahlen' && o.info && !o.gesperrt
    const sprung = haupt && o.id === 'takt'
    const ab = o.info ? Math.min(mitte * .44, Math.max(zahl ? klein * 3.2 : 0, klein * .58 * (o.info.length + (sprung ? 2 : 0)))) : 0
    const knopf = Math.max(48, hoch * .74), breit = mitte - ab - (zahl ? knopf * 2 : 0)
    const neuZeile = s === 'spieler' && o.id === 'neu'
    const farbe = an ? RUSS : neuZeile ? GELB : o.gesperrt ? LEISE : PAPIER, leise = an ? RUSS : LEISE
    const pos = y + hoch / 2, linksInfo = rand + breit
    const treffer = s === 'spieler' && (o.id === 'neu' || o.id === 'umbenennen') ? 0 : trifft(o.text, f.wort)
    text(o.text, rand, pos, breit - 5, Math.min(wort, hoch * .83), farbe, false, fett, true, treffer, an)
    text(o.info + (sprung ? ' ›' : ''), linksInfo + (zahl ? knopf : 0), pos, ab, klein, leise, true)
    const zeilenLabel = o.gesperrt && o.raum
      ? u.t('gesperrt.a11y', { raum: o.text, hinweis: m.sperrInfo(o.raum) })
      : (o.text + ' ' + o.info).trim()
    feld(0, y, zahl || nur || sprung ? linksInfo : links, hoch, zeilenLabel, { id: o.id }, an, !!o.gesperrt)
    if (neuZeile && !an) grund(rand, y + hoch - 1, mitte, 1, '#625f55')
    if (zahl) {
      for (const [j, t] of ['−', '+'].entries()) {
        const x = linksInfo + j * (knopf + ab)
        text(t, x + 5, pos, knopf - 10, 48, farbe, !!j, mono, true)
        feld(x, y, knopf, hoch, u.t(j ? 'einstellungen.erhoehen' : 'einstellungen.senken', { text: o.text }), { id: o.id, d: j ? 1 : -1 })
      }
      feld(linksInfo + knopf, y, ab, hoch, o.info, { id: o.id })
    } else if (sprung || nur) {
      feld(linksInfo, y, links - linksInfo, hoch,
        sprung ? u.t('aktion.ortFuerTakt') : u.t('aktion.nurOrt', { ort: ort(m, o.raum) }),
        sprung ? { auf: 'takt' } : { id: o.id, d: 'nur' })
    }
    y += hoch
  }
  if (viele) {
    const seiten = Math.max(1, Math.ceil(basis.length / proSeite))
    const seiteNr = Math.floor(von / proSeite) + 1
    const vorher = basis[von > 0 ? Math.max(0, von - proSeite) : (seiten - 1) * proSeite].id
    const weiter = basis[von + proSeite < basis.length ? von + proSeite : 0].id
    const zurueckText = u.t('spieler.listeZurueck'), mehrText = u.t('spieler.listeMehr')
    y = Math.max(y, Math.min(listeY + je * 50, h - unten - 52))
    text(zurueckText, rand, y + 26, mitte * .36, klein, GELB)
    text(seiteNr + ' / ' + seiten, rand + mitte * .38, y + 26, mitte * .24, klein, LEISE)
    text(mehrText, rand + mitte * .64, y + 26, mitte * .36, klein, GELB, true)
    feld(0, y, links / 2, 50, zurueckText, { idMarke: vorher })
    feld(links / 2, y, links / 2, 50, mehrText, { idMarke: weiter })
    y += 52
  }
  if (haupt && y + 43 < h - unten) {
    text(u.t('start.zahlenHinweis'), rand, (y + h - unten) / 2, mitte, klein, LEISE)
    feld(0, y, links, h - unten - y, u.t('aktion.raeumeNachZahlen'), { auf: 'zahlen', blatt: 0 })
  }
  if (s === 'zahlen') { y += 10; aktion(u.t('orte.weitereRaeume'), { taste: '0' }, klein) }
  if (s === 'einstellungen' && h - unten - y > klein * 1.8) {
    y += 6; zeilen(u.t(f.id === 'licht' ? 'einstellungen.hintLicht' : 'einstellungen.hintPfeile'), klein, LEISE)
  }
  if (s === 'buch' && !liste.length) zeilen(u.t('buch.leer'), wort, PAPIER, true)
  if (s === 'buch' && liste.length) { y += klein; const n = m.stand.buch[+f.id]; if (n?.zeile) zeilen(u.t('buch.zitat', { zeile: n.zeile })) }
  if (s === 'bedienung') {
    zeilen(u.t('bedienung.titel'), wort, PAPIER, true)
    for (const k of ['bedienung.z1', 'bedienung.z2', 'bedienung.z3', 'bedienung.z4', 'bedienung.z5', 'bedienung.z6', 'bedienung.z7']) {
      zeilen(u.t(k))
    }
  }
  const tasten = (a, an, hoch = Math.max(54, wort * 1.4), gross = true) => {
    const luecke = gross ? klein * .6 : 0, dw = (mitte - luecke) / a.length
    for (let i = 0; i < a.length; i++) {
      const k = a[i], x = rand + i * dw + (i >= 4 ? luecke : 0)
      if (an === k) grund(x, y, dw, hoch, GELB)
      const px = gross ? wort : Math.max(36, klein * 1.45)
      text(k.toUpperCase(), x + dw * .14, y + hoch * .5, dw * .75, px, an === k ? RUSS : PAPIER, false, mono, true)
      if (gross && (k === 'f' || k === 'j')) grund(x + 2, y + hoch - 5, dw - 4, 4, an === k ? RUSS : PAPIER)
      feld(x, y, dw, hoch, gross ? finger(m.v.layout, k, m.sprache) : k, { taste: k }, an === k)
    }
    y += hoch
  }
  if (s === 'runde') {
    const i = f.schritt, k = uebung[i]
    if (k) {
      zeilen(u.t(i < 2 ? 'runde.titelFJ' : i === 2 ? 'runde.titelLeer' : 'runde.titelJa'), wort, PAPIER, true)
      const t = i < 2 ? 'fj' : i === 2 ? u.t('a11y.leertaste') : 'ja', j = i < 2 ? i : i === 2 ? 0 : i - 3
      const px = Math.max(72, h * .095)
      text(t, rand, y + px * .6, mitte, px, GELB, false, mono, true, j)
      const w = Math.min(mitte / t.length, px * .57)
      grund(rand + w * j, y + px * 1.14, i === 2 ? w * t.length : w, 5, GELB)
      feld(0, y, links, px * 1.2, k === ' ' ? u.t('a11y.leertaste') : k, { taste: k })
      y += px * 1.5
      zeilen(u.t('runde.schritt' + i))
      tasten(reihe(m.v.layout), k)
      y += klein
      zeilen(u.t(f.falsch ? 'runde.falsch' : i < 2 ? 'runde.hinweisFJ' : k === ' ' ? 'runde.hinweisLeer' : 'runde.hinweisGelb'), klein, LEISE)
    } else {
      zeilen(u.t('runde.fertigTitel'), wort, PAPIER, true)
      aktion(u.t(!m.stand.getippt && !m.weiter.fortsetzen ? 'runde.nachtStarten' : 'runde.zurueck'), { taste: 'Enter' })
    }
  }
  if (s === 'finger') {
    zeilen(u.t('finger.titel'), wort, PAPIER, true)
    tasten(reihe(m.v.layout), f.griff ?? 'f')
    y += klein
    zeilen(finger(m.v.layout, f.griff, m.sprache))
    zeilen(u.t('finger.hinweis'))
    aktion(u.t('finger.aktion'), { taste: 'Enter' })
  }
  if (s === 'neu' || s === 'umbenennen') {
    const benennen = s === 'umbenennen'
    if (benennen) {
      const alt = f.altName || 'Resident'
      text(u.t('spieler.umbenennenUntertitel', { alt }), rand, y + klein * .6, mitte, klein, PAPIER, false, fett, false)
      y += klein * 1.45
    }
    const feldH = Math.max(52, wort * 1.2)
    text((f.wort || '') + '▏', rand, y + feldH * .5, mitte - klein * 2.5, wort, GELB, false, fett, true)
    const laenge = [...(f.wort || '')].length
    text(laenge + '/24', rand + mitte - klein * 2.4, y + feldH * .5, klein * 2.4, klein, laenge >= 24 ? GELB : LEISE, true)
    grund(rand, y + feldH - 1, mitte, 1, GELB)
    y += feldH + klein * .45
    const meldung = f.fehler || u.t(benennen ? 'spieler.eingabeUmbenennen' : 'spieler.eingabeNeu')
    zeilen(meldung, klein, f.fehler ? GELB : LEISE)
    // Bildschirmtastatur folgt immer der physischen Belegung (DE/US), nie der Menüsprache.
    const de = m.v.layout === 'de'
    const restH = Math.max(0, h - unten - y)
    const bedienH = Math.min(56, Math.max(24, Math.floor(restH * .2)))
    const tastenH = Math.min(Math.max(48, h * .062), Math.max(20, Math.floor((restH - bedienH - 4) / 4)))
    for (const r of ['1234567890', de ? 'qwertzuiopü' : 'qwertyuiop', de ? 'asdfghjklöä' : 'asdfghjkl', de ? 'yxcvbnmß-.' : 'zxcvbnm-.']) tasten(r, '', tastenH, false)
    for (const [i, t] of [u.t('spieler.loeschen'), u.t('spieler.leer')].entries()) {
      text(t, rand + i * mitte / 2, y + bedienH / 2, mitte / 2, klein, GELB, !!i)
      feld(i * links / 2, y, links / 2, bedienH, t, { taste: i ? ' ' : 'Backspace' })
    }
  }
  grund(rand, h - unten, mitte, 1, '#625f55')
  const linksUnten = u.t(haupt ? 'fuss.startLinks' : 'fuss.escZurueck'), ueben = s === 'runde' && f.schritt < uebung.length
  const rechtsUnten = s === 'neu' ? u.t('fuss.anlegen')
    : s === 'umbenennen' ? u.t('fuss.namenSetzen')
    : s === 'spieler' ? u.t(f.id === 'neu' ? (f.wort ? 'fuss.anlegen' : 'fuss.neu') : f.id === 'umbenennen' ? 'fuss.benennen' : 'fuss.waehlen')
    : s === 'finger' ? u.t('fuss.ueben')
    : ueben ? u.t('fuss.tasteDruecken') : u.t('fuss.eingabe')
  text(linksUnten, rand, h - unten / 2, mitte * .55, klein, haupt ? LEISE : GELB)
  text(rechtsUnten, rand + mitte * .56, h - unten / 2, mitte * .44, klein, ueben ? LEISE : GELB, true, mono, true)
  if (!haupt) feld(0, h - unten, links / 2, unten, linksUnten, { taste: 'Escape' })
  const eingabeAktiv = s === 'neu' || s === 'umbenennen'
  const rechtsLabel = eingabeAktiv && f.wort ? rechtsUnten + ' (' + f.wort + ')' : rechtsUnten
  if (!ueben) feld(links / 2, h - unten, links / 2, unten, rechtsLabel, { taste: 'Enter' }, eingabeAktiv)
  c.restore()
  return knoepfe
}
