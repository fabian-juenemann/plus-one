// Eine Entscheidung pro Platz. Sperren gelten nur in der angegebenen
// Spalte. Sanft schützt auch im Taktspiel und während einer Ruhe.
// Eine schon laufende Karte ist fest, bis ihre Hände zurück sind.
//                         schließt aus
export const RECHTE = {
  wechsel:  ['pause', 'einstieg', 'messung', 'takt', 'handruhe', 'moment', 'schlag', 'nah', 'leiter', 'handstrahl'],
  pause:    ['einstieg', 'messung', 'takt', 'handruhe', 'moment', 'schlag', 'nah', 'leiter', 'handstrahl'],
  sanft:    ['schlag'],
  // Die Ruhe der Hände bleibt frei: Wer so lange getippt hat, braucht sie auch am ersten Abend.
  einstieg: ['messung', 'takt', 'moment', 'schlag'],
  messung:  ['takt', 'handruhe', 'moment', 'schlag', 'leiter', 'handstrahl'],
  takt:     ['handruhe', 'moment', 'schlag', 'leiter', 'handstrahl'],
  handruhe: ['moment', 'schlag', 'nah', 'leiter', 'handstrahl'],
  moment:   ['schlag', 'nah', 'leiter', 'handstrahl'],
  // Die Hand behält Aufbau und Schnitt. Die Leiter darf dort
  // die eigene Spur weiterführen, aber keinen Kopf umlenken.
  aufbau:   ['handstrahl'],
  leiter:   [],
  schlag:   ['nah', 'handstrahl'],
  handstrahl: ['nah'],
  nah:      []
}

// Keine Listen und keine Suche im Bild. Beim Aufbau steht die Nähe
// zwischen den Griffen. Nur der tatsächliche Blitz besitzt sein Bild.
export const RECHT = {}
const sperrt = {}
let bit = 1
for (const name in RECHTE) { RECHT[name] = bit; bit <<= 1 }
for (const name in RECHTE) {
  sperrt[name] = 0
  for (const vor in RECHTE) if (RECHTE[vor].includes(name)) sperrt[name] |= RECHT[vor]
}
export const darf = (name, belegt) => !(belegt & sperrt[name])

// Die Ereignisse gehen allen drei Lichtquellen gemeinsam zu.
// Die Gewichtung bestimmt, was zwischen zwei Anschlägen stehen bleibt.
export const LICHTREGIE = {
  rombus:    { grund: 1,    stab: 1,   nah: .52, schlag: .78 },
  berghall: { grund: .58,  stab: .54, nah: 1,   schlag: .82 },
  trezor:   { grund: .54,  stab: 0,   nah: 0,   schlag: 1 },
  kstreet:   { grund: 1,    stab: 0,   nah: 0,   schlag: .58 },
  globe:   { grund: 1,    stab: 0,   nah: 0,   schlag: .75 }
}
