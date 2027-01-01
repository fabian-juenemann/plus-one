import { ORTE, spielart, weg } from './spielarten.js'
import { blitze, stelleHer } from './wiederkehr.js'
import { handplan } from './handaufbau.js'
import { istLaufbahn } from './karriere.js'
import { befehlswort as befehl } from '../sprachen/befehlswort.js'
import { tagesstand } from '../licht/tageszeit.js'

/** Eine Sekunde im Spiel hat zwei Uhren. Die Wanduhr dient nur dazu,
 * alte Schreibvorgänge zu erkennen. Die Tonuhr nehmen wir mit. */
export const EIGEN = ['marathon', 'endlos', 'ort', 'auftritt']
const MOMENTE = ['einlass', 'ankommen', 'groove', 'klein', 'break', 'aufbau', 'halt', 'drop', 'rollen', 'uebergang', 'gehen', 'rast', 'ausklang', 'ende']
const positiv = n => Number.isFinite(n) && n >= 0
const ortsliste = l => Array.isArray(l) && l.length <= ORTE.length && new Set(l).size === l.length && l.every(r => ORTE.includes(r))
const bildraum = r => r === 'gang' || r === 'hof' || ORTE.includes(r)
const nimm = (o, namen) => Object.fromEntries(namen.split(' ').filter(k => o?.[k] !== undefined).map(k => [k, o[k]]))
const regiefelder = 'raum moment seit stelle stueckNr zeilen druck fortschritt anschlaege getippt gesamt naechsterRaum ziel von rast letzte setziel geplant eintrag ablauf bogen karte dropNr runde dropSeit streckeSeit streckeRaum laengste raumstufe ohneSeit wegSeit breakLangsam breakBis gewartet leerSeit vonHand eigen ruht gipfelBei zug nachlauf freieHand'
const handfelder = 'plan f anteil basis i pos worte zeilen schritt nachwort reihe faecher'
const raumfelder = 'hoch fest spitze raumgipfel gang rufAb gruppe'
const bogenfelder = 'raum nr oben gipfelOffen vorher runde zweimal offen laengste gespielt seitZugabe'
const lichtfelder = 'raum moment seit vorher drop letzterDrop nummer alsDropBis fortschritt gipfel gipfelWar gipfelAb art ziel nochEiner vorEinsatz tausch handschluss wasserruhe frei'
const schreibfelder = 'pos fehlerHier fehler erste reihe wort woerter'
const original178 = Symbol('ursprüngliche Lehrhilfen')
function ergaenze178(z, tasteFuer178, ab = 0) {
  if (!tasteFuer178 || typeof z?.text !== 'string' || z.klopfen || original178 in z) return
  if (z.oder) ergaenze178(z.oder, tasteFuer178)
  let frei
  for (let i = ab; i < z.text.length; i++) {
    if (tasteFuer178(z.text[i]) || z.geschenkt?.includes(i)) continue
    frei ??= [...(z.geschenkt ?? [])]
    frei.push(i)
  }
  if (!frei) return
  z[original178] = z.geschenkt
  z.geschenkt = frei.sort((a, b) => a - b)
}
const zeile = z => {
  if (!z) return null
  const { stueck, fortsetzung, ...kurz } = z
  // Keine Belegungshilfe in den nächsten Spielstand übernehmen.
  if (original178 in z) kurz.geschenkt = z[original178]
  if (kurz.oder?.text && original178 in kurz.oder) kurz.oder = zeile(kurz.oder)
  return { ...kurz, ...(stueck ? { stueck: { id: stueck.id, titel: stueck.titel } } : {}), ...(fortsetzung ? { fortsetzung: true } : {}) }
}
const passt = (z, f) => {
  if (typeof z?.text !== 'string') return false
  const n = z.text.length
  if (!Number.isInteger(f.pos) || f.pos < 0 || f.pos > n) return false
  if (f.erste !== undefined && (!Number.isInteger(f.erste) || f.erste < 0 || f.erste > f.pos)) return false
  if (f.fehlerHier !== undefined && (!Number.isInteger(f.fehlerHier) || f.fehlerHier < 0)) return false
  if (f.fehler !== undefined && (!Number.isInteger(f.fehler) || f.fehler < 0)) return false
  if (f.reihe !== undefined && !Array.isArray(f.reihe)) return false
  if (f.woerter !== undefined) {
    if (!Array.isArray(f.woerter)) return false
    if (f.woerter.some(w => !Number.isInteger(w?.von) || !Number.isInteger(w?.bis) || w.von < 0 || w.bis > n || w.von > w.bis || z.text.slice(w.von, w.bis) !== w.text)) return false
    if (f.wort !== undefined && (!Number.isInteger(f.wort) || f.wort < 0 || f.wort > f.woerter.length)) return false
  }
  return true
}

/** Erst nach der Prüfung gilt eine Datei. Ein lesbares {} ist kein Wochenende. */
export function gueltig(o, art) {
  if (!o || !EIGEN.includes(art) || o.v !== 1 || o.art !== art || typeof o.adresse !== 'string') return false
  let w
  try { w = spielart(o.adresse) } catch { return false }
  if (w.art !== art || w.adresse !== o.adresse || !ORTE.includes(o.raum) || !Number.isInteger(o.nr)) return false
  if (![o.zeit, o.beginn, o.folge, o.imRaum, o.gesamt, o.minuten].every(positiv) || !o.minuten || o.imRaum > o.gesamt + .01) return false
  if (o.bild && !bildraum(o.bild)) return false
  if (o.wartend && (!Array.isArray(o.wartend) || o.wartend.length > 6 || !o.wartend.every(e => Number.isFinite(e?.schlag) && (e.bild ? bildraum(e.bild) : bildraum(e.klang) && positiv(e.dauer) && e.dauer <= 5)))) return false
  if (art === 'endlos') {
    if (o.nr || !ortsliste(o.besucht) || o.besucht.at(-1) !== o.raum || o.danach != null && (!weg(o.raum, o.danach) || o.besucht.length < ORTE.length && o.besucht.includes(o.danach))) return false
  } else if (w.plan[o.nr]?.raum !== o.raum || w.plan[o.nr].minuten !== o.minuten) return false
  const r = o.regie, naechster = art === 'endlos' ? o.danach : w.plan[o.nr + 1]?.raum
  if (!MOMENTE.includes(r?.moment) || !Array.isArray(r.ablauf) || !Number.isInteger(r.stelle) || !r.ablauf[r.stelle] || !r.bogen || !Array.isArray(r.schlange)) return false
  if (r.raum === 'weg' ? !naechster || r.ziel !== naechster : r.raum !== o.raum) return false
  if (r.naechsterRaum && r.naechsterRaum !== naechster || r.moment === 'halt' && r.geplant?.nach !== 'drop') return false
  if (o.fertig !== (r.moment === 'ende') || !ortsliste(o.gipfel) || !o.abend || !o.boegen || !o.schreiben || o.schreiben.zeile && typeof o.schreiben.zeile.text !== 'string') return false
  if (art === 'auftritt') {
    if (o.uebungsLayout !== undefined && !['de', 'us'].includes(o.uebungsLayout)) return false
    if (o.karriere !== undefined && (!istLaufbahn(o.karriere) || o.karriere.aktiv !== o.raum || !o.karriere.besuche[o.raum])) return false
    if (!Number.isSafeInteger(o.beginn) || !Number.isSafeInteger(o.folge) ||
        !r.ablauf.every(m => typeof m === 'string') ||
        ![r.seit, r.still, r.haltAb].every(Number.isFinite) || typeof o.ton?.id !== 'string') return false
    const text = z => typeof z?.text === 'string' && (z.geschenkt == null || Array.isArray(z.geschenkt)) &&
      (z.wirkungen == null || Array.isArray(z.wirkungen))
    for (const l of [r.schlange, r.bereit, o.antworten]) if (l != null && (!Array.isArray(l) || !l.every(text))) return false
    if (typeof o.schreiben !== 'object' || Array.isArray(o.schreiben) ||
        o.schreiben.zeile && !text(o.schreiben.zeile)) return false
  }
  if (!Array.isArray(o.platten) || !o.platten.length || !o.platten.every(id => typeof id === 'string' && id.length > 0) || !o.ton?.id || !Number.isFinite(o.ton.takt)) return false
  if (!Array.isArray(o.uhr?.stufen) || !o.uhr.stufen.length || o.uhr.stufen.length > 64 || !Number.isFinite(o.uhr.jetzt)) return false
  return o.uhr.stufen.every(s => s?.bpm > 0 && [s.bpm, s.zeit, s.schlag].every(Number.isFinite))
}

/** Keine Tonpuffer, Kataloge, DOM-Knoten oder Rückrufe in der Datei. */
export function merkeStelle({ nacht, regie: r, abend, platten, hand, gefragt, mottos, fuelle, licht, tonregie, bt, rast, ruhe, wahl, beginn, folge, karriere, kurs, auffrischen, layout, jetzt = Date.now() }) {
  if (!r.moment || !platten.length) return null
  const u = nacht.uhr, s = r.schreiben, t = u.jetzt(), schlag = u.schlagFuer?.(t) ?? u.schlagGeplant()
  const deck = tonregie?.mischer?.vorn?.deck, b = tonregie?.uebergang
  const neu = tonregie?.uebernahme
  const amOhr = neu && !neu.wieder && neu.stueck === deck?.stueck ? nimm(neu, 'schlag raum radio') : null
  // Die Regie meldet den Drop einen Schlag voraus. Auf dem Deck liegt
  // jetzt noch die Stelle vor der Stille, die neue erst auf r.seit.
  const ab = Math.max(schlag, r.moment === 'drop' ? r.seit : schlag, amOhr?.schlag ?? schlag)
  const takt = deck?.taktBei(ab), id = deck?.stueck?.id ?? platten.at(-1)
  const zeit = r.textAb === Infinity ? null : r.textAb
  const pause = rast?.steht ? rast : ruhe?.steht ? ruhe : null
  const o = {
    v: 1, art: wahl.art, adresse: wahl.adresse, zeit: jetzt, beginn, folge, fertig: r.moment === 'ende',
    // Beim Schließen kann genau eine Sendung durchkommen. Dann stecken
    // Buchstabe, Übung und erreichte Einladung im selben Auftritt.
    ...(wahl.art === 'auftritt' && karriere ? { karriere: karriere.stand() } : {}),
    ...(/* auslass197 */ ((wahl.art === 'auftritt' || wahl.art === 'ort') &&
      (abend?.drops === 0 || r.moment === 'ausklang') && typeof fuelle?.stand === 'function') ? { fuelle: fuelle.stand() } : {}),
    // Vor der ersten Taste steht in der Karriere noch die alte Belegung.
    ...(wahl.art === 'auftritt' && layout && (s.zeile?.fingerprobe || r.schlange.some(z => z.fingerprobe))
      ? { uebungsLayout: layout } : {}),
    ...(wahl.art === 'auftritt' && kurs ? { kurs: kurs.stand(), auffrischen: !!auffrischen } : {}),
    nr: nacht.nr, raum: nacht.hier.raum, minuten: nacht.hier.minuten, imRaum: nacht.imRaum, gesamt: nacht.gesamt,
    ...(nacht.endlos ? { besucht: nacht.besucht, danach: nacht.danach?.raum, angekommen: nacht.angekommen, angebotAb: nacht.angebotAb } : {}),
    gipfel: nacht.gipfel, platten, hand, gefragt, motto: !!mottos?.z.war,
    ...(r.wahl?.wunsch ? { wahl: nimm(r.wahl.wunsch, 'raum id') } : {}),
    ...(r.moment === 'aufbau' ? { aufbau: nimm(r.hand, handfelder), handlicht: licht?.handlicht?.stand(), lichtbeginn: licht?.beginn } : {}),
    ...(r.moment === 'groove' ? { groove: nimm(r.hand, 'sauber geschrieben') } : {}),
    komboraum: nimm(bt?.komboraum, raumfelder),
    ...(bt?.sammler.bogen && !bt.sammler.bogen.nach ? { buchbogen: bt.sammler.bogen } : {}),
    // Nach der grauen Zeile wartet der Rest des Satzes noch im Anschluss.
    antworten: r.texte.wartend?.filter(z => z.fortsetzung || z.wirkungen?.some(w => w.paar)).map(zeile),
    abend: nimm(abend, 'anschlaege drops gestellt'), buchSeit: bt?.sammler.n.von,
    uhr: { jetzt: t, stufen: u.stufen },
    ton: { id, takt: Number.isFinite(takt) ? takt : 0, drops: tonregie?.drops ?? 0, art: tonregie?.letzteArt,
      daneben: b && !b.ende ? b.neu?.id : null, schleife: deck?.schleifen, tausch: b?.tausch ?? null,
      pult: tonregie?.handpult?.stand(), amOhr },
    licht: { ...nimm(licht?.zustand, lichtfelder), ...tagesstand(licht?.raum?.name, licht?.zustand, u.schlagAmOhr?.()),
      nachlicht: licht?.aussen?.stand?.(licht) }, saal: nimm(licht, 'saal saalZiel'),
    bild: licht?.raum?.name, wartend: nacht.wartend, blitze: blitze(licht, nacht.hier.raum),
    angekuendigt: nimm(nacht.angekuendigt, 'von nach art bogen schlag druck drop raum ziel nummer gipfel neuerRaum vonHand bis'),
    eingabe: s.zeile && r.texte.kern?.mitschrift ? {
      protokoll: r.texte.kern.mitschrift.protokoll, geschenkt: [...r.texte.kern.mitschrift.geschenkt],
      sammler: bt?.sammler.offen
    } : undefined,
    regie: { ...nimm(r, regiefelder), textAb: zeit, paarBis: r.paarBis === Infinity ? 'fest' : r.paarBis,
      haltAb: Math.max(0, (r.haltAb ?? 0) - t), still: t - r.letzteTaste,
      bereit: r.bereit?.map(zeile), schlange: r.schlange.map(zeile), behalten: r.schlange.indexOf(r.behalten),
      grau: r.schlange.indexOf(r.grau), einschub: zeile(r.einschub) },
    boegen: { ...nimm(r.boegen, bogenfelder), wurf: r.boegen?.wuerfel?.stand?.() ?? r.boegen?.wurf },
    schreiben: { ...nimm(s, schreibfelder), ...offen1649(s), zeile: zeile(s.zeile), reihe: s.reihe.slice(-2) },
    ...(pause ? { rast: { ...nimm(pause, 'an steht frei pos nr gezeigt plan anzeige'), vergangen: t - pause.ab } } : {})
  }
  return JSON.parse(JSON.stringify(o))
}

/** Vor dem Laden des ersten Bildes muss der alte Raum feststehen. */
export function stellePlan(wahl, o) {
  if (wahl.art !== 'endlos') return
  const plan = [{ raum: o.raum, minuten: o.minuten }]
  if (o.danach) plan.push({ raum: o.danach, minuten: 30, ...weg(o.raum, o.danach) })
  wahl.plan.splice(0, wahl.plan.length, ...plan)
}

/** Keine künstlichen Tasten und kein zweites Ereignis für den schon
 * gezählten Drop. Auf der neuen Tonuhr bleiben alle Schlagnummern erhalten. */
export function setzeFort(stand, spiel) {
  const { nacht, regie: r, abend, mottos, fuelle, licht, rast, ruhe, eingabe } = spiel
  const o = structuredClone(stand), s = r.schreiben, u = nacht.uhr
  // Erst beim Fortsetzen nach der Belegung fragen. Die Profilprüfung
  // lädt fortsetzung.js bereits vor der Auswahl der Tastatur.
  const tasteFuer178 = r.texte.tasteFuerFortsetzung
  for (const liste of [o.regie.schlange, o.regie.bereit, o.antworten]) {
    if (Array.isArray(liste)) for (const z of liste) ergaenze178(z, tasteFuer178)
  }
  ergaenze178(o.regie.einschub, tasteFuer178)
  stellePlan(spiel.wahl, o)
  stelleHer(o, { nacht, regie: r, abend, mottos, fuelle, licht })
  nacht.gipfel = o.gipfel
  nacht.wartend = o.wartend ?? []
  nacht.angekuendigt = o.angekuendigt
  if (nacht.endlos) Object.assign(nacht, nimm(o, 'besucht angekommen angebotAb'))
  // Der Takt gehört zur gespeicherten Tonzeit. Den Schlag noch vor der
  // Verschiebung der Zeitbasis bestimmen, nur für diese Arbeitskopie.
  u.stufen = o.uhr.stufen
  if (o.ton) o.ton.wiederAb = u.schlagFuer?.(o.uhr.jetzt)
  const t = u.jetzt(), d = t - o.uhr.jetzt
  u.stufen = o.uhr.stufen.map(x => ({ ...x, zeit: x.zeit + d }))
  const { still, haltAb, textAb, paarBis, grau, behalten, ...standRegie } = o.regie
  Object.assign(r, nimm(standRegie, regiefelder + ' schlange bereit einschub'), { letzteTaste: t - still, haltAb: t + haltAb, textAb: textAb ?? Infinity, paarBis: paarBis === 'fest' ? Infinity : paarBis ?? -Infinity })
  Object.assign(r.boegen, nimm(o.boegen, bogenfelder + ' wurf'))
  // Ältere Karten buchten den Gipfel schon beim Planen.
  if (r.karte?.gipfel && r.boegen.raum === r.raum && !nacht.gipfel.includes(r.raum) && r.boegen.oben) {
    r.boegen.oben = false; r.boegen.gipfelOffen = true
    if (r.moment === 'drop') r.gipfelBei = r.seit
  }
  r.texte.moment = r.moment
  if (Array.isArray(o.antworten) && r.texte.wartend) {
    for (const z of o.antworten) {
      if (z.fortsetzung) z.fortsetzung = r.schlange.find(x => x.danach && !x.fortsetzung) ?? o.schreiben.zeile ?? true
      r.texte.wartend.push(z)
    }
  }
  if (spiel.tafel) { spiel.tafel.moment = r.moment; spiel.tafel.lesefeldFort250?.(r,o) }
  if (spiel.bt) spiel.bt.leiste.moment = spiel.bt.sammler.moment = r.moment
  if (spiel.bt && o.buchbogen) spiel.bt.sammler.bogen = o.buchbogen
  if (spiel.bt?.komboraum) {
    Object.assign(spiel.bt.komboraum, { moment: r.moment, gang: r.raum === 'weg' }, nimm(o.komboraum, raumfelder))
    spiel.bt.komboraum.weiter()
    if (r.moment === 'halt') spiel.bt.kombo.bezahlt = r.zug?.lampen ?? 0
  }
  if (spiel.klang) Object.assign(spiel.klang, { moment: r.moment, f: r.fortschritt })
  if (o.schreiben.zeile) {
    const { zeile: z, ...finger } = o.schreiben
    const ok = passt(z, finger)
    ergaenze178(z, tasteFuer178, ok ? finger.pos : 0)
    // Eine bereits beendete Kurszeile darf beim Fortsetzen keinen neuen
    // Schritt vor dem nächsten Takt der Regie auslösen.
    const fertig = ok && finger.pos === z.text.length && (!z.grundkurs || Array.isArray(finger.woerter))
    const kurs = fertig ? s.kurs : null
    if (kurs) s.kurs = null
    try { laden1649(r,z,finger,ok); s.setze(z) } finally { delete r.wunsch1649; if (kurs) s.kurs = kurs }
    // Hat der Pultkurs die Zeile durch den zugeschnittenen Rest ersetzt,
    // gilt ihr neuer Anfang bei 0 statt des alten Zeigers.
    if (s.zeile === z && ok) {
      Object.assign(s, nimm(finger, schreibfelder))
      const m = r.texte.kern?.mitschrift
      if (o.eingabe && m) {
        if (Array.isArray(o.eingabe.protokoll)) m.protokoll = o.eingabe.protokoll
        if (Array.isArray(o.eingabe.geschenkt)) m.geschenkt = new Set(o.eingabe.geschenkt)
        if (spiel.bt && o.eingabe.sammler) spiel.bt.sammler.offen = o.eingabe.sammler
      }
    } else if (ok && z.grundkurs && finger.fehlerHier > 0 && o.kurs && s.kurs?.standort === s.zeile &&
        s.zeile?.text === z.text.slice(finger.pos)) {
      // Dieselbe offene Taste im zugeschnittenen Rest bleibt eine Korrektur.
      // Gleichlautende Zeilen aus anderen Lektionen dürfen sie nicht erben.
      const jetzt = s.kurs.stand()
      if (['v', 'layout', 'fertig', 'nr', 'z', 'e', 'ez', 'pos', 'warm', 'bruecke', 'wortpos', 'wortfolge']
        .every(f => o.kurs[f] === jetzt[f])) {
        s.fehlerHier = finger.fehlerHier
        s.fehler = 1
        if (s.woerter[0]) s.woerter[0].sauber = false
      }
    }
  }
  r.grau = r.schlange[grau] ?? null
  r.behalten = r.schlange[behalten]
  // Ein alter Stand kennt nur die offene Zeile. Ab dort trägt die Hand den Rest.
  if (r.hand) {
    const h = r.hand
    Object.assign(h, { moment: r.moment, ab: r.seit, f: r.fortschritt, schritt: 0, sauber: 0, geschrieben: false }, nimm(o.groove, 'sauber geschrieben'))
    if (r.moment === 'aufbau') {
      h.setze(o.aufbau?.plan ?? handplan(s.zeile, s.pos, r.schlange))
      Object.assign(h, nimm(o.aufbau, handfelder))
    }
  }
  if (licht) {
    Object.assign(licht.zustand, nimm(o.licht, lichtfelder))
    Object.assign(licht, nimm(o.saal, 'saal saalZiel'))
    if (r.moment === 'aufbau') {
      licht.mitPlan = !!r.hand?.plan
      licht.gegriffen = r.getippt > 0
      licht.handlicht?.weiter(o.handlicht)
      if (licht.schlaglicht) licht.schlaglicht.mitPlan = licht.mitPlan
    }
    nacht.stelle(licht.zustand)
    if (o.bild === licht.raum?.name) {
      const z = licht.zustand
      if (o.bild === 'housegarden') z.tag = z.nacht
      if (o.bild === 'elise-yard') z.uhrzeit = undefined
      Object.assign(z, tagesstand(o.bild, o.licht, u.schlagAmOhr?.()))
      if (o.licht?.raum === o.bild) licht.aussen?.weiter?.(o.licht.nachlicht)
    }
    const e = o.angekuendigt
    // Ältere Stände kennen die freie Passage, aber nicht ihre Lichtregie.
    // Das Ohr kann noch die vorige Platte hören, während die Regie schon
    // die nächste ansagt. Ein gespeichertes false hat darum Vorrang.
    if (o.raum === 'waterbridge' && licht.zustand.raum === 'waterbridge') {
      const z = licht.zustand
      const ruhe = r.karte?.name === 'handruhe'
      if (o.licht?.frei == null) z.frei = z.art === 'frei'
      if (o.licht?.wasserruhe == null) {
        z.wasserruhe = z.art === 'frei' || (ruhe && (z.moment !== 'uebergang' || r.moment === 'uebergang'))
      }
      if (ruhe && e && e.nach === r.moment && e.nach !== 'halt') e.bogen ??= 'handruhe'
    }
    if (e?.nach === r.moment && (e.schlag > u.schlagAmOhr() || licht.zustand.moment !== r.moment && (e.nach === 'drop' || e.nach === 'aufbau'))) {
      if (e.nach === 'aufbau') licht.beginn = o.lichtbeginn ?? { worte: 0, anteil: r.fortschritt, frueh: r.getippt > 0 }
      licht.kuendigeMomentAn?.(e, licht.beginn)
    }
  }
  if (o.rast) {
    const p = o.rast.frei ? ruhe : rast
    if (p) {
      Object.assign(p, nimm(o.rast, 'an steht frei pos nr gezeigt plan'), { ab: t - o.rast.vergangen })
      // Nach F5 gab es keinen neuen Moment, der den Befehl auf die
      // Tafel schreibt. Auch eine angefangene zweite Sprachfassung gilt.
      if (p.wort) {
        const wort = befehl(p.wort, p.sprache), alt = o.rast.anzeige
        // Nur eine tatsächlich getippte, weiterhin gültige Fassung behalten.
        // Ein altes „re“ darf in der deutschen Pause kein „we“ ergeben.
        const passt = (alt === wort || alt === p.wort) && Number.isInteger(p.pos) && p.pos > 0 && p.pos < alt.length
        if (!passt) p.pos = 0
        p.anzeige = p.pos ? alt : wort
      }
      p.pause(false)
      if (!o.rast.frei && eingabe) eingabe.umleitung = z => p.tippe(z)
    }
  }
  // setze() kennt beim Senden von zeile-neu die gespeicherte Position noch nicht.
  if (s.zeile && original178 in s.zeile && s.zeile.geschenkt.includes(s.pos)) {
    s.verwirfAuslassung()
    r.texte.holeGeschenkNach()
  }
  return o.ton
}

function offen1649(s){
 const a=s.zeile?.pult208
 return !s.fertig&&(a==='echo'||a==='hoehen')?{pult1649:a}:{}
}
function laden1649(r,z,finger,ok){
 const a=finger.pult1649
 if(ok&&finger.pos<z.text.length&&(a==='echo'||a==='hoehen'))r.wunsch1649={zeile:z,art:a}
}
