/**
 * Weiß nur auf dem Auslöser. Die Blitzdauer ist die eingestellte Brennzeit
 * am Pult, nicht die Entionisierung des Gases. Nach 60 ms ist die Röhre aus.
 */
export function roehre(sekunden, staerke, sanft) {
  if (sanft !== false || !(sekunden >= 0 && sekunden < .060) || !(staerke > 0)) return 0
  const x = Math.max(0, (sekunden - .024) / .036)
  return Math.min(1, staerke) * (1 - x * x * (3 - 2 * x))
}

// Erst ein einzelner weißer Schnitt, dann zwei, erst zum Öffnen drei.
// Bei „nah“ bleiben drei ganze Takte dazwischen frei. Die Uhr zählt ab
// der hörbaren Eins, nicht seit dem letzten Buchstaben.
export function salve(seit, bpm, art, sanft) {
  if (sanft !== false || !(seit >= 0 && seit < 13 && bpm > 0)) return 0
  const mitte = art === 'boden' ? 4 : art === 'offen' ? 3 : Infinity
  const ende = art === 'boden' ? 8 : 12
  const s = seit >= ende ? seit - ende : seit >= mitte ? seit - mitte : seit
  const n = Math.floor(s * 4 + 1e-8)
  if (n > (seit >= ende ? 2 : seit >= mitte ? 1 : 0)) return 0
  return roehre(Math.max(0, s - n / 4) * 60 / bpm, n === 0 ? 1 : n === 1 ? .57 : .82, sanft)
}

// Eine ganze Phrase von Blau nach Rot und zurück. Nur die Form der Kurve
// hängt von der Platte ab. Bei einem Wechsel springt die Phase daher nie.
export function drift(schlag, charakter) {
  const x = .5 - .5 * Math.cos(schlag * Math.PI / 32)
  return x + (x * x * (3 - 2 * x) - x) * (charakter?.ruhe ?? .5)
}
