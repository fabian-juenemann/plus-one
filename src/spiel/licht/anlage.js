const raumStartwerte = {__proto__:null,"barn":{"folge":849177863,"platz":1989,"wahl":111,"blick":6,"gesicht":127},"elise-indoor":{"folge":-606387195,"platz":3238,"wahl":108,"blick":10,"gesicht":131},"elise-yard":{"folge":616127154,"platz":2612,"wahl":108,"blick":8,"gesicht":125},"waterbridge":{"folge":-1589197253,"platz":2914,"wahl":97,"blick":9,"gesicht":146},"globe":{"folge":674538717,"platz":1986,"wahl":108,"blick":6,"gesicht":121},"trezor":{"folge":1051977046,"platz":1992,"wahl":114,"blick":6,"gesicht":134},"rombus":{"folge":309090172,"platz":1676,"wahl":111,"blick":5,"gesicht":129},"housegarden":{"folge":-1858863407,"platz":3861,"wahl":105,"blick":12,"gesicht":155},"kstreet":{"folge":1055010607,"platz":1995,"wahl":117,"blick":6,"gesicht":134},"kisskat":{"folge":786441743,"platz":1983,"wahl":105,"blick":6,"gesicht":125},"berghall":{"folge":2035040925,"platz":2605,"wahl":101,"blick":8,"gesicht":122},"sunrise":{"folge":-469644521,"platz":3540,"wahl":97,"blick":11,"gesicht":145}};
import {suchstand213} from "../../einstellungen.js"
const vorderlicht207 = new URLSearchParams(suchstand213).get('vorderlicht207') === '1'
function filter207(farben, typ) {
  const paar = [
    [[.26,.46,.74],[.51,.64,.78]],
    [[.26,.54,.67],[.76,.50,.35]],
    [[.36,.51,.68],[.86,.60,.36]],
    [[.41,.48,.68],[.64,.63,.66]]
  ][typ]
  for (let i=0; i<2; i++) {
    const a=farben[i], b=paar[i]
    const f=b.map((x,j)=>.91*x+.09*a[j])
    const y=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
    const k=Math.min(1,y(a)/y(f),Math.max(...a)/Math.max(...f))
    farben[i]=f.map(x=>x*k)
  }
  return farben
}
/**
 * Die Anlage besteht aus Geräten mit jeweils eigener Bewegung und eigenem Auftritt.
 * Das Lichtbuch eines Raums sagt weiter, wie hell ein Moment ist und was die Lampen tun. Die Anlage übernimmt die bewegten Köpfe und legt Laser und Leuchtstäbe dazu.
 *
 * Geräte: harter Strahl, Wash (breit und weich), Muster, Prisma, Verfolger, Laser, Leuchtstäbe, Stroboskopleisten in Segmenten, Blinder, Gegenlicht.
 * Im alten Licht und den anderen Räumen gilt weiter
 * Dramaturgie: Der Groove hat zwei Geräte, alle acht Takte wechselt eines davon. Der Break nimmt fast alles weg, eines bleibt. Im Aufbau kommt eines nach dem anderen dazu. Der Drop gehört erst der Dropform, danach einer Hauptfigur der Anlage.
 * Jede Nacht sieht anders aus: Palette, Reihenfolge und Besetzung werden aus einer Saat gemischt, und nichts kommt zweimal nacheinander.
 * Rombus und Berghall spielen die Farben der Platte.
 * Der Groove hört auf die Einsätze der Partitur.
 * Die Hand öffnet den Aufbau. Der Release behält
 * die bisherige Folge aus Dropform und Hauptfiguren.
 * Mit ?licht=alt gilt wieder die alte Besetzung.
 *
 * Ein Teil: { kopf(K, k, R), laser(k, R), stab(S, k, R), lampe(L, k, R) }, alles freiwillig.
 *   kopf   gibt null für dunkel oder { art, ziel: [x, Tiefe, Höhe], an, farbe, kegel, muster, roll }. Das Ziel ist ein Punkt im Raum, in Metern.
 *   k      { eile: im Aufbau Schläge je Schritt, erst zwei, dann einer, bei vollem Licht zuletzt ein halber, b: Schläge seit Beginn, im Aufbau laufen Köpfe, Stäbe und Laser immer schneller, s, z, p: 0 bis 1 im Aufbau, c: [Hauptfarbe, Zweitfarbe, Weiß], voll, kick, w: Würfel dieses Auftritts 0 bis 1 }
 * stoss: so viele Schläge hält der helle Auftakt des Drops und so lange klingt er aus, sonst 5,5 und 3,5.
 * leute: so viel Licht der Köpfe fällt im Drop mindestens auf die Leute vorn (leutelicht), im Rollen zwei Fünftel davon.
 * bleibt: Lampen, die nie zurücktreten.
 * oeffnungen: true heißt, jede Folge nennt an vierter Stelle, welchen Teil des Raums der Drop aufmacht (OEFFNUNGEN). Der Rest bleibt schwarz, von der Eins an.
 * tuch: So hell ist das Lichttuch, einmal je Nacht im Break, wenn der Spieler sich die ganze Decke verdient hat.
 * letzte: eine Folge aus dem Aufbau, in der jedes fertige Wort eine Lampengruppe löscht, bis nur noch ein Kopf brennt. { folge: Name in den Texten, gruppen: je { Rolle oder Rolle_Seite: [Kraft, Farbe] }, kopf: Kraft des letzten }.
 * stabschein: was die Stäbe in den Raum werfen, je Zone { reihen, lampen, kante }.
 * gesicht: So viel Mal das Licht aus dem Groove bekommen die Leute in Drop und Rollen mindestens (vermittler.js). Ohne die Zahl bleibt es wie bisher.
 * hand: So hell stehen die Stäbe, wenn die letzte fertige Zeile als dunkle Lücken durch sie läuft (handschrift.js).
 * hoert: Lampen, mit denen das Lichtbuch auf Wörter antwortet.
 * toene: Lampen, die links die Hauptfarbe und rechts die Zweitfarbe der Nacht annehmen, so hell wie zuvor. auf: Lampen, die beim Öffnen des Raums angehen.
 * Ein Raum gibt in ANLAGEN an, welche Teile er hat. Fehlt er dort, ändert sich nichts. kegel: so viele Strahlen höchstens zugleich, wenn die Bildzeit sonst nicht reicht. Die Gehäuse bleiben alle.
 *
 * Kombo: Jede Stufe bringt ein Gerät mehr in den Groove (stufen: x2 Lampen oder Stäbe im Takt, x3 Laser oder Prismen, x4 die Segmentleisten). Wer eine Stufe gerade verdient hat, sieht auf der Eins ihre Figur, die man am Umriss erkennt: x2 die Gasse (zwei Wände aus Licht), x3 die Krone (ein Fächer nach oben), x4 das Gewölbe (gekreuzt über der Menge). Einen Schlag davor gehen die Köpfe aus.
 * Serie (kern/serie.js): Eine Marke antwortet mit drei Lichtschlägen in die Tiefe, auf den drei Akkorden der Musik. Der Bestwert holt zwei Schläge Luft, dann treffen sich alle Köpfe über der Menge und gehen nach zwei Takten auf. Je länger die Serie, desto näher rücken die Strahlen, und auf Haar und Schultern wächst eine Kante: Der Raum lehnt sich hinein. Nach einem Fehler lehnt er sich langsam zurück.
 *
 * Auf Zuruf, wenn der Spieler ein Gerät ansagt (Marken aus den Tippzeilen, z.wirkung): laser, blinder, strahl. Nicht im Aufbau, in der Stille und solange eine Dropform läuft. Welcher Raum was zeigt, steht in ANLAGEN unter ruf.
 *
 * Kein Kopf springt sichtbar: Er geht aus, dreht im Dunkeln und kommt im neuen Bild wieder. Sattes Rot bewegt sich hier nie, darum steht es in keiner Palette.
 */
import { fleck, klang, pendel, rest, rund, tafelfrei, weich } from './zuege.js'
import { MUSTER } from './muster.js'
import { Waechter } from './blitzschutz.js'
import { Handstrahl } from './handstrahl.js'
import { Handschrift } from './handschrift.js'
import { Lichtabend } from './abend.js'
import { Plattenbild } from './plattenbild.js'

/** Die eine Stelle zum Abschalten. Zum Messen im Browser: ?anlage=0 oder ?anlage=1, dazu ?kegel=8 für höchstens acht Strahlen zugleich. */
export const ANLAGE = true
const adresse = new URLSearchParams(suchstand213 ?? '')
const TAU = Math.PI * 2, hell = f => f[0] * .2126 + f[1] * .7152 + f[2] * .0722, klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
/** Würfel mit Saat, damit ein Abend wiederholbar ist. */
export const wuerfel = saat => { let a = saat >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

/** Was ein Gerät ausmacht: Kegel (halber Winkel in Grad), Weichheit des Rands, Kraft im Dunst, Anteil auf den Menschen. */
export const GERAETE = {
  strahl: { kegel: 1.6, weich: .55, kraft: 21, schein: .05 },   // hart und schmal
  wash: { kegel: 21, weich: 1, kraft: 1.1, schein: .7 },          // breit und weich, trägt die Farbe
  muster: { kegel: 11, weich: .12, kraft: 4.2, schein: .22 },     // Schablone mit klarer Kante
  prisma: { kegel: 12, weich: .06, kraft: 19, schein: .07, blur: .9 },      // ein Gerät, viele dünne Strahlen
  verfolger: { kegel: 3.3, weich: .95, kraft: 20, schein: .10 }   // runder Fleck, der weich ausläuft
}
const EIS = [.42, .68, 1], WEISS = [.92, .96, 1], STAHL = [.78, .89, 1], KALT = [.16, .42, 1], HOLZ = [1, .56, .22], WARM = [1, .74, .46]
export const PALETTEN = {
  rombus: [[[.07, .24, 1], [1, .42, .10], WEISS], [[.52, .08, 1], [.05, .90, .78], WEISS], [[.06, .95, .40], [.30, .55, 1], WEISS], [[1, .10, .52], [.08, .35, 1], WEISS], [[1, .50, .12], [.10, .75, .95], [1, .93, .84]]],
  berghall: [[STAHL, KALT, WEISS], [WEISS, KALT, WEISS], [WEISS, [.10, .30, 1], WEISS], [STAHL, [1, .70, .38], WEISS]],
  kstreet: [[[1, .16, .55], [.05, .80, .85], WEISS], [[.10, .55, 1], [1, .45, .12], WEISS], [[.45, .10, 1], [.05, .90, .60], WEISS]],
  sonst: [[EIS, [1, .30, .60], WEISS], [[.10, .30, 1], [1, .55, .15], WEISS], [[.55, .10, 1], [.05, .85, .80], WEISS]]
}

const strahl = (ziel, farbe, an = 1, mehr) => ({ art: 'strahl', ziel, farbe, an, ...mehr }), wash = (ziel, farbe, an = 1, mehr) => ({ art: 'wash', ziel, farbe, an, ...mehr })
/** Ist diese Reihe beim n-ten Schlag dran? */
const reiht = ({ reihe: r, reihen: n, spalte }, t, w) => { if (t < 0) return false; const weg = Math.floor(w * 5), p = 2 * n - 2, z = t % p; return weg === 0 ? t % n === r : weg === 1 ? n - 1 - t % n === r : weg === 2 ? (z < n ? z : p - z) === r : weg === 3 ? Math.floor(Math.abs(r - (n - 1) / 2)) === t % Math.ceil(n / 2) : (r + spalte + t) % 3 === 0 }
const auf = (x, lang) => weich(x / lang), ein = b => weich(b / .12)
/** Wann welcher Teil der Tiefe aufleuchtet, dieselben Schläge wie in musik/kombolagen.js */
const MARKE = [[0, 0], [.75, .5], [1.5, 1], [2.25, .5], [3.25, 0]], markenlicht = (q, k) => { let h = 0; MARKE.slice(0, 2 + Math.min(3, k.marke ?? 1)).forEach(([t, o], i) => { h = Math.max(h, (i > 2 ? .7 : 1) * klang(k.b * k.lang - t, 1.6) * weich((k.b * k.lang - t) / .1) * fleck(q - o, .45)) }); return h }
/** Die Stäbe vor der Eins einer neuen Stufe: einen Schlag lang heller, danach in anderthalb Schlägen zurück. */
const anlauf = b => 1.2 * (b < 0 ? weich(b + 1) : 1 - weich(b / 1.5))
export const TEILE = {
  // Harte Strahlen: sie stellen Figuren
  faecher: { kopf(K, k, R) { const a = weich(pendel(k.b / 32)); return strahl([K.px + K.sp * R.q * (1.5 + 10 * a), R.nah, R.hoch * R.steil * (.80 + .14 * Math.abs(K.sp))], K.sn % 2 ? k.c[0] : k.c[2]) } },
  kreuz: { kopf(K, k, R) { const a = .55 + .45 * Math.sin(k.b * TAU / 64); return strahl([-K.px * (K.hinten ? .35 + .5 * a : .5 + 1.1 * a), K.hinten ? R.nahe + 1 + 1.2 * R.l * Math.sin(k.b * TAU / 48 + K.sp) : K.py + 8 * R.l, K.hinten ? 1.4 : .4], K.links ? k.c[0] : k.c[1]) } },
  saeulen: { kopf(K, k) { const x = rest(k.b / 4 - K.nr, 5); return strahl([K.px + .35 * Math.sin(k.b * TAU / 64 + K.sp), K.py - .02, 0], k.c[2], .5 + 1.1 * klang(x, 3) * auf(x, .06), { kegel: 2 }) } },
  gitter: { kopf(K, k, R) { const n = 3.8 * R.q * (1 - 1.7 * weich(pendel(k.b / 64))); return strahl([K.px + (K.hinten ? n : -n), K.py - (K.hinten ? 9 : 4.5) * R.l, 1.2], K.hinten ? k.c[0] : k.c[1]) } },
  zelt: { kopf(K, k, R) { return strahl([2.6 * R.q * Math.sin(k.b * TAU / 64), R.mitte + 2 * R.l * Math.cos(k.b * TAU / 96), R.hoch * (.42 + .12 * Math.sin(k.b * TAU / 48))], k.c[K.hinten ? 0 : 2]) } }, // alle auf einen Punkt über der Menge, der langsam wandert
  treppe: { kopf(K, k, R) { const T = k.eile ?? (k.voll ? .5 : 1), x = rest(k.b / T - K.rang, K.n); return strahl([K.px * 1.5, R.nah, R.hoch * .86], k.c[Math.floor(k.b / T / K.n) % 2 ? 0 : 2], klang(x, 2.4) * auf(x, .1)) } },
  schere: { kopf(K, k, R) { const q = Math.sin(k.b * TAU / 16) * (K.hinten ? 1 : -1); return strahl([K.px + 9 * R.q * q, K.hinten ? R.nah : R.hinten + 8 * R.l, R.hoch * (K.hinten ? .84 : .30)], K.hinten ? k.c[0] : k.c[2]) } },
  welle: { kopf(K, k, R) { const q = Math.sin(TAU * (k.b / 16 - K.sp * .35)); return strahl([K.px, K.hinten ? R.nah : R.hinten + 6 * R.l, R.hoch * (K.hinten ? .86 : .35) + 1.5 * R.q * q], k.c[0], .55 + .45 * q) } },
  einzelne: { kopf(K, k, R) { const x = rest(Math.floor(k.b / 8) + K.nr * 5, K.n), an = x < 2; return an ? strahl([K.px * .35, K.hinten ? R.nahe : K.py - 6 * R.l, 1.3], k.c[2], auf(rest(k.b, 8), 1.2) * (1 - auf(rest(k.b, 8) - 7, .9))) : null } }, // immer nur zwei, von sehr weit oben
  // Breite weiche Köpfe: sie tragen die Farbe
  zug: { kopf(K, k, R) { const q = Math.sin(k.b * TAU / 64 + K.sp * 1.2); return wash([K.px * .4 + 5 * R.q * q, R.mitte + 5 * R.l * Math.cos(k.b * TAU / 96 + K.nr), 0], misch(k.c[0], k.c[1], .5 + .5 * Math.sin(k.b * TAU / 128 + K.sp * 1.5)), .8 + .2 * k.kick) } },
  gegenwash: { kopf(K, k, R) { return K.hinten ? wash([K.px * .7, R.vorn - 5 * R.l, 2.4], K.links ? k.c[0] : k.c[1], .55 + .35 * rund(k.b / 8 + K.sp * .3), { kegel: 15 }) : null } }, // von hinten durch die Leute: Köpfe und Arme stehen als Kante
  decke: { kopf(K, k, R) { return wash([K.px * 1.4, K.py + (K.hinten ? 2 : -3), R.hoch + 5], misch(k.c[0], k.c[1], weich(pendel(k.b / 64 + K.nr * .17))), .8) } }, // streicht das Dach
  // Schablonen und Prismen
  muster: { kopf(K, k, R) { const m = [MUSTER.scherben, MUSTER.blaetter, MUSTER.spirale, MUSTER.ringe, MUSTER.punkte][Math.floor(k.w * 5)]; return K.sn % 2 === (K.links ? 0 : 1) || K.sz < 4 ? { art: 'muster', ziel: [K.px * .5 + 3.2 * R.q * Math.sin(k.b * TAU / 64 + K.nr), R.mitte + .8 * R.l + 2.4 * R.l * Math.cos(k.b * TAU / 80 + K.nr * 2), 1], farbe: k.c[K.links ? 0 : 1], an: 1, muster: m, roll: k.b * TAU / 48 * K.sg } : null } },
  prisma: { kopf(K, k, R) { return K.aussen ? { art: 'prisma', ziel: [-K.px * .6 + 2 * Math.sin(k.b * TAU / 48), R.nah, R.hoch * .62], farbe: K.links ? k.c[0] : k.c[1], an: 1, muster: MUSTER.fuenfer, roll: k.b * TAU / 24 * K.sg, kegel: 15 } : null } },
  kaefig: { kopf(K, k, R) { return K.innen ? { art: 'prisma', ziel: [K.px * .4, K.py - 1.2 * R.l, 1], farbe: k.c[2], an: .9, muster: MUSTER.kaefig, roll: k.b * TAU / 64 * K.sg, kegel: 25 + 7 * Math.sin(k.b * TAU / 32), blur: .7 } : null } }, // Stäbe aus Licht rund um die Menge
  klingen: { kopf(K, k, R) { return K.sn % 2 === 0 ? { art: 'prisma', ziel: [K.px * 1.1, K.hinten ? R.nah : R.hinten + 7, R.hoch * (K.hinten ? .80 : .4)], farbe: k.c[K.sn % 4 ? 1 : 0], an: .9, muster: MUSTER.reihe, roll: Math.PI / 4 * Math.sin(k.b * TAU / 32) * K.sg, kegel: 19 } : null } }, // ein Gerät, sieben Strahlen in einer Reihe, die sich wie ein Blatt neigt
  vorhang: { kopf(K, k, R) { return K.innen ? { art: 'muster', ziel: [K.px + 6 * R.q * Math.sin(k.b * TAU / 32) * K.sg, R.nah, R.hoch * .70], farbe: k.c[0], an: 1.1, muster: MUSTER.schlitz, roll: Math.PI / 2 * weich(pendel(k.b / 64)), kegel: 20 } : null } },
  // Folge für lange Drops: flach über die Köpfe, scharfe Flecken auf dem Boden, langsamer Rückzug ins Dunkle
  streif: { kopf(K, k, R) { const q = Math.sin(k.b * TAU / 32 + K.sp); return strahl(K.hinten ? [K.px * .55 + 3.6 * R.q * Math.sin(k.b * TAU / 32), R.nahe + 1.5, 1.8] : [K.px * 1.6 + 2.5 * R.q * q, R.hinten + 5 * R.l, 2.6 + .3 * q], k.c[K.hinten ? 1 : 0], .9) } },
  lachen: { kopf(K, k, R) { const an = (K.sn + (K.hinten ? 1 : 0) + k.tritt) % 2 === 0; return { art: 'muster', ziel: [K.px * .95, K.py - (K.hinten ? 9 : 5) * R.l, 1.2], farbe: an ? k.c[K.hinten ? 1 : 0] : k.c[2], an: an ? .35 + .95 * klang(k.alter[0], 4) : .35 * klang(k.alter[0], 1.5), muster: [MUSTER.fenster, MUSTER.scherben, MUSTER.kranz, MUSTER.punkte][Math.floor(k.w * 4)], roll: K.sg * (.3 + k.b * TAU / 128), kegel: 8.5 } } },
  rueckzug: { kopf(K, k, R) { const n = K.held ? 99 : (K.hinten ? K.n / 2 : 0) + (1 - Math.abs(K.sp)) * K.n * .22, an = 1 - weich((k.b * K.n / 14 - n) / 1.6); return an > .01 ? strahl([K.px * .8 + .6 * Math.sin(k.b * TAU / 48 + K.sp), K.py - .5, 0], misch(k.c[0], k.c[2], K.held ? weich(k.b / 14) : 0), an) : null }, lampe(L, k) { return [1 - .35 * weich(k.b / 12), 0] } },
  durchstich: { kopf(K, k, R) { return !K.hinten && K.aussen ? strahl([K.sg * -1 * (2.3 + .35 * Math.sin(k.b * TAU / 32)), 3.5 + .5 * Math.sin(k.b * TAU / 40), 1.1], k.c[2], 1.1, { kegel: 1.6 }) : null } }, // von weit oben schmal zwischen die Leute in den ersten Reihen
  /** Das Lichtbuch des Raums in voller Stärke, mit seinen Farben und einer Reihe seiner Köpfe. Die andere Reihe fährt der zweite Teil des Schritts. */
  buch: { buch: true },
  // Einer allein
  verfolger: { kopf(K, k, R) { return K.held ? { art: 'verfolger', ziel: [2.8 * R.q * Math.sin(k.b * TAU / 40), R.nahe + 1.3 + 1.2 * R.l * Math.sin(k.b * TAU / 56), 1.7], farbe: k.c[2], an: 1 } : null } },
  sucher: { kopf(K, k, R) { return K.held ? strahl([4.6 * R.q * Math.sin(k.b * TAU / 32), R.nahe + 2 + 1.5 * R.l * Math.sin(k.b * TAU / 44), 1.5], k.c[2], 1.5, { kegel: 2 }) : null } },
  /**
   * Berghall, einmal je Nacht: ein einziges kaltes Tuch aus Licht. Es liegt zuerst flach unter dem Dach und zeigt nach hinten, dann klappt es langsam herunter und bleibt senkrecht neben der Boxentraube stehen, vom Dach bis in die Menge. Daran sieht man, wie hoch die Halle ist. Alles andere ist aus.
   * Es zeigt nie zu uns, darum trifft es die Tafel nicht.
   */
  lichttuch: { allein: true, kopf(K, k, R) { if (!K.tuch) return null; const w = Math.PI / 2 * weich((k.b - 3) / 8); return { art: 'muster', ziel: [K.px, K.py + .02 + 8 * Math.cos(w), K.ph - 8 * Math.sin(w)], farbe: STAHL, an: R.tuch * weich(k.b / 3), muster: MUSTER.schlitz, roll: 0, kegel: 20 } } },
  // Laser
  laserblatt: { laser(k, R) { const a = .10 + .62 * weich(pendel(k.b / 32)); return [{ farbe: k.c[k.w < .5 ? 0 : 1], an: 1, ort: [0, R.hinten - .4, R.laser], ziel: [0, 0, R.laser + .35 * R.q * Math.sin(k.b * TAU / 48)], winkel: a, quer: [1, .16 * R.neige * Math.sin(k.b * TAU / 64), 0] }] } },
  laserkreuz: { laser(k, R) { return [-1, 1].map(x => ({ farbe: k.c[x < 0 ? 0 : 1], an: .8, ort: [x * R.breit, R.hinten - .4, R.laser], ziel: [-x * R.q * (2 + 5 * Math.sin(k.b * TAU / 32)), 0, R.laser + .8 * R.q], winkel: .05 + .30 * weich(pendel(k.b / 16)), quer: [1, x * R.neige * (.5 + .5 * Math.sin(k.b * TAU / 48)), 0] })) } },
  lasereiner: { laser(k, R) { const q = Math.sin(k.b * TAU / 64); return [{ farbe: k.c[0], an: 1.2, ort: [-R.breit, R.hinten - .4, R.laser], ziel: [R.breit * (.2 + 1.6 * q), 1, R.laser + .5 + .5 * Math.cos(k.b * TAU / 40)], winkel: .0015, linie: true }] } }, // einer, ganz langsam
  // Leuchtstäbe: S.q 0 vorn bis 1 hinten, S.x -1 bis 1
  stabwelle: { stab(S, k) { const h = fleck(rest(k.b / 8 - S.q * .7, 1) - .3, .28); return [h, misch(k.c[0], k.c[2], h * .5)] } },
  stablauf: { stab(S, k) { const T = k.eile ?? (k.voll ? .5 : 1), x = rest(k.b / T - S.rang, S.n); return [klang(x, 3), k.c[2]] } },
  stabpfeil: { stab(S, k) { const h = fleck(rest(k.b / 4 - S.q * .6 - Math.abs(S.x) * .4, 1) - .3, .25); return [h, k.c[S.x < 0 ? 0 : 1]] } },
  /** Die Reihen unter dem Dach gehen mit den echten Schlägen der Percussion, nicht mit der Uhr. Fünf Wege, jeder Auftritt nimmt einen. */
  reihenlauf: {
    stab(S, k) { let h = 0; for (let j = 0; j < 4; j++) if (reiht(S, k.tritt - j, k.w)) h = Math.max(h, klang(k.alter[j], 5)); return [h, misch(k.c[0], k.c[2], h > .7 ? (h - .7) * 2 : 0)] },
    lampe(L, k, R) { if (!R.welle.includes(L.g.rolle)) return null; const i = Math.round(L.q * 2) * 2; let h = 0; for (let j = 0; j < 3; j++) if (reiht({ reihe: i, reihen: 6, spalte: 1 }, k.tritt - j, k.w)) h = Math.max(h, klang(k.alter[j], 5)); return [.15, .28 * h, k.c[0]] }
  },
  /** Kombo: Eine neue Stufe schickt einen Lichtzug durch die Reihen, von vorn nach hinten, einmal. */
  zug_kombo: { stab(S, k) { return [1.2 * fleck(k.b / 3 - S.q * .8 - .1, .30), k.c[2]] }, lampe(L, k, R) { return R.welle.includes(L.g.rolle) ? [1, .4 * fleck(k.b / 3 - L.q * .8 - .1, .30), k.c[2]] : null } },
  // Figuren der Kombo, nur nach einer neuen Stufe oder Bestwert. b zählt ab der Eins. Davor drehen sich die Köpfe im Dunkeln, bei einer Stufe ziehen solange die Stäbe an: Ohne sie sah der Lohn aus wie ein Verlust
  stufe_2: { figur: 8, kopf(K, k, R) { const q = (K.sn + .5) / K.sz; return k.b < 0 ? null : strahl([-K.sg * 3.1 * R.q, R.nahe + (K.hinten ? .35 + .65 * q : .55 * q) * (R.hinten - R.nahe), .3], k.c[2], ein(k.b) * (.45 + .75 * fleck(rest(k.b / 2 - q * .6, 1) - .25, .3)), { kegel: 1.9 }) }, stab(S, k) { return [Math.max(anlauf(k.b), Math.abs(S.x) > .2 && k.b >= 0 ? .35 + .8 * fleck(rest(k.b / 2 - S.q * .8, 1) - .2, .3) : 0), k.c[2]] } },
  stufe_3: { figur: 12, kopf(K, k, R) { return k.b < 0 || !K.hinten ? null : strahl([K.sp * R.q * (3 + 8 * weich(k.b / 3) + 1.2 * Math.sin(k.b * TAU / 8)), R.nah, R.hoch * R.steil * (.99 - .22 * Math.abs(K.sp))], K.innen ? k.c[2] : k.c[0], 1.25 * ein(k.b), { kegel: 1.9 }) }, stab(S, k) { return [anlauf(k.b), k.c[2]] } },
  stufe_4: { figur: 16, kopf(K, k, R) { const g = weich(k.b / 2); return k.b < 0 ? null : strahl([-K.px * (.6 + 1.1 * g), K.hinten ? R.nahe + 1.5 : K.py + 6 * R.l, K.hinten ? 2.2 : 1.2], K.links ? k.c[0] : k.c[2], 1.15 * ein(k.b) * (.75 + .25 * k.kick), { kegel: 1.8 }) }, stab(S, k) { return [Math.max(anlauf(k.b), k.b < 0 ? 0 : .25 + .5 * k.kick), k.c[S.x < 0 ? 0 : 2]] } },
  bestwert: { figur: 16, lampe(L, k, R) { const b = k.b, vor = weich(b + 2) * (1 - weich(b / .1)), an = b < 0 ? 0 : weich(b / .3) * (1 - weich((b - 10) / 6)); return R.gegen.includes(L.g.rolle) ? [1 - .8 * vor, .42 * an, WARM] : R.welle.includes(L.g.rolle) ? [1 - .8 * vor - .4 * an, .30 * an, WARM] : [1 - .8 * vor - .4 * an, 0] },
    kopf(K, k, R) { if (k.b < 0) return null; const auf_ = weich((k.b - 8) / 6), x = 9 * R.q * K.sp * auf_; return strahl([x, R.nahe + 2.2 * R.l - 3 * auf_, R.hoch * (.40 + .42 * auf_)], misch(k.c[2], WARM, .45), 1.35 * ein(k.b), { kegel: 2.1 }) }, stab(S, k) { return [k.b < 0 ? 0 : .8 * (1 - weich((k.b - 8) / 8)), WARM] } },
  /** Drei Lichtschläge, vorn, Mitte, hinten, auf 0, 0,75 und 1,5: die drei Akkorde. Ab der zweiten Marke einer Serie läuft es noch einmal zurück. */
  marke: { stab(S, k) { return [markenlicht(S.q, k), k.c[2]] }, lampe(L, k, R) { return R.welle.includes(L.g.rolle) || R.dach.includes(L.g.name) ? [1 - .5 * weich(k.b / .2) * (1 - weich((k.b - 3) / 1.5)), .42 * markenlicht(L.q, k), k.c[2]] : null } },
  stabruhig: { stab(S, k) { return [S.nr % 3 === Math.floor(k.b / 16) % 3 ? .30 + .15 * rund(k.b / 8) : 0, k.c[0]] } },
  // Feste Lampen des Raums
  dachwelle: { lampe(L, k, R) { if (!R.welle.includes(L.g.rolle)) return null; const h = fleck(rest(k.b / 8 - L.q * .7, 1) - .3, .32); return [.15, .55 * h, misch(k.c[0], k.c[2], .25)] } },
  strobolauf: { strobo: true, lampe(L, k, R) {
    const n = R.strobo.length, i = R.strobo.indexOf(L)
    if (i < 0) return null
    // Im Aufbau gibt die Hand wie bisher das Tempo vor.
    // Sonst läuft zwischen den Salven eine breite Welle.
    const schmal = k.voll && (k.z.kleinesStrobo !== false || k.z.handlauf)
    const T = !k.voll ? 1 : k.eile != null ? k.eile / 2 : schmal ? .25 : 1
    const x = rest(k.b / T - i, n)
    return [k.z.moment === 'drop' || k.z.moment === 'rollen' ? .5 : .1, (k.voll ? 1.1 : .5) * klang(x, schmal ? 1.2 : 2.6), k.c[2]]
  } },
  gegenlicht: { lampe(L, k, R) { return R.gegen.includes(L.g.rolle) ? [.2, .34 + .22 * rund(k.b / 16), k.c[0]] : R.welle.includes(L.g.rolle) ? [.1, 0] : null } },
  /** Der Raum geht auf: Rückwand, Fenster und Wände stehen kurz da, der Dunst im Gegenlicht. Danach fällt er wieder ins Schwarz. */
  oeffnen: { lampe(L, k, R) {
    const O = OEFFNUNGEN[k.offen]; if (O) { const [v, ab = 0, bis = 1e3] = O.licht(L) ?? [], b = k.b, zu = .05 + .95 * weich((b - 6) / 2); if (!v) return [zu, 0]; const da = weich((b - ab) / .4 + (ab ? 0 : 1)) * (1 - weich((b - bis) / .5)); return [Math.max(zu, .05 + .95 * da), v * da * (.35 + .65 * klang(Math.max(0, b - ab - 1), 10)) * (.86 + .14 * k.kick), misch(k.c[0], k.c[2], .15)] }
    const v = R.auf[L.g.rolle]; if (!v) return null; const h = weich(k.b / .4) * (.30 + .70 * klang(Math.max(0, k.b - 1), 10)) * (.86 + .14 * k.kick); return [1, v * h, L.g.rolle === 'saeule' ? k.c[1] : misch(k.c[0], k.c[2], L.g.rolle === 'gegen' ? 0 : .15)] } },
  blinder: { lampe(L, k, R) { return R.blinder.includes(L.g.rolle) ? [0, .55 * weich(k.b / 4), WARM] : null } },
  blendwarm: { lampe(L, k, R) { return R.blinder.includes(L.g.rolle) ? [0, .55 * weich(k.b / .8) * klang(Math.max(0, k.b - 1.2), 2.6), WARM] : null } } // auf Zuruf: einmal warm auf und wieder weg
}

/**
 * Wie weit ein Drop den Raum aufmacht, vier Größen, die man am kleinen stummen Bild unterscheidet. licht(L) gibt [Kraft, ab Schlag, bis Schlag] oder nichts, dann bleibt die Lampe dunkel (Schläge mal langsam). In den letzten vier Schlägen kommt der übrige Raum wieder dazu.
 * Die volle Höhe mit den Kanten steht hier nirgends: Sie gehört dem Gipfel. nebel, blende: wie stark der Auftakt Dunst und Blende hebt.
 * leute: helle Kante auf Haar und Schultern, nur vorn. Das Licht auf den Gesichtern regelt `gesicht` im Raum (vermittler.js), die Halle bleibt schwarz.
 */
export const OEFFNUNGEN = {
  aussen: { leute: .9, licht: L => L.g.rolle === 'rand' ? [.55, L.q * 1.5] : null, nebel: 1, blende: 1.2 },  // nur die äußeren Traversen, sie laufen in die Tiefe auf. Die Mitte bleibt schwarz
  hinten: { leute: 1.1, licht: L => L.g.rolle === 'gegen' ? [.42] : L.g.rolle === 'reihe' && L.q > .6 ? [.40, (1 - L.q) * 1.5] : null, nebel: 1.1, blende: 1.15 },  // nur die hintere Hälfte: Vorn stehen alle als Schatten
  unten: { leute: .4, licht: L => ({ bar: [.75], nischen: [.45], unten: [.34, 1], treppe: [.40, 1] })[L.g.rolle] ?? null, nebel: .9, blende: 1.25 },  // nur auf Höhe der Leute, darüber ist nichts
  seite: { leute: .9, licht: L => { const l = L.x < 0 || ['fassade', 'nischen'].includes(L.g.rolle); return L.g.rolle === 'rand' || l && ['fassade', 'nischen'].includes(L.g.rolle) ? l ? [.60, 0, 4] : [.60, 4] : null }, nebel: 1, blende: 1.2 }  // erst nur links, nach zwei Takten nur rechts
}

/** Gebaut und getestet, aber im Bild noch nicht bestätigt: erst nach dem Vergleich einschalten. */
export const PROBE = { tuch: false, stabschein: false, hand: false }
/** Je Raum: Köpfe und Zweites für den Groove, eines für den Break, vier Gruppen für den Aufbau, Hauptfiguren für den Drop. grund: so viel lässt die Anlage dem übrigen Licht. */
export const ANLAGEN = {
  rombus: {
    kraft: 1, grund: { drop: 1, rollen: 1 }, ruf: { laser: 'laserblatt', blinder: 'blendwarm', strahl: true }, welle: ['binder'], dach: ['traeger_1', 'traeger_2', 'traeger_3'], strobo: ['traeger_1', 'traeger_2', 'traeger_3', 'gegenlicht'], gegen: ['gegen'], blinder: ['blinder'], breit: 5.6, laser: 7.2,
    stufen: { 2: ['stabwelle', 'reihenlauf', 'dachwelle'], 3: ['laserblatt', 'laserkreuz'], 4: ['strobolauf'] },
    groove: [['faecher', 'kreuz', 'gitter', 'klingen', 'welle', 'treppe', 'zelt', 'muster'], ['stabwelle', 'dachwelle', 'zug', 'gegenwash', 'stabpfeil', 'reihenlauf', 'stabruhig', 'muster']],
    break: ['lasereiner', 'verfolger', 'sucher', 'zug', 'kaefig', 'stabruhig'], aufbau: [['gegenwash', 'zug', 'dachwelle'], ['stabwelle', 'stabpfeil', 'stablauf'], ['treppe', 'klingen', 'prisma', 'saeulen'], ['laserblatt', 'laserkreuz', 'strobolauf']],
    drop: [['faecher', 'schere', 'gitter', 'klingen', 'kaefig', 'prisma', 'zelt', 'welle'], ['laserblatt', 'laserkreuz', 'stabwelle', 'stablauf', 'strobolauf', 'gegenwash']], rollen: [['schere', 'faecher', 'treppe', 'klingen', 'prisma', 'gitter', 'welle'], ['stablauf', 'stabwelle', 'dachwelle', 'laserblatt', 'zug']],
    // auf ohne die Leisten an den Wänden: Sie legten Milch über Pult und Tafel. Sechs Folgen für den Drop, je Schritt [Köpfe, Zweites, Schläge, 1: der ganze Raum geht auf]. In jedem Schritt trifft Licht unter der Tafel auf, dort sieht man am meisten hin
    auf: { gegen: .4, saeule: .24 }, toene: ['leiste', 'saeule', 'box', 'boden', 'keller'], bleibt: ['box', 'boden'], nahe: 7.6,
    erste: 0, // der erste Drop im Raum
    wechsel: 32, buchhell: 1.07, buchfarben: [[.07, .24, 1], [.42, .68, 1], WEISS], buchreihe: 'vorn',
    folgen: [[['lachen', 'reihenlauf', 16, 1], ['buch', 'welle', 16], ['streif', 'laserblatt', 16], ['zug', 'stabruhig', 16]], [['muster', 'dachwelle', 16, 1], ['kreuz', 'strobolauf', 16], ['rueckzug', null, 16]], [['gitter', 'stablauf', 16, 1], ['klingen', 'lachen', 16], ['verfolger', 'laserblatt', 16]],
      [['faecher', 'muster', 16, 1], ['buch', 'lachen', 16], ['kreuz', 'laserkreuz', 16]], [['prisma', 'zug', 16, 1], ['schere', 'gegenwash', 16], ['kaefig', 'zug', 16]], [['zug', 'laserblatt', 16, 1], ['welle', 'lachen', 16], ['sucher', 'dachwelle', 16]]],
    // Röhren unter dem Dach, quer zum Blick: sechs Reihen in die Tiefe, je drei Stück
    // Drei Zonen in die Tiefe: Was die Stäbe dort leuchten, fällt auf Dachträger, Dunst und Leute. Die Wände bleiben dunkel
    hand: .36, stabschein: { kraft: .34, zonen: [{ reihen: [0, 1], lampen: ['traeger_1'], kante: .55 }, { reihen: [2, 3], lampen: ['traeger_2'], mal: 1.2 }, { reihen: [4, 5], lampen: ['traeger_3'] }] },
    staebe: [9.2, 11.0, 14.4, 16.2, 18.0, 19.8].flatMap(y => [-3.7, 0, 3.7].map(x => ({ a: [x - 1.1, y, 7.35], b: [x + 1.1, y, 7.35] })))
  },
  berghall: {
    kraft: 1.15, grund: { drop: 1, rollen: 1 }, ruf: { laser: 'lasereiner', strahl: true }, welle: ['decke'], hoert: ['rand', 'reihe'], strobo: ['reihe_1', 'reihe_2', 'reihe_3', 'reihe_4', 'gegen_hoch'], gegen: ['gegen'], blinder: ['voll'], blindermal: .2, breit: 5.6, laser: 9.2, langsam: 2, steil: .80,
    stufen: { 2: ['gegenlicht', 'dachwelle'], 3: ['stabpfeil', 'reihenlauf'], 4: ['strobolauf'] },
    groove: [['einzelne', 'durchstich', 'saeulen', 'kreuz', 'zelt', 'gitter'], ['gegenlicht', 'gegenwash', 'stabruhig', 'muster', 'dachwelle']],
    break: ['sucher', 'verfolger', 'lasereiner', 'gegenwash', 'einzelne'], aufbau: [['gegenlicht', 'gegenwash'], ['saeulen', 'einzelne'], ['stabpfeil', 'muster'], ['strobolauf', 'treppe']],
    drop: [['saeulen', 'faecher', 'gitter', 'kaefig', 'zelt', 'schere'], ['strobolauf', 'gegenlicht', 'strobolauf', 'gegenwash']], rollen: [['schere', 'saeulen', 'kreuz', 'treppe', 'kaefig'], ['strobolauf', 'gegenlicht', 'gegenwash']],
    auf: { gegen: .45, rand: .30, fassade: .3 }, oeffnungen: true, gesicht: 1.2, tuch: 1.6, nahe: 7.4, leute: .085, stoss: [10, 6], warm: { unten: .88, oben: .55 }, // das warme Licht auf der Holzwand: im Break immer, in Groove und Rollen die Hälfte der Zeit
   
    erste: 0,
    letzte: { folge: 'Letzte Lampe', kopf: 26, gruppen: [{ bar: [.60, [.09, .30, 1]], nischen: [.45, [.09, .30, 1]], fassade: [.32, [1, .82, .56]] }, { oben: [.50, HOLZ], unten: [.50, HOLZ] }, { rand_l: [.50, STAHL] }, { rand_r: [.50, STAHL], treppe: [.30, STAHL] }, { gegen: [.36, STAHL] }, { reihe: [.45, WEISS] }] },
    buchreihe: 'hinten', // Längen hier mal langsam, also 16 Schläge je Schritt
    folgen: [[['kreuz', 'gegenwash', 8, 'aussen'], ['schere', 'gegenwash', 8], ['buch', 'zelt', 8], ['rueckzug', null, 8]], [['zelt', 'stabpfeil', 8, 'hinten'], ['buch', 'kreuz', 8], ['durchstich', 'strobolauf', 8], ['einzelne', 'buch', 8]], [['muster', 'stabruhig', 8, 'unten'], ['faecher', 'buch', 8], ['zelt', 'strobolauf', 8], ['lachen', 'gegenlicht', 8]], [['saeulen', null, 8, 'seite'], ['buch', 'gitter', 8], ['faecher', 'lachen', 8], ['lachen', 'sucher', 8]]],
    // Senkrechte Stäbe links und rechts in einer Reihe in die Tiefe, hoch und schmal wie der Raum
    staebe: [10.5, 13, 16, 19].flatMap(y => [-1, 1].map(x => ({ a: [x * 5.9, y, 4.4], b: [x * 5.9, y, 8.2] })))
  },
  // Die schmale Gasse unter K-Street: Die Neonröhren an der Decke sind das Hauptgerät und bleiben es. Die Köpfe hängen tief, darum kurze Wege. Nur Fächer aus Licht, kein Käfig
  kstreet: {
    kraft: .8, gehaeuse: .6, ruf: { strahl: true }, quer: .42, laengs: .55, nah: 1.6, neige: .3, steil: .95, welle: ['neon_oben'], strobo: ['neon_oben_1', 'neon_oben_2', 'neon_oben_3', 'neon_oben_4'], gegen: ['tor'], blinder: [], breit: 2.1, laser: 4.1, grund: { groove: .8, klein: .85, break: .6, aufbau: .75, drop: .75, rollen: .8, uebergang: .9, ankommen: 1 },
    stufen: { 2: ['dachwelle', 'reihenlauf'], 4: ['strobolauf'] },
    groove: [['faecher', 'kreuz', 'gitter', 'lachen', 'muster'], ['zug', 'dachwelle', 'reihenlauf']], break: ['verfolger', 'sucher', 'zug'], aufbau: [['zug'], ['dachwelle'], ['treppe', 'prisma', 'saeulen'], ['strobolauf']],
    drop: [['faecher', 'schere', 'gitter', 'klingen'], ['strobolauf', 'reihenlauf']], rollen: [['schere', 'faecher', 'treppe', 'gitter'], ['dachwelle', 'reihenlauf']],
    folgen: [[['faecher', 'reihenlauf', 16], ['lachen', 'dachwelle', 16], ['rueckzug', null, 16]], [['schere', 'strobolauf', 16], ['prisma', 'zug', 16], ['kaefig', null, 16]], [['gitter', 'reihenlauf', 16], ['klingen', 'dachwelle', 16], ['rueckzug', 'dachwelle', 16]]]
  }
}
const FEST = new Set(['tafel', 'bildschirm', 'pult', 'not', 'nacht', 'arbeit', 'himmel']), GRUND = { groove: .55, klein: .6, break: .35, aufbau: .55, drop: .5, rollen: .55, uebergang: .7, ankommen: .8 }
/** Dropformen, die vom Dunkel leben oder selbst blitzen. */
export const DUNKEL = new Set(['Halos', 'Falscher Drop', 'Eingefroren', 'Der Nebel blitzt', 'Links, rechts', 'Weiße Salve', 'Schwarz auf die Eins', 'Geht langsam auf', 'Vollbremsung', 'Nur die Sterne', 'Die Sonne', 'Die schwarze Wand', 'Ein Herzschlag zu lang', 'Der Raum wird tief', 'Boom und weg', 'Das Putzlicht', 'Sog', 'Pixelbild'])
/** Wie weit das warme Licht gerade offen ist: die Hälfte der Zeit, 48 von 96 Schlägen, sechs auf und sechs zu. b: Schläge seit Beginn des Moments. */
const warmfenster = b => { const x = rest(b, 96); return weich(x / 6) * (1 - weich((x - 48) / 6)) }
const LANG = 32, SCHWELLEN = [0, .26, .50, .74], RUFLANG = { laser: 12, blinder: 4 }, TAKTFEST = new Set(['treppe', 'stablauf']), HARTE = new Set(['faecher', 'kreuz', 'saeulen', 'gitter', 'zelt', 'treppe', 'schere', 'welle', 'klingen'])

const VORN = [[-2.4, 3.2], [-1, 2.8], [0, 4], [1, 2.8], [2.4, 3.2]] // Plätze der Leute vorn: x, Tiefe
/** So viel Licht werfen die Köpfe auf die Leute vorn, gerechnet wie der Schein in menschen.js. */
export function leutelicht(strahler, koepfe) {
  let e = 0; for (const K of koepfe) { const b = strahler[K.i], st = b.staerke * (b.schein ?? 1) * (b.farbe[0] * .2126 + b.farbe[1] * .7152 + b.farbe[2] * .0722); if (!(st > 1e-4) || b.ort) continue; const c = Math.cos(b.neig), a = Math.sin(b.dreh) * c, d = -(b.vor ?? K.vor) * Math.cos(b.dreh) * c, h = Math.sin(b.neig)
    for (const [px, py] of VORN) { const x = px - K.px, y = py - K.py, z = 1.5 - K.ph, q = x * x + y * y + z * z, cos = (x * a + y * d + z * h) / Math.sqrt(q); if (cos > 0) e += st * cos ** 18 / (q + 1) } } return e
}

export class Anlage {
  constructor({ bus, uhr, saat }) { Object.assign(this, { bus, uhr }); this.saat = saat ?? (typeof window === 'undefined' ? 1 : Math.floor(Math.random() * 4294967296)); this.an = adresse.has('anlage') ? adresse.get('anlage') !== '0' : ANLAGE; this.wunsch = null; this.wort = -99; this.wach = 0; this.stufe = 1; this.kommt = []; this.zug = null; this.serie = []; /** 0 bis 1: So weit lehnt sich der Raum in eine lange Serie */ this.lehnt = 0; this.warmSoll = 0
    this.komboAn = true
    bus?.hoere?.('raumserie', e => { if (e.art !== 'ende') this.serie = [...this.serie.filter(q => q.art === 'bestwert' && e.art !== 'bestwert'), e] })
    bus?.hoere?.('kombo-stand', e => { if (this.komboAn || this.B === ANLAGEN.kstreet) this.warmSoll = e.serie?.warm ?? 0 })
    bus?.hoere?.('kombo-an', e => { this.komboAn = e.an; if (!e.an) { this.serie = []; this.warmSoll = 0 } })
    this.abend = new Lichtabend(bus, uhr); this.hand = new Handschrift(bus, uhr); this.handstrahl = new Handstrahl(bus, uhr, false); this.gipfel = 1
    bus?.hoere?.('schild', e => { this.wort = e.schlag }) // das getippte Wort: Die Lampen, die darauf antworten, treten kurz nicht zurück (hoert)
    bus?.hoere?.('zeile-neu', e => {
      const Q = this.B?.letzte; if (!Q || e?.moment !== 'aufbau' || e.name !== Q.folge) { this.lampe = null; return }
      if (this.lampe) return
      const von = e.text.trim().split(/\s+/).length
      this.lampe = { worte: 0, von, aus: 0, dauer: .4 * Math.min(1, von / Q.gruppen.length) }
    })
    bus?.hoere?.('wort', () => {
      const L = this.lampe; if (!L || ++L.worte !== L.von || !this.an) return
      // Auch wenn die Finger plötzlich rennen: erst ausblenden, dann eine Sekunde nur der eine Kopf.
      const rest = (this.B.letzte.gruppen.length - L.aus) * L.dauer
      bus.sende?.('halt-fruehestens', 1 + Math.max(rest, (1 - (this.lampeAn ?? 0)) * 1.2))
    })
    bus?.hoere?.('raumstufe', e => { const war = this.kommt.length; this.kommt = this.kommt.filter(q => q.schlag < e.schlag); if (this.kommt.length < war) { this.zug = null; for (const a of this.auftritte ?? []) if (a.voraus && a.name.startsWith('stufe_') && a.s >= e.schlag) a.geht = true } this.kommt.push({ schlag: e.schlag ?? -1e9, stufe: Math.min(4, Math.max(1, e.stufe)), gipfel: e.gipfel ?? e.stufe }); if (e.neu && e.stufe > e.von) this.zug = { schlag: e.schlag, stufe: this.kommt.at(-1).stufe } }) } // wunsch: [Namen], für den Prüfstand. Eine neue Stufe gilt erst ab dem Schlag, den komboraum.js nennt, sonst ginge das Gerät vor der Musik an
  raum(raum, gruppen, saal = false) {
    if (this.handstrahl.name && this.handstrahl.name !== raum.name) {
      this.kommt.length = this.serie.length = 0
      this.lampe = this.zug = null
      this.stufe = this.gipfel = 1
      this.lehnt = this.warmSoll = 0
    }
    this.abend.leer(); this.hand.leer(); this.handstrahl.raum(raum, gruppen)
    this.strahlen = 1
    const alt = this.partitur
    if (alt?.platte) (this.vorige ??= {})[alt.raum] = alt.platte
    this.partitur = null
    const B = this.B = ANLAGEN[raum.name]; if (!B) return
    if (!this.komboAn && B !== ANLAGEN.kstreet) this.warmSoll = 0 // keine Wärme aus K-Street mitnehmen
    this.w = wuerfel(this.saat ^ (raumStartwerte[raum.name]?.folge ?? [...raum.name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7))); this.beutel = new Map(); this.palette = null; this.auftritte = []; this.moment = null; this.seit = 0; this.nr = 0; this.extra = 0; this.zuletzt = []; this.gerufen = {}; this.folge = this.letzteFolge = null; this.halbe = B.erste === undefined ? null : 'folge' + B.erste; this.gedroppt = 0; this.dropBei = null; this.tritte = { n: 0, vor: 0, vorK: 0, klatschte: -99, wann: [], alter: new Array(5).fill(99), zuletzt: -1 }
    const S = raum.strahler ?? [], tief = S.map(o => o.ort[1]), vorn = Math.min(...tief), hinten = Math.max(...tief), hoch = S.reduce((a, o) => a + o.ort[2], 0) / Math.max(1, S.length)
    this.koepfe = S.map((o, i) => ({ nr: i, i, ort: o.ort, px: o.ort[0], py: o.ort[1], ph: o.ort[2], links: o.ort[0] < 0, sg: o.ort[0] < 0 ? 1 : -1, hinten: o.ort[1] > vorn + 1.5, vor: o.richtung ?? 1, teil: null, licht: 1, farbe: [1, 1, 1] }))
    for (const h of [false, true]) { const l = this.koepfe.filter(K => K.hinten === h).sort((a, b) => a.px - b.px || a.py - b.py); l.forEach((K, n) => { K.sn = n; K.sz = l.length; K.sp = l.length > 1 ? n / (l.length - 1) * 2 - 1 : 0; K.innen = Math.abs(n - (l.length - 1) / 2) < 1; K.aussen = n === 0 || n === l.length - 1 }) }
    this.koepfe.slice().sort((a, b) => a.px - b.px || a.py - b.py).forEach((K, r, l) => { K.rang = r; K.n = l.length }); const h = this.koepfe.filter(K => K.hinten && K.innen); this.koepfe.forEach(K => { K.held = K === h[0] }); const t = this.koepfe.filter(K => K.hinten).sort((a, b) => Math.abs(Math.abs(a.px) - 2.6) - Math.abs(Math.abs(b.px) - 2.6))[0]; this.koepfe.forEach(K => { K.tuch = K === t }) // neben der Boxentraube in der Mitte
    this.lampen = gruppen.map((g, i) => ({ i, g, q: g.tiefe ?? .5, x: g.seite === 'l' ? -1 : g.seite === 'r' ? 1 : 0 })).filter(l => !FEST.has(l.g.rolle)); this.grund = 1
    const n = B.staebe?.length ?? 0, ys = (B.staebe ?? []).map(q => q.a[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); const Y = [...new Set(ys)].sort((a, b) => a - b), Xe = [...new Set((B.staebe ?? []).map(q => q.a[0]))].sort((a, b) => a - b); this.staebe = (B.staebe ?? []).map((q, nr) => ({ ...q, nr, reihe: Y.indexOf(q.a[1]), reihen: Y.length, spalte: Xe.indexOf(q.a[0]), n, rang: nr, q: (q.a[1] - y0) / Math.max(1, y1 - y0), x: (q.a[0] + q.b[0]) / 2 / B.breit, glut: 0, hell: 0, farbe: [1, 1, 1] })); this.zeit = 0; this.waechter = Array.from({ length: 3 + n }, (_, i) => new Waechter(.2, i === 2 ? .05 : .08, .12)) // zwei Laser, das Ganze, dann je Stab einer
    const q = B.quer ?? 1, l = B.laengs ?? 1; this.R = { vorn, hinten, hoch, steil: B.steil ?? 1, q, l, nah: B.nah ?? vorn - 9, neige: B.neige ?? 1, mitte: vorn - 2.5 * l, nahe: B.nahe ?? Math.max(4, vorn - 5 * l), auf: B.auf ?? {}, tuch: B.tuch ?? 1, breit: B.breit, laser: B.laser, welle: B.welle ?? [], gegen: B.gegen ?? [], blinder: B.blinder ?? [], dach: B.dach ?? [], strobo: (B.strobo ?? []).map(n => this.lampen.find(l => l.g.name === n)).filter(Boolean) }; this.warm = 0; this.beginn = 0; this.buch = 0; this.pause = 1; this.farbe = null; this.farbAb = 0; this.hub = 1; this.kegel = +(adresse.get('kegel') ?? B.kegel ?? 12)
    this.koepfe.map(K => [Math.min(K.sn, K.sz - 1 - K.sn), K]).sort((a, b) => (b[0] === 1 ? 0 : b[0] === 0 ? 1 : 2) - (a[0] === 1 ? 0 : a[0] === 0 ? 1 : 2) || b[1].hinten - a[1].hinten || a[1].i - b[1].i).forEach(([, K], i) => { K.platz = i }) // wer zuerst dunkel bleibt, wenn der Rechner nicht reicht: immer Paare
    if (!saal && this.an && (raum.name === 'rombus' || raum.name === 'berghall') && new URLSearchParams(suchstand213).get('licht') !== 'alt') {
      this.partitur = new Plattenbild(raum.name, PALETTEN, this, this.vorige?.[raum.name])
      this.partitur.w = wuerfel(this.saat)
    }
  }
  /** Zieht aus einem Beutel: jedes einmal, bevor eines wiederkommt, und nie das, was gerade läuft. */
  zieh(topf, ohne = []) {
    const key = topf.join(); let b = this.beutel.get(key); if (!b?.length) { b = topf.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(this.w() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } this.beutel.set(key, b) }
    let i = b.findIndex(n => !ohne.includes(n) && !this.zuletzt.includes(n)); if (i < 0) i = b.findIndex(n => !ohne.includes(n)); if (i < 0) i = 0; const n = b.splice(i, 1)[0]; this.zuletzt = [...this.zuletzt, n].slice(-3); return n
  }
  #auftritt(name, s, wer = null, ab = null) { return { name, T: TEILE[name], s, w: this.w(), wer, ab, an: 0, nr: this.nr++ } }
  /** Zählt die Klatscher des Stücks, das vorn läuft (puls.js). Hat es keine, zählt die Kick. Dichter als 380 ms zählt nichts, das besorgt puls.js. */
  #hoer(P, s) {
    const T = this.tritte, wach = P && s - T.klatschte < 8 ? 'klatsche' : 'kick'; if (P) { if (P.klatsche > T.vorK + .2) T.klatschte = s; const neu = P[wach] > T.vor + .2 && s - (T.wann[0] ?? -99) > .7; if (neu) { T.n++; T.wann.unshift(s); T.wann.length = Math.min(5, T.wann.length) } T.vor = P[wach]; T.vorK = P.klatsche } else if (Math.floor(s) !== T.zuletzt) { T.zuletzt = Math.floor(s); T.n++; T.wann.unshift(s); T.wann.length = Math.min(5, T.wann.length) }
    for (let j = 0; j < 5; j++) T.alter[j] = s - (T.wann[j] ?? -99)
  }
  /** Wer die Köpfe bekommt: Wollen zwei Teile welche, teilen sie sich die Reihen. */
  #teile() { const k = this.auftritte.filter(a => a.T.kopf && !a.geht); if (k.length > 1) { k[0].wer = 'hinten'; k[1].wer = 'vorn'; if (['gegenwash', 'verfolger', 'sucher'].includes(k[1].name)) { k[0].wer = 'vorn'; k[1].wer = 'hinten' } } else if (k[0]) k[0].wer = this.auftritte.some(a => a.T.buch && !a.geht) ? this.B.buchreihe ?? 'vorn' : null }
  /** Eine Folge läuft durch den Drop und weiter in den zweiten Teil: Schritt für Schritt, jeder mit eigener Länge. Die nächste ist immer eine andere. */
  #schritt(s, neuer) {
    if (neuer || !this.folge) { const n = this.halbe ?? this.zieh(this.B.folgen.map((_, i) => 'folge' + i), [this.letzteFolge]); this.halbe = null; this.letzteFolge = n; this.folge = { n, l: this.B.folgen[+n.slice(5)], i: -1, bis: -1 } }
    const F = this.folge; if (s >= F.bis) { F.i++; if (F.i >= F.l.length) { this.folge = null; return this.#schritt(s, true) } F.bis = s + F.l[F.i][2] * (this.B.langsam ?? 1); const S = F.l[F.i]; return [S[0], S[1], S[3] && 'oeffnen'].filter(Boolean).map(n => Object.assign(this.#auftritt(this.raeumlich && n === 'strobolauf' ? 'dachwelle' : n, s), n === 'oeffnen' && OEFFNUNGEN[S[3]] ? { offen: S[3], an: s - this.dropBei < 1 ? 1 : 0 } : null)) } return null
  }
  // Groove und Release teilten sich schon immer einen
  // Zufallsstrom. Seine Plätze für den Release bleiben
  // reserviert. Kein reservierter Name wird hier gespielt.
  #reserve(P, m, s, neu) {
    if (!neu && s - P.raster < LANG * (this.B.langsam ?? 1)) return
    const l = this.B.groove, alt = P.los ?? this.auftritte.filter(a => !a.geht && !a.art), n = alt.map(a => a.name)
    P.raster = s
    if (m === 'groove') P.los = this.#paar(l, alt, n, s, neu)
    else P.los = [this.#auftritt(this.zieh(l[m === 'klein' ? 0 : 1], n), s)]
  }
  #paar(l, alt, namen, s, neu) {
    const bleibt = !neu && alt.length === 2 ? alt[this.nr % 2 ? 0 : 1] : null
    if (bleibt) {
      const i = l[0].includes(bleibt.name) ? 1 : 0
      return [bleibt, this.#auftritt(this.zieh(l[i], namen), s)]
    }
    const a = this.zieh(l[0], namen)
    return [this.#auftritt(a, s), this.#auftritt(this.zieh(l[1], [...namen, a]), s)]
  }
  #plane(z, s, form, musik) {
    const P = this.partitur?.platte && this.partitur
    const B = this.B, m = z.moment, neu = m !== this.moment || z.seit !== this.seit
    if (P) {
      if (neu && (m === 'aufbau' || !this.palette || m === 'uebergang' || B.wechsel && m === 'drop')) {
        P.dimmer = this.zieh2(P.staerken)
        this.farbAb = s
      }
      this.palette = P.platte.farben
      if (P.leise && !this.wunsch) this.#reserve(P, m, s, neu)
      const eintritt = P.hoere(z, s, musik)
      if (!neu && P.leise && !eintritt && !P.frisch) return
      P.frisch = false
    }
    if (!neu && !P?.leise && s - this.ab < (B.langsam ? LANG * B.langsam : LANG)) { if (!(m === 'drop' && this.wartet && !form || B.folgen && this.folge && s >= this.folge.bis && !form && (m === 'drop' || m === 'rollen'))) return } // im Drop kommt die Anlage, sobald die Form fertig ist
    if (neu) this.beginn = s; if (!P && neu && (!this.palette || m === 'uebergang' || !(z.plattenRuhe && B === ANLAGEN.kstreet) && (m === 'aufbau' || B.wechsel && m === 'drop'))) this.#neueFarben(s)
    const alt = this.auftritte.filter(a => !a.geht && !a.art)
    const namen = (P?.los && !P.leise ? P.los : alt).map(a => a.name)
    if (P && !P.leise) P.los = null
    this.moment = m; this.seit = z.seit; this.ab = s; this.wartet = false; if (m !== 'drop' && m !== 'rollen' && m !== 'halt') { if (this.folge?.i === 0) this.halbe = this.folge.n; this.folge = null } // kaum angefangen: Beim nächsten Drop beginnt sie noch einmal von vorn
    let l = []
    // Vorhandene Folgen, auf der Eins festgelegt. Die Partitur und Wunschgeräte gehen vor.
    this.raeumlich = z.dropweg?.eins != null && !this.wunsch && !P?.leise
    if (neu && m === 'drop' && B.folgen && this.raeumlich) {
      const folge = B === ANLAGEN.rombus ? [0, 2, 4] : B === ANLAGEN.berghall ? [0, 3, 1] : [0, 2, 1]
      this.halbe = 'folge' + folge[z.dropweg.nr]
    }
    if (this.wunsch) l = this.wunsch.map(n => alt.find(a => a.name === n) ?? this.#auftritt(n, s))
    else if (P?.leise) {
      l = P.namen(m).map(n => alt.find(a => a.name === n && a.platte === P.platte) ??
        { name: n, T: TEILE[n], s, w: P.w(), an: 0, platte: P.platte, phase: m === 'groove' ? 3 : 0 })
      // Ein per Wort gerufenes Gerät klingt wie bisher aus.
      for (const a of alt) if (a.bis !== undefined && !l.includes(a)) l.push(a)
    }
    else if (m === 'rollen' && B.folgen && !form) { l = this.#schritt(s, false) ?? alt }
    else if (m === 'groove' || m === 'rollen') l = this.#paar(B[m], alt, namen, s, neu)
    else if (m === 'klein' || m === 'uebergang' || m === 'ankommen') l = [this.#auftritt(this.zieh(B.groove[m === 'klein' ? 0 : 1], namen), s)]
    else if (m === 'break') { const tuch = PROBE.tuch && neu && B.tuch && z.sauber >= 4 && !((z.nacht ?? 0) >= (this.tuchBei ?? 9) - .2); if (tuch) this.tuchBei = z.nacht ?? 0; l = tuch ? [this.#auftritt('lichttuch', s)] : neu ? [this.#auftritt(this.zieh(B.break, namen), s)] : alt } // eine neue Nacht beginnt wieder bei 0
    else if (m === 'aufbau') {
      if (!neu) return
      // Die bisherige Anlage bleibt bei sanftem Licht erhalten.
      if (!z.handlicht) {
        B.aufbau.forEach((t, i) => l.push(this.#auftritt(this.zieh(t, l.map(a => a.name)), s, null, SCHWELLEN[i])))
        if (B.blinder) l.push(this.#auftritt('blinder', s, null, .90))
      } else (this.raumname === 'berghall' ? [['gegenlicht'], ['einzelne'], ['stabpfeil']] : B.aufbau).forEach((t, i) => {
        const ruhig = t.filter(n => n !== 'strobolauf')
        if (ruhig.length) l.push(this.#auftritt(this.zieh(ruhig, l.map(a => a.name)), s, null, SCHWELLEN[i] || .01))
      })
    }
    else if (m === 'drop') { if (z.letzterDrop !== this.dropBei) { this.dropBei = z.letzterDrop; this.gedroppt++ } if (form || s - z.letzterDrop < 8 && !B.oeffnungen && !z.gipfel && !(B.erste !== undefined && this.gedroppt === 1)) { this.wartet = true; this.ab = s; l = [] } else if (z.gipfelAb >= 0) l = []; else if (B.folgen) l = this.#schritt(s, !this.folge) ?? alt; else { const a = this.zieh(B.drop[0], namen); l = [this.#auftritt(a, s), this.#auftritt(this.zieh(B.drop[1], [a]), s)] } }
    this.auftritte = [...this.auftritte.filter(a => a.geht || !l.includes(a)).map(a => a.art && a.bis === undefined ? a : Object.assign(a, { geht: a.geht || !a.art })), ...l]; this.#teile()
  }
  /** Je Kombostufe ein Gerät mehr, nur solange der Raum läuft. Im Break, im Aufbau und in der Stille gilt weiter die Dramaturgie. */
  #kombo(s, darf) {
    const dran = (name, eins, mehr) => { for (const a of this.auftritte) if (a.T.figur) a.geht = true; const n = this.B.langsam ?? 1, T = TEILE[name]; this.auftritte.push(Object.assign(this.#auftritt(name, eins), { an: name === 'marke' ? 1 : 0, bis: eins + (T.figur ?? 5 / n) * (T.figur ? 1 : n), art: 'zug', da: true, voraus: true, ...mehr })) }
    // Ein Bestwert geht vor. Die Köpfe brauchen gut einen halben Schlag, um dunkel zu werden
    const Z = this.zug, best = this.serie.find(q => q.art === 'bestwert'); if (best && s >= best.schlag - 2) { this.serie = []; this.zug = null; if (darf || s - best.schlag < 1 && ['break', 'uebergang', 'ankommen', 'rollen'].includes(this.moment)) dran('bestwert', best.schlag) } else if (Z && s >= Z.schlag - .9) { this.zug = null; if (darf) { dran(TEILE['stufe_' + Z.stufe].kopf ? 'stufe_' + Z.stufe : 'zug_kombo', s - Z.schlag > 1 ? s : Z.schlag) } }
    const M = this.serie[0]; if (M?.art === 'marke' && s >= M.schlag - .05) { this.serie = []; if (darf && s - M.schlag < 1) dran('marke', M.schlag, { marke: M.marke }) }
    for (const n of [2, 3, 4]) { const l = this.B.stufen?.[n], da = this.auftritte.find(a => a.art === n && !a.geht); if (!l) continue; if (darf && this.stufe >= n && this.gipfel < 5) { if (!da) this.auftritte.push(Object.assign(this.#auftritt(this.zieh(l, this.auftritte.map(a => a.name)), s), { art: n })) } else if (da) da.geht = true }
  }
  /** Ein Zuruf aus der Tippzeile, nicht der Einsatz einer neuen Stimme in der Musik. Laser und Blinder kommen dazu und klingen wieder aus, bei „strahl“ stellen sich die Köpfe neu auf. */
  #ruf(z, s, darf) {
    for (const [n, teil] of Object.entries(this.B.ruf ?? {})) {
      const x = z.wirkung?.get(n); if (!x || s < x.schlag || this.gerufen[n] === x.schlag) continue; this.gerufen[n] = x.schlag; if (x.einsatz || !darf || s - x.schlag > 2) continue
      if (n !== 'strahl') { if (!this.auftritte.some(a => a.name === teil && !a.geht)) this.auftritte.push(Object.assign(this.#auftritt(teil, s), { bis: x.schlag + RUFLANG[n] })); continue }
      const kopf = this.auftritte.find(a => a.T.kopf && !a.geht), neu = this.zieh(this.B.rollen[0].filter(q => HARTE.has(q)), this.auftritte.map(a => a.name)); if (kopf) kopf.geht = true; this.auftritte.push(this.#auftritt(neu, s)); this.#teile()
    }
    for (const a of this.auftritte) if (a.bis !== undefined && s >= a.bis) a.geht = true
  }
  /** Nach der Dropform und vor dem Blitzschutz: Zwei Takte lang ist das ganze Bild hell, vor allem Dunst und Decke, dann fällt es zurück. Formen, die vom Dunkel leben, bleiben, wie sie sind. */
  stoss(z, s, aus, form) {
    const B = this.B; if (B && this.an) { this.#stabschein(aus); this.#letzteLampe(z, aus); if (this.saum && this.saum.kraft > (aus.kante?.kraft ?? 0)) aus.kante = this.saum } if (!B?.auf || !this.an || z.moment !== 'drop' || DUNKEL.has(form) || z.gipfelAb >= 0 || z.gross > 0) return; const b = s - z.letzterDrop; const [halt, weg] = B.stoss ?? [5.5, 3.5]; if (!(b >= 0 && b < halt + weg)) return
    const h = (1 - (z.zuege?.grossAnteil ?? 0)) * (1 - weich((b - halt) / weg)) * (z.dropweg ? (z.dropweg.nr === 0 ? .57 : .88) : .88 + .12 * Math.exp(-3 * (b - Math.floor(b)))), c = this.farbe ?? this.palette ?? PALETTEN.sonst[0]; const O = form ? null : OEFFNUNGEN[this.auftritte.find(a => a.offen)?.offen]; aus.nebel *= 1 + ((O?.nebel ?? 1.2) - 1) * h; aus.belichtung = (aus.belichtung ?? 1) * (1 + ((O?.blende ?? 1.25) - 1) * h); if (O) { // welche Lampen angehen, sagt die Öffnung selbst. Die Leute bekommen eigenes Licht, das den Dunst nicht trifft
      if (!aus.kante) aus.kante = { farbe: STAHL, kraft: O.leute * h }; return
    }
    for (const L of this.lampen) { const v = B.auf[L.g.rolle] ?? (this.R.welle.includes(L.g.rolle) ? .16 : 0); if (!v) continue; const o = L.i * 3, w = aus.werte, da = Math.max(w[o], w[o + 1], w[o + 2]), soll = v * h * .9; if (da >= soll || form && da < .03) continue; const f = da > .25 || form ? [w[o] / da, w[o + 1] / da, w[o + 2] / da] : L.g.rolle === 'saeule' ? c[1] : misch(c[0], c[2], L.g.rolle === 'gegen' ? 0 : .15); for (let i = 0; i < 3; i++) w[o + i] = f[i] * soll }
  }
  /**
   * „Eine Lampe nach der anderen aus. Die letzte bleibt.“ Die Wörter der ersten Zeile teilen sich die Gruppen. Bei „Nur eine.“ löscht jedes Wort drei, eine nach der anderen. Bis zum letzten Buchstaben brennt ein Kopf senkrecht über der Menge.
   * Alles andere schweigt so lange: Lichtbuch, Abläufe, Laser, Stäbe, auch die Antwort auf die Tasten. Läuft ganz am Ende der Kette, nur der Blitzschutz kommt danach.
   */
  #letzteLampe(z, aus) {
    const L = this.lampe, Q = this.B.letzte; if (!Q) return
    if (L?.da && z.moment === 'halt') { // Auch das nachglühende Licht aus dem Lichtbuch bleibt aus.
      for (const l of this.lampen) aus.werte.fill(0, l.i * 3, l.i * 3 + 3)
      for (const b of aus.strahler) b.staerke = 0
      aus.laser = aus.staebe = null; return
    }
    if (!L || z.moment !== 'aufbau') { this.lampeAn = 0; if (L?.da) this.lampe = null; return }
    L.da = true; this.lampeAn = Math.min(1, (this.lampeAn ?? 0) + this.dt / 1.2); const p = this.lampeAn, P = weich(p), w = aus.werte
    const ziel = Math.floor(Math.min(L.worte, L.von) * Q.gruppen.length / L.von)
    L.aus = Math.min(ziel, L.aus + this.dt / L.dauer)
    for (const l of this.lampen) { let v = 0, f = WEISS; Q.gruppen.forEach((g, i) => { const q = g[l.g.rolle] ?? g[`${l.g.rolle}_${l.g.seite}`]; if (q) { v = q[0] * (1 - weich(L.aus - i)); f = q[1] } }); for (let c = 0; c < 3; c++) w[l.i * 3 + c] += (f[c] * v - w[l.i * 3 + c]) * P }
    for (const K of this.koepfe) { const b = aus.strahler[K.i]; if (!K.tuch || p < .5) { b.staerke *= 1 - weich(p * 2); continue } b.fremd ??= { weich: b.weich, schein: b.schein }; Object.assign(b, { dreh: 0, neig: -1.55, vor: 1, kegel: 2.4, weich: .5, gobo: -1, roll: 0, blur: 0, farbe: WEISS, schein: .3, staerke: Q.kopf * weich(p * 2 - 1) }) } // erst dunkel, dann im Dunkeln gedreht
    if (p > .5) aus.laser = aus.staebe = null
  }
  /**
   * Die Stäbe unter dem Dach werfen Licht: je Zone in die Tiefe auf die Dachträger darüber, von dort auf Dunst und Menge, in der vordersten Zone auch als Kante auf Haare und Schultern. So sieht man auch ohne die Stäbe, wohin das Licht läuft.
   * Gerechnet mit dem, was der Blitzschutz den Stäben erlaubt hat. Weiß bekommt weniger als Farbe, sonst wird der Dunst zur grauen Wand.
   */
  #stabschein(aus) {
    const Q = this.B.stabschein; if (!PROBE.stabschein || !Q || !aus.staebe) return
    for (const q of Q.zonen) {
      let e = 0, n = 0; const f = [0, 0, 0]; for (const S of this.staebe) if (q.reihen.includes(S.reihe)) { n++; e += S.hell; for (let c = 0; c < 3; c++) f[c] += S.farbe[c] * S.hell }
      const hoch = Math.max(...f); e /= n; if (!(e > .004)) continue; const satt = 1 - Math.min(...f) / hoch, k = Q.kraft * (q.mal ?? 1) * e * (.4 + .6 * satt)
      for (const L of this.lampen) if (q.lampen.includes(L.g.name)) for (let c = 0; c < 3; c++) aus.werte[L.i * 3 + c] += f[c] / hoch * k
      if (q.kante && !aus.kante) aus.kante = { farbe: f.map(x => x / hoch), kraft: q.kante * e }
    }
  }
  #neueFarben(s) { this.palette = this.zieh2(PALETTEN[this.raumname] ?? PALETTEN.sonst); if(vorderlicht207 && this.raumname==='rombus')this.palette=filter207(this.palette.slice(),1); this.farbAb = s }
  zieh2(P) { const i = this.farbnr = this.farbnr === undefined ? Math.floor(this.w() * P.length) : (this.farbnr + 1 + Math.floor(this.w() * (P.length - 1))) % P.length; return P[i] }

  /** Vor dem Lichtbuch: Es bekommt seine Köpfe so zurück, wie es sie zuletzt eingestellt hat. */
  vorher(aus) { aus.tor320 = null; aus.laser = null; aus.staebe = null; for (const b of aus.strahler) { b.gobo = -1; b.roll = undefined; b.vor = undefined; b.blur = 0; if (b.fremd) { b.weich = b.fremd.weich; b.schein = b.fremd.schein; b.fremd = null } } }
  /** Nach dem Lichtbuch, vor antwort.js: verändert roh und aus an Ort und Stelle. */
  bild(z, s, dt, roh, aus, licht) {
    while (this.kommt.length && s >= this.kommt[0].schlag) { const e = this.kommt.shift(); this.stufe = e.stufe; this.gipfel = e.gipfel } // auch ohne Anlage im Raum: Der Vermittler gibt die Stufe weiter
    const B = this.B; if (!B || !this.an) return; this.raumname = licht.raum.name
    this.dt = dt; if (this.lampe && z.moment === 'aufbau') { licht.drops.e = null; licht.drops.frei = true } // dieser Aufbau erzählt selbst, der Drop danach gehört der Anlage
    const D = licht.drops, m = z.moment, form = !!D?.e && (m === 'drop' || m === 'rollen'), motiv = s - (z.letzteNote ?? -99) < 5 && (m === 'drop' || m === 'rollen'), gross = z.zuege?.grossAnteil ?? 0, gipfel = z.gipfelAb >= 0 || z.gross > 0; this.#plane(z, s, form, licht.puls?.aus)
    const P = this.partitur?.platte && this.partitur
    const stumm = m === 'halt' || m === 'einlass' || m === 'gehen' || m === 'ausklang' || gipfel, eins = m === 'drop' && s - z.letzterDrop < 1, vorform = D?.e && m === 'aufbau' ? DUNKEL.has(D.e.name) ? 1 - weich((z.fortschritt - .15) / .35) : 1 - weich((z.fortschritt - .82) / .15) : 1, beat = s - Math.floor(s), kick = Math.exp(-3 * beat / .8)
    // Die Hand kann vor jeder Schwelle liegen bleiben.
    const ds = klemm(s - (this.eben ?? s), 0, .5)
    if (!z.handlicht) {
      const df = z.fortschritt - (this.fvor ?? z.fortschritt); this.fvor = z.fortschritt; const je = ds > 0 && df > 0 && df < .1 ? klemm(df / ds, 0, .08) : 0; if (je) this.rate = this.rate ? this.rate + (je - this.rate) * .2 : je
      const still = m === 'aufbau' && this.rate && [...SCHWELLEN.slice(1), .90].some(x => z.fortschritt < x && z.fortschritt >= x - this.rate); if (m !== 'aufbau') this.rate = 0; this.pause += ((still ? .1 : 1) - this.pause) * (1 - Math.exp(-dt / .05))
    } else { this.pause = 1; this.rate = 0 }
    const frei = this.pause * (stumm || form ? 0 : 1) * (1 - gross) * vorform, tau = m === 'halt' ? .05 : .35; this.extra += (frei - this.extra) * (eins ? 1 : 1 - Math.exp(-dt / tau)); const X = this.extra
    const dunkel = z.wirkung?.get('dunkel'), dimm = dunkel && s >= dunkel.schlag && !['drop', 'rollen'].includes(m) ? 1 - .85 * dunkel.staerke * Math.min(1, (s - dunkel.schlag) / .5) * Math.exp(-3 * Math.max(0, s - dunkel.schlag - 5) / 8) : 1
    this.#ruf(z, s, !stumm && !form && m !== 'aufbau'); this.#kombo(s, !stumm && !form && !motiv && (m === 'groove' || m === 'rollen' || m === 'klein')); const weg = z.wirkung?.get('strahlen_weg'), fort = weg && s >= weg.schlag && !['drop', 'rollen'].includes(m) ? 1 - Math.min(1, (s - weg.schlag) / 2) * Math.exp(-3 * Math.max(0, s - weg.schlag - 12) / 12) : 1
    // Jeder Auftritt kommt weich und geht weich, im Aufbau erst an seiner Schwelle
    // In der Halle gehört der erste Buchstabe dem nahen Pultkopf.
    // Das großflächige Gegenlicht erst mit dem Wort öffnen, spätestens
    // zur nächsten Stufe. Die halbe Sekunde Einblendzeit bleibt erhalten.
    const erstesWort = m === 'aufbau' && this.raumname === 'berghall' && z.handlicht &&
      licht.mitPlan && licht.nah?.worte === 0 && z.fortschritt < SCHWELLEN[1]
    for (const a of this.auftritte) {
      const wartet = erstesWort && !a.da && a.name === 'gegenlicht' && a.ab != null
      const soll = a.geht || stumm || wartet ? 0 : a.ab == null || z.fortschritt >= a.ab ? 1 : 0
      if (soll && !a.da) { a.da = true; a.s = s }
      if (a.ab != null && m === 'aufbau' && !a.T.lampe && !TAKTFEST.has(a.name)) a.mehr = (a.mehr ?? 0) + ds * (licht.voll ? 1.8 : .8) * weich((z.fortschritt - .25) / .6)
      a.an += Math.sign(soll - a.an) * Math.min(Math.abs(soll - a.an), dt / (soll ? .5 : m === 'halt' ? .08 : .7))
    }
    // Der Raum lehnt sich hinein: langsam hinein, noch langsamer zurück
    const ernst = ['groove', 'rollen', 'klein', 'break', 'uebergang'].includes(m) && !form && !gipfel; this.lehnt += ((ernst ? weich((this.warmSoll - .25) / .75) : 0) - this.lehnt) * (1 - Math.exp(-dt / (this.warmSoll > this.lehnt ? 1.6 : 4))); const best = this.auftritte.find(a => a.name === 'bestwert'), stolz = best && s >= best.s ? weich((s - best.s) / .3) * (1 - weich((s - best.s - 10) / 6)) : 0
    this.saum = Math.max(this.lehnt, stolz) > .02 ? { farbe: stolz > .02 ? WARM : this.farbe?.[2] ?? WEISS, kraft: Math.max(.6 * this.lehnt, 1.3 * stolz) } : null // gesetzt wird er erst in stoss: drops.js löscht die Kante am Anfang jedes Bilds
    this.eben = s; this.auftritte = this.auftritte.filter(a => !a.geht || a.an > 0 || this.koepfe.some(K => K.teil === a))
    this.#hoer(licht.puls?.aus, s); const T = this.tritte, buch = this.auftritte.some(a => a.T.buch && a.da && !a.geht), farben = !P && buch && B.buchfarben || (this.palette ?? PALETTEN.sonst[0]); this.buch += (buch - this.buch) * (1 - Math.exp(-dt / .25))
    if (B.wechsel && s - this.farbAb >= B.wechsel && (!z.handlicht || m !== 'aufbau') && m !== 'halt' && !gipfel) {
      if (P) { P.dimmer = this.zieh2(P.staerken); this.farbAb = s }
      else this.#neueFarben(s) // keine Farbe länger als acht Takte
    }
    if (P) this.farbe = farben
    else if (!this.farbe || eins) this.farbe = farben.map(f => [...f]); else for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) this.farbe[j][i] += (farben[j][i] - this.farbe[j][i]) * (1 - Math.exp(-dt / .12))
    // Für 16 Takte bleiben Ziele und Geräte stehen.
    // Weiter atmen nur die Pegel der laufenden Platte.
    if (P?.halten) for (const a of this.auftritte) {
      if (!a.platte || a.geht) continue
      if (a.s < s) a.ruhe = (a.ruhe ?? 0) + ds
      if (a.name === 'reihenlauf') a.reihe ??= T.n
    }
    const c = P && !P.leise ? P.pegel(buch && B.buchfarben, dt, eins) : this.farbe
    const k = (a, ort) => ({ marke: a.marke, lang: B.langsam ?? 1, tritt: (P?.halten && a.reihe != null ? a.reihe : T.n) - (a.tritt ??= T.n), alter: T.alter, eile: a.ab == null ? undefined : z.fortschritt < .55 ? 2 : z.fortschritt < .82 || !licht.voll ? 1 : .5, b: (s - a.s - (a.ruhe ?? 0) + (a.phase ?? 0) + (a.mehr ?? 0)) / (a.T.figur ? 1 : B.langsam ?? 1), s, z, p: z.fortschritt, c: P?.mischung && ort ? P.farben(ort) : c, voll: licht.voll, kick, w: a.w, offen: a.offen })
    this.strahlen = fort // derselbe Verlauf für die Köpfe vorn
    this.#koepfe(z, s, dt, aus, { k, frei: frei * dimm * fort, motiv, stumm, form, gross, X, eins })
    const stab = m === 'aufbau' && z.handlicht && !this.lampe ? licht.handlicht?.stab : null
    this.stabAnteil = licht.fuehrung?.stab ?? 1
    if (X > .002 || stab?.length) {
      this.#laser(aus, k, X * dimm)
      this.#staebe(aus, k, X * dimm, dt, PROBE.hand && B.hand ? this.hand.bild(s, !form && ['groove', 'klein', 'rollen'].includes(m)) * B.hand : 0, s, stab)
    } else for (const S of this.staebe) S.glut = 0
    if (P) this.abend.plane(this, licht, s, form)
    else if (this.abend.bild) this.abend.leer()
    const tor = m === 'einlass' && this.raumname === 'rombus' && licht.rombusTor?.bild(this.staebe, aus, dt)
    const stahl = m === 'einlass' && this.raumname === 'berghall' ? licht.stahlTor?.staebe(this, aus, s) : undefined
    licht.harmonie208?.sonder(aus,stahl??this.staebe)
    this.#schuetze(aus, dt, licht.voll, stahl); if (B.buchhell) aus.belichtung = (aus.belichtung ?? 1) * (1 + (B.buchhell - 1) * this.buch * X)
    if (tor) for (const S of this.staebe) S.glut = 0
    // Lampen: Was nicht zum Bild gehört, tritt zurück. So ist Schwarz zwischen den Lichtern
    const gr = m === 'drop' && s - z.letzterDrop < 7 ? GRUND.drop : B.grund?.[m] ?? GRUND[m] ?? 1, g = 1 - (1 - gr) * X * (this.auftritte.some(a => a.an > .5) ? 1 : 0); this.grund += (g - this.grund) * (eins ? 1 : 1 - Math.exp(-dt / .6)); const teile = this.auftritte.filter(a => a.T.lampe && a.an > .001)
    const holz = B.warm && (P ? .36 + .34 * licht.puls.aus.bass : warmfenster(s - this.beginn))
    const warm = B.warm ? X * (m === 'break' ? 1 : m === 'groove' || m === 'klein' ? holz : m === 'rollen' ? warmfenster(s - this.beginn - 16) : 0) : 0
    this.warm += (warm - this.warm) * (eins ? 1 : 1 - Math.exp(-dt / .8))
    const tuch = X * Math.max(0, ...this.auftritte.filter(a => a.T.allein).map(a => a.an)) // dann ist alles andere aus
    const wort = s - this.wort, da = wort > 0 && wort < 6 ? 1 : 0, wach = this.wach += (da - this.wach) * (1 - Math.exp(-dt / (da ? .4 : 2))) // langsam, sonst flackert es bei schnellem Tippen
    for (const L of this.lampen) {
      const dach = this.R.welle.includes(L.g.rolle) && !this.R.strobo.includes(L) || this.R.dach.includes(L.g.name); let mal = dach ? Math.min(this.grund, 1 - (1 - .13) * (1 - this.grund) / Math.max(.05, 1 - gr)) : this.grund, p = 0, f = null; for (const a of teile) { const r = a.T.lampe(L, k(a, L), this.R); if (!r) continue; const v = a.an * X * (P?.halten && a.platte ? Math.min(P.atem, 1) : 1); mal *= 1 + (r[0] - 1) * v; if (r[1] > 0) { p += r[1] * v * dimm * (P ? P.wand(a) : 1) * (a.name === 'blinder' ? B.blindermal ?? 1 : 1); f = r[2] ?? c[0] } }
      if (B.bleibt?.includes(L.g.rolle)) mal = Math.max(mal, 1); if (wach > .01 && B.hoert?.includes(L.g.rolle)) mal += (1 - mal) * wach; const himmel = L.g.rolle === 'decke' ? z.himmelteil?.[+L.g.name.slice(-1) - 1] : 0; if (himmel) mal += (1 - mal) * himmel // Decke, die sich der Spieler verdient hat, bleibt
      const o = L.i * 3; if (B.toene?.includes(L.g.rolle)) { const h = Math.max(roh[o], roh[o + 1], roh[o + 2]) * .8, w = (P?.mischung ? P.farben(L) : c)[L.g.seite === 'r' ? 1 : 0]; for (let i = 0; i < 3; i++) roh[o + i] += (w[i] * h - roh[o + i]) * X * (1 - this.buch) } // die Wände tragen die Farben dieser Nacht
      if (tuch > .001) mal *= 1 - .97 * tuch; const holz = this.partitur?.tuer ? 0 : (B.warm?.[L.g.rolle] ?? 0) * this.warm * (1 - tuch); for (let i = 0; i < 3; i++) roh[o + i] = Math.max(roh[o + i] * mal, holz * HOLZ[i]) + (f ? f[i] * p : 0)
    }
  }
  /** Ein Kopf gehört dem Lichtbuch oder einem Auftritt. Wechselt er, geht er aus, dreht im Dunkeln und kommt wieder. */
  #koepfe(z, s, dt, aus, { k, frei, motiv, stumm, form, gross, eins }) {
    const P = this.partitur
    if (P?.tuer) {
      // Die inneren Verfolger hinten stehen bis zum Aufbau.
      // Keine neue Fahrt an der Grenze zum Groove.
      const serie = this.auftritte.findLast(a => a.T.figur && !a.geht)
      for (const K of this.koepfe) {
        const b = aus.strahler[K.i]
        b.staerke = 0
        if (!K.hinten || !K.innen || K.platz >= this.kegel) continue
        b.fremd = { weich: b.weich, schein: b.schein }
        b.vor = 1
        b.dreh = .12 * K.sg
        b.neig = -.72
        b.kegel = GERAETE.verfolger.kegel
        b.weich = GERAETE.verfolger.weich
        b.schein = GERAETE.verfolger.schein
        const warm = P.platte?.warm === 0 ? 0 : 1
        b.farbe = (P.platte ? P.farben(K) : PALETTEN.berghall[0])[K.held ? 1 - warm : warm]
        b.staerke = (K.held ? 5 + 6 * P.licht : 5 * weich((P.licht - .28) / .72)) *
          frei * tafelfrei(b, K.ort, z.zuege?.B?.tafel ?? 7, false, 'genau')
        if (serie) {
          const antwort = serie.T.kopf(K, k(serie, K), this.R)
          if (antwort) b.staerke *= 1 + .18 * antwort.an * serie.an
        }
      }
      return
    }
    const verdient = (z.koepfe ?? []).filter(q => q.steht !== undefined && s >= q.steht && s < q.bis).sort((a, b) => b.steht - a.steht).slice(0, 2).map(q => q.nr), A = this.auftritte.filter(a => a.T.kopf && !a.geht && a.da), tafel = z.zuege?.B?.tafel ?? 7, kr = this.B.kraft, figur = this.auftritte.findLast(a => a.T.figur && !a.geht), nah = this.lehnt * (z.moment === 'drop' ? 0 : 2.4) * this.R.l
    const stehtBuch = this.auftritte.some(a => a.T.buch && a.da && !a.geht), buch = stumm || form || motiv || gross > .01 // dann führt das Lichtbuch, die Dropform oder der große Moment
    // Nach dem Drop sind die Leute vorn nie dunkler, als das Lichtbuch allein sie zeigte: Was seine Köpfe auf sie werfen, werfen unsere auch
    const nach = s - z.letzterDrop, heb = !buch && (z.moment === 'rollen' || z.moment === 'drop'), boden = !heb ? 0 : z.moment === 'drop' && nach < 18 ? this.B.leute ?? 0 : (this.B.leute ?? 0) * .4, war = heb ? Math.max(boden, z.moment === 'drop' && nach < 7 ? 0 : 1.35 * leutelicht(aus.strahler, this.koepfe)) : 0
    for (const K of this.koepfe) {
      const b = aus.strahler[K.i], soll = buch || b.ort || (!figur && verdient.includes(K.i)) ? null : figur ?? A.find(a => !a.wer || (a.wer === 'hinten') === K.hinten) ?? (stehtBuch ? null : 'aus')
      if (K.teil !== soll) { if (buch || eins || b.ort) { K.teil = soll; K.licht = 1 } else { K.licht = Math.max(0, K.licht - dt / .30); if (K.licht === 0) K.teil = soll } } else K.licht = Math.min(1, K.licht + dt / .45)
      if (K.teil === null) { b.staerke *= weich(K.licht) * this.strahlen; continue } b.fremd = { weich: b.weich, schein: b.schein }; if (K.teil === 'aus' || K.platz >= this.kegel) { b.staerke = 0; continue }
      const a = K.teil, r = a.T.kopf(K, k(a, K), this.R); if (!r || !Number.isFinite(r.an + r.ziel[0] + r.ziel[1] + r.ziel[2])) { b.staerke = 0; continue }
      if (a.platte && this.partitur) {
        const P = this.partitur
        if (P.anfang) r.an *= .27
        if (P.halten) r.an *= P.atem
        if (P.leise && !a.geht && a.name !== 'verfolger') r.an *= P.auf(K) * P.kraft(a.name)
      }
      if (a.ab != null) r.an *= weich((s - a.s - K.rang * .35) / .4) // im Aufbau setzen die Köpfe versetzt ein
      const G = GERAETE[r.art], dx = r.ziel[0] * (1 - .12 * nah / 2.4) - K.px, dy = r.ziel[1] - (a.T.figur || !K.hinten ? 0 : nah) - K.py, dh = r.ziel[2] - K.ph, vor = dy < 0 ? 1 : -1; b.vor = vor; b.dreh = Math.atan2(dx, Math.abs(dy)); b.neig = Math.atan2(dh, Math.hypot(dx, dy)); b.kegel = r.kegel ?? G.kegel; b.weich = G.weich; b.gobo = r.muster ?? -1; b.roll = r.roll ?? 0; b.blur = r.blur ?? G.blur ?? 0; b.farbe = r.farbe
      const zu = -dy / Math.max(.1, Math.hypot(dx, dy, dh)), streu = r.art === 'wash' ? 1 : 1.9 - 1.1 * zu; let st = r.an * G.kraft * kr * streu * a.an * weich(K.licht) * frei; if (vor > 0) st *= tafelfrei(b, K.ort, tafel, false, r.art === 'wash' ? 'breit' : 'genau'); b.staerke = st; b.schein = G.schein / streu
    }
    const ist = heb ? leutelicht(aus.strahler, this.koepfe) : 0, mal = heb && war > 0 ? klemm(war / Math.max(ist, war / 8), 1, 8) : 1; this.hub += (mal - this.hub) * (eins ? 1 : 1 - Math.exp(-dt / .4)); if (this.hub > 1.001) for (const K of this.koepfe) { const b = aus.strahler[K.i]; if (K.teil === null) { if (!stehtBuch || b.ort) continue; b.fremd = { weich: b.weich, schein: b.schein }; b.schein ??= 1 } b.schein *= this.hub }
  }
  #laser(aus, k, X) { const l = []; for (const a of this.auftritte) if (a.T.laser && a.an > .001) for (const q of a.T.laser(k(a), this.R)) if (l.length < 2) { const h = q.an * a.an * X * (q.linie ? 2.2 : 1) * 7; l.push({ farbe: q.farbe.map(c => c * h), ort: [q.ort[0], q.ort[2], -q.ort[1]], ziel: [q.ziel[0], q.ziel[2], -q.ziel[1]], winkel: q.winkel, quer: q.quer ? [q.quer[0], q.quer[1], 0] : undefined }) } aus.laser = l.length ? l : null }
  #staebe(aus, k, X, dt, hand, s, stab) {
    const T = this.auftritte.filter(a => a.T.stab && a.an > .001); let da = false
    const P = this.partitur
    for (const S of this.staebe) {
      let h = 0
      for (const a of T) {
        const [v, f] = a.T.stab(S, k(a, S), this.R)
        const stahl = a.platte && P?.raum === 'berghall' && P.platte.warm < 0
        const pegel = v * a.an * (a.platte && P?.halten ? P.atem : 1) * (stahl ? .22 : 1)
        if (pegel > h) { h = pegel; S.farbe = f }
      }
      if (hand > 0) {
        const p = hand / this.B.hand
        h = h * (1 - p) + hand * this.hand.hell(S, s)
        if (p > .5) S.farbe = this.farbe[S.x < -.1 ? 0 : S.x > .1 ? 1 : 2]
      }
      // Vor der eigenen Blitzwache färben. Diese muss
      // die Helligkeit des wirklichen Filters sehen.
      if (P?.vorEins || P?.gang) {
        const warm = P.platte?.warm === 0 ? 0 : 1
        S.farbe = (P.platte ? P.farben(S) : PALETTEN.berghall[0])[S.x > 0 ? warm : 1 - warm]
        if (P.gang && (P.moment === 'drop' || P.moment === 'rollen')) h *= .38
      }
      h *= X
      if (stab?.length) {
        const links = S.x < -.1, mitte = Math.abs(S.x) <= .1
        const boden = stab[S.nr] * (mitte ? .74 : .96) * this.stabAnteil
        S.farbe = this.farbe[mitte ? 2 : links ? 0 : 1]
        h = boden + .21 * h * stab[S.nr]
      }
      S.glut += (h - S.glut) * (1 - Math.exp(-dt / (stab?.length ? .105 : h > S.glut ? .03 : .12)))
      if (S.glut > .002) da = true
    }
    aus.staebe = da ? this.staebe : null
  }
  /**
   * Laser und Stäbe gehen an den Lampen vorbei ins Bild, darum haben sie einen eigenen Blitzschutz, der sie einzeln und zusammen zählt. Im sanften Licht bremst er, bei vollem liest er nur mit.
   * Wäre es zusammen zu früh für die nächste Aufhellung, wird nichts heller, dunkler werden darf alles. Zwei volle Laser zählen so viel wie alle Stäbe.
   */
  #schuetze(aus, dt, voll, staebe = this.staebe) {
    const W = this.waechter, G = W[2], n = staebe.length, l = aus.laser, t = this.zeit += dt, roh = j => j < 2 ? (l?.[j] ? hell(l[j].farbe) / 14 : 0) : hell(staebe[j - 3].farbe) * staebe[j - 3].glut
    let g = 0; for (let j = 0; j < 3 + n; j++) if (j !== 2) g += (voll ? roh(j) : W[j].darf(roh(j), t)) / (j < 2 ? 1 : n)
    const halt = !voll && G.darf(g, t) < g; g = 0
    for (let j = 0; j < 3 + n; j++) {
      if (j === 2) continue; const h = roh(j); if (voll) { W[j].sieh(h, t); g += h / (j < 2 ? 1 : n); if (j > 2) staebe[j - 3].hell = staebe[j - 3].glut; continue }
      const e = W[j].pruefe(halt ? Math.min(h, W[j].stand) : h, t, dt), f = h > 1e-6 ? e / h : 1; g += e / (j < 2 ? 1 : n); if (j > 2) staebe[j - 3].hell = staebe[j - 3].glut * f; else if (l?.[j]) l[j].farbe = l[j].farbe.map(c => c * f)
    }
    if (voll) G.sieh(g, t); else G.pruefe(g, t, dt)
  }
}
