// Nach minastoff191(shader). Nur die Konstanten der vorhandenen Zeile
// für die Originalfigur pink und ihren Teil mina_unterarm_r austauschen.
const bedingung='if(figur==9 && aMaterial==6.)vFarbe*='
const alt=bedingung+'vec3(.88,.71,.55);'
// Faktor 4,2 bereits eingerechnet. Kein zusätzlicher Rechenschritt im Shader.
const neu=bedingung+'vec3(3.696,2.982,2.31);'

export function tinte198(shader,suche=globalThis.location?.search){
  if(!suche?.includes('tinte198'))return shader
  const q=new URLSearchParams(suche)
  if(q.get('tinte198')!=='1'||q.get('material')==='0')return shader

  const v=shader.vertexShader
  const i=v.indexOf(bedingung)
  if(i<0||i!==v.lastIndexOf(bedingung)||!v.includes('if(original){\n  int figur=int(uFigur+.5);'))
    throw Error('Tinte 198, Minas Materialzweig fehlt oder ist nicht eindeutig')
  if(v.startsWith(neu,i))return shader
  if(!v.startsWith(alt,i))throw Error('Tinte 198, unerwartete Ausgangsfarbe')
  shader.vertexShader=v.slice(0,i)+neu+v.slice(i+alt.length)
  return shader
}
