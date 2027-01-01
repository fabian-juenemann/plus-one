// German comments on a particular record, never in the general pool.
export function plattensatz(raw, { bus, kern, deck, schlag }) {
  const songs = new Map()
  for (const line of raw.split(/\r?\n/)) {
    const m = /^zeile ([a-z0-9-]+): ([\p{L} ,.!?]{3,62})$/u.exec(line)
    if (!m) continue
    const a = songs.get(m[1]) ?? []
    a.push(m[2])
    songs.set(m[1], a)
  }
  let cut
  bus.hoere('stueck-an', () => { cut = null })
  bus.hoere('moment', e => {
    if (e.nach === 'rollen' && !e.eigen && !e.neuerRaum) return
    cut = null
    if (e.nach !== 'drop' || e.neuerRaum || !Number.isFinite(e.schlag)) return
    const d = deck(), s = d?.stueck
    if (s && songs.has(s.id) && Number.isFinite(s.hoehepunkt) && d.taktBei(e.schlag) === s.hoehepunkt)
      cut = { s, at: e.schlag, room: e.raum }
  })
  return room => {
    if (!cut || cut.room !== room || kern.check || kern.stand.schonung || kern.sucht) return null
    const d = deck(), beat = schlag(), since = beat - cut.at, key = 'platte:' + cut.s.id
    if (!d?.laeuft || d.stueck !== cut.s || !Number.isFinite(beat) || since < 16 || since > 48 || kern.stand.gesehen.has(key)) return null
    const target = Math.max(13, Math.min(46, kern.tempo / 8))
    const z = songs.get(cut.s.id).map(text => kern.fasse({ text, wirkungen: [] }))
      .filter(x => !x.geschenkt.length && x.text.length <= target * 1.4 && x.text.length * 60 <= 22 * kern.tempo)
      .sort((a,b) => Math.abs(a.text.length - target) - Math.abs(b.text.length - target))[0]
    if (!z) return null
    kern.stand.gesehen.add(key)
    cut = null
    return { ...z, raum: room, moment: 'drop', art: 'zeile', einzeln: false }
  }
}
