// Ein Seitenstand der früheren Route gehört zum früheren Ort.
// Das Archiv und die Kampagne behalten die früheren Fächer lesbar.
// Nr. 7 bleibt an die Entscheidung für Westlicht gebunden.
const gewechselt = [1, 2, 4, 5, 8, 9]
export function leseSchluessel(nr, archiv) {
  return (archiv ? 'a' : 'k') + nr + (gewechselt.includes(Number(nr)) ? 'r2' : '')
}

// Ein Fach je Kapitel und Leseart. Ein gelöschtes Lesezeichen behält
// seine Nummer, falls ein älterer Seitenwechsel erst später ankommt.
function passt(fach, stelle) {
  if (!/^[ak](?:[0-9]|1[0-5])(?:r2)?$/.test(fach) || !Array.isArray(stelle) || stelle.length !== 2) return false
  const nr = Number(fach.slice(1).replace(/r2$/, ''))
  if (fach.endsWith('r2') && !gewechselt.includes(nr)) return false
  const [folge, marke] = stelle
  if (!Number.isSafeInteger(folge) || folge < 1 || folge >= Number.MAX_SAFE_INTEGER) return false
  if (marke === null) return true
  return Array.isArray(marke) && marke.length === 2 &&
    Number.isInteger(marke[0]) && marke[0] >= 0 && marke[0] <= (nr === 0 ? 6 : nr === 13 ? 2 : nr >= 14 ? 0 : 1) &&
    (marke[1] === null || [3, 7, 10].includes(nr) && [0, 1].includes(marke[1]) ||
      nr === 0 && (marke[0] === 3 && marke[1] === 'p4' || marke[0] === 4 && ['00', 'p6'].includes(marke[1]) ||
        marke[0] === 5 && marke[1] === '00'))
}

export function istLesestand(o) {
  return o?.v === 1 && Object.keys(o).length === 2 && o.stellen !== null &&
    typeof o.stellen === 'object' && !Array.isArray(o.stellen) &&
    Object.entries(o.stellen).every(([fach, stelle]) => passt(fach, stelle))
}

// Je Schreibvorgang genau ein Fach, auch beim Löschen. Keine
// Rangfolge zwischen Archiv und Kampagne oder verschiedenen Kapiteln.
export function trageEin(alt, neu) {
  if (!istLesestand(neu) || Object.keys(neu.stellen).length !== 1) return null
  const [fach] = Object.keys(neu.stellen)
  if (alt && (!istLesestand(alt) || alt.stellen[fach]?.[0] >= neu.stellen[fach][0])) return null
  return { v: 1, stellen: { ...alt?.stellen, ...neu.stellen } }
}
