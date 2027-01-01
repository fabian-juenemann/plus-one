/** Eine Ente auf dem Mond. Nur Daten, die Regeln stehen in kern/motto.js. Farben linear wie in licht/farben.js. */
export default {
  id: 'duckside', name: 'Duck Side of the Moon', raum: 'kstreet', texte: 'motto-duckside',
  zettel: 'Am Tor hängt ein Zettel: Heute landen wir auf dem Mond.', wort: 'lieber mond',
  licht: {
    // Kaltes Mondlicht, tiefes Blau, und immer irgendwo ein Schnabelgelb
    neon: [[[.42, .62, 1], [.10, .30, 1]], [[1, .70, .10], [.42, .62, 1]], [[.50, .22, 1], [.42, .72, 1]], [[.75, .88, 1], [1, .70, .10]]],
    rollen: { ketten: [.80, .90, 1], fenster: [1, .72, .34] }
  },
  klang: { details: [
    { auf: 'zeile', sauber: true, klang: 'funk', abstand: 8, staerke: .5 },
    { auf: 'wort', sauber: true, klang: 'ping', off: true, abstand: 4, staerke: .4, momente: ['groove', 'klein', 'rollen'] }
  ] },
  deko: { art: 'mond', verdeckt: { platz_1: 1, platz_3: .2 }, lampen: [1, .84, .60] },
  moment: { schlaege: 48, klang: 'mondquak', klangNach: 4, staerke: 1, tritt: 'tritt' }
}
