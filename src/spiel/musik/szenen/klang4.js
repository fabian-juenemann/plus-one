// Relative dB. Nur die drei vorhandenen Perspektiven verschieben.
// Die Platzierung der Stimmen und die Antwort auf die Hand bleiben im Raum.
function zug(t, von, bis) {
  if (t <= von) return 0
  if (t >= bis) return 1
  const u = (t - von) / (bis - von)
  return u * u * (3 - 2 * u)
}

function bogen(t, ab, an, bis, aus) {
  return zug(t, ab, an) * (1 - zug(t, bis, aus))
}

export function klang(q) {
  const t = q.seit
  if (!(t > 0 && t < 32 && q.staerke > 0) ||
      (q.variante !== 1 && q.variante !== 2) ||
      (q.raum !== 'trezor' && q.raum !== 'globe')) {
    return { raum: 0, menge: 0, nah: 0 }
  }

  // Auf der Eins haben der echte Anschlag und das Nachklingen der Gläser
  // Vorrang. Beim freien Rollen kann sich der Blick gleich lösen.
  const k = q.staerke * (q.art === 'eins' ? zug(t, 3.5, 7) : 1)
  let raum, menge, nah
  if (q.raum === 'trezor') {
    if (q.variante === 1) {
      // Das Gitter am Durchbruch bleibt frei. Hinter den Pfeilern wird
      // zuerst die Tiefe hörbar, dann ein Mensch diesseits der Menge.
      raum = .62 * bogen(t, 5, 8, 8, 10.5) - 2.8 * bogen(t, 9, 15, 17, 26)
      menge = -2.5 * bogen(t, 2, 8, 12, 17.5)
      nah = -3.5 * bogen(t, 1, 11, 16, 20.5) + .58 * bogen(t, 20, 21.5, 21.5, 24.5)
    } else {
      // Erst die Person am Gitter, dann der freie Blick dahinter.
      // Der seitliche Gang kommt deutlich später als das Publikum zurück.
      raum = -3.65 * bogen(t, 2, 10, 19, 26)
      menge = -3.3 * bogen(t, 1, 9, 14.5, 18.5)
      nah = -4.25 * bogen(t, 11, 15.75, 20, 30)
    }
  } else if (q.variante === 1) {
    // Eine immer längere freie Sichtlinie unter den Stäben. Die Breite
    // öffnet auf +16, die Leute am Pult bleiben noch einen Takt zurück.
    raum = -1.85 * bogen(t, 8, 13, 15, 19)
    menge = -2.35 * bogen(t, 2, 11, 14, 17.5) + .67 * bogen(t, 16, 18, 18, 21)
    nah = -3.9 * bogen(t, 2, 13, 19, 30)
  } else {
    // Platz für eine einzelne Hand. Erst nach +12 wechselt das Gewicht
    // zur Gegenseite, erst ab +20 löst sich die Nähe wieder zur Theke.
    raum = -2.55 * bogen(t, 3, 10, 17, 25.5)
    menge = -3.55 * bogen(t, 2, 9, 11.75, 16.5)
    nah = -2.15 * bogen(t, 12.25, 16, 17, 21) + .47 * bogen(t, 22, 25, 25, 29)
  }
  return { raum: k * raum || 0, menge: k * menge || 0, nah: k * nah || 0 }
}
