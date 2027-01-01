/** Heiligabend in K-Street. Nur Daten, die Regeln stehen in kern/motto.js. Farben linear wie in licht/farben.js. */
export default {
  id: 'highnachten', name: 'Highnachten', raum: 'kstreet', texte: 'motto-highnachten',
  zettel: 'Am Tor hängt ein Zettel: Heute ist Highnachten.', wort: 'lieber lametta',
  // Sommerzeilen des Raums, die an Heiligabend wegbleiben: ganze Wörter oder ganze Zeilen
  ohne: ['Sommer', 'Sandalen', 'Eisdiele', 'August', 'Das Holz ist noch warm vom Tag.', 'Die Sonne ist weg, der Boden hat das noch nicht gemerkt.', 'Es ist eine warme Nacht.'],
  licht: {
    // Lamettarot mit Kerzengold, Tanne mit Kerzengold, draußen friert es. Bei jedem Drop das nächste Paar
    neon: [[[1, .28, .22], [1, .50, .14]], [[.10, .78, .30], [1, .55, .16]], [[1, .50, .14], [1, .28, .22]], [[.42, .72, 1], [1, .93, .84]]],
    rollen: { ketten: [1, .55, .20], laternen: [1, .56, .22], fenster: [1, .50, .18] }
  },
  klang: { details: [
    { auf: 'wort', sauber: true, klang: 'lametta', off: true, abstand: 1, staerke: .5, momente: ['groove', 'klein', 'rollen'] },
    { auf: 'zeile', sauber: true, klang: 'schellen', abstand: 8, staerke: .55 }
  ] },
  deko: { art: 'lamettastern', verdeckt: { platz_1: 1, platz_3: .25 } }, // Neonplätze dahinter: 1 bleibt dunkel, ein Bruchteil geht links weg
  moment: { schlaege: 48, klang: 'schlitten', klangNach: 0, staerke: .8, tritt: 'tritt' }
}
