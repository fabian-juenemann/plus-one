/**
 * Wohin die Leute auf ihren Fotos schauen, von Hand an jedem Gesicht nachgesehen. Wer hier fehlt: Fotos der Art blick schauen zum Pult, alle anderen haben die Augen zu oder gesenkt.
 * Neue Fotos bitte eintragen, sonst stimmt die Verteilung in tanz.js (wohin) nicht.
 */
const SEITE = new Set(`
  bogen3a bogen3b bogen3c bogen3d bogen4c bogen4d bogen5b bogen5c bogen5d bogen6c bogen6d faecher_4 ruecken0c bogen7a
  bogen7b bogen7c bogen7nc bogen8na bogen9a bogen10na bogen11a bogen11nb bogen12a bogen12nb bogen13b bogen17a bogen19a bogen21a
  bogen22b bogen22na bogen23a bogen23nb bogen24a bogen24nb bogen25b bogen25na`.trim().split(/\s+/))
/** Tanzhaltungen, in denen jemand trotzdem zum Pult schaut. */
const PULT = new Set(['bogen9b', 'bogen16a', 'bogen17b', 'bogen18b', 'bogen20b'])
export const blickAuf = p => p.ruecken ? 'zu' : SEITE.has(p.name) ? 'seite' : p.art === 'blick' || PULT.has(p.name) ? 'pult' : 'zu'
