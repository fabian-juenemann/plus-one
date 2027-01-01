import {suchstand213} from "../../einstellungen.js"
/**
 * Gesten: kurze Handlungen mit eigenen Fotos (klatschen, auf dich zeigen, Haare zurück, …), zusätzlich zum Tanzen. Welche Fotos zu welcher Geste gehören, steht in menge.json (geste, bild).
 * Der ganze Körper tanzt dabei weiter. Diese Datei sagt nur, wann jemand etwas tut, welches Foto gerade gilt und wie sich die Arme darüber hinaus bewegen.
 */
import { klatschen } from './bewegung.js'
const zufall = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
/** dauer in Schlägen, momente: wie gern jemand das in diesem Moment von sich aus tut. ruhe: Anteil des Tanzens, der in den Armen bleibt. fest: Eine Hand liegt am Kopf an, darum bewegen sich beide nur zusammen. */
export const GESTEN = {
  klatschen: { dauer: 8, ruhe: .25, paar: true, momente: { groove: .2, rollen: .45, uebergang: .25, ausklang: .5, ende: .7, gehen: .5 } },
  zeigen: { dauer: 4, ruhe: .3, momente: { groove: .05, rollen: .12, gehen: .2 } },
  haare: { dauer: 6, ruhe: 0, fest: true, momente: { groove: .14, break: .16, uebergang: .14, ankommen: .1 } },
  applaus: { dauer: 8, ruhe: .15, paar: true, momente: { rollen: .4, ausklang: .5, ende: .7, uebergang: .2 } },
  faust: { dauer: 8, ruhe: .1, momente: { groove: .12, rollen: .45, treibend: .3, uebergang: .15 } },
  druecken: { dauer: 8, ruhe: .3, momente: { groove: .16, break: .12, uebergang: .15 } },
  trommeln: { dauer: 8, ruhe: 0, momente: { groove: .1, rollen: .3, treibend: .2 } },
  faecher: { dauer: 12, ruhe: .1, momente: { groove: .28, break: .3, rollen: .3, uebergang: .25, ausklang: .3 } },
  winken: { dauer: 6, ruhe: .2, momente: { ankommen: .3, einlass: .2, gehen: .4, ausklang: .2 } },
  anstossen: { dauer: 4, ruhe: .15, momente: { groove: .08, ankommen: .25, uebergang: .15, ausklang: .2 } },
  trinken: { dauer: 5, ruhe: 0, fest: true, momente: { groove: .08, break: .16, ankommen: .25, einlass: .25, uebergang: .1 } },
  schweiss: { dauer: 4, ruhe: 0, fest: true, momente: { rollen: .16, uebergang: .14, ausklang: .2 } },
  muetze: { dauer: 8, ruhe: 0, fest: true, momente: { rollen: .2, treibend: .1 } },
  ohr: { dauer: 6, ruhe: 0, fest: true, momente: { break: .2, uebergang: .1, ankommen: .1 } },
  gruss: { dauer: 3, ruhe: 0, fest: true, momente: { ankommen: .15, uebergang: .15, gehen: .3 } },
  herz: { dauer: 6, ruhe: 0, momente: { ausklang: .4, ende: .5, rollen: .08, gehen: .2 } },
  daumen: { dauer: 4, ruhe: .2, momente: { uebergang: .2, groove: .06, gehen: .2 } }
}
/** Diese ruhen noch: Bei Anstoßen, Faust, Drücken und Applaus verdeckt das Pult die Arme so, dass die Hände allein in der Luft stehen, Herz und Daumen hat noch niemand im Raum gesehen. ?gesten=alle zeigt sie zum Ansehen. */
export const RUHT = new Set(new URLSearchParams(suchstand213 ?? '').get('gesten') === 'alle' ? [] : ['anstossen', 'faust', 'druecken', 'applaus', 'herz', 'daumen'])
/** Womit jemand auf eine fehlerfreie Zeile antwortet, das Deutlichste zuerst. */
const DANK = ['zeigen', 'herz', 'daumen', 'gruss', 'winken']
/** Von sich aus höchstens eine Geste je sechzehn Takte und Mensch, und das nur in einem Drittel der Fälle: Gesten sind Würze, sonst sieht die Menge nach Theater aus. */
const BLOCK = 64, OFT = .34
/** Was dieser Mensch gerade tut: { name, seit, bilder } oder null. Rein aus Moment und Schlag, darum gibt es kein Gedächtnis und nichts bleibt hängen. seit: Schlag, auf dem es begann. gewuenscht: so viele Schläge ist es her, dass das getippte Wort „klatschen“ hier ankam, sonst -1. */
export function gesteVon(m, moment, schlag, beginn, W = null, gewuenscht = -1) {
  const J = m.je?.gesten; if (!J) return null; const kann = name => J[name] && !RUHT.has(name), tut = (name, seit) => J[name] ? { name, seit, bilder: J[name] } : null
  if (m.zwangGeste !== undefined) return m.zwangGeste && tut(m.zwangGeste, schlag)     // nur für Prüfbilder, siehe zwang in mienen.js
  // Wer mitklatscht, steht schon in vierhaende.js. Eine spontane Geste
  // ließe noch jemanden vor dem ersten oder nach dem letzten Ton klatschen.
  if (W?.vier) return null
  // Antwort auf das Spiel geht vor: Wer nach einer fehlerfreien Zeile herüberschaut, zeigt auf dich. Auf „klatschen“ klatscht, wer es kann.
  const t = schlag - (W?.sauber ?? -1e9); const dank = t >= .5 && t < 5 && DANK.find(kann); if (dank && m.blickNr >= 0 && Math.floor(zufall(W.sauber * .37) * m.blickZahl) === m.blickNr) return tut(dank, W.sauber + .5)
  if (gewuenscht >= 0 && (kann('klatschen') || kann('applaus'))) return tut(kann('klatschen') ? 'klatschen' : 'applaus', Math.ceil(schlag - gewuenscht))
  // Jeder mit eigenem Beginn auf einem ganzen Takt. Nie über einen Wechsel des Moments hinweg
  const ab = 4 * Math.floor(zufall(m.samen * 3.1) * 16), b = Math.floor((schlag - ab) / BLOCK), seit = b * BLOCK + ab, u = zufall(m.samen * 7.7 + b * 1.618); let summe = 0; if (seit < beginn + 2) return null
  let alle = 0; for (const name in J) if (kann(name)) alle += GESTEN[name]?.momente[moment] ?? 0; const teil = Math.min(1, OFT / (alle || 1))     // Wer viele Gesten kann, macht trotzdem nicht mehr davon
  for (const name in J) { const g = GESTEN[name]; if (!g || !kann(name)) continue; summe += (g.momente[moment] ?? 0) * teil; if (u < summe) return schlag - seit < g.dauer ? tut(name, seit) : null }
  return null
}
const winkel = (G, a, b) => Math.atan2(G[b][1] - G[a][1], G[b][0] - G[a][0]), kuerzer = w => w - Math.PI * 2 * Math.round(w / (Math.PI * 2))
/** Wie weit die vier Armgelenke von Haltung p nach Haltung q gedreht werden müssten: Schulter und Ellbogen links, dann rechts, in Bogenmaß. */
export function wegVon(p, q) {
  const A = p.gelenke, B = q.gelenke, aus = []; for (const s of ['l', 'r']) { const o = kuerzer(winkel(B, 'schulter_' + s, 'ellbogen_' + s) - winkel(A, 'schulter_' + s, 'ellbogen_' + s)); aus.push(o, kuerzer(winkel(B, 'ellbogen_' + s, 'hand_' + s) - winkel(A, 'ellbogen_' + s, 'hand_' + s)) - o) } return aus
}
const KLATSCH = { abstand: 0, seit: 0, bis: 0, zusammen: false }, hand = p => Math.hypot(p.gelenke.hand_l[0] - p.gelenke.hand_r[0], p.gelenke.hand_l[1] - p.gelenke.hand_r[1])
const ARME = [0, 0, 0, 0], welle = (s, je = 1) => Math.sin(s / je * Math.PI * 2)
/**
 * Wie sich der Arm der Geste im Takt bewegt. s: Schlag, o: 0 linker, 2 rechter Arm, w: auf welcher Seite des Bildes er ist, damit außen für beide dasselbe heißt.
 * Kleine Wege: Das Foto zeigt die Geste schon, die Bewegung macht sie nur lebendig.
 */
const BEWEGT = {
  zeigen(s, o, w) { const f = s - Math.floor(s), k = f < .5 ? Math.sin(f * 2 * Math.PI) : 0; ARME[o] = -.07 * k * w; ARME[o + 1] = .05 * k * w },
  // Auf dem Schlag ist die Faust oben, dazwischen sinkt sie: Der Arm geht nach außen, der Unterarm richtet sich dabei auf
  faust(s, o, w) { const k = (.5 - .5 * Math.cos(s * Math.PI * 2)) ** 1.4; ARME[o] = .2 * k * w; ARME[o + 1] = -.34 * k * w },
  druecken(s) { const k = .5 + .5 * Math.cos(s * Math.PI * 2); ARME[0] = -.07 * k; ARME[2] = .07 * k; ARME[1] = -.05 * k; ARME[3] = .05 * k },
  winken(s, o, w) { ARME[o] = .04 * welle(s) * w; ARME[o + 1] = .2 * welle(s) * w },
  anstossen(s, o, w) { const f = ((s % 4) + 4) % 4, k = f < 1 ? Math.sin(f * Math.PI) : 0; ARME[o] = -.06 * k * w; ARME[o + 1] = .08 * k * w },
  daumen(s, o, w) { ARME[o + 1] = .06 * welle(s) * w },
  // Zwei Fotos, abwechselnd auf jedem Schlag. Vor dem Wechsel laufen die Arme schon aufeinander zu
  trommeln(s, o, w, m, P, B) {
    const n = Math.floor(s), f = s - n, a = ((n % 2) + 2) % 2; AUS.pose = B[a] ?? B[0]; if (B.length < 2) return
    const q = (m.je.trommelweg ??= [wegVon(P[B[0]], P[B[1]]), wegVon(P[B[1]], P[B[0]])])[a], k = f > .72 ? .4 * (f - .72) / .28 : f < .18 ? .4 * (1 - f / .18) : 0; for (let i = 0; i < 4; i++) ARME[i] = Math.max(-.5, Math.min(.5, q[i])) * k
  },
  // Offen wedelt sie, in jedem zweiten Takt klappt er für einen Schlag zu
  faecher(s, o, w, m, P, B) { const f = ((s % 8) + 8) % 8; if (B.length > 1 && f >= 7) AUS.pose = B[1]; else { ARME[o] = .03 * welle(s, .5) * w; ARME[o + 1] = .11 * welle(s, .5) * w } }
}
const AUS = { pose: 0, arme: ARME, ruhe: 1, fest: false }
/**
 * Für das Bild jetzt: welches Foto (Nummer in P) und wohin die Arme zusätzlich zeigen. Gibt immer dasselbe Objekt zurück.
 * jeder: auf jeden wievielten Schlag geklatscht wird, sonst auf Zwei und Vier. Die Hände folgen Aufnahmen echter Menschen (klatschen in bewegung.js).
 */
export function fuehre(m, P, pose, schlag, takt, jeder = 2) {
  const p = P[pose], g = GESTEN[p.geste], B = m.je.gesten?.[p.geste]; AUS.pose = pose; AUS.ruhe = g?.ruhe ?? 1; AUS.fest = g?.fest ?? false; ARME.fill(0); if (!B) return AUS
  if (g.paar && B.length > 1) {     // Zusammengelegte Hände teilen sich im Netz dieselben Maschen, darum öffnet sich nur das Foto mit den getrennten
    const a = klatschen(schlag, { takt, jeder, auf: jeder - 1, versatz: -.02 + .06 * zufall(m.samen * 4.7) }, KLATSCH), w = m.je.klatschweg ??= Object.assign(wegVon(P[B[0]], P[B[1]]), { zu: hand(P[B[1]]), auf: hand(P[B[0]]) }), offen = a.abstand / Math.max(.1, w.auf - w.zu); if (a.zusammen) { AUS.pose = B[1]; return AUS }
    const k = Math.max(-.3, Math.min(.8, 1 - offen)); for (let i = 0; i < 4; i++) ARME[i] = w[i] * k
  } else if (BEWEGT[p.geste]) { const G = p.gelenke, links = G.hand_l[1] - G.schulter_l[1] > G.hand_r[1] - G.schulter_r[1]; BEWEGT[p.geste](schlag - m.spaet * .5, links ? 0 : 2, links ? -1 : 1, m, P, B) }
  return AUS
}
