// Ein Einsatz gehört dem Deck am Ohr. Das Licht kann den zweiten bereits
// als Drop zeigen oder das Rollen der Platte stehen lassen. Nur im zweiten
// Fall brauchen die Menschen einen eigenen, kurzen Drop.
const federn = { tief: [.060, .019, .19, .89, .042], tritt: [.045, .013, .17, .61, .075],
  wiegen: [.018, .059, .61, 1.94, .012], lehnen: [.033, .045, .34, 1.23, .026],
  nicken: [.026, .010, .21, .71, .105], los: [.050, .039, .32, 1.41, .047] }

// Erster Körper, sein Nachdruck, zweite Person und wie lange sie zuhört.
// Der Nachdruck bleibt beim ersten Menschen. Die Antwort wechselt die Achse.
const formen = new Map([
  ['boden', ['tief', 2, 'nicken', 1]],
  ['trommel', ['tritt', 1, 'lehnen', 1.5]],
  ['sonne', ['wiegen', 0, 'los', 2.5]],
  ['roh', ['nicken', 1, 'tritt', 3]],
  ['staffel', ['tief', 0, 'wiegen', 1]],
  ['antwort', ['tritt', 2, 'nicken', .5]],
  ['sog', ['los', 0, 'lehnen', 1.5]],
  ['druck', ['tritt', 1, 'tief', 2]],
  ['scherenschnitt', ['lehnen', 0, 'tritt', .5]],
  ['schwebe', ['tief', 0, 'lehnen', 2]],
  ['versatz', ['tief', 1, 'nicken', .5]],
  ['flut', ['wiegen', 2, 'lehnen', 3]]
])

// Bildorte für den ersten Tanz, den Blick aus der Tiefe und dessen Gegenüber,
// dann die Laufzeit in Schlägen. Im Hof bleibt die Antwort im selben Paar,
// im langen Gang läuft sie nach hinten durch die Mitte. Im Globe geht
// sie quer zwischen den Stäben hinüber, an der Brücke bis zur anderen Seite.
const ort = new Map([
  ['barn', [.43, .66, .55, 2]], ['elise-indoor', [.59, .54, .74, 1]],
  ['elise-yard', [.22, .32, .25, 2.5]], ['waterbridge', [.67, .51, .29, 1.5]],
  ['globe', [.69, .31, .42, .75]], ['trezor', [.38, .52, .45, 1.5]],
  ['rombus', [.38, .68, .59, 1]], ['housegarden', [.34, .41, .43, 2]],
  ['kstreet', [.35, .50, .82, 2]], ['kisskat', [.74, .67, .35, .5]],
  ['berghall', [.49, .32, .22, 2]], ['sunrise', [.67, .38, .46, 1.5]]
])

// Die Bestätigung am Ohr ist kurz gültig. Nach einem Sprung, einer Pause
// oder einer fremden Platte keine aufgestaute Geste nachholen.
export class Aufhorchen {
  bild(z, raum, gesperrt) {
    const e = z.landung, s = z.schlag, d = z.puls?.deck
    const still = e && z.wirkung?.get?.('still')?.schlag
    if (!e || e.bogen === 'handruhe' || gesperrt || z.vier || z.getragen || z.schlaglicht || z.art === 'frei' || z.art === 'luft' ||
        e.raum !== raum || !ort.has(raum) || !formen.has(e.art) ||
        !d?.laeuft || !e.id || d.stueck?.id !== e.id || !Number.isFinite(s) ||
        !Number.isFinite(e.schlag) || !Number.isFinite(e.haupt) || e.haupt < 0 || e.haupt > 8 ||
        !Number.isFinite(e.kraft) || e.kraft < .55 || e.kraft > 1 || !Number.isInteger(e.nr) || e.nr < 1 ||
        still >= e.schlag && still <= s ||
        !(z.moment === 'drop' || z.moment === 'rollen')) {
      this.plan = null
      return null
    }
    const seit = s - e.schlag
    if (this.plan?.e !== e) {
      this.plan = null
      if (e === this.verbraucht || seit < 0 || seit > .55 || z.leuteSeit !== e.schlag ||
          !(z.moment === 'drop' || z.zweiter && z.art === 'eigen')) return null
      this.verbraucht = e
      this.plan = { e, eigen: z.moment === 'rollen', ab: e.schlag + e.haupt, s, rollen: null }
    }
    const p = this.plan
    // Beim eigenen Einsatz trägt der Plan zwölf Schläge lang auch den
    // Tanzwechsel. Sonst endet er mit dem letzten sichtbaren Nachgeben.
    if (s < p.s || s - p.s > 1 || s >= (p.bis ?? p.ab + 12) ||
        p.eigen && (!z.zweiter || z.art !== 'eigen' || z.moment !== 'rollen') ||
        (z.moment === 'drop' || z.zweiter) && z.leuteSeit !== e.schlag) {
      this.plan = null
      return null
    }
    p.s = s
    if (s < p.ab) return null
    p.zeit = s - p.ab
    p.sanft = z.sanft !== false
    return p
  }
}

// Den nächsten passenden Menschen bestimmen. Es zählen nur
// tatsächlich sichtbare Plätze. Das Ersatzfoto eines Films bleibt draußen.
const bildort = m => .5 + m.x / m.tiefe * (1333 / 1920)
function frei(m, film, besetzt, feiern, s) {
  if (!(m.tiefe > 0 && m.tiefe <= 8.5)) return false
  if (film) {
    if (!(m.m?.auf > 0) || m.decken < 1 || Number.isFinite(m.gruss) ||
        feiern?.some(f => f.nr === m.nr && f.ab <= s && s < f.bis)) return false
  } else if (!(m.auf > 0) || m.film || m.oben || besetzt?.has(m)) return false
  const u = bildort(m)
  return u >= .075 && u <= .925
}
function platz(liste, x, hinten, film, rollen, besetzt, feiern, s) {
  let wahl, best = Infinity
  for (const m of liste) {
    if (rollen.has(m) || !frei(m, film, besetzt, feiern, s)) continue
    const ort = bildort(m)
    const wert = Math.abs(x - ort) + Math.abs((hinten ? 5.85 : 3.5) - m.tiefe) * (hinten ? .12 : .055)
    if (wert < best) { best = wert; wahl = m }
  }
  return wahl
}

// Ein Blick zum Pult auf den letzten echten Griff. Keine Pose, kein neuer
// Film und kein Jubel. Das Zeichen ist vor dem Anlauf zur Eins vorbei.
const blick = [.029, .047, .34, 1.08, .069], trocken = [.028, .015, .18, .66, .072]
function einzeln(art, x, s, z, filme, leute, besetzt, feiern) {
  const rollen = new Map()
  const m = filme?.length && platz(filme, x, false, true, rollen, null, feiern, s) ||
    platz(leute, x, false, false, rollen, besetzt)
  if (!m) return null
  const ende = art[3] + (m.m ? 0 : .065)
  rollen.set(m, { art, von: 0, ende, richtung: m.x < 0 ? 1 : -1, anteil: 1, nochmal: 0 })
  return { rollen, ab: s, bis: s + ende, sanft: z.sanft !== false, zeit: 0 }
}

export class Schlussgriff {
  bild(z, raum, sperre, filme, leute, besetzt, feiern) {
    const s = z.schlag, neu = z.schlusshand && !this.war
    this.war = !!z.schlusshand
    if (!this.war || sperre || !ort.has(raum) || z.vier || z.getragen || z.schlaglicht ||
        z.art === 'frei' || z.art === 'luft' || z.gipfel || !z.puls?.deck?.laeuft ||
        !Number.isFinite(s) || !(z.moment === 'aufbau' || z.moment === 'halt')) {
      this.zeichen = null
      return null
    }
    if (neu && Number.isFinite(z.bisDrop) && z.bisDrop >= 2) {
      const x = raum === 'barn' ? .554 : ort.get(raum)[0]
      this.zeichen = einzeln(blick, x, s, z, filme, leute, besetzt, feiern)
      this.raum = raum
      this.deck = z.puls.deck
      this.platte = this.deck.stueck
    }
    const p = this.zeichen
    if (!p) return null
    const still = z.wirkung?.get?.('still')?.schlag
    if (raum !== this.raum || this.deck !== z.puls.deck || this.platte !== this.deck.stueck ||
        s < p.ab || s >= p.bis || z.bisDrop < .8 || still >= p.ab && still <= s) {
      this.zeichen = null
      return null
    }
    p.zeit = s - p.ab
    return p
  }
}

// Elise hat sonst auf der Eins schon drei große Kniebewegungen. Wenn
// der Hauptakzent später kommt, bleibt zuerst nur links ein trockener
// Schritt. Die Mitte hört die zweite Spur. Vor der Eins bleibt alles frei.
export function eliseSpaet(p) {
  return p?.e.raum === 'elise-indoor' && p.e.haupt > 0 && p.s >= p.e.schlag
}
export function eliseAuftakt(p, z, filme, leute, besetzt, feiern) {
  if (!p || p.s < p.e.schlag || p.s >= p.ab) return null
  if (p.erst === undefined) {
    if (eliseSpaet(p)) p.erst = einzeln(trocken, .235, p.e.schlag, z, filme, leute, besetzt, feiern)
    else if (p.e.haupt >= 1 && gemeinsam(p.e)) {
      // Auf die hörbare Kick nur ein kurzes Paar gegenüber dem späteren Bass.
      // Der Hauptplan bleibt bis zum Nachsatz unsichtbar.
      const x = ort.get(p.e.raum)[0], links = (p.e.nr % 2 ? x : 1 - x) >= .5
      p.erst = einzeln([.049, .019, .19, .67, .079], links ? .28 : .72, p.e.schlag, z, filme, leute, besetzt, feiern)
      if (p.erst) {
        const [m] = p.erst.rollen.keys()
        const gast = platz(leute, bildort(m), false, false, p.erst.rollen, besetzt)
        if (gast && Math.abs(bildort(gast) - bildort(m)) < .16) {
          p.erst.rollen.set(gast, { art: trocken, von: .11, ende: .835, richtung: links ? 1 : -1, anteil: 1, nochmal: 0 })
          p.erst.bis = p.e.schlag + .835
        }
      }
    } else p.erst = null
  }
  if (!p.erst || p.s >= p.erst.bis) return null
  p.erst.zeit = p.s - p.erst.ab
  return p.erst
}

function gemeinsam(e) {
  if (e.natuerlich || e.kraft < .68 || e.raum === 'barn' || e.bogen === 'handruhe') return false
  if (e.raum === 'waterbridge') return e.art === 'flut' && e.kraft >= .8
  return e.raum !== 'elise-indoor' || e.haupt > 0
}

// Erst Last aufs Standbein, dann wieder aufrichten. Bewegungsmaße in
// Metern, Zeit in Schlägen. Die langen Gesten öffnen sich zur Seite.
const reihe = {
  tief: [.104, .035, .29, 1.12, .107], tritt: [.090, .039, .21, .79, .114],
  wiegen: [.046, .101, .49, 1.79, .030], lehnen: [.062, .081, .37, 1.36, .061],
  nicken: [.068, .025, .24, .93, .141], los: [.096, .075, .34, 1.47, .089]
}

// Wo die nächste Gruppe einsetzt und welche Richtung die Bewegung
// danach nimmt. Hinten darf die Antwort länger stehen. Die linke Seite
// des Rombus bleibt für den letzten Tritt, im Globe schließt die Mitte.
// Bildstelle der zweiten und dritten Gruppe, Einsatz beider, letzte Geste.
const wege = new Map([
  ['rombus', [.68, .18, 1.25, 2.25, 'tritt']], ['globe', [.29, .51, 1, 2.5, 'lehnen']],
  ['trezor', [.76, .52, .75, 2, 'tief']], ['berghall', [.81, .23, 1.25, 2.75, 'nicken']],
  ['elise-yard', [.62, .39, 1, 2, 'wiegen']], ['waterbridge', [.31, .49, 1.25, 3, 'wiegen']],
  ['housegarden', [.76, .47, 1.5, 2.75, 'los']], ['sunrise', [.34, .57, 1.25, 2.5, 'wiegen']],
  ['kisskat', [.43, .22, .75, 2.25, 'los']], ['kstreet', [.61, .81, 1, 2, 'tritt']],
  ['elise-indoor', [.24, .75, 1, 2.75, 'lehnen']]
])

function reihen(p, filme, leute, besetzt, feiern, x, an) {
  const { e, rollen } = p, plaetze = []
  for (const m of filme ?? []) if (frei(m, true, null, feiern, p.s) && m.m.auf >= .5) plaetze.push(m)
  for (const m of leute) if (frei(m, false, besetzt) && m.auf >= .5) plaetze.push(m)
  if (plaetze.length < 8 && (plaetze.length < 5 || plaetze.filter(m => m.m).length < 3)) return false

  // Einmal bei der Landung auswählen. Im laufenden Bild bleibt nur
  // der bestehende Zugriff über den Gast, ohne neue Suche oder Sortierung.
  function nah(u, tiefe, radius, vorn) {
    let m, best = Infinity
    for (const gast of plaetze) {
      if (rollen.has(gast)) continue
      const seitlich = Math.abs(bildort(gast) - u)
      if (seitlich > radius) continue
      const wert = seitlich + .043 * Math.abs(gast.tiefe - tiefe) - (vorn && gast.m ? .12 : 0)
      if (wert < best) { best = wert; m = gast }
    }
    return m
  }
  const [b, c, zwei, drei, hintenArt] = wege.get(e.raum), [vor, nach, neben] = formen.get(e.art)
  const anders = e.nr % 2 === 0 && !eliseSpaet(p)
  const u = [x, anders ? 1 - b : b, anders ? 1 - c : c]
  const ab = [an, an + (anders && e.raum === 'rombus' ? .75 : zwei), an + drei]
  const art = [vor, neben, hintenArt], anker = []
  // Erst die zwei vorderen Paare sichern. Im kleinen Globe braucht
  // Gold den Platz neben der Mütze, auch wenn hinten niemand steht.
  for (let i = 0; i < 2; i++) {
    const m = nah(u[i], 3.45, .205, true)
    if (!m) { rollen.clear(); return false }
    anker.push(m)
    rollen.set(m, null)
  }
  // Die Antwort wandert bis zur Tiefe. Keine verstreuten Ersatzleute
  // vom Bildrand holen, wenn vor Ort nur wenige Platz haben.
  const zahl = Math.min(12, plaetze.length - 1, Math.max(6, Math.floor(plaetze.length * .59)))
  const gruppen = anker.map(m => [m])
  function mit(i, film) {
    const m = nah(bildort(anker[i]), i === 2 ? 5.4 : 3.9, .18, film)
    if (m) { gruppen[i].push(m); rollen.set(m, null) }
    return !!m
  }
  if (!mit(0, true) || !mit(1, true)) { rollen.clear(); return false }
  const fern = zahl > 4 && nah(u[2], 5.7, .205, false)
  if (fern) {
    anker.push(fern)
    gruppen.push([fern])
    rollen.set(fern, null)
    if (rollen.size < zahl) mit(2, false)
  }
  for (let j = 2; j <= 3 && rollen.size < zahl; j++) {
    for (let i = 0; i < gruppen.length && rollen.size < zahl; i++) mit(i, false)
  }
  for (let i = 0; i < gruppen.length; i++) {
    const richtung = bildort(anker[i]) < .5 ? 1 : -1
    for (let j = 0; j < gruppen[i].length; j++) {
      const m = gruppen[i][j], spaet = Math.min(1, Math.max(0, m.spaet ?? m.phase ?? .5))
      const von = ab[i] + j * .065 + spaet * .056
      const bewegung = reihe[j === 2 ? (i === 0 ? neben : vor) : art[i]]
      const nochmal = i === 0 && j < 2 ? nach : 0
      const ende = von + bewegung[3] + Math.max(nochmal, m.m ? 0 : .065)
      const anteil = (.52 + .48 * e.kraft) * (1 - .047 * j - .045 * i)
      rollen.set(m, { art: bewegung, von, ende, richtung, anteil, nochmal, gruppe: i })
      p.bis = Math.max(p.bis, p.ab + ende)
    }
  }
  return true
}

export function verteileAntwort(p, filme, leute, besetzt, sauber, feiern) {
  if (p.rollen) return
  const e = p.e, [anker, tiefe, paar, weg] = ort.get(e.raum), [vor, nach, neben, ab] = formen.get(e.art)
  const rollen = p.rollen = new Map()
  p.bis = p.eigen ? p.ab + 12 : p.ab
  // Der letzte saubere Satz verschiebt den Platz ein wenig. Bei der
  // Wiederkehr geht die andere Seite voran, wenn dort jemand steht.
  const nr = e.nr, satz = Number.isFinite(sauber) ? Math.sin(sauber) * .075 : 0
  const feld = u => nr % 2 ? u : 1 - u
  const spaet = eliseSpaet(p)
  const x = spaet ? .59 : feld(anker) + satz, seite = x < .5 ? 1 : -1
  const an = e.raum === 'elise-indoor' && !spaet ? 4 : 0
  if (gemeinsam(e) && reihen(p, filme, leute, besetzt, feiern, x, an)) return
  const vorn = u => filme?.length && platz(filme, u, false, true, rollen, null, feiern, p.s)
  const foto = (u, hinten) => platz(leute, u, hinten, false, rollen, besetzt)
  function gib(m, art, von, richtung, anteil, nochmal = 0) {
    if (!m) return
    const versp = Math.max(0, m.spaet ?? 0) * .14
    const ab = von + versp, bewegung = federn[art]
    // Nur beim Foto folgt der Kopf um einen kleinen Teil des Schlags.
    const ende = ab + bewegung[3] + Math.max(nochmal, m.m ? 0 : .065)
    rollen.set(m, { art: bewegung, von: ab, ende, richtung, anteil: anteil * e.kraft, nochmal })
    p.bis = Math.max(p.bis, p.ab + ende)
  }
  gib(vorn(x) || foto(x, false), vor, an, seite, 1, nach)
  gib(foto(x + .14 * seite, false), neben, an + ab, -seite, .95)
  // Wer hinten steht, hat Blickkontakt nach vorn. Die nächste Bewegung
  // kommt von dort zurück, auch wenn der Rechner keine Filme zeigen kann.
  const fern = an + ab + weg
  gib(foto(feld(tiefe), true), vor, fern, -seite, .88)
  gib(vorn(feld(paar)) || foto(feld(paar), false), neben, fern + .5, seite, .78)
}

function bogen(t, tief, ende) {
  if (!(t > 0 && t < ende)) return 0
  const x = t < tief ? t / tief : (ende - t) / (ende - tief)
  return x * x * (3 - 2 * x)
}

// Film und Foto lesen dieselbe Uhr in Schlägen. Die Füße des Films bleiben
// stehen, bei den Fotos geben Hüfte, Brust und Kopf nacheinander nach.
export function reagiere(p, m, film, foto, flug = 0) {
  const r = p.rollen.get(m)
  if (!r) return
  const [knie, seite, tief, ende, nick] = r.art, t = p.zeit - r.von
  if (t <= 0 || p.zeit >= r.ende) return
  const kraft = r.anteil * (p.sanft ? .76 : 1)
  const erst = bogen(t, tief, ende), dann = r.nochmal ? .55 * bogen(t - r.nochmal, tief, ende) : 0
  const dx = (erst - dann) * seite * kraft * r.richtung, dy = (erst + dann) * knie * kraft
  if (film) { film.x += r.gruppe != null && m.kehr === -1 ? -dx : dx; film.y -= dy; return }
  // Die Wurzelmatrix der Fotos spiegelt auch die Hüftverschiebung.
  // Beim Posenwechsel zählt die Spiegelung des gerade gezeichneten Fotos.
  const seitlich = r.gruppe != null && m.spiegel === -1 ? -dx : dx
  foto[0] += seitlich * .8
  foto[1] -= dy * Math.max(0, 1 - flug / .065)
  foto[6] += dy * .72
  if (r.gruppe != null) {
    foto[8] -= seitlich * .79
    foto[9] += dy * .33
  }
  foto[12] += nick * kraft * bogen(t - .065, tief, ende)
}
