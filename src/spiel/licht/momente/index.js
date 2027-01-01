import { zauber as z11 } from './bogen11/zauber.js'
import { zauber as z12 } from './bogen12/zauber.js'
import { zauber as z21 } from './bogen21/zauber.js'
import { zauber as z22 } from './bogen22/zauber.js'
import { zauber as z31 } from './bogen31/zauber.js'
import { zauber as z32 } from './bogen32/zauber.js'
import { zauber as z41 } from './bogen41/zauber.js'
import { zauber as z42 } from './bogen42/zauber.js'
import { zauber as z51 } from './bogen51/zauber.js'
import { zauber as z52 } from './bogen52/zauber.js'
import { zauber as z61 } from './bogen61/zauber.js'
import { zauber as z62 } from './bogen62/zauber.js'
import { zauber as z71 } from './bogen71/zauber.js'
import { zauber as z72 } from './bogen72/zauber.js'
const stueck = {
  'barn': [null, z11, z12],
  'elise-yard': [null, z11, z12],
  'kisskat': [null, z21, z22],
  'elise-indoor': [null, z21, z22],
  'rombus': [null, z31, z32],
  'berghall': [null, z31, z32],
  'trezor': [null, z41, z42],
  'globe': [null, z41, z42],
  'kstreet': [null, z51, z52],
  'housegarden': [null, z51, z52],
  'sunrise': [null, z61, z62],
  'waterbridge': [null, z71, z72]
}
export function inszeniere(L, s, q) {
  if (!q || !(q.staerke > 0) || q.raum !== L.raum?.name) return
  stueck[q.raum]?.[q.variante]?.(L, s, q)
}
