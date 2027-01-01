// Nur zwischen "Zum Anfang" und dem nächsten Spiel im gleichen Fenster.
// Die Lern- und Auftrittsdateien bleiben unverändert. Ein Neuladen beginnt wie bisher.
const FRIST = 5 * 60 * 1000
const stapel = ['leicht', 'gross', 'voll', 'neu']

function offen(e, spiel, stand) {
  const { tor, kern } = spiel
  return e.art === 'auftritt' && stand?.art === e.art && stand.fertig === false &&
    tor?.WER?.id && !tor.ohneStand && !tor.spielerwahl && !tor.vorbei &&
    spiel.lernenSicher === true && !spiel.kurs?.an && !kern?.hinweis &&
    !e.speicher.gesperrt?.has(e.art) && !e.speicher.gesperrt?.has(spiel.standName('lernen')) &&
    kern?.check && !kern.eingestuft && !kern.weg
}

export function pausenplatz(jetzt = () => performance.now()) {
  let platz, wecker
  function leere() {
    clearTimeout(wecker)
    platz = wecker = null
  }
  function vorbereiten(e, spiel, daten) {
    const stand = daten.find(([n]) => n === 'nacht')?.[1]
    if (!offen(e, spiel, stand)) return null
    const name = spiel.standName('lernen')
    const anzahl = daten.find(([n]) => n === name)?.[1]?.m?.a
    const { beginn, zeit, folge, raum } = stand
    if (![beginn, zeit, folge, anzahl].every(Number.isSafeInteger) || !raum || !anzahl) return null
    const c = spiel.kern.check
    if (!c.lage().n || c.genug) return null
    // Nur vollständige Zeilen, dieselben drei Zahlen wie bei Soundcheck.melde.
    // Nullable Tempi und die Gewichtung der Genauigkeit bleiben exakt erhalten.
    const zeilen = c.ergebnisse.filter(z => z.n > 0).map(({ n, genau, tempo }) => ({ n, genau, tempo }))
    const rest = stapel.map(k => c[k].length)
    return { bis: jetzt() + FRIST, gast: spiel.tor.WER.id, name, beginn, zeit, folge, raum,
      anzahl, zeilen, rest, ausgegeben: c.ausgegeben ?? 0 }
  }
  function merken(p) {
    leere()
    if (!p || jetzt() >= p.bis) return
    platz = p
    wecker = setTimeout(leere, p.bis - jetzt())
    wecker.unref?.()
  }
  function weiter(e, spiel) {
    const p = platz, s = e.wieder
    leere() // Auch ein anderer Gast, ein neuer Abend oder ein anderes Layout verbraucht die Übergabe.
    if (!p || jetzt() >= p.bis || !offen(e, spiel, s) ||
        spiel.tor.WER.id !== p.gast || spiel.standName('lernen') !== p.name ||
        s.beginn !== p.beginn || s.zeit !== p.zeit || s.folge !== p.folge || s.raum !== p.raum ||
        spiel.kern.modell.anschlaege !== p.anzahl) return false
    const c = spiel.kern.check
    if (c.ergebnisse.length || c.ausgegeben ||
        stapel.reduce((n, k, i) => n + c[k].length - p.rest[i], 0) !== p.ausgegeben ||
        stapel.some((k, i) => c[k].length < p.rest[i])) return false
    // Die Vorschau kommt aus dem Auftritt. Nur die Position in den frischen Stapeln nachziehen.
    stapel.forEach((k, i) => c[k].splice(0, c[k].length - p.rest[i]))
    c.ausgegeben = p.ausgegeben
    for (const z of p.zeilen) c.melde(z)
    // Erst die nächste reguläre Auswertung kann die Einstufung abschließen.
    return true
  }
  return { vorbereiten, merken, weiter }
}
export const kurzpause = pausenplatz()
