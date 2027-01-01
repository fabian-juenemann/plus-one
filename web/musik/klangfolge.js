// Auch eine geöffnete Tür darf keine dünne Platte erben.
const AUS = new Set(['mode-two'])
export const DUENN = new Set([
  ...AUS, 'warm-flesh', 'continuum-mechanics', 'purgatory',
  'overfeeding', 'hotfixx'
])

// 16 Takte ab dem Hauptdrop. Alle Werte in dB.
// Wärme = Mitten minus Sub, Dichte = negativer Scheitel,
// Helligkeit = gemeinsamer Anteil von Präsenz und Höhen.
const FARBE = new Map([
  ['paramo2-magdalena',    [ -4.5, -11.1, -19.5]],
  ['kerfuffle-gil',        [ -6.5, -10.5, -15.5]],
  ['neogafric',            [-15.3, -12.5, -12.6]],
  ['nightshift',           [-16.1, -11.0, -21.6]],
  ['cheese-burger',        [-15.4,  -6.8, -25.3]],
  ['ai-chous',             [ -9.5,  -8.1, -21.1]],
  ['continuum-mechanics',  [-20.8,  -9.1, -22.8]],
  ['zweitausend',          [-14.1,  -8.0, -22.2]],
  ['gameover',             [ -3.8,  -9.8, -16.6]],
  ['dance-by-dawn',        [-17.9,  -9.5, -19.7]],
  ['smallface',            [-13.0,  -9.5, -13.9]],
  ['neunziger',            [-18.7,  -8.7, -16.8]],
  ['last-warning',         [ -8.4,  -8.6, -15.8]],
  ['hotfixx',              [-13.5, -11.2, -20.1]],
  ['reborn-b',             [  2.6, -12.4, -12.5]],
  ['world-rev-kurz',       [ -8.8, -10.2, -18.3]],
  ['torture-chamber',      [-14.9, -10.0, -16.6]],
  ['quantum',              [-11.0, -11.5, -13.8]],
  ['solitary-enzyme',      [ -3.9, -11.3, -20.3]],
  ['warm-flesh',           [-17.0,  -9.2, -16.9]],
  ['asymmetric',           [ -2.8,  -8.5, -15.1]],
  ['stand-your-ground',    [ -9.3,  -8.0, -17.8]],
  ['convex',               [-11.2, -12.6, -12.7]],
  ['bot-10243',            [-11.6, -10.1, -24.6]],
  ['arcturus',             [ -9.6, -11.1, -23.8]],
  ['ag',                   [-12.8,  -9.2, -22.8]],
  ['todo-sigue',           [ -3.6, -11.4, -19.9]],
  ['estate',               [-12.2, -11.6, -27.9]],
  ['qayllakuy',            [-12.7, -10.1, -25.9]],
  ['kairo',                [-10.6, -10.4, -19.0]],
  ['hervor',               [-10.3, -13.8, -14.7]],
  ['nu-jazz',              [ -1.1, -11.3, -14.0]],
  ['ryko-patry',           [ -3.8, -12.8, -18.3]],
  ['infinite',             [ -6.7, -11.1, -21.5]],
  ['iris',                 [ -8.6, -10.8, -18.2]],
  ['morovvat',             [ -1.5, -10.9, -31.8]],
  ['sweet-dreams',         [ -3.6, -11.9, -13.6]],
  ['obsidian-halted',      [ -9.3, -11.4, -15.3]],
  ['heads-earth',          [ -5.7, -10.9, -13.5]],
  ['prav',                 [ -2.5, -11.4, -10.5]],
  ['up-there',             [  0.2,  -9.3, -12.0]],
  ['see-the-abyss',        [ -5.8,  -9.4, -13.7]],
  ['ich-bin-dur',          [ 12.1, -13.2, -18.6]],
  ['envy',                 [  0.0, -10.6, -19.3]],
  ['white',                [ -4.9, -13.5, -14.0]],
  ['blossom',              [ -8.5, -10.7, -23.4]],
  ['mothership',           [ -9.8, -10.5, -19.3]],
  ['wishes',               [-10.0, -13.7, -17.8]],
  ['purgatory',            [-10.4,  -9.0, -21.2]],
  ['angular',              [ -7.0,  -9.5, -18.3]],
  ['mode-two',             [-22.6,  -8.0, -30.6]],
  ['paramo2-brendon',      [-11.7,  -9.6, -23.5]],
  ['overfeeding',          [-16.9,  -9.8, -21.0]],
  ['carousel-probe',       [ -7.5, -11.9, -21.7]],
  ['borokol',              [-10.6, -13.1, -18.7]],
  ['regular',              [ -5.0,  -8.8, -18.8]],
  ['bare-en-maind',        [  0.6, -10.7, -14.8]],
  ['razor',                [ -8.5, -11.8, -19.2]],
  ['footwork',             [ -5.5, -13.1, -22.2]],
  ['happy-people',         [ -3.0, -15.0, -12.6]],
])

// Ein klarer Unterschied auf einer Achse genügt.
export function kontrast(a, b) {
  const p = FARBE.get(a), q = FARBE.get(b)
  if (!p || !q) return null
  return Math.abs(p[0] - q[0]) >= 5 ||
    Math.abs(p[1] - q[1]) >= 3 || Math.abs(p[2] - q[2]) >= 5
}

// Ein Aufruf um die bestehende Auswahl. Erst die Schranke,
// dann die Regeln des Koffers. Erst danach die zweite Farbe.
export function klangfolge(k, raum, wunsch, liste, ordne) {
  const start = k.raum !== raum
  const frei = !start && k.zuletzt && !DUENN.has(k.zuletzt) &&
    wunsch.nachGipfel === true && !wunsch.gipfel &&
    !wunsch.mitBreak && !wunsch.schluss
  const sperre = frei ? AUS : DUENN
  const reihe = ordne(liste.filter(s => !sperre.has(s.id)))
  const a = reihe[0]
  if (reihe.length < 2 || a.platz?.[raum]) return reihe
  if (start) {
    // Eine häufig gemischte Platte wird selten die älteste.
    // Nach der ersten Runde den Einstieg gesondert drehen.
    // Die drei Sperren, Reservierungen und neu entdeckte
    // Platten bleiben vorn in der Entscheidung.
    const vor = k.anfaenge[raum]?.at(-1)
    if (!vor || !FARBE.has(vor) || wunsch.bpm || k.gespielt[a.id] == null ||
        k.abende[a.id] > k.abende[vor]) return reihe
    const ab = liste.findIndex(s => s.id === vor)
    for (let n = 1; n <= liste.length; n++) {
      const b = liste[(ab + n) % liste.length]
      if (!reihe.includes(b) || k.heute.has(b.id) !== k.heute.has(a.id) ||
          !!a.spaeter?.includes(raum) !== !!b.spaeter?.includes(raum)) continue
      reihe.splice(reihe.indexOf(b), 1)
      reihe.unshift(b)
      break
    }
    return reihe
  }
  let erste = kontrast(k.zuletzt, a.id)
  if (erste == null) return reihe

  // Nur Nachbarn vom selben Spielabend dürfen vorziehen.
  // Die zweite Taste kann trotzdem eine andere Farbe
  // tragen, wenn das Alter den ersten Platz festlegt.
  const alt = k.gespielt[a.id]
  for (let i = 1; i < reihe.length; i++) {
    const b = reihe[i]
    if (b.schluss || b.platz?.[raum] || k.fortsetzung.has(b.id) ||
        k.heute.has(a.id) !== k.heute.has(b.id) ||
        (alt == null) !== (k.gespielt[b.id] == null) ||
        !!a.spaeter?.includes(raum) !== !!b.spaeter?.includes(raum)) continue
    if (!kontrast(k.zuletzt, b.id)) continue
    const vorziehen = !erste && i <= 2 && (alt == null || alt === k.gespielt[b.id] ||
      (k.abende[a.id] != null && k.abende[a.id] === k.abende[b.id] &&
       k.gespielt[b.id] - alt <= 2 && !k.heute.has(a.id)))
    if (i === 1 && !vorziehen) break
    reihe.splice(i, 1)
    reihe.splice(vorziehen ? 0 : 1, 0, b)
    if (!vorziehen) break
    erste = true
  }
  return reihe
}
