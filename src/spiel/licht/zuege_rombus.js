/**
 * Die Abläufe der Halle Rombus. Streng: Ein Ablauf bewegt immer nur eine Sache, der Rest steht dunkel daneben.
 * Strahler sind hier die Hauptdarsteller. Was die Abläufe an Strahlen dazugeben, hat die Farbe der Halle, darum bleibt der Strahl, den eine gute Zeile stellt, als einziger satt blau, rot oder weiß.
 * Alles hängt unter dem Dach oder an der Traverse. Leisten und Säulenlampen an den Seiten machen bei keinem Ablauf mit.
 * Rot springt nie: Lampen auf der rechten Seite brauchen eine gute halbe Sekunde (tau).
 */
import { F } from './farben.js'
import { weich, rund, fleck, pendel, klang, fenster, rest } from './zuege.js'

const ROT = .6, l = (x, q, art, mehr) => ({ x, q, art, ...mehr })
const LAMPEN = [
  ...[1, 2, 3].map(n => [new RegExp(`^traeger_${n}`), l(0, (n - 1) / 2, 'binder')]),
  [/^gegenlicht/, l(0, 1.1, 'gegen')], [/^streif_boden/, l(0, .55, 'boden')],
  [/^boxen_links/, l(-.75, .75, 'box')], [/^boxen_rechts/, l(.75, .75, 'box', { tau: ROT })], [/^spot_mitte/, l(0, .6, 'senkrecht')], [/^keller/, l(-.4, .9, 'keller', { fein: true })]
]

/** So neigen sich die hinteren Köpfe, wenn man ihre Strahlen sehen soll: knapp über der Tafel auf uns zu. Was tiefer zielt, hebt tafelfrei() in zuege.js an. */
const ZU_UNS = -.17

const GROOVE = [
  { name: 'Lauf in die Tiefe', takte: 8, bild(L, k) { const h = fleck(L.q - (rest(k.b, 8) / 8 * 1.7 - .3), .42); return [.28 + 1.5 * h, .24 * h] }, strahl(K, k) { const h = fleck((K.r ? 1 : .35) - (rest(k.b, 8) / 8 * 1.7 - .3), .5); return { dazu: .55 * h, dreh: .06 * K.sg, neig: -.30 } } },
  { name: 'Welle quer', takte: 8, bild(L, k) { const h = fleck(L.x + Math.cos(k.b * Math.PI / 8), .75); return [.22 + 1.6 * h, (L.x ? .26 : .08) * h] }, strahl(K, k) { return { dazu: .95 * fleck(K.x + Math.cos(k.b * Math.PI / 8), .5), dreh: K.r ? -.35 * K.x : 0, neig: K.r ? ZU_UNS : -.30 } } },
  { name: 'Frage und Antwort', takte: 8, bild(L, k) { const x = rest(k.b, 8), li = fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8), re = fenster(x, 4, 8, 1.4); return !L.x ? [.35 + .2 * k.m.kick, 0] : L.x < 0 ? [.15 + 1.7 * li * (.45 + .55 * k.m.kick), .22 * li] : [.15 + 1.7 * re, .20 * re] }, strahl(K, k) { const x = rest(k.b, 8), an = K.links ? fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8) : fenster(x, 4, 8, 1.4); return { dazu: .7 * an, dreh: K.sg * (.55 + .35 * K.o), neig: -.26 - .12 * K.o } } },
  { name: 'Atmen', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'box' ? [.4 + 1.1 * k.m.bass, .05] : [.25 + 1.45 * a, .14 * a] }, strahl(K, k) { const a = rund(k.b / 16 + .5); return { dazu: .50 * a, dreh: K.sg * -(.04 + .62 * a * K.o), neig: -.22 - .20 * (1 - a) } } },
  { name: 'Fächer', takte: 8, bild(L, k) { return L.art === 'binder' ? [.5 + .7 * k.m.kick, .10 * k.m.kick] : .34 }, strahl(K, k) { const auf = weich(pendel(k.b / 16)); return { dazu: .75, dreh: -K.sg * (.12 + K.o) * (.10 + .85 * auf), neig: K.r ? ZU_UNS + .05 * auf : -.26 } } },
  { name: 'Kreuzen', takte: 8, bild(L, k) { return L.art === 'gegen' ? [1.5, .22] : L.art === 'boden' ? [1.3, .10 * k.m.bass] : .22 }, strahl(K, k) { const q = Math.sin(k.b * Math.PI / 16); return { dazu: .65, dreh: (K.r ? 1 : -1) * .85 * q, neig: K.r ? ZU_UNS : -.30 } } },
  { name: 'Eine wandert', takte: 8, bild: L => L.art === 'gegen' ? .5 : .3, strahl(K, k) { const x = rest(k.b / 4, K.n), w = Math.abs(x - K.rang - .5), h = 1 - weich((Math.min(w, K.n - w) - .38) / .24); return { dazu: 1.15 * h, dreh: .08 * K.sg, neig: K.r ? ZU_UNS : -.42 } } },
  { name: 'Von außen zur Mitte', takte: 8, bild(L, k) { const x = rest(k.b, 8) / 8, h = fleck(Math.abs(L.x) - (1.25 - 1.5 * x), .5); return [.22 + 1.6 * h, .25 * h] }, strahl(K, k) { const x = rest(k.b, 8) / 8; return { dazu: .9 * fleck(K.o - (1.25 - 1.5 * x), .4), dreh: K.sg * (.10 + .42 * K.o), neig: -.36 } } }
]
const BREAK = [
  { name: 'Einer sucht', takte: 8, bild(L, k) { return L.art === 'senkrecht' ? .30 : L.art === 'gegen' ? [1, .05 + .16 * k.m.stimme] : 1 }, strahl(K, k) { return K.rang === 5 ? { an: 0, dazu: 1.3, dreh: .80 * Math.sin(k.b * Math.PI / 16), neig: ZU_UNS + .05 * Math.sin(k.b * Math.PI / 11) } : { an: 0 } } },
  { name: 'Ferne', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'senkrecht' ? .12 : L.art === 'gegen' ? [1, .34 * (.25 + .75 * a) * (.6 + .6 * k.m.stimme)] : L.art === 'binder' && L.q === 1 ? [1, .22 * a] : 1 }, strahl(K, k) { return K.r ? { dazu: .40 * rund(k.b / 16 + .5), dreh: 0, neig: -.14 } : { an: 0 } } },
  { name: 'Kathedrale', takte: 8, bild(L) { return L.art === 'senkrecht' ? .55 : 1 }, strahl(K, k) { const x = rest(k.b, 24) / 8, h = K.r ? 0 : fleck(rest(2 - Math.round(K.o * 2) - x + 1.5, 3) - 1.5, 1); return { an: .1, dazu: 2.4 * h, dreh: 0, neig: -1.30 } } }
]
const stufe = f => f < .4 ? 4 : f < .75 ? 2 : 1 // nie dichter als ein Schlag: bei 145 bpm sind das 414 ms
const AUFBAU = [
  { name: 'Verdichten', takte: 16, bild(L, k) { const f = k.z.fortschritt, d = stufe(f), h = klang(rest(k.b, d), d * .8); return L.x > 0 ? .5 : [.35 + 1.2 * h, (L.art === 'binder' ? .20 : .06) * h * (.35 + .65 * f)] }, strahl(K, k) { const f = k.z.fortschritt, h = klang(rest(k.b, stufe(f)), 2); return K.r ? { an: .3, dazu: (.10 + .55 * f) * (.35 + .65 * h), dreh: -K.sg * (.12 + K.o) * .8 * (1 - f), neig: ZU_UNS } : { an: .45 + .55 * h } } },
  { name: 'Sog in die Tiefe', takte: 16, bild(L, k) { const f = k.z.fortschritt, h = fleck(L.q - (rest(k.b, 4) / 4 * 1.6 - .2), .45), da = 1 - weich((f * 1.15 - L.q) / .25); return [da * (.4 + 1.3 * h), da * .20 * h] }, strahl(K, k) { const f = k.z.fortschritt; return K.r ? { dazu: .5 * f, dreh: 0, neig: -.14 } : { an: 1 - weich(f * 1.6), dreh: .5 * K.sg * f, neig: -.24 } } },
  { name: 'Einer kommt zum andern', takte: 16, bild(L) { return L.art === 'gegen' || L.art === 'senkrecht' ? 1.2 : .25 }, strahl(K, k) { const da = weich((k.z.fortschritt * (K.n + 1) - (K.r ? 11 - (K.rang >> 1) : K.rang >> 1)) / .8); return { an: .05, dazu: .75 * da, dreh: K.r ? 0 : .32 * K.sg * K.o, neig: K.r ? -.16 : -.55 } } }
]
const ROLLEN = [
  { name: 'Jagd', takte: 8, bild(L, k) { return L.x ? .7 : [.6 + .5 * k.m.kick, 0] }, strahl(K, k) { const spalte = Math.round((K.x + 1) * 2.5), x = rest(k.b - spalte, 6); return { an: .16 + 1.7 * klang(x, 2.6) * weich(x / .12), dreh: 0, neig: K.r ? -.16 : -.36 } } },
  { name: 'Schere', takte: 8, bild(L) { return L.art === 'gegen' ? 1.3 : .75 }, strahl(K, k) { return { an: 1.1, dreh: (K.r ? -1 : 1) * .9 * Math.cos(k.b * Math.PI / 8), neig: K.r ? -.18 : -.34 } } },
  { name: 'Alle pendeln', takte: 8, bild(L, k) { const h = fleck(L.x - Math.sin(k.b * Math.PI / 8), .9); return L.x ? .3 + 1.3 * h : .7 }, strahl(K, k) { return { an: 1, dreh: .72 * Math.sin(k.b * Math.PI / 8), neig: -.24 } } },
  { name: 'Kick vorn, Hi-Hat hinten', takte: 8, bild(L, k) { const m = k.m; return L.art === 'binder' ? [.25 + 1.3 * m.kick, .10 * m.kick] : L.art === 'box' ? .3 + 1.5 * m.bass : L.art === 'gegen' ? .4 + 1.3 * m.stimme : L.art === 'boden' ? .4 + m.bass : .5 }, strahl(K, k) { return K.r ? { an: .55 + .35 * k.m.hihat, dreh: -.25 * K.sg * K.o, neig: -.14 } : { an: .25 + 1.15 * k.m.kick, dreh: .30 * K.sg, neig: -.46 } } },
  { name: 'Treppe', takte: 8, bild(L, k) { const x = rest(k.b, 4), da = weich((x - L.q * 2) / .3) * (1 - weich((x - 3.2) / .8)); return L.art === 'binder' ? [.2 + 1.5 * da, .12 * da] : .45 }, strahl(K, k) { const x = rest(k.b, 4), da = K.r ? weich((x - 2) / .4) : weich(x / .4); return { an: .35 + .8 * da * (1 - weich((x - 3.2) / .8)), dreh: .2 * K.sg, neig: K.r ? -.15 : -.5 } } },
  { name: 'Wellental', takte: 8, bild(L, k) { return L.x ? .5 + .6 * rund(k.b / 8 - L.q * .5) : .5 }, strahl(K, k) { const w = Math.sin(Math.PI * 2 * (k.b / 8 - (K.x + 1) / 2)); return { an: .85 + .35 * w, dreh: 0, neig: -.36 - .24 * w } } }
]
const EXTRA = [{ // acht Takte, in denen der Lichtmensch zeigt, was er kann: Lauf, Fächer, Kreuz, alles
  name: 'Ehrenrunde', takte: 8,
  bild(L, k) { const h = k.b < 8 ? fleck(L.x - (k.b / 8 * 2.6 - 1.3), .8) : k.b < 24 ? .5 + .5 * k.m.kick : 1; return L.x > 0 && k.b >= 8 && k.b < 24 ? 1 : [.3 + 1.3 * h, .22 * h] },
  strahl(K, k) {
    const b = k.b, lauf = weich((b - K.rang * .6) / .8), auf = weich((b - 8) / 5), kreuz = weich((b - 15) / 3), hoch = weich((b - 23) / 3)
    const d1 = -K.sg * K.o * (.1 + .85 * auf), d2 = (K.r ? 1 : -1) * .8 * Math.cos((b - 16) * Math.PI / 8); return { an: 1, dazu: 1.1 * lauf, dreh: (d1 + (d2 - d1) * kreuz) * (1 - hoch) + -K.sg * .35 * K.o * hoch, neig: (-.34 + .06 * kreuz) * (1 - hoch) - .10 * hoch }
  }
}]

const EISIG = [.62, .82, 1], TIEFBLAU = [.07, .24, 1], BLEIBT = { not: 1, nacht: .7, hof: .6, pult: .5, keller: .4 }
/** Große Momente der Halle, jeder höchstens einmal je Nacht (gross.js). Der größte bleibt der Säulengang im Gipfel. */
export const GROSS_ROMBUS = [
  { name: 'Nur Gegenlicht', wann: ['groove', 'rollen'], von: .08, bis: .60, takte: 8, geht: z => !(z.gipfelAb >= 0), // Eine Reihe weißer Lampen ganz hinten unter dem Dach. Von der Menge bleibt nur der Umriss
    licht: g => g.rolle === 'gegen' ? [0, 1.5, EISIG] : g.rolle === 'blinder' ? [0, .10, EISIG] : BLEIBT[g.rolle] ?? 0, nebel: () => .5, blende: () => 1 },
  { name: 'Das Tor geht auf', wann: ['groove', 'klein'], von: .30, bis: .85, takte: 16, // Zwei weiße Strahlen stehen nebeneinander und trennen sich in 32 Schlägen bis zu den Wänden. Dann stehen auf einen Schlag alle zwölf da
    licht: (g, L, k) => { const auf = weich(k.b / 32), alle = weich((k.b - 32) / .5); return g.rolle === 'gegen' ? [0, .20 + .25 * auf + .15 * alle, EISIG] : g.rolle === 'blinder' ? [0, .10 * alle, EISIG] : BLEIBT[g.rolle] ?? 0 }, blende: () => 1.25,
    strahl(K, k) { const auf = weich(k.b / 32), alle = weich((k.b - 32) / .5); if (K.r && K.o < .25) return { dreh: -K.sg * (.03 + .95 * auf), neig: -.12, kegel: 3.4, staerke: 7, farbe: F.weiss }; return alle ? { dreh: -K.sg * K.o * (K.r ? .62 : .50), neig: K.r ? -.12 : -.25, kegel: 2.8, staerke: 9 * alle, farbe: EISIG } : null }, nebel: () => .6 },
  { name: 'Alles blau', wann: ['drop'], bleibt: ['drop', 'rollen'], von: .25, bis: 1, takte: 16, sofort: true, mitDropweg: true, geht: z => !(z.gipfelAb >= 0), // Kein Rot, die ganze Halle in einer Farbe. Nach acht Takten steht sie auf der Eins in kaltem Weiß
    licht: (g, L, k) => g.rolle in BLEIBT ? 1 : { um: k.b < 32 ? TIEFBLAU : EISIG, mal: k.b < 32 ? 1 : 1.2 }, strahl(K, k) { const n = k.z.koepfe[K.i].note; return n && k.s - n.schlag < 2.5 ? { frei: true } : { um: k.b < 32 ? TIEFBLAU : EISIG } } }
]

export const ZUEGE_ROMBUS = {
  gross: GROSS_ROMBUS.slice(2), // nur „Alles blau“, bis die beiden anderen im Bild gesehen sind
  zufall: 11, tafel: 7, lampen: LAMPEN, 
  /** Am Standbild eingestellt: bei 1 unsichtbar, bei 40 überstrahlt ein Strahl, der auf uns zukommt, das ganze Bild. Die eine Linie am Ende des treibenden Aufbaus bringt ihre Kraft selbst mit, im Motiv bleibt es bei 1, denn dicht gespielte Töne liegen unter 350 ms auseinander. */
  kraft: (z, s) => z.moment === 'aufbau' && z.art === 'treibend' ? 1 + 8 * (1 - weich((z.fortschritt - .05) / .2)) : s - z.letzteNote < 5 ? 1 : z.moment === 'drop' ? 5 : 9,
  liste: { groove: GROOVE, klein: [GROOVE[6], GROOVE[3], GROOVE[0]], uebergang: [GROOVE[7], GROOVE[1]], break: BREAK, aufbau: AUFBAU, rollen: ROLLEN, extra: EXTRA },
  koepfe: K => ({ r: K.vor > 0 ? 1 : 0, fein: K.vor > 0 }),
  /** Ein Strahl, den eine gute Zeile gestellt hat, steht. Er ist verdient und macht bei keinem Ablauf mit. */
  steht: (K, z, s) => { const k = z.koepfe[K.i]; return s >= k.steht && s < k.bis + 16 },
  /** Das Wort Rot färbt das Dach. Solange das gilt, pulsiert dort nichts, denn Rot springt nie. */
  folgt: (L, z) => L.art === 'binder' ? 1 - Math.min(1, 2 * (z.rotDach ?? 0)) : 1,
  /** Was dazukommt, hat die Farbe der Halle: erst fahl, nach dem ersten Drop Blau links und ein helles Rot rechts. */
  ton: (L, z) => L.art === 'binder' || L.art === 'gegen' || L.art === 'boden' ? z.kalt : (L.links ?? L.x < 0) ? z.hallL : z.hallR,
  /** Im Säulengang des Gipfels und solange das Motiv des Spielers klingt, hält der Ablauf still. */
  anteil(z, s) { const oben = z.gipfelAb >= 0 ? s - z.gipfelAb : 1e3; return weich((oben - 134) / 6) * weich((s - z.letzteNote - 5) / 3) },
  /** Im treibenden Aufbau legen sich die Strahlen in eine Linie. Die gehört dem Lichtbuch. */
  strahlanteil: z => z.moment === 'aufbau' && z.art === 'treibend' ? 1 - weich((z.fortschritt - .05) / .2) : 1
}
