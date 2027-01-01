// Die Nadel darf nie der Karte hinterherlaufen. Ist der Kataloghöhepunkt
// vorbei, darf eine andere belegte Rückkehr in derselben Spielzeit antworten.
const VOR = 2
const gleich = (a, b) => Math.abs(a - b) < .001

// Auch eine starke Marke allein beweist keine Rückkehr. Eine der drei
// Schichten muss aus der Senke kommen und im Folgetakt noch tragen.
function kommt(s, t) {
  return ['schlagzeug', 'bass', 'rest'].some(name => {
    const p = s.pegelJeTakt?.[name]
    if (!p || ![p[t - 1], p[t], p[t + 1]].every(Number.isFinite)) return false
    return p[t] >= -34 && p[t] >= p[t - 1] + 5 && p[t + 1] >= p[t] - 6
  })
}

function suche(d, schlag, von, bis) {
  const s = d.stueck, hier = d.taktBei(schlag)
  let beste = null
  for (const e of s.drops ?? []) {
    const t = e.takt
    if (!Number.isInteger(t) || !Number.isFinite(e.staerke) || e.staerke < .5 ||
        !(t >= von && t <= bis && t + 8 <= Math.min(s.takte, s.ausstieg ?? s.takte)) ||
        !gleich(d.taktBei(schlag + 4 * (t - hier)), t) || !kommt(s, t)) continue
    if (!beste || e.staerke > beste.staerke || (e.staerke === beste.staerke && t < beste.takt)) beste = e
  }
  return beste
}

// Regie ruft vor dem Zählen und vor allen Busmeldungen. Die laufende
// Schreibzeile bleibt im selben Fluss von Rollen, Groove und Rollen.
export function zweiterweg(r, eintrag, schlag) {
  const z = r.karte?.zweiter
  if (!r.bus.musikfluss) return null
  const eigen = eintrag === 'groove.eigen' || eintrag === 'rollen.eigen'
  if (!eigen && !(z?.art === 'eigen' && (eintrag === 'drop' || eintrag === 'rollen.kurz'))) return null

  const d = z?.art === 'eigen' && r.bus.zweitesDeck?.(eintrag === 'rollen.eigen' ? schlag : null, r.raum)
  const laeuft = d?.laeuft && !d.schleifen && d.stueck?.id === z.platte &&
    r.uhr.schlagGeplant() <= schlag + .25
  const hier = laeuft ? d.taktBei(schlag) : NaN
  const b = r.bogen
  if (eintrag === 'drop' && Number.isFinite(hier)) {
    const kurz = b['rollen.kurz']?.takte, bonus = 4 * (r.zug?.lampen ?? 0) + (r.zug?.frei ? 16 : 0)
    const ab = hier + b.drop.takte + bonus
    const e = suche(d, schlag, ab + Math.min(16, kurz) + VOR, ab + kurz + z.vor)
    if (e) {
      const zweiter = { ...z, stellen: [hier, e.takt], staerke: e.staerke, vor: VOR }
      r.karte = { ...r.karte, zweiter }
      r.bogen = { ...b,
        'rollen.kurz': { ...b['rollen.kurz'], takte: e.takt - ab - VOR },
        'groove.eigen': { takte: VOR, zeilen: 0 } }
      return null
    }
  } else if (Number.isFinite(hier) && (z.ohneErste3032 ? r.dropNr === 0 : r.dropNr === 1)) {
    const ziel = z.stellen?.[1], rest = ziel - hier
    const eins = schlag + 4 * rest
    if (z.ohneErste3032) {
      // Die echte Aufnahme läuft weiter. Frühestens zwei Takte vor der
      // geplanten Rückkehr wieder in den vorhandenen Eigen-Aufbau gehen.
      const passt = Number.isInteger(ziel) && rest >= 0 && rest <= z.vor &&
        r.bus.eigen3032?.(r,d,ziel,eins) && kommt(d.stueck,ziel)
      if (passt && eintrag === 'rollen.kurz' && rest >= VOR + 1 && rest <= 20 &&
          !r.nachlauf && !r.zug && gleich(rest,Math.round(rest))) {
        r.karte = { ...r.karte, zweiter: { ...z, vor: VOR } }
        r.bogen = { ...b,
          'rollen.kurz': { ...b['rollen.kurz'], takte: Math.round(rest) - VOR },
          'groove.eigen': { takte: VOR, zeilen: 0 } }
        return { weiter: eins - VOR * 4 }
      }
      // Erst wenn die kurze Rückkehr ausfällt, zählt wieder das
      // frühere Suchfenster samt vier Takten für die entfallene Landung.
      if (eintrag === 'rollen.kurz' && r.karte.name === 'taeuschung' &&
          r.moment === 'aufbau' && r.geplant?.nach === 'rollen' && r.geplant.schlag === schlag &&
          r.geplant.mehr?.rollt2940 === true && !r.geplant.hand2940 && !r.zug && !r.nachlauf &&
          r.ablauf.indexOf('drop') === r.stelle - 1 &&
          r.ablauf.slice(r.stelle - 3, r.stelle + 3).join(',') ===
            'break.luft,aufbau.kurz,drop,rollen.kurz,groove.eigen,rollen.eigen' &&
          b.drop?.takte === 4 && Number.isInteger(b['rollen.kurz']?.takte) &&
          gleich(hier, Math.round(hier))) {
        const kurz = b['rollen.kurz'].takte, ab = hier + b.drop.takte
        const e = suche(d, schlag, ab + Math.min(16, kurz) + VOR, ab + kurz + z.vor)
        // Dieselbe Marke innerhalb des alten Fensters wurde bereits geprüft.
        const frei = e && (e.takt === ziel && rest <= z.vor
          ? passt : r.bus.eigen3032?.(r, d, e.takt, schlag + 4 * (e.takt - hier)))
        if (frei === true) {
          const zweiter = { ...z, stellen: [hier, e.takt], staerke: e.staerke, vor: VOR }
          r.karte = { ...r.karte, zweiter }
          r.bogen = { ...b,
            'rollen.kurz': { ...b['rollen.kurz'], takte: e.takt - hier - VOR },
            'groove.eigen': { takte: VOR, zeilen: 0 } }
          r.textAb = schlag + 4 * b.drop.takte - 2
          return { weiter: schlag + 4 * (e.takt - hier - VOR) }
        }
      }
      if (!passt) return ausfall3032(r,eintrag)
    }
    if (eintrag === 'rollen.eigen' && gleich(hier, ziel)) return null
    if (gleich(z.vor, VOR) && gleich(d.taktBei(eins), ziel) && kommt(d.stueck, ziel)) {
      if (eintrag === 'rollen.kurz' && rest > VOR &&
          gleich(rest - VOR, b['rollen.kurz']?.takte + 4 * (r.nachlauf?.lampen ?? 0) + (r.nachlauf?.frei ? 16 : 0)))
        return { weiter: eins - VOR * 4 }
      if (eintrag === 'groove.eigen' && gleich(rest, VOR)) return { weiter: eins }
    }
  }

  return ausfall3032(r,eintrag)
}
function ausfall3032(r,eintrag){
  // Ausfall, Schleife, Plattenwechsel oder verpasste Eins. Den ungespielten
  // Rest des Zweiers durch gewöhnliches Rollen ersetzen. Kein Lichtsignal,
  // kein Zählschritt und keine zusätzliche Strecke vor dem Übergang.
  const ab = r.stelle + (eintrag === 'drop' ? 1 : 0)
  const ende = r.ablauf.indexOf('rollen.eigen', ab)
  if (ende >= ab) r.ablauf = r.ablauf.toSpliced(ab, ende - ab + 1, 'rollen')
  r.karte = { ...r.karte, ablauf: r.ablauf, zweiter: null }
  return { eintrag: eintrag === 'drop' ? 'drop' : 'rollen' }
}

// Wenn der letzte Griff knapp vor der natürlichen Rückkehr landet, reicht
// ein Schlag Planung. Sonst bleibt der normale Zeitrahmen unverändert.
// Keine Neupositionierung der Platte und keine Auslösung ohne letzte Taste.
export function platteneins(r, halt, normal) {
  const davor = normal - 4
  if (davor - halt < .999 || !r.bus.musikfluss || r.raum === 'weg' ||
      r.karte?.name === 'handruhe' || r.karte?.name === 'taeuschung' ||
      r.uhr.schlagGeplant() > davor - .86) return normal
  const d = r.bus.zweitesDeck?.(null, r.raum)
  const s = d?.stueck
  if (!d?.laeuft || d.schleifen || !s || s.id === 'mode-two') return normal
  const vorher = r.karte?.zweiter?.platte
  if (vorher != null && vorher !== s.id) return normal
  const t = d.taktBei(davor), i = Math.round(t)
  if (!Number.isFinite(t) || !gleich(d.taktBei(halt) + (davor - halt) / 4, t) ||
      !gleich(d.taktBei(davor + 4), t + 1)) return normal
  if (Math.abs(t - i) > .016 || i < 1 || i + 2 >= s.takte ||
      !s.drops?.some(x => x.takt === i && Number.isFinite(x.staerke) && x.staerke >= .55)) return normal
  const energie = b => Math.max(s.pegelJeTakt?.schlagzeug?.[b] ?? -100, s.pegelJeTakt?.bass?.[b] ?? -100)
  const ein = energie(i), plant = energie(i - 1)
  if (!Number.isFinite(plant) || plant <= -99 || !(ein > -30) ||
      !(ein >= plant + 6 && energie(i + 1) >= ein - 4)) return normal
  return davor
}
