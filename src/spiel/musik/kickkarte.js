/** Wo in jeder Platte wirklich eine Kick sitzt (musik/kicks.json). Mischer, Herzschlag und Zugabe fragen dieselbe Karte, geladen wird sie einmal. Fehlt sie, klingt alles wie ohne. */
let karte = null
export const holeKicks = hole => hole ? Promise.resolve().then(() => hole('/musik/kicks.json')).then(oeffne177).catch(() => null) : karte ??= fetch('/musik/kicks.json').then(r => r.ok ? r.json() : null).then(oeffne177).catch(() => null)
/** Wie stark die Kick an dieser Stelle der Platte ist, 0 keine bis 1 volle. takt: Kommazahl im Stück. null: Die Platte steht nicht in der Karte. */
export function kickBei(k, takt) {
  if (!k?.takte) return null; const i = Math.round(takt * 16), c = +(k.muster[k.takte[i >> 4]]?.[i & 15] ?? 0); return c && Math.min(1, Math.max(.2, (c - 3) / 6))
}

export async function oeffne177(k) {
  if (!k || !Object.hasOwn(k,'gzip')) return k
  const s=k.gzip
  if (Object.keys(k).length!==1 || typeof s!=='string' || s.length>262144 || s.length%4)
    throw Error('Steuerdaten ungültig')
  const z=Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s),x=>x.charCodeAt(0))
  if (z.length<18 || z[0]!==31 || z[1]!==139 || z[2]!==8) throw Error('Steuerdaten ohne gzip')
  const n=new DataView(z.buffer,z.byteOffset,z.length).getUint32(z.length-4,true)
  if (n<2 || n>262144) throw Error('Steuerdaten mit unzulässiger Größe')
  const b=new Uint8Array(n)
  let pos=0
  for await (const x of new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))) {
    b.set(x,pos)
    pos+=x.length
  }
  if (pos!==n) throw Error('Steuerdaten unvollständig')
  const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))
  if (!d || Array.isArray(d) || typeof d!=='object' || Object.hasOwn(d,'gzip'))
    throw Error('Steuerdaten ohne Objekt')
  return d
}
