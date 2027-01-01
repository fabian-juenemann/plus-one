/**
 * Das Nachtbuch auf dem Bildschirm: ein aufgeschlagenes Notizbuch im Schein der Pultlampe. Links die Nacht, rechts die Entwicklung.
 * seiten() macht aus buch.ansicht() reinen Text, damit es prüfbar bleibt. Gezeichnet wird einmal beim Aufschlagen, danach kostet es nichts.
 * Das Papier ist mit Absicht dunkel und warm: Man sitzt nachts davor. Werte füllen sich wie ein Pegel, Farbe ist nie die einzige Auskunft.
 */
import { SPRACHE } from '../sprachen/aktiv.js'
import { befehl, angefangenerBefehl } from '../sprachen/befehle.js'
import { umbrich } from '../kern/abend.js'
import { HEUTE } from '../kern/leben.js'
import { plaetze, kurzname } from './uebersicht.js'
import { liesPlattenworte, wahlsatz } from '../kern/plattenwahl.js'
import { RAEUME } from '../raumliste.js'

const en = SPRACHE.id === 'en'
const locale = en ? 'en-GB' : 'de-DE'
const dropTitel = en ? 'Best drop' : 'Drop der Nacht'
const messwert = new Map([
  ['Anschläge je Minute', 'Keys per minute'], ['richtig beim ersten Mal', 'Correct on first try'],
  ['längste Strecke ohne Fehler', 'Longest clean run'], ['auf dem Schlag im Takt', 'On the beat'],
  ['Zeit am Pult', 'Time at the decks'], ['davon geschrieben', 'Time typing']
])
const titel = text => en ? messwert.get(text) ?? text : text
const LAMPE = '#c9720c', TINTE = '#1b130c', MATT = '#4a3a28', LINIE = '#8f7850'
const RAUM = Object.assign(Object.create(null), Object.fromEntries(RAEUME.map(r => [r.raum, en ? r.nameEn ?? r.name : r.name])))
const REIHEN = 8, BILDER = 3
const sicher = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const uhr = t => t == null ? '' : new Date(t).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
const tag = t => new Date(t).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
const ganz = x => Math.round(x).toLocaleString(locale)
const wie = { zahl: ganz, anteil: x => `${Math.round(x * 100)} %`, minuten: x => { const m = Math.round(x), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min` } }
const liste = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${en ? 'and' : 'und'} ${l.at(-1)}`
const gross = z => z === ' ' ? (en ? 'Space' : 'Leertaste') : z === 'ß' ? z : ['Shift', 'Umschalt'].includes(z) ? (en ? 'Shift' : 'Umschalt') : z.toUpperCase()

/** Zehn Lampen für bis zu zwanzig Lichter. */
const lampen = n => Array.from({ length: 10 }, (_, i) => `<i style="--f:${Math.max(0, Math.min(1, (n - i * 2) / 2))}"></i>`).join('')

/** Die gewerteten, die letzte und die letzte eigene Platte. Die Reihenfolge bleibt. */
export function auswahl(platten, platz = REIHEN) {
  if (platten.length <= platz) return { zeigen: platten, rest: 0 }
  if (HEUTE) {
    let frei = platz - platten.filter(p => p.zaehlt).length
    const zeigen = platten.filter(p => p.zaehlt || frei-- > 0)
    return { zeigen, rest: platten.length - zeigen.length }
  }
  const fest = new Set()
  platten.forEach((p, i) => { if (p.zaehlt) fest.add(i) })
  for (const i of [platten.length - 1, platten.findLastIndex(p => p.gewaehlt)]) if (i >= 0 && fest.size < platz) fest.add(i)
  let frei = platz - fest.size
  const zeigen = platten.filter((p, i) => fest.has(i) || frei-- > 0)
  return { zeigen, rest: platten.length - zeigen.length }
}
/** Anfang und letzter Raum. Der Drop der Nacht steht immer hinten. */
export function fotos({ raeume, drop, platten = [] }) {
  const g = RAUM[drop?.raum] ? drop : null, l = raeume.filter(r => RAUM[r.raum])
  if (HEUTE) {
    const ohne = l.filter(r => r.raum !== drop?.raum).slice(0, BILDER - (drop ? 1 : 0))
      .map(r => ({ raum: r.raum, titel: RAUM[r.raum], um: r.um, drop: false }))
    if (g) ohne.push({ raum:g.raum, titel:dropTitel, um:g.um, drop:true })
    return ohne
  }
  const ende = platten.at(-1)?.raum, letzter = l.findLast(r => r.raum === ende) ?? l.at(-1)
  const zeigen = [], platz = BILDER - (g ? 1 : 0)
  for (const r of l) if (r.raum !== g?.raum && !zeigen.some(z => z.raum === r.raum) && zeigen.length < platz) zeigen.push(r)
  if (letzter && letzter.raum !== g?.raum && !zeigen.some(r => r.raum === letzter.raum)) zeigen[platz - 1] = letzter
  const bilder = zeigen.map(r => ({ raum: r.raum, titel: RAUM[r.raum], um: r.um, drop: false }))
  if (g) bilder.push({ raum: g.raum, titel: dropTitel, um: g.um, drop: true })
  return bilder
}

function tastenkarte(karte) {
  const l = plaetze().filter(t => t.y < 330 && t.schrift !== '⇧'), x0 = Math.min(...l.map(t => t.x)), x1 = Math.max(...l.map(t => t.x + t.w)), y0 = Math.min(...l.map(t => t.y)), y1 = Math.max(...l.map(t => t.y + t.h))
  const teil = l.map((t, i) => { const w = karte[t.zeichen] ?? null, v = w === null ? null : Math.max(.08, w), m = t.x + t.w / 2, r = `x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="9"`
    return `${v ? `<clipPath id="nb${i}"><rect ${r}/></clipPath><rect x="${t.x}" y="${(t.y + t.h * (1 - v)).toFixed(1)}" width="${t.w}" height="${(t.h * v).toFixed(1)}" fill="${LAMPE}" clip-path="url(#nb${i})"/>` : ''}<rect ${r} fill="none" stroke="${v === null ? MATT : TINTE}" stroke-opacity="${v === null ? .4 : .85}" stroke-width="${v === null ? 1.6 : 2.6}"/><text x="${m}" y="${t.y + 45}" text-anchor="middle" font-size="34" font-weight="${v === null ? 480 : 700}" fill="${v === null ? '#7d6846' : TINTE}">${sicher(t.schrift)}</text>` }).join('')
  return `<svg class="nb-karte" viewBox="${x0 - 3} ${y0 - 3} ${x1 - x0 + 6} ${y1 - y0 + 6}">${teil}</svg>`
}
const fingerleiste = f => `<div class="nb-finger">${[0, 1, 2, 3, 4, 6, 7, 8, 9].map(i => `<div class="${f[i] === null ? 'leer' : ''}"><b style="--f:${f[i] ?? 0}"></b>${kurzname[i]}</div>`).join('')}</div>`

/** Eine Kurve über alle Nächte. Lücken bleiben Lücken, der heutige Punkt ist groß. Die Schrift steht nie auf der Linie. */
export function kurve(werte, art, name, { davor = false, w = 300, h = 78 } = {}) {
  const l = werte.map((y, i) => [i, y]).filter(([, y]) => y !== null); if (!l.length) return ''
  const s = l.map(([, y]) => y), min = Math.min(...s), max = Math.max(...s), spanne = Math.max(max - min, art === 'anteil' ? .04 : max * .12) || 1, L = 74, X = i => L + (werte.length < 2 ? .5 : i / (werte.length - 1)) * (w - L - 40), Y = y => 34 + (1 - (y - min) / spanne) * h, p = l.map(([i, y]) => [X(i), Y(y)]), e = p.at(-1), f = wie[art]
  return `<figure class="nb-kurve"><svg viewBox="0 0 ${w} ${h + 52}">${p.length > 1 ? `<path d="M${p.map(q => q.map(x => x.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${TINTE}" stroke-width="3" stroke-linejoin="round"/><text x="${p[0][0] - 14}" y="${p[0][1] + 7}" text-anchor="end" font-size="20" fill="${MATT}">${f(l[0][1])}</text>` : ''}${p.map((q, i) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${i === p.length - 1 ? 9 : 5}" fill="${i === p.length - 1 ? LAMPE : davor && !i && l[0][0] === 0 ? '#b79c6c' : TINTE}" stroke="${TINTE}" stroke-width="2.4"/>`).join('')}<text x="${e[0]}" y="${e[1] - 17}" text-anchor="middle" font-size="25" font-weight="720" fill="${TINTE}">${f(l.at(-1)[1])}</text></svg><figcaption>${name}</figcaption></figure>`
}

function vergleich(werte) {
  const hat = k => werte.some(w => w[k] !== null), spalten = [['erste', en ? 'first night' : 'erste Nacht'], ['letzte', en ? 'last night' : 'letzte Nacht'], ['heute', en ? 'tonight' : 'heute']].filter(([k]) => k === 'heute' || hat(k))
  return `<table class="nb-werte"><tr><th></th>${spalten.map(([, n]) => `<th>${n}</th>`).join('')}</tr>${werte.map(w => `<tr><td>${sicher(titel(w.name))}</td>${spalten.map(([k]) => `<td class="${k}">${w[k] === null ? (en ? '<small>no data</small>' : '<small>noch nichts</small>') : k === 'heute' && w.mehr ? `<em>${wie[w.art](w[k])}</em>` : wie[w.art](w[k])}</td>`).join('')}</tr>`).join('')}</table>`
}

/** @param {object|null} a buch.ansicht() @param {{bild?:(raum:string)=>string}} o @returns {string} HTML der Doppelseite */
export function seiten(a, { bild = raum => '/anfang/orte/' + raum + '.webp', worte = liesPlattenworte('') } = {}) {
  if (!a) return `<div class="nb-seite links"><div class="nb-leer">${en ? 'No entries yet.<br>Your first night will go here.' : 'Noch leer.<br>Nach der ersten Nacht steht hier, wie sie war.'}</div></div><div class="nb-seite rechts"></div>`
  const { zeigen, rest } = auswahl(a.platten), bilder = fotos(a), k = a.kombo, hoch = Math.min(300, 176 + (REIHEN - zeigen.length) * 38) - (k ? 46 : 0), breit = Math.min(hoch * 1.55, [0, 460, 306, 200][bilder.length]), z = Math.min(5, a.platten.filter(p => p.zaehlt).length), rat = en ? (a.nochNeu ? `${gross(a.nochNeu)} is still new.` : a.schwach.length ? `Try practising ${liste(a.schwach.map(gross))}.` : 'Looking steady on all your keys.') : a.nochNeu ? `${gross(a.nochNeu)} ist noch neu.` : a.schwach.length ? `Am meisten bringt gerade: ${liste(a.schwach.map(gross))}` : 'Alles, was dran war, sitzt.'
  const wahl = wahlsatz(worte, a.platten, a.nr) // Platten, die der Spieler selbst ausgesucht hat, tragen ein kleines Zeichen
  const links = `<header><b>${en ? `Night ${a.nr}` : `${a.nr}. Nacht`}</b><span>${tag(a.von)}, ${uhr(a.von)} ${en ? 'to' : 'bis'} ${uhr(a.bis)}</span></header>
<div class="nb-score"><div class="zahl">${a.lichter}</div><div><strong>${en ? 'Lights' : 'Lichter'}</strong><small>${en ? (z > 1 ? `Your top ${z} records, up to 20 each.` : 'Up to 20 per record.') : z > 1 ? `Deine ${['', '', 'zwei', 'drei', 'vier', 'fünf'][z]} besten Platten, je bis zu 20.` : 'Je Platte bis zu 20.'}<br>${en ? 'Scored against your own pace.' : 'Gemessen an dir selbst, nicht an der Uhr.'}</small></div></div>${k?.eigeneHand || k?.minute > 0 || k?.hoechste > 4 || Number.isFinite(k?.laengste) ? `<div class="nb-kombo"><b>x${ganz(k.hoechste)}</b> ${ganz(k.laengste ?? 0)} s ${en ? 'in a row' : 'im Fluss'}${k.minute > 0 ? ` · ${en ? 'Best minute' : 'Beste Minute'} ${ganz(k.minute)}${k.minutenLetzte > 0 ? ` (${en ? 'previously' : 'vorher'} ${ganz(k.minutenLetzte)})` : ''}` : ''}</div>` : k ? `<div class="nb-kombo"><b>${ganz(k.summe)} ${en ? 'points' : 'Punkte'}</b> <span>${ganz(k.punkte)} ${en ? 'times' : 'mal'} ${k.mal.toFixed(1).replace('.', en ? '.' : ',')} ${en ? 'for' : 'für'} ${ganz(k.jeMinute)} ${titel('Anschläge je Minute')}</span>${k.satz ? `<p>${sicher(k.satz)}</p>` : ''}</div>` : ''}
<table class="nb-liste">${zeigen.map(p => `<tr class="${p.zaehlt ? '' : 'aus'}"><td class="u">${uhr(p.um)}</td><td class="t"><div>${p.gewaehlt ? `<b class="nb-selbst" title="${sicher(worte.legende)}"></b>` : ''}${sicher(p.titel)} <span>${sicher(p.kuenstler)}</span></div></td><td class="b">${p.lichter === null ? (en ? '<small>short play</small>' : '<small>nur kurz</small>') : lampen(p.lichter)}</td><td class="z">${p.lichter ?? ''}</td></tr>`).join('')}</table>${rest ? `<p class="nb-rest">${en ? `and ${rest} more` : rest === 1 ? 'und eine weitere' : `und ${rest} weitere`}</p>` : ''}${wahl ? `<p class="nb-rest nb-wahl"><b class="nb-selbst"></b>${sicher(wahl)}</p>` : ''}
<div class="nb-fotos" style="--breit:${breit}px;--hoch:${hoch - (wahl ? 30 : 0)}px">${bilder.map((f, i) => `<figure class="${f.drop ? 'drop' : ''}" style="--d:${[-1.4, 1, -.8][i]}deg"><img src="${bild(f.raum)}" alt=""><figcaption>${f.titel}<span>${uhr(f.um)}</span></figcaption></figure>`).join('')}</div>
${a.zeile ? `<div class="nb-zeile"><p>${en ? 'Clean line of the night' : 'Zeile der Nacht, ohne einen Fehler'}</p><div style="font-size:${a.zeile.text.length > 44 ? 23 : 29}px">${sicher(a.zeile.text)}</div></div>` : ''}`
  const bilanz = a.bilanz ? '<p class="nb-bilanz">' + umbrich(a.bilanz, 56).map(sicher).join('<br>') + '</p>' : ''
  const rechts = `${bilanz}${vergleich(a.werte)}
<h3>${en ? 'Your keys' : 'Deine Tasten'} <span>${en ? 'more fill means steadier typing' : 'je voller, desto sicherer'}${a.neu.length ? `. ${en ? 'New' : 'Neu'}: ${sicher(liste(a.neu.map(gross)))}` : ''}</span></h3>${tastenkarte(a.karte)}
<h3>${en ? 'Your fingers' : 'Deine Finger'} <span>${sicher(rat)}</span></h3>${fingerleiste(a.finger)}
<h3>${en ? 'All nights' : 'Alle Nächte'} <span>${en ? (a.kurve.tempo.length > 1 ? 'one point per night played' : 'the next night starts the curve') : a.kurve.tempo.length > 1 ? 'gezählt in Nächten, nicht in Tagen' : 'ab der nächsten wird daraus eine Kurve'}</span></h3><div class="nb-kurven">${kurve(a.kurve.tempo, 'zahl', titel('Anschläge je Minute'), a.kurve)}${kurve(a.kurve.genau, 'anteil', titel('richtig beim ersten Mal'), a.kurve)}</div>`
  return `<div class="nb-seite links">${links}</div><div class="nb-seite rechts">${rechts}</div>`
}

export const STIL = `
#nachtbuch{position:absolute;inset:0;z-index:30;opacity:0;transition:opacity .45s;pointer-events:none;font-family:Tafel,sans-serif;color:${TINTE};background:radial-gradient(1200px 900px at 34% 26%,rgba(58,34,12,.72),rgba(8,5,3,.94) 72%)}
#nachtbuch.auf{opacity:1}:where(#nachtbuch) :where(*){box-sizing:border-box;margin:0}
#nachtbuch .nb-buch{position:absolute;left:0;top:0;width:1600px;height:1000px;transform:scale(1.2);transform-origin:0 0}
#nachtbuch .nb-deckel{position:absolute;left:58px;top:26px;width:1484px;height:924px;display:flex;border-radius:15px;background:#0f0b08;padding:11px 13px;box-shadow:0 34px 90px #000,0 0 0 1px #2a2018}
.nb-seite{width:50%;height:100%;padding:24px 40px 20px;position:relative;overflow:hidden;background-color:#b99e72}
.nb-seite.links{border-radius:8px 0 0 8px;background-image:linear-gradient(90deg,transparent 80%,rgba(40,22,6,.5)),radial-gradient(900px 760px at 46% 20%,rgba(238,205,148,.5),transparent 70%),linear-gradient(200deg,transparent 40%,rgba(60,36,12,.34))}
.nb-seite.rechts{border-radius:0 8px 8px 0;background-image:linear-gradient(270deg,transparent 82%,rgba(40,22,6,.55)),radial-gradient(900px 760px at 8% 16%,rgba(238,205,148,.38),transparent 72%),linear-gradient(160deg,transparent 35%,rgba(60,36,12,.36))}
.nb-seite header{display:flex;justify-content:space-between;align-items:baseline;font-size:20px;color:${MATT};border-bottom:2.5px solid ${TINTE};padding-bottom:7px}.nb-seite header b{font-size:30px;color:${TINTE};font-weight:740}
.nb-score{display:flex;align-items:center;gap:24px;margin:12px 0 6px}.nb-score .zahl{font-size:104px;font-weight:780;line-height:.92;letter-spacing:-3px}.nb-score strong{font-size:30px;font-weight:720}.nb-score small{display:block;font-size:19px;color:${MATT};line-height:1.35}
.nb-kombo{flex:none;font-size:18.5px;line-height:1.3;color:${MATT};margin:0 0 7px;white-space:nowrap}.nb-kombo b{font-size:23px;font-weight:740;color:${TINTE};margin-right:6px}.nb-kombo p{color:${TINTE};font-weight:560}
.nb-liste{font-size:19.5px;width:100%;border-collapse:collapse;table-layout:fixed}.nb-liste td{padding:4px 0;border-bottom:1.5px solid ${LINIE}88;white-space:nowrap}.nb-liste .u{color:${MATT};width:62px}.nb-liste .t{font-weight:680}.nb-liste .t div{overflow:hidden;text-overflow:ellipsis}.nb-liste .t span{color:${MATT};font-weight:460}.nb-liste .b{text-align:right;width:214px}.nb-liste .z{text-align:right;width:36px;font-weight:740}.nb-liste small{color:${MATT}}
.nb-liste i{display:inline-block;width:15px;height:15px;border-radius:50%;margin-left:5px;border:2px solid ${TINTE};vertical-align:-1px;background:linear-gradient(90deg,${LAMPE} calc(var(--f)*100%),transparent 0)}.nb-liste .aus{opacity:.6}.nb-selbst{display:inline-block;width:15px;height:15px;margin-right:8px;border-radius:50%;vertical-align:-1.5px;background:radial-gradient(circle,#b99e72 0 1.6px,${LAMPE} 2.2px 4px,${TINTE} 4.6px)}.nb-rest{font-size:17px;color:${MATT};padding-top:4px}
.nb-seite.links{display:flex;flex-direction:column}.nb-fotos{flex:1;min-height:0;display:flex;justify-content:space-evenly;align-items:center;margin:14px -8px 0}.nb-fotos figure{position:relative;background:#d9c7a4;padding:8px 8px 5px;box-shadow:0 6px 16px rgba(30,16,4,.5);transform:rotate(var(--d));flex:none}.nb-fotos figure:before{content:'';position:absolute;top:-11px;left:36%;width:72px;height:21px;background:#1d1712dd;transform:rotate(-2deg)}
.nb-fotos img{width:var(--breit);height:var(--hoch);object-fit:cover;display:block;filter:brightness(.92)}.nb-fotos .drop img{outline:4px solid ${LAMPE}}.nb-fotos figcaption{font-size:17.5px;font-weight:680;padding-top:5px;display:flex;justify-content:space-between;gap:6px;white-space:nowrap}.nb-fotos figcaption span{color:${MATT};font-weight:470}
.nb-zeile{flex:none}.nb-zeile p{font-size:18px;color:${MATT};margin-bottom:5px}.nb-zeile div{background:#0f0a07;color:#ffd9a0;font-weight:600;text-align:center;padding:12px 10px;border-radius:5px;text-shadow:0 0 14px #ff9a3c99}
.nb-bilanz{font-size:19px;line-height:1.2;font-weight:600;margin-bottom:7px}
.nb-seite .nb-bilanz~h3{margin-top:8px}
.nb-werte{width:100%;border-collapse:collapse;font-size:20.5px}.nb-werte th{font-weight:500;color:${MATT};text-align:right;font-size:18.5px;padding-bottom:2px}.nb-werte td{text-align:right;padding:3.5px 0;border-bottom:1.5px solid ${LINIE}88}.nb-werte td:first-child{text-align:left}.nb-werte .heute{font-weight:760;font-size:24px}.nb-werte em{font-style:normal;background:linear-gradient(transparent 60%,#dd8d2399 0);padding:0 3px}.nb-werte small{font-size:17px;font-weight:460;color:${MATT}}
.nb-seite h3{font-size:21.5px;font-weight:720;margin:17px 0 7px;display:flex;justify-content:space-between;align-items:baseline}.nb-seite h3 span{font-size:17.5px;font-weight:470;color:${MATT}}
.nb-karte{width:100%;display:block;font-family:Tafel,sans-serif}.nb-finger{display:flex;gap:10px;font-size:17.5px;text-align:center}.nb-finger div{flex:1}.nb-finger b{display:block;height:28px;border:2.4px solid ${TINTE};border-radius:6px;margin-bottom:3px;background:linear-gradient(90deg,${LAMPE} calc(var(--f)*100%),transparent 0)}.nb-finger .leer{opacity:.4}
.nb-kurven{display:flex;justify-content:space-between;gap:20px}.nb-kurve{width:48%}.nb-kurve svg{width:100%;display:block;font-family:Tafel,sans-serif;overflow:visible}.nb-kurve figcaption{font-size:17.5px;color:${MATT};text-align:center}
.nb-leer{font-size:30px;line-height:1.5;text-align:center;margin-top:330px;color:${MATT}}
.nb-fuss{position:absolute;left:0;right:0;top:958px;text-align:center;color:#c9b48f;font-size:20px}.nb-fuss b{color:#ffd9a0;font-weight:640}`

export class Notizbuch {
  /** @param {{eltern:HTMLElement, ansicht:(nacht:number)=>object|null}} o eltern: die Bühne, 1920 mal 1200 */
  constructor({ eltern, ansicht }) { this.eltern = eltern; this.ansicht = ansicht; this.offen = false; this.nacht = 0; this.getippt = '' }
  get verdeckt() { return this.offen || performance.now() < this.wegAb }
  /** Aufschlagen. zu: was danach geschieht. */
  auf(zu = () => {}) {
    if (!this.el) { const s = document.createElement('style'); s.textContent = STIL; document.head.append(s); this.el = document.createElement('div'); this.el.id = 'nachtbuch'; this.eltern.append(this.el) }
    this.offen = true; this.nacht = 0; this.getippt = ''; this.danach = zu; this.#male(); requestAnimationFrame(() => { if (this.offen) this.el.classList.add('auf') }) /* schon wieder zu? Dann bleibt es zu */
  }
  zu() { if (!this.offen) return; this.offen = false; this.wegAb = performance.now() + 450; this.el.classList.remove('auf'); this.danach() }
  /** Leertaste blättert zu älteren Nächten und am Ende wieder nach vorn, das Wort „zurück“ schließt. Wer das Ü noch nicht findet: Enter und Escape gehen auch. */
  tippe(z, code = '') {
    if (!this.offen) return; if (code === 'Enter' || code === 'Escape') return this.zu()
    if (z === ' ') { this.nacht = this.a?.aeltere ? this.nacht + 1 : 0; this.getippt = ''; this.#male(); return }
    const c = z.toLowerCase(), neu = this.getippt + c
    this.getippt = angefangenerBefehl('zurück', neu) ? neu : angefangenerBefehl('zurück', c) ? c : ''
    if (this.getippt === 'zurück' || this.getippt === befehl('zurück')) return this.zu()
    this.#fuss()
  }
  #fuss() {
    const f = this.el.querySelector('.nb-fuss'), n = this.getippt.length, wort = angefangenerBefehl('zurück', this.getippt)
    const blatt = en ? '<b>Space</b> turns the page' : '<b>Leertaste</b> blättert'
    if (f) f.innerHTML = `${this.a?.aeltere || this.nacht ? blatt + ' &nbsp;&nbsp; ' : ''}<b><u>${wort.slice(0, n)}</u>${wort.slice(n)}</b> ${en ? 'closes the book' : 'schließt das Buch'}`
  }
  #male() { this.a = this.ansicht(this.nacht); this.el.innerHTML = `<div class="nb-buch"><div class="nb-deckel">${seiten(this.a, { worte: this.plattenworte })}</div><div class="nb-fuss"></div></div>`; this.#fuss() }
}
