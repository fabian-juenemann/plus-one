import { frueheAntwort } from './frueh.js'
import { aufhorchen } from './ersteantwort/aufhorchen.js'
import { crew } from './ersteantwort/crew.js'
import { besuchsbild } from './besuchsbild.js'
import { inszeniere } from '../licht/momente/index.js'
import { abendlicht } from './abendlicht.js'
import { ersterBesuch, saumlicht } from './elise-indoor.js'
import { szenengaeste } from '../bild/szenengaeste.js'
import { dachkante } from '../bild/dachkante.js'
import { dachregen } from '../musik/regen.js'
import { szenenklang } from '../musik/szenenklang.js'

// Ein Besuch, ein gemeinsamer Zeitgeber. Erst der sichtbare Höhepunkt
// bestimmt die nächste Variante. Auch bei einer Pause läuft die Eingabe
// weiter ausschließlich über Schreiben.
export function inszenierung({ raum, buehne, licht, menge, kulisse, uhr, bus, heft, karriere,
  ctx, wahl, sichern, sperre, einfuehrung, beginn, wieder }) {
  const saum = saumlicht(licht, ersterBesuch({ raum, karriere, wieder, wahl, einfuehrung, buehne }))
  const klein = abendlicht({ buehne, licht, menge, kulisse, uhr, bus, heft,
    wahl10: karriere.daten.buch.wahl[10], wieder: karriere.ort?.besucht === true })
  const gaeste = szenengaeste(buehne)
  const ton = szenenklang({ ctx, kulisse, menge })
  const rand = raum === 'elise-yard' ? dachkante(buehne) : null
  const regen = rand ? dachregen({ ctx, ziel: kulisse.laut, klang: kulisse.klang }) : null
  const merke = () => { karriere.daten.folge++; sichern() }
  const haupt = besuchsbild({ karriere, raum, beginn, wieder, uhr, wahl, merke })
  const paar = haupt && wahl?.regie?.wahl
  const bisher = frueheAntwort({ raum, wahl, karriere, wieder, uhr, buehne, einfuehrung, licht })
  const ankunft = raum === 'rombus' ? aufhorchen({ bisher, buehne, licht, uhr, einfuehrung }) : bisher
  let aktuell = null, frueh = null, vorbei = false
  // aktuell lebt nur zwischen Licht und Gästebild. haupt.an hält dagegen
  // die tatsächlich laufende Phrase auch zwischen zwei Bildern fest.
  let danach
  function nachHauptbild(zeigen) {
    if (vorbei) return
    // Nur die sichtbare Karte wartet. Die Einladung ist schon gespeichert und F4 bleibt frei.
    if (haupt?.an || ankunft?.an) danach = zeigen
    else zeigen()
  }
  let hofGriffe = 0, antwort = 0
  const ab = bus.hoere('taste', e => {
    if (vorbei || sperre()) return
    haupt?.taste(e)
    ankunft?.taste(e)
    // Mina erwidert nur selbst gespielte, sichtbare Anschläge.
    if (rand && !karriere.s.wiedersehen && e?.richtig === true && !e.still &&
        !e.geschenkt && !e.maustaste && !e.repeat && e.zeichen === e.soll &&
        (e.zeichen === ' ' || heft.tasten.has(e.zeichen))) antwort = ++hofGriffe
    klein.taste(e)
    saum?.taste(e, uhr.schlagAmOhr())
  })

  function vorGlatt(L, s) {
    if (vorbei) return
    const darf = !sperre() && !einfuehrung()
    aktuell = haupt?.bild(L, s, darf) ?? null
    if (paar) paar.lichtfensterBis = aktuell ? haupt.an.ab + aktuell.dauer : null
    if (aktuell) inszeniere(L, s, aktuell)
    saum?.bild(s, !darf || !!aktuell || !!haupt?.an)
    if (darf) klein.vorGlatt(L, s, aktuell)
    frueh = ankunft?.bild(L, s, darf && !aktuell && !haupt?.an) ?? null
  }

  function bild(zustand) {
    if (vorbei) return
    const gesperrt = !zustand || sperre() || einfuehrung()
    // Die Sperre kann erst zwischen Licht und Gästen eintreten.
    // Beim Ausfall des Lichtbilds fehlt sogar der aktuelle Auftakt.
    if (gesperrt) {
      saum?.los()
      ankunft?.pause()
    }
    const q = gesperrt ? null : aktuell
    aktuell = null
    const auftakt = gesperrt || q ? null : frueh
    frueh = null
    if (ankunft && !auftakt?.galerie) crew(buehne, auftakt)
    const dach = rand && q?.variante === 1 && q.art === 'fenster' ? q : null
    if (antwort && (q || gesperrt || karriere.s.wiedersehen || !klein.hofFrei())) antwort = 0
    if (gaeste.bild(dach ? null : q, antwort) &&
        !karriere.s.wiedersehen) {
      karriere.s.wiedersehen = true
      merke()
    }
    const neben = klein.bild(q, zustand, gesperrt)
    ton.bild(q, neben)
    regen?.bild(dach)
    rand?.bild(dach)
    if (danach && !haupt?.an && !ankunft?.an && !q && !gesperrt) {
      const zeigen = danach
      danach = undefined
      zeigen()
    }
  }

  function pause() {
    if (vorbei) return
    saum?.los()
    danach = undefined
    if (paar) paar.lichtfensterBis = null
    ankunft?.pause()
    frueh = null
    if (ankunft) crew(buehne, null)
    kulisse?.wiesenpause?.()
    aktuell = null
    antwort = 0
    gaeste.bild(null, 0)
    klein.bild(null, null, true)
    ton.ende()
    regen?.bild(null)
    rand?.bild(null)
  }

  function ende() {
    if (vorbei) return
    vorbei = true
    if (paar && licht.inszenierung === regie) paar.lichtfensterBis = null
    aktuell = frueh = null
    danach = undefined
    if (licht.inszenierung === regie) delete licht.inszenierung
    ab()
    ankunft?.pause()
    if (ankunft) crew(buehne, null)
    saum?.los()
    klein.ende()
    gaeste.ende()
    ton.ende()
    regen?.ende()
    rand?.ende()
  }
  const regie = { vorGlatt, bild, pause, ende, nachHauptbild, get hauptbild() { return aktuell } }
  licht.inszenierung = regie
  return regie
}
