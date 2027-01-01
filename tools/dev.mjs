import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { bauen, vorbereiten } from '../build.mjs'
import { starten } from './server.mjs'

export async function vorschau(args = []) {
  const root = join(import.meta.dirname, '..')
  const { output } = await bauen(root, createRequire(import.meta.url)('esbuild'))
  const { texte, eingang, ersatz } = vorbereiten(root, output)
  const memory = new Map(ersatz)
  for (const [name,text] of texte) memory.set(name, Buffer.from(text))
  return starten([eingang, ...args], memory)
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { url } = await vorschau(process.argv.slice(2))
  console.log('+One   ' + url + '\nCtrl+C to stop. Restart after editing.')
}
