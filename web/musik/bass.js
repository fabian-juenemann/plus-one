/**
 * Wie kräftig der Bass am Ohr ankommt.
 * Eine breite Glocke hebt 35 bis 90 Hz, eine flache Senke hält 120 bis 250 Hz frei: Druck statt Dröhnen.
 * Blind gehört: Wo der Bass springt (K-Street, KissKat), gewinnt mehr Hub, wo er durchrollt (Rombus, Barn, Berghall), verdeckt er ab etwa 7 dB die Kick.
 * Dort sitzt die Glocke darum tiefer, bei 50 Hz, wo Kick und Bass zusammen drücken, und die Senke darüber ist tiefer: Bei 100 bis 200 Hz bleibt der Schlag der Kick frei.
 * Die Werte wurden für jeden Raum einzeln gemessen.
 */
const klemm = (x, a, b) => Math.min(b, Math.max(a, x)), dB = x => 10 ** (x / 20)
const RAUM = { kstreet: 9.5, gasse: 9.5, kisskat: 9.5, housegarden: 8, rombus: 6.8, barn: 7.5, berghall: 7.5, waterbridge: 8, hof: 1.8 }, SONST = 8
const ROLLT = new Set(['rombus', 'barn', 'berghall'])
/** Weiter hinauf geht es auch mit „mehr bass“ nicht. Von jedem Raum aus sind das noch zwei ganze Schritte. */
const GRENZE = { kstreet: 13.2, gasse: 13.2, kisskat: 13.2 }, SONST_GRENZE = 11.7
/** Mehr als 12 dB je Filter nimmt der Raumklang der Engine nicht an. Was darüber liegt, trägt eine zweite Glocke an derselben Stelle. */
const JE_FILTER = 9
/** Bei sehr lauter Musik geht der Bass bis zu zwei Dezibel zurück: lieber das als ein Begrenzer, der im Takt der Kick pumpt. Bis Lautstärke .6 bleibt alles, wie es ist, ab .8 gilt der volle Abzug. */
const zurueck = laut => 2 * klemm((laut - .6) / .2, 0, 1)
/** Hub der Glocke in Dezibel. koerper ist der Wert aus der Frage „Wie ist der Bass?“: .3 ist die Vorgabe, jedes „mehr bass“ (.2) gibt 1,8 dB dazu. */
export const hub = (koerper, raum, laut = .55) => klemm((RAUM[raum] ?? SONST) + (koerper - .3) * 9, 1.8, GRENZE[raum] ?? SONST_GRENZE) - (raum === 'hof' ? 0 : zurueck(laut))

/**
 * @param {number} koerper 0 bis 1
 * @param {{filter:object[], preamp:number}} profil Ausgleich der Ohrhörer aus daten/kopfhoerer.json
 * @param {string} [raum]
 * @returns {{filter:object[], preamp:number}} für BinauralRoom.setProfile. Der Vorpegel nimmt zurück, was dadurch lauter würde.
 */
export function mitBass(koerper, profil, raum, laut) {
  const g = hub(koerper, raum, laut), rollt = ROLLT.has(raum), glocke = gain => ({ type: 'peaking', frequency: rollt ? 50 : 56, q: .62, gain })
  return { filter: [glocke(Math.min(g, JE_FILTER)), ...(g > JE_FILTER ? [glocke(g - JE_FILTER)] : []), raum === 'rombus' ? { type: 'peaking', frequency: 125, q: .9, gain: -.7 * g } : rollt ? { type: 'peaking', frequency: 155, q: 1.05, gain: -.6 * g } : { type: 'peaking', frequency: 175, q: .9, gain: -.42 * g }, ...profil.filter], preamp: profil.preamp - ausgleich(raum) * g }
}
/** So viel vom Hub nimmt der Vorpegel zurück. Mit .28 kamen von drei Dezibel mehr nur gut zwei an, alles andere wurde dafür leiser. */
export const AUSGLEICH = .07
/** Rombus rollt am dichtesten, bis hinunter zu 60 Hz. Dort liegt die Senke tiefer, und nichts wird abgezogen: vier Fassungen blind verglichen, so stand die Kick am klarsten vorn. */
const ausgleich = raum => raum === 'rombus' ? 0 : AUSGLEICH
/** Grundabzug bei voller Lautstärke. Wo der Bass springt, sind es 1,5 dB mehr: Dort steht die Kick nach dem Drop seit Bau 3 zwei Dezibel vor, und bei voller Lautstärke arbeitete der Begrenzer bis 2,2 dB. */
const platz = raum => ROLLT.has(raum) ? -1 : .5
/**
 * Faktor für den Lautstärkeregler: Wer sehr laut hört und viel Bass will, bekäme sonst einen Begrenzer, der im Takt der Kick pumpt.
 * Darin steckt auch etwas Platz für die 3,5 dB, die die Tonregie auf die ersten Takte nach dem Drop legt. Bis Lautstärke .55 greift er nie, dort ist genug Luft.
 * @param {number} laut 0 bis 1, der Regler folgt laut ** 1.7
 */
export const luft = (koerper, laut, raum) => dB(-Math.max(0, Math.min(7.9, platz(raum) + (.72 - ausgleich(raum)) * hub(koerper, raum)) + 34 * Math.log10(Math.max(laut, .01))))
