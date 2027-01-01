// Die Jalousie beginnt mit leisem Luftzug. Aus der vorhandenen Aufnahme
// das Rasseln mit etwas Vorlauf wählen. Nur für diese kurze Datei, keine
// Pegelnormalisierung und keine Arbeit in der Bild- oder Tonschleife.
export function fenstergriff(ton, dauer) {
  if (!(ton.duration > dauer) || !ton.numberOfChannels || !ton.getChannelData || !(ton.sampleRate > 0)) return 0
  const links = ton.getChannelData(0), rechts = ton.numberOfChannels > 1 ? ton.getChannelData(1) : links
  const breite = Math.max(1, Math.round(.032 * ton.sampleRate))
  let kraft = 0, ab = 0
  for (let i = 0; i + breite <= links.length; i += breite) {
    let e = 0
    for (let j = i; j < i + breite; j++) e += (links[j] + rechts[j]) ** 2
    if (e > kraft) { kraft = e; ab = i }
  }
  return Math.max(0, Math.min(ton.duration - dauer, ab / ton.sampleRate - .14))
}

// Die zweite Wiese bekommt eigene Marken. Kabel einrollen, Papier am
// Küchentisch, dann Schritte ins Gras, als Lou Karo zum Tanzen bittet.
const WIESE = [
  { bild: 'b01', name: 'kabel', vorlauf: .072, db: -9, pan: .20, dauer: .34, ab: [.36] },
  { bild: 'w1', name: 'platte', db: -13, pan: -.09, dauer: .43, ab: [.42] },
  { bild: 'w2', name: 'schuhe', db: -10, pan: -.22, dauer: 1.21, ab: [1.01] }
]

// Die ersten fünf Seiten versorgt FoyerTon. Indizes beginnen bei null.
export function motiv(nr, index, wahl = {}, antwort) {
  if (index !== 1) return
  const weg = n => (n === nr ? antwort : null) ?? wahl?.[n] ?? 0
  // Abstand ab Blattwechsel, Dauer pro Einsatz, Pan und dB vor dem Objektbus.
  switch (nr) {
    case 3: return weg(3) === 1
      ? { name: 'band', db: -16, pan: .13, dauer: .39, ab: [.61] }
      : { name: 'werkstatt', db: -17, pan: -.14, dauer: .16, ab: [.46] }
    // Die Kerben von p5 im Innenraum. Draußen zieht Karo ihre Hülle zu sich.
    case 1: return { name: 'pult_auf', db: -14, pan: -.11, dauer: .34, ab: [1.18] }
    case 2: return { name: 'platte', db: -12, pan: .21, dauer: .43, ab: [1.07] }
    // Stromausfall. Zweimal links ans Gitter.
    case 5: return { name: 'werkstatt', db: -11, pan: -.34, dauer: .16, ab: [.59, .865] }
    // Beide Wege zum House Garden enden unter demselben Glasdach.
    case 7: return { name: 'regen', db: -12, pan: .06, dauer: 1.94, ab: [.83] }
    // Erst im KissKat die Seite der Platte aufgreifen. Kein Saalpfiff für Karo.
    case 9: return weg(7) === 1
      ? { name: 'platte', db: -12, pan: -.08, dauer: .43, ab: [.34] }
      : { name: 'werkstatt', db: -11, pan: .27, dauer: .16, ab: [.59, .865] }
    case 11: return weg(10) === 1
      ? { name: 'jalousie', db: -7, pan: .22, dauer: .9, ab: [1.73] }
      : { name: 'platte', db: -18, pan: -.19, dauer: 1.82, ab: [.52] }
  }
}

// Erst das alte Blatt räumen. Ist die Aufnahme schon im Cache, kann das
// neue Bild trotzdem fehlen. Ein späteres load darf niemandem nachlaufen.
export function blattTon(ton, nr, seite, ziel, wahl, stumm, epilog = false) {
  const { ctx, foyer } = ton
  const { index: blatt857, foto } = seite
  const applaus857 = nr === 12 && !ziel && blatt857 === -1 && seite.zusatz === 'applaus857'
  const index = applaus857 ? 1 : blatt857
  if (applaus857) nr = 11
  const zweite = nr === 0 && seite.zusatz === 2
  foyer.buch(nr, index, true, !!ziel || applaus857, zweite)
  if (ziel || applaus857) ton.buchklang(nr, index)
  const schritt = epilog && !ziel && nr === 12 && index === 1 &&
    foto?.dataset.blatt === (wahl?.[10] === 1 ? '12b' : '12')
  if ((!ziel && !schritt && !applaus857) || stumm || !foyer.offen || !foto || ctx.state === 'closed') return
  const folge = foyer.nr, bild = foto.dataset.blatt
  let erledigt = false
  const weg = () => {
    erledigt = true
    foto.removeEventListener('load', zeige)
    foto.removeEventListener('error', weg)
    ctx.removeEventListener?.('statechange', bereit)
  }
  function bereit() {
    if (ctx.state === 'running' && foto.complete) zeige()
  }
  function zeige() {
    if (erledigt || ctx.state !== 'running') return
    weg()
    if (!foto.isConnected || !foto.complete || !foto.naturalWidth || foto.dataset.ersatz === 'ja' ||
        foto.dataset.blatt !== bild || seite.index !== blatt857 || ctx.state !== 'running' ||
        folge !== foyer.nr || !foyer.offen || foyer.phase !== 'buch' || document.hidden) return
    if (zweite) {
      const kontakt = WIESE[index]
      if (kontakt && bild === kontakt.bild)
        foyer.stop = gegenstand(ton, kontakt, 'wiese:' + bild, lade, kontakt.ab[0] - .025)
      return
    }
    if (nr === 0 && WIESE.some(k => k.bild === bild)) return
    if (nr === 1 && index === 1 && bild !== '02') return
    if (nr === 2 && index === 1 && bild !== 'hof') return
    if (nr === 3) {
      const weg = seite.antwort ?? wahl?.[3] ?? 0
      if (seite.zusatz === 1 || seite.zusatz === 2) {
        const eliseIndoor = seite.zusatz === 1
        if (index !== 0 || wahl?.[3] !== 0 || bild !== (eliseIndoor ? 'x2' : 'x3')) return
        // Ein kurzes Papiergeräusch beim Flyer. Später der kleine Griff
        // am Recorder. Kein Telefonklingeln und kein zweiter Mitschnitt.
        const m = eliseIndoor
          ? { name: 'platte', db: -13, pan: .21, dauer: .43, ab: [1.23] }
          : { name: 'kabel', vorlauf: .072, db: -10, pan: -.09, dauer: .31, ab: [.48] }
        foyer.stop = gegenstand(ton, m, 'roman:' + bild, lade, m.ab[0] - .025)
        return
      }
      if (index === 1 && bild !== (weg === 1 ? '03' : 'x1')) return
    }
    if (nr === 0 || nr === 12) foyer.bildTon(nr, index, schritt || ziel?.geschichte?.bseite === true, bild, ton.tuer)
    else foyer.stop = comicTon(ton, nr, { index, wahl, antwort: seite.antwort })
  }
  // Browserfreigabe und Bild können in beliebiger Reihenfolge eintreffen.
  // Nur die noch aufgeschlagene Seite darf genau einmal einsetzen.
  foyer.stop = weg
  if (ctx.state !== 'running') ctx.addEventListener?.('statechange', bereit)
  foto.addEventListener('load', zeige)
  foto.addEventListener('error', weg)
  if (foto.complete) zeige()
}

async function lade(ctx, name) {
  const { geraeusche } = name === 'pult_auf'
    ? await import('../musik/barngeraeusche.js')
    : await import('./comicgeraeusche.js')
  if (ctx.state !== 'running') return
  const bytes = Uint8Array.from(atob(geraeusche[name]), c => c.charCodeAt(0))
  return ctx.decodeAudioData(bytes.buffer)
}

// FoyerTon.buch hat die vorherige Quelle bereits beendet. Die Marke gehört
// dieser Tonuhr. Sie speichert weder die Antwort noch irgendetwas im Profil.
export function comicTon(ton, nr, { index, wahl, antwort, archiv = false } = {}, lies = lade) {
  if (archiv || index !== 1) return () => {}
  const m = motiv(nr, index, wahl, antwort)
  // Beim Zurückblättern darf die korrigierte Wahl ihr eigenes Motiv haben.
  const marke = nr === 3 ? 'roman:3:' + m.name : 'roman:' + nr
  const ende = []
  // Nur auf dem aufgeschlagenen Hauptblatt. Jede Stimme hat einen eigenen
  // Decoder und dieselbe Tonuhr. Ausblättern räumt beide gleichzeitig.
  // Der helle Kontakt auf der Gegenseite steht für Minas Ring.
  const spur = nr === 5 ? { name: 'kabel', vorlauf: .072, db: -7, pan: .31, dauer: .27, ab: [1.22] }
    : nr === 11 && m?.name === 'jalousie'
      ? { name: 'regen', db: -12, pan: .06, dauer: 1.24, ab: [.36] } : null
  const frist = Math.min(m?.ab[0] ?? Infinity, spur?.ab[0] ?? Infinity) - .025
  if (m) ende.push(gegenstand(ton, m, marke, lies, frist))
  if (spur) ende.push(gegenstand(ton, spur, marke + ':spur', lies, frist))
  return () => { for (const aus of ende) aus() }
}
function gegenstand(ton, m, marke, lies, frist) {
  const leer = () => {}
  const { foyer, ctx } = ton ?? {}
  const folge = foyer?.nr
  let vorbei = false, leise, weich, ort
  const aktiv = new Map()
  const offen = () => !vorbei && ctx?.state === 'running' && foyer?.offen && foyer.phase === 'buch' &&
    foyer.objekte && foyer.nr === folge && !foyer.gehoert.has(marke)
  if (!offen()) return leer
  const beginn = ctx.currentTime
  function frei() {
    leise?.disconnect()
    weich?.disconnect()
    ort?.disconnect()
  }
  function ende() {
    if (vorbei) return
    vorbei = true
    if (!aktiv.size || ctx.state === 'closed') { frei(); return }
    const t = ctx.currentTime
    leise.gain.setTargetAtTime(0, t, .009)
    for (const [q, start] of aktiv) q.stop(start > t ? t : t + .06)
    if (marke === 'roman:x2' && ctx.currentTime < beginn + m.ab[0]) foyer.gehoert.delete(marke)
  }
  async function spiele() {
    const tonspur = await lies(ctx, m.name)
    if (!offen() || !(tonspur?.duration > .06) || ctx.currentTime > beginn + frist) return
    const dauer = Math.min(m.dauer, tonspur.duration)
    weich = ctx.createBiquadFilter()
    weich.type = 'lowpass'
    weich.frequency.value = m.name === 'regen' ? 3200 : m.name === 'jalousie' ? 8500 : 5500
    weich.Q.value = -5
    leise = ctx.createGain()
    leise.gain.value = 10 ** (m.db / 20)
    ort = ctx.createStereoPanner()
    ort.pan.value = m.pan
    weich.connect(leise).connect(ort).connect(foyer.objekte)
    for (const [i, versatz] of m.ab.entries()) {
      const t = beginn + versatz, bis = t + dauer, v = i ? .73 : 1
      const q = ctx.createBufferSource(), g = ctx.createGain()
      q.buffer = tonspur
      g.gain.value = 0
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(v, t + .003)
      g.gain.setValueAtTime(v, bis - Math.min(dauer * .25, m.name === 'regen' ? .48 : .12))
      g.gain.linearRampToValueAtTime(0, bis)
      q.connect(g).connect(weich)
      q.onended = () => {
        q.disconnect()
        g.disconnect()
        aktiv.delete(q)
        if (!aktiv.size) frei()
      }
      q.start(t, m.name === 'jalousie' ? fenstergriff(tonspur, dauer) : m.vorlauf ?? 0, dauer)
      aktiv.set(q, t)
      foyer.gehoert.add(marke)
    }
  }
  spiele().catch(ende)
  return ende
}
