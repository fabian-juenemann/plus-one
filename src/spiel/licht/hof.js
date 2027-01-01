/**
 * Lichtbuch Hof. Fünf Minuten am Feuer, in denen nichts passieren muss. Links steht noch das kalte Licht von Rombus im Tor, rechts leuchtet es bunt unter einer Tür.
 * Regel: Das Feuer brennt über die Rast herunter, und im selben Maß wird die Tür heller. Wer lange genug schaut, weiß, wohin es geht.
 * Über allem steht die Tageszeit (tageszeit.js): In der langen Nacht bleibt es hier Nacht. Wer nur den Hof spielt, sitzt vom Nachmittag bis ins Morgengrauen am Feuer.
 * Kein Blitz, kein Takt. Drei Lagen Feuer atmen gegeneinander, nur knirschendes Holz und eine zufallende Tür greifen ein.
 */
import { mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { HIMMELSROLLEN, himmel, maleHimmel, stunde, tageszeit } from './tageszeit.js'

const FLAMME = [1, .42, .125], TIEF = [1, .30, .06], EINS = [1, 1, 1], KALT = [.30, .56, 1], KREIDE = [1, .90, .76]
/** So wandert das Licht hinter der Tür: Pink, Violett, Türkis und über Violett zurück, damit nie Grau dazwischenliegt. Eine Farbe braucht etwa zwanzig Sekunden, gezählt vom Ende her: Die Rast hört auf Pink auf. */
export const TUER = [[1, .10, .50], [.52, .16, 1], [.08, .72, .82], [.52, .16, 1]]
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const zahl = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1 }
/** Glattes Rauschen von -1 bis 1, ein neuer Wert je Einheit. */
const wogt = (t, saat) => { const i = Math.floor(t), f = t - i, w = f * f * (3 - 2 * f); return zahl(i + saat * 57) * (1 - w) + zahl(i + 1 + saat * 57) * w }

const ROLLEN = [
  [/^feuer_1/, { rolle: 'feuer', nr: 0, flaeche: .45, traege: true }], [/^feuer_2/, { rolle: 'feuer', nr: 1, flaeche: .35, traege: true }], [/^feuer_3/, { rolle: 'feuer', nr: 2, flaeche: .35, traege: true }],
  [/^glut/, { rolle: 'glut', flaeche: .10, traege: true }], ...HIMMELSROLLEN, [/^lichterkette/, { rolle: 'kette', flaeche: .25, traege: true }],
  [/^tor_rombus/, { rolle: 'tor', seite: 'l', flaeche: .10, traege: true }], [/^tuer_bunt/, { rolle: 'tuer', seite: 'r', flaeche: .06, traege: true }], [/^fenster_fern/, { rolle: 'fern', flaeche: .02, traege: true }],
  [/^laterne/, { rolle: 'laterne', seite: 'r', flaeche: .10, traege: true }], [/^kerze/, { rolle: 'kerze', flaeche: .06, traege: true }], [/^tafel/, { rolle: 'tafel', flaeche: .10, traege: true }]
]

export const hof = {
  rollen: ROLLEN,
  beginne(z, licht) { z.rast = z.moment === 'rast' ? z.rast ?? { sekunden: 280 } : { sekunden: 280 }; z.feuer = 0; z.himmel = himmel() /* Waterbridge legt unter demselben Namen etwas anderes ab */; z.blende = undefined; licht.aus.feuer = { kraft: 0, lagen: [0, 0, 0], funken: 0 } },
  moment(z, e) { if (e.nach === 'rast') z.rast = { sekunden: e.sekunden ?? 280, tuer: 0 } },
  wirkung(z, e) { if (e.name === 'tuer' && z.rast) z.rast.tuer = (z.rast.tuer ?? 0) + 1 },

  bild(z, s, setze, licht, t, dt) {
    const rast = z.moment === 'rast', spm = 60 / (licht.uhr.bpmBei?.(s) ?? 134), sek = Math.max(0, s - z.seit) * spm, p = rast ? klemm(sek / z.rast.sekunden) : 1
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag && x.schlag >= z.seit ? (s - x.schlag) * spm : 1e9 }   // Sekunden seit dem Geräusch
    // Ein nachgelegtes Scheit: erst Funken, dann greift das Feuer langsam zu und lässt wieder nach
    const holz = w('holz'), scheit = holz < 60 ? weich(holz / 5) * Math.exp(-Math.max(0, holz - 5) / 16) : 0, knack = Math.min(holz, w('feuer'))
    const kraft = !rast ? 0 : klemm((.78 + .22 * weich(sek / 25)) * (1 - .90 * weich((p - .18) / .74)) + .24 * scheit * (1 - .6 * p))
    const T = tageszeit(stunde({ raum: 'hof', anteil: p, allein: z.allein }), z.himmel ??= himmel()), abends = T.lampen; maleHimmel(T, licht, setze)
    z.feuer = naehert(z.feuer, kraft, dt, rast ? 1.5 : 1.0); const F = z.feuer, ruh = .55 + .45 * F
    const zug = .06 * wogt(t * .33, 1), aus = licht.aus, L = aus.feuer.lagen   // ein Luftzug für alle, dazu jede Lage für sich
    for (let k = 0; k < 3; k++) L[k] = Math.max(0, (k ? F * (.35 + .65 * F) : .10 + .90 * F) * (rast ? 1 : F) * (1 + ruh * (zug + .055 * wogt(t * (.85 + .16 * k), 7 + k) + .030 * wogt(t * (1.9 + .2 * k), 23 + k))))
    aus.feuer.kraft = F; aus.feuer.funken = rast ? klemm(.05 + .22 * F + .85 * Math.exp(-knack / 1.4)) : 0

    // Beim ersten Mal fällt die Tür zu und der Bass bleibt drin. Danach geht sie nur noch kurz auf, wenn jemand herauskommt
    const tu = w('tuer'), tor = !z.rast.tuer ? .95 : z.rast.tuer === 1 ? .45 + .50 * (1 - weich(tu / 1.2)) : .45 + .35 * weich(tu / .7) * (1 - weich((tu - 1.5) / 1.2))
    const offen = weich((p - .12) / .80), wander = rast ? Math.max(0, z.rast.sekunden - sek) / 20 : 0, i0 = Math.floor(wander), bunt = mische(TUER[i0 % 4], TUER[(i0 + 1) % 4], weich((wander - i0 - .55) / .45))
    for (let i = 0; i < licht.gruppen.length; i++) {
      switch (licht.gruppen[i].rolle) {
        case 'feuer': setze(i, mische(TIEF, FLAMME, .35 + .65 * F), L[licht.gruppen[i].nr]); break
        case 'glut': setze(i, EINS, (rast ? .75 + .35 * weich(p * 1.6) - .30 * weich((p - .75) / .25) : .35 * Math.exp(-sek / 6)) * (1 + .10 * wogt(t * .45, 41))); break
        case 'kette': setze(i, EINS, rast ? (z.allein ? .85 : .85 - .35 * weich((p - .3) / .5)) * abends : 0); break
        case 'tor': setze(i, KALT, rast ? tor * (1 - .45 * weich(p * 1.4)) * (.35 + .65 * abends) : 0); break
        case 'tuer': setze(i, bunt, (rast ? .22 + 1.55 * offen : 1.9 * Math.exp(-sek / 2.5)) * (1 + .10 * Math.sin(sek * .8))); break
        case 'fern': setze(i, EINS, (1 - .45 * weich((p - .55) / .1)) * abends); break                               // Irgendwo macht jemand das Licht aus
        case 'laterne': setze(i, EINS, rast ? .55 * (z.allein ? 1 : 1 - weich((p - .42) / .04)) * abends : 0); break                  // Zeitschaltuhr
        case 'kerze': setze(i, EINS, (rast ? 1 : Math.exp(-sek * 2)) * (1 + .07 * wogt(t * 1.3, 61) + .04 * wogt(t * 2.3, 67))); break
        case 'tafel': setze(i, KREIDE, rast ? .34 : .12); break
      }
    }
    aus.nebel = .75 * T.dunst + .15 * F; aus.kugel.an = 0
    const blende = rast ? 1 + .35 * weich((p - .3) / .6) * abends : .5; z.blende = naehert(z.blende ?? blende, blende, dt, rast ? 4 : 1.5); aus.belichtung = z.blende * T.belichtung / 1.1   // Die Augen gewöhnen sich
  },
  neonfarbe() { return TUER[0] }
}
