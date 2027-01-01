/** Ein Druckstock für den Plakatkopf. Die Querstriche greifen in die
 * gelbe Zeile an der Wand. Die offene Form des p braucht den Unterrand. */
export const TITEL = '+One'
export const RUSS = '#10100f', PAPIER = '#faf7ed', GELB = '#ffda32', LEISE = '#ccc9bd'
export const LETTERN = Object.freeze({
  '+': [194, 'M66 51 H128 V117 H194 V179 H128 V245 H66 V179 H0 V117 H66Z'],
  O: [269, 'M134.5 14 C217 14 269 65 269 148 C269 231 217 283 134.5 283 C52 283 0 231 0 148 C0 65 52 14 134.5 14Z M134.5 76 C99 76 81 102 81 148 C81 194 99 221 134.5 221 C170 221 188 194 188 148 C188 102 170 76 134.5 76Z'],
  t: [130, 'M22 48 L99 16 V92 H130 V150 H99 V207 Q99 225 116 225 L130 224 V279 Q104 284 82 282 C42 280 22 262 22 218 V150 H0 V92 H22Z'],
  a: [219, 'M4 155 C8 111 42 88 110 88 C185 88 215 110 215 161 V241 Q215 265 219 279 H147 L142 259 C125 276 105 283 74 283 C25 283 0 261 0 226 C0 190 22 173 75 165 L118 159 Q141 156 141 146 Q141 132 111 132 Q81 132 80 155Z M141 193 L141 186 Q132 192 112 195 C86 199 77 203 77 216 Q77 232 100 232 C126 232 141 218 141 193Z'],
  k: [218, 'M0 18 H77 V146 L123 92 H214 L144 166 L218 279 H127 L92 217 L77 233 V279 H0Z'],
  i: [78, 'M0 18 H78 V73 H0Z M0 92 H78 V279 H0Z'],
  l: [78, 'M0 18 H78 V279 H0Z'],
  ' ': [64, ''],
  o: [220, 'M110 88 Q220 88 220 186 Q220 283 110 283 Q0 283 0 186 Q0 88 110 88Z M110 141 C66 141 66 231 110 231 C154 231 154 141 110 141Z'],
  p: [216, 'M0 92 H73 V112 Q94 88 131 88 Q216 88 216 185 Q216 282 132 282 Q98 282 77 261 V345 L0 345Z M75 185 C75 246 140 244 140 185 C140 126 75 128 75 185Z'],
  n: [208, 'M0 92 H72 V117 Q95 88 140 88 Q208 88 208 162 V279 H131 V174 Q131 149 108 149 Q77 149 77 184 V279 H0Z'],
  d: [216, 'M139 18 H216 V279 H143 V257 Q122 283 86 283 Q0 283 0 186 Q0 88 84 88 Q120 88 139 110Z M141 185 C141 126 76 126 76 185 C76 245 141 245 141 185Z'],
  e: [217, 'M217 203 H76 Q79 238 112 238 Q136 238 143 220 H215 Q199 283 111 283 Q0 283 0 186 Q0 88 109 88 Q220 88 217 203Z M76 165 H142 Q139 133 109 133 Q80 133 76 165Z'],
  s: [209, 'M4 217 H78 Q80 238 108 238 Q132 238 132 226 C132 202 3 227 3 153 Q3 88 106 88 Q199 88 203 151 H132 Q131 132 105 132 Q82 132 82 145 C82 165 209 146 209 216 Q209 283 104 283 Q9 283 4 217Z'],
  c: [214, 'M214 166 H138 Q134 142 109 142 C67 142 66 229 109 229 Q134 229 138 204 H214 Q205 283 108 283 Q0 283 0 185 Q0 88 108 88 Q206 88 214 166Z'],
  r: [149, 'M0 92 H72 V123 Q94 85 149 89 V158 Q77 149 77 209 V279 H0Z']
})

export function druckstock(c, wort, x, b, h) {
  c.save()
  c.translate(x, 0)
  c.fillStyle = GELB
  c.fillRect(0, 0, b, h)
  c.fillStyle = RUSS
  const s = [...wort]
  if (s.length && s.every(k => LETTERN[k])) {
    const abstand = 17, breite = s.reduce((w, k) => w + LETTERN[k][0] + abstand, -abstand)
    c.translate(.025 * b, 0)
    const tief = wort.includes('p')
    c.scale(.95 * b / breite, h / (tief ? 365 : 300))
    for (const k of s) {
      const [w, pfad] = LETTERN[k]
      if (pfad) c.fill(new Path2D(pfad), 'evenodd')
      c.translate(w + abstand, 0)
    }
  } else {
    const teile = wort.length > 14 && wort.includes(' ') ? [wort.slice(0, wort.indexOf(' ')), wort.slice(wort.indexOf(' ') + 1)] : [wort]
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'
    c.font = '900 240px Arial, sans-serif'; c.letterSpacing = '-9px'
    const daten = teile.map(w => c.measureText(w)), max = Math.max(...daten.map(v => v.width))
    teile.forEach((w, i) => {
      const t = daten[i], oben = t.actualBoundingBoxAscent || 180, unten = Math.max(0, t.actualBoundingBoxDescent || 0)
      c.save()
      c.translate(.025 * b, (.07 + i * .47) * h)
      c.scale(.945 * b / max, (teile.length === 2 ? .4 : .86) * h / (oben + unten))
      c.fillText(w, 0, oben)
      c.restore()
    })
  }
  c.restore()
}
