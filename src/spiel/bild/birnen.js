// Die Balkenkette läuft quer über den Raum. Nur ihr eigener Lichtanteil
// bekommt an der jeweiligen Hand einen wärmeren oder helleren Glaston.
// Der Rest des Bildes, der Dunst und die Projektionen bleiben unberührt.
const faden = `
  if (max(birnenHand.x,birnenHand.y)>0. && uv.y<.46) {
    vec2 hand = uv.x<.5 ? birnenHand.xz : birnenHand.yw;
    float x = min(uv.x,1.-uv.x);
    float mitte = mix(.195,.347,hand.y);
    float rand = 1.-smoothstep(.055,.175,abs(mitte-x));
    float a = hand.x * rand * (1.-smoothstep(.445,.499,x)) * (1.-smoothstep(.37,.46,uv.y));
    if(a>0.) {
      vec3 kette = min(c,textureLod(saltColoured,vec3(uv,birnenLicht.w),0.).rgb*birnenLicht.rgb);
      vec3 y = vec3(.2126,.7152,.0722);
      vec3 glas = mix(vec3(1.,.945,.79),vec3(1.,.45,.065),hand.y);
      // Gleiche lineare Helligkeit an jedem Pixel, auch beim Richtungswechsel.
      c += a * (glas * (dot(kette,y)/dot(glas,y)) - kette);
    }
  }
`
const start = 'void main(){'
const punkt = 'if(saltDynamicOn>0.)'

// Der Anteil Blau gegenüber Rot folgt bereits der Trägheit der echten
// Birnen. So läuft die Farbe selbst bei vier F ohne eigene zweite Uhr.
function waerme(licht, i) {
  const r = licht[i]
  if (!(r > .0001)) return 0
  const x = Math.max(0, Math.min(1, (.50 - licht[i + 2] / r) / .068))
  return x * x * (3 - 2 * x)
}

export function birnen(plate) {
  const material = plate.mesh?.material, original = material?.fragmentShader
  const balken = plate.index('lichterkette_2'), dach = plate.index('lichterkette_1')
  const gruppe = plate.groups[balken]
  if (dach < 0 || gruppe?.kind !== 'coloured' || !original?.includes(punkt) ||
      !original.includes(start) || !original.includes('saltColoured,')) return null
  const hand = new Float32Array(4), licht = new Float32Array(4)
  material.uniforms.birnenHand = { value: hand }
  material.uniforms.birnenLicht = { value: licht }
  material.fragmentShader = original
    .replace(start, 'uniform vec4 birnenHand,birnenLicht;\n' + start)
    .replace(punkt, faden + punkt)
  material.needsUpdate = true
  const l = 3 * balken, r = 3 * dach
  licht[3] = gruppe.layer
  return {
    bild(z, w) {
      hand.fill(0)
      const g = z.gegenlicht
      if (!(g?.fadenL > 0 || g?.fadenR > 0) || z.schlaglicht || !z.licht ||
          !['einlass', 'ankommen', 'groove'].includes(z.moment)) return
      hand[0] = Math.min(1, (g.fadenL || 0) * 1.28)
      hand[1] = Math.min(1, (g.fadenR || 0) * 1.28)
      hand[2] = waerme(z.licht, l)
      hand[3] = waerme(z.licht, r)
      for (let k = 0; k < 3; k++) licht[k] = w[l + k] * gruppe.scale
    },
    ende() {
      hand.fill(0)
      material.fragmentShader = original
      delete material.uniforms.birnenHand
      delete material.uniforms.birnenLicht
      material.needsUpdate = true
    }
  }
}
