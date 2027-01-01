// Je eine kurze Wendung in der Textsprache. Der Einlass nimmt ein einzelnes
// Wort daraus. Im Groove springt die Wendung nur bei fehlendem Raumtext ein.
// Die Nummer bezeichnet das nächste Ziel der Karriere. Die Tastatur wählt
// aus den beiden Paaren, die Sprache bestimmt allein die Wörter.
const worte = {
  5: { // Globe
    t: ['der takt', 'late set'], h: ['helle halle', 'hands rise'],
    i: ['still ist es', 'sit still'], r: ['erste reihe', 'rise and fall']
  },
  6: { // Trezor
    c: ['licht an', 'steel clicks'], o: ['rotes tor', 'door to door'],
    u: ['stufe runter', 'turn left']
  },
  7: { // Rombus
    g: ['klang aus stahl', 'steel rings'], o: ['rostiges tor', 'iron door'],
    c: ['echo aus stahl', 'iron clanks']
  },
  8: { // House Garden
    m: ['morgenlicht', 'mist on glass'], b: ['blaues glas', 'buds in bloom'],
    w: ['warme luft', 'warm air']
  },
  9: { // K-Street
    w: ['graue wand', 'the wall hums'], z: ['zug um zug', 'low buzz'],
    p: ['puls im gang', 'steps echo'], y: ['der synth', 'grey mist']
  },
  10: { // KissKat
    p: ['pose im licht', 'pulse of light'], b: ['blaues licht', 'blue light'],
    v: ['violettes licht', 'velvet rope']
  }
}

export function auftrittstext(nr, z, sprache, offen, einzeln = false) {
  if (!Number.isInteger(nr) || !/^[a-z]$/.test(z)) return ''
  const text = worte[nr]?.[z]?.[sprache === 'en' ? 1 : 0]
  if (!text) return ''
  const passt = wort => wort.includes(z) && [...wort].every(c => offen.has(c))
  return (einzeln ? text.split(' ') : [text]).find(passt) ?? ''
}
