/** Die Schablonen aller Köpfe in einer Textur: die fünf der Engine, dahinter die Prismen aus licht/muster.js. Einsetzen: lichter.uniforms.saltGobos.value = musterTextur() */
import { DataArrayTexture, LinearFilter, RedFormat, UnsignedByteType } from 'three'
import { goboTexture } from "../../salt/engine/relight-plate.js"
import { eigene } from '../licht/muster.js'

/** Alle Muster in einer Textur. Die ersten fünf kommen unverändert aus der Engine. */
export function musterTextur(groesse = 256) {
  const alt = goboTexture(groesse), E = eigene(2 / groesse), n = 5 + E.length, d = new Uint8Array(groesse * groesse * n); d.set(alt.image.data)
  for (let k = 0, o = groesse * groesse * 5; k < E.length; k++) for (let j = 0; j < groesse; j++) for (let i = 0; i < groesse; i++) d[o++] = Math.round(255 * Math.min(1, Math.max(0, E[k]((i + .5) / groesse * 2 - 1, (j + .5) / groesse * 2 - 1))))
  const t = new DataArrayTexture(d, groesse, groesse, n); t.format = RedFormat; t.type = UnsignedByteType; t.magFilter = LinearFilter; t.minFilter = 1008; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; t.name = 'Muster der Köpfe'; alt.dispose(); return t
}
