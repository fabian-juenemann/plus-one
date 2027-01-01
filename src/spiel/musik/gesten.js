import { eigenerBass } from '../kern/boegen.js'

// Hörentscheidungen, keine Reihenfolge. Die erste Lesart prägt den Raum,
// die zweite zeigt eine andere Seite derselben Aufnahme. Das Fenster unter
// der Nadel und die schon gehörten Antworten können beide verwerfen.
const PLATTEN = {
  barn: {
    'bot-10243': 'sog druck', arcturus: 'sonne flut', ag: 'schwebe scherenschnitt',
    'todo-sigue': 'sonne sog', estate: 'trommel flut', qayllakuy: 'flut versatz'
  },
  'elise-indoor': {
    'stand-your-ground': 'antwort roh', 'ai-chous': 'trommel sonne',
    regular: 'trommel versatz', 'bare-en-maind': 'scherenschnitt sog'
  },
  'elise-yard': {
    'ai-chous': 'versatz antwort',
    smallface: 'trommel antwort', razor: 'versatz trommel', 'bare-en-maind': 'antwort sonne'
  },
  waterbridge: {
    'kerfuffle-gil': 'sog sonne', envy: 'boden schwebe', white: 'trommel flut',
    blossom: 'flut trommel', mothership: 'schwebe boden', 'ai-chous': 'sonne sog',
    'carousel-probe': 'antwort druck', wishes: 'sog flut'
  },
  globe: {
    'kerfuffle-gil': 'roh druck', 'ryko-patry': 'antwort versatz', 'carousel-probe': 'versatz trommel',
    overfeeding: 'druck antwort', infinite: 'sonne roh', iris: 'scherenschnitt druck',
    borokol: 'boden trommel'
  },
  trezor: {
    'stand-your-ground': 'roh trommel', neogafric: 'trommel boden', 'cheese-burger': 'roh trommel',
    'warm-flesh': 'druck trommel', convex: 'antwort druck', asymmetric: 'roh scherenschnitt'
  },
  rombus: {
    'paramo2-magdalena': 'boden sog', neunziger: 'versatz antwort', 'stand-your-ground': 'druck staffel',
    'last-warning': 'antwort druck', hotfixx: 'trommel boden', 'cheese-burger': 'druck roh',
    'reborn-b': 'staffel druck', 'world-rev-kurz': 'roh sog', 'ai-chous': 'druck staffel',
    'torture-chamber': 'druck roh', quantum: 'boden antwort', 'solitary-enzyme': 'roh druck',
    'warm-flesh': 'boden versatz', asymmetric: 'scherenschnitt staffel'
  },
  housegarden: {
    kairo: 'boden sonne', hervor: 'antwort trommel', 'nu-jazz': 'sonne staffel',
    'ryko-patry': 'versatz sonne', infinite: 'sog sonne', iris: 'flut trommel'
  },
  kstreet: {
    'paramo2-magdalena': 'staffel boden', 'kerfuffle-gil': 'druck roh', neogafric: 'antwort trommel',
    'bot-10243': 'druck sog', nightshift: 'boden staffel', 'cheese-burger': 'sog druck',
    'ai-chous': 'scherenschnitt versatz', 'continuum-mechanics': 'trommel druck',
    zweitausend: 'roh druck', gameover: 'sog roh', 'dance-by-dawn': 'druck roh',
    smallface: 'versatz trommel', razor: 'scherenschnitt antwort'
  },
  kisskat: {
    morovvat: 'flut druck', 'sweet-dreams': 'sog sonne', 'obsidian-halted': 'schwebe versatz',
    'heads-earth': 'trommel sonne', prav: 'versatz scherenschnitt',
    'up-there': 'roh schwebe', 'see-the-abyss': 'staffel sog'
  },
  berghall: {
    'stand-your-ground': 'sog boden', 'cheese-burger': 'trommel sog', purgatory: 'boden roh',
    angular: 'sonne sog', 'paramo2-brendon': 'sog druck', overfeeding: 'trommel boden'
  },
  sunrise: {
    'kerfuffle-gil': 'sonne sog', 'nu-jazz': 'flut schwebe',
    footwork: 'schwebe sonne', 'happy-people': 'antwort flut'
  }
}

// Wenn beide Lesarten verbraucht sind oder das Material sie nicht trägt,
// bleibt der Raum hörbar. Nur passende und noch unverbrauchte Farben.
const RESERVE = {
  barn: 'sonne flut antwort', 'elise-indoor': 'roh scherenschnitt trommel',
  'elise-yard': 'druck sonne trommel', waterbridge: 'antwort flut sog',
  globe: 'scherenschnitt druck sonne', trezor: 'sog trommel roh',
  rombus: 'trommel sog boden', housegarden: 'flut antwort sonne',
  kstreet: 'roh druck scherenschnitt', kisskat: 'schwebe sog antwort',
  berghall: 'druck roh sog', sunrise: 'sonne flut sog'
}

// Verwandte Auflösungen verbrauchen auch den Reiz ihrer Nachbarn.
// Verzögerungen in Schlägen. Selbst die längste hat schon auf der Eins
// einen Körper. In der kurzen Fassung wartet sie höchstens einen Takt.
const FORM = {
  boden: ['bass'], staffel: ['bass', 4, 8], versatz: ['bass', 1, 2],
  trommel: ['schlag'], antwort: ['schlag', 2, 4], scherenschnitt: ['schlag'],
  sonne: ['farbe'], schwebe: ['farbe', 4, 4], flut: ['farbe', 2, 4],
  roh: ['kontur'], druck: ['puls'], sog: ['weite']
}

const begrenze = x => Math.max(0, Math.min(1, x))

// Nur der unmittelbar erreichbare Ausschnitt. Die Taktpegel sagen etwas
// über die tragenden Schichten, nicht über die exakte Eins der Landung.
function fenster(s, takt, kicks, folge) {
  const p = s?.pegelJeTakt
  if (!p || !Number.isFinite(takt) || takt < 0) return null
  const ab = Math.floor(takt), bis = Math.min(ab + 8, s.takte ?? Infinity)
  if (!Number.isSafeInteger(ab) || !(bis > ab)) return null
  // Nach einer vertagten Wahl zählt zuerst der jetzt hörbare Takt.
  // Eine spätere Kick am Ende des Fensters darf die Ruhe nicht beenden.
  // Nur eine tatsächlich leere Karte ist ein Beleg, keine fehlende.
  if (folge && kicks?.muster?.[kicks?.takte?.[ab]] === '0000000000000000' &&
      p.schlagzeug?.[ab] < -30 && p.bass?.[ab] < -36 && p.rest?.[ab] < -36) return null
  const spur = name => {
    const werte = []
    for (let t = ab; t < bis; t++) {
      const x = p[name]?.[t]
      werte.push(Number.isFinite(x) ? x : -100)
    }
    const mitte = Math.ceil(werte.length / 2)
    const laut = a => a.sort((x, y) => y - x)[Math.floor(a.length / 4)] ?? -100
    const vorn = laut(werte.slice(0, mitte)), hinten = laut(werte.slice(mitte))
    // Eine echte Senke kann auch nur einen Takt dauern. Der Wiederanstieg
    // zählt erst, wenn die Spur danach tatsächlich wieder da ist.
    let sprung = 0
    for (let j = 1; j < werte.length; j++) {
      if (werte[j] > -34) sprung = Math.max(sprung, werte[j] - werte[j - 1])
    }
    return { db: laut(werte), vorn, delta: hinten - vorn, sprung }
  }
  const d = spur('schlagzeug'), b = spur('bass'), r = spur('rest')
  let schritte = 0, bekannt = 0
  // Acht volle Takte, jede Viertel-Kick belegt und selbst im günstigsten
  // Takt mindestens 8 dB Abstand. Die Bassspur liefert dann rechnerisch
  // unter 14 % der Leistung. Ein Nachsatz nur aus Bass wäre unsicher.
  let verdeckt = bis - ab === 8
  for (let t = ab; t < bis; t++) {
    const muster = kicks?.muster?.[kicks?.takte?.[t]]
    if (!(p.bass?.[t] <= p.schlagzeug?.[t] - 8)) verdeckt = false
    if (!muster) continue
    for (let i = 0; i < 16; i += 4) {
      if (Number(muster[i]) >= 5) schritte++
      bekannt++
    }
  }
  const trommeln = d.db > -36
  const bass = b.db > -36 && b.db > d.db - 17 && eigenerBass(s)
  const puls = bekannt ? schritte / bekannt : .5
  // Der Puls liegt fast allein auf der Trommelspur. Die ganze Gruppe
  // verengen oder das Schlagzeug kurz freistellen bleibt möglich, auch
  // wenn kein eigener Bass und kaum Farbe zum Zurückholen da sind.
  const solo = !bass && d.db > -24 && puls >= .4 && Math.max(r.db, b.db) <= d.db - 12
  const farbe = !solo && r.db > -36 && r.db > Math.max(d.db, b.db) - 19
  if (!trommeln && !farbe) return null
  const energie = s.energieJeTakt?.slice(ab, bis).filter(Number.isFinite)
  const dicht = energie?.length ? begrenze(energie.reduce((x, y) => x + y, 0) / energie.length) : .5
  return { d, b, r, trommeln, bass, farbe, puls, dicht, solo, verdeckt: verdeckt && schritte === 32 }
}

// Die Hürde bezieht sich auf das, was tatsächlich tragen oder antworten
// muss. Etwa bei angular reicht die Tiefe der Kick, eine eigene Bassfigur
// wäre an dieser Stelle aber ein leeres Versprechen.
function gewichte(f, kurz) {
  const { d, b, r, trommeln, bass, farbe, puls, dicht } = f
  const tritt = begrenze((d.sprung - 4) / 8)
  const tiefe = begrenze((b.sprung - 5) / 14)
  const auf = begrenze(r.delta / 5), zu = begrenze(-r.delta / 5)
  const fest = trommeln && puls >= .4
  const alle = fest && bass && farbe
  const rollt = bass && b.vorn >= -32 && b.delta > -7
  return {
    boden: fest && bass && 3.2 * tiefe + puls,
    trommel: trommeln && (f.solo || bass && b.vorn > -36) && 2.8 * tritt + (rollt ? .6 : 0),
    sonne: farbe && 3 * auf + .5,
    roh: trommeln && 3.8 * zu * Number(farbe) + dicht,
    staffel: !f.verdeckt && alle && rollt && tiefe < .65 && !kurz && 1.2 * puls,
    antwort: trommeln && rollt && tritt < .8 && 1.3 * dicht,
    sog: (farbe || f.solo) && .6 + (farbe ? auf : 0) + .4 * (1 - dicht),
    druck: trommeln && puls > 0 && puls * 1.3 + .3 * dicht,
    scherenschnitt: alle && rollt && .5 + dicht,
    schwebe: alle && tiefe < .65 && .5 + 1.4 * auf,
    versatz: !f.verdeckt && fest && rollt && tiefe < .65 && .6 + .5 * puls,
    flut: fest && farbe && .7 + auf + .4 * puls
  }
}

/** Auswahl am Anfang des Aufbaus. Weder vor einer Taste landen noch eine
 * neue Eins bestellen. Die Regie führt die tatsächlich gehörte Geschichte. */
export function waehleGeste({ stueck, raum, takt, bogen, art, nr = 1, kicks, zuletzt = [], folge = false }) {
  const letzte = zuletzt.at(-1)?.art
  const frei = () => ({ art: letzte === 'druck' ? 'sog' : 'druck', haupt: 0, kraft: .55, leer: true })
  if (bogen === 'handruhe' || art === 'handruhe' || raum === 'hof' || stueck?.id === 'mode-two') return frei()
  const f = fenster(stueck, takt, kicks, folge)
  if (!f) return frei()
  const kurz = art === 'kurz' || bogen === 'kurz' || bogen === 'taeuschung'
  const gipfel = bogen === 'gipfel' || bogen === 'schluss'
  const treibt = art === 'treibend' || bogen === 'treibend' || bogen === 'schub'
  const [erste, zweite] = (PLATTEN[raum]?.[stueck.id] ?? '').split(' ')
  const wert = gewichte(f, kurz)
  const frisch = name => Object.hasOwn(wert, name) && wert[name] !== false &&
    !zuletzt.slice(-3).some(v => v?.art === name)
  const reserve = !frisch(erste) && !frisch(zweite)
    ? RESERVE[raum]?.split(' ').find(frisch) : null
  let wahl, bestes = -Infinity
  for (const [name, basis] of Object.entries(wert)) {
    if (basis === false || name === letzte) continue
    const [familie, spaet] = FORM[name]
    let punkte = basis + (name === erste ? 3.6 : name === zweite ? 2 : 0)
    if (name === reserve) punkte += 2.8
    if (treibt && (familie === 'bass' || name === 'druck')) punkte += 1.6
    if (kurz && !spaet) punkte += .9
    if (gipfel && ['staffel', 'flut', 'schwebe', 'sog'].includes(name)) punkte += 1.4
    if (raum === 'waterbridge' && ['roh', 'scherenschnitt'].includes(name)) punkte -= 2
    for (let j = 1; j <= Math.min(5, zuletzt.length); j++) {
      const vor = zuletzt.at(-j)
      if (vor?.art === name) punkte -= (vor.id === stueck.id ? 13 : 10) / j
      else if (FORM[vor?.art]?.[0] === familie) punkte -= 3 / j
    }
    if (punkte > bestes) { wahl = name; bestes = punkte }
  }
  if (!wahl) return frei()
  const [, knapp = 0, lang = 0] = FORM[wahl]
  const haupt = !kurz && (gipfel || f.dicht < .65) && zuletzt.at(-1)?.haupt !== lang ? lang : knapp
  const kraft = .61 + .22 * f.dicht + .08 * f.puls + (gipfel ? .11 : 0)
    - (nr === 1 ? .045 : 0) - (raum === 'waterbridge' ? .06 : 0)
  return { art: wahl, haupt, kraft: Math.max(.55, Math.min(1, kraft)) }
}
