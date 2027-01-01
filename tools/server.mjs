// Plus One lokal spielen. Nur Node.js, nur lesend und nur auf diesem Rechner.
import {createServer} from 'node:http'
import {constants} from 'node:fs'
import {lstat, open, realpath} from 'node:fs/promises'
import {extname, join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {pipeline} from 'node:stream/promises'

const host = '127.0.0.1'
const typen = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8', '.txt':'text/plain; charset=utf-8',
  '.md':'text/plain; charset=utf-8', '.svg':'image/svg+xml; charset=utf-8',
  '.woff2':'font/woff2', '.ttf':'font/ttf', '.wasm':'application/wasm',
  '.ogg':'audio/ogg', '.webm':'audio/webm', '.mp3':'audio/mpeg', '.wav':'audio/wav',
  '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.ktx2':'image/ktx2'
}
export function medientyp(name) {
  if (name === 'LICENSE') return 'text/plain; charset=utf-8'
  const ende = extname(name).toLowerCase()
  if (['.bin','.bc7','.bc6h','.rg8','.rgba','.pcm'].includes(ende)) return 'application/octet-stream'
  return typen[ende]
}

function ordnername(s) {
  return /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(s) && !s.includes('..') && !s.endsWith('.') &&
    !/^(?:con|nul|prn|aux|com\d|lpt\d|node_modules)(?:\.|$)/i.test(s)
}

function erlaubt(name) {
  return typeof name === 'string' && name.length < 240 &&
    name.split('/').every(ordnername) && !/^(?:tools|src|media|web)\//i.test(name) &&
    !!medientyp(name)
}

export function optionen(args) {
  let ziel, port = 51866, basis = '/plus-one/'
  const gesehen = new Set()
  for (let i = 0; i < args.length; i++) {
    const k = args[i]
    if (k === '--pfad' || k === '--port') {
      if (gesehen.has(k) || ++i >= args.length) throw Error('Missing or repeated option ' + k)
      gesehen.add(k)
      if (k === '--pfad') basis = args[i]
      else {
        if (!/^[1-9]\d{3,4}$/.test(args[i])) throw Error('Check the port number')
        port = Number(args[i])
      }
    } else {
      if (ziel || !k || k.startsWith('-')) throw Error('Specify one output directory')
      ziel = k
    }
  }
  if (port < 1024 || port > 65535) throw Error('Port must be between 1024 and 65535')
  if (!basis.startsWith('/') || !basis.endsWith('/') ||
      !basis.slice(1,-1).split('/').every(ordnername)) throw Error('Specify a project path such as /plus-one/')
  return {ziel: ziel ? resolve(ziel) : resolve(import.meta.dirname, '../ausgabe'), port, basis}
}

// Pfade aus der gebauten Website übernehmen, ohne ihren JavaScript-Code auszuführen.
export function dateiliste(text) {
  const treffer = [...text.matchAll(/^\s*einrichten\((\[[^\r\n]*\])\)\s*$/gm)]
  if (treffer.length !== 1) throw Error('Missing or ambiguous file list')
  const namen = JSON.parse(treffer[0][1])
  if (!Array.isArray(namen) || !namen.every(erlaubt) ||
      new Set(namen.map(n => n.toLowerCase())).size !== namen.length) throw Error('Invalid file list')
  const liste = new Set(namen)
  for (const n of ['index.html','projektpfad.js','anfang/vorraum.js','dist/spiel.js','quellen/index.html']) {
    if (!liste.has(n)) throw Error('Incomplete website. Missing ' + n)
  }
  return liste
}

export function dateiname(url, basis, liste) {
  const pfad = url.split('?', 1)[0]
  if (!pfad.startsWith(basis) || /%2f|%5c/i.test(pfad)) return null
  let name
  try { name = decodeURIComponent(pfad.slice(basis.length)) } catch { return null }
  if (!name || name.endsWith('/')) name += 'index.html'
  return erlaubt(name) && liste.has(name) ? name : null
}

// Das Spiel benötigt einzelne Bytebereiche einschließlich offener Enden und Suffixe.
export function bereich(range, n) {
  if (range == null) return [0, n-1]
  const m = /^bytes=(\d*)-(\d*)$/i.exec(range)
  if (!m || (!m[1] && !m[2]) || !n) return null
  const anfang = m[1] ? Number(m[1]) : Math.max(0, n - Number(m[2]))
  const ende = m[1] && m[2] ? Math.min(n-1, Number(m[2])) : n-1
  return anfang <= ende && anfang < n ? [anfang, ende] : null
}

function unkomprimiert(header) {
  if (!header) return true
  const teile = header.toLowerCase().split(',').map(s => s.trim())
  const wahl = teile.find(s => /^identity(?:\s*;|$)/.test(s)) ?? teile.find(s => s.startsWith('*'))
  return !wahl || !/;\s*q\s*=\s*0(?:\.0*)?\s*$/.test(wahl)
}

export function lokal(req, adresse) {
  const h = req.headers
  if (req.socket.remoteAddress !== host || h.host !== adresse ||
      req.headersDistinct.host?.length !== 1 || h['transfer-encoding'] !== undefined ||
      (h['content-length'] !== undefined && h['content-length'] !== '0')) return false
  if (h['sec-fetch-site'] !== undefined && !['none','same-origin'].includes(h['sec-fetch-site'])) return false
  const ursprung = 'http://' + adresse
  if (h.origin !== undefined && h.origin !== ursprung) return false
  if (h.referer !== undefined) {
    try { if (new URL(h.referer).origin !== ursprung) return false } catch { return false }
  }
  return true
}

async function oeffne(root, name) {
  const pfad = join(root, name)
  const vor = await lstat(pfad)
  if (!vor.isFile() || vor.nlink !== 1 || await realpath(pfad) !== pfad) throw Error('Blocked file')
  const f = await open(pfad, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  try {
    const s = await f.stat()
    if (!s.isFile() || s.dev !== vor.dev || s.ino !== vor.ino || s.nlink !== 1 ||
        s.size !== vor.size || await realpath(pfad) !== pfad) throw Error('File changed')
    return {f, n:s.size}
  } catch (e) {
    await f.close()
    throw e
  }
}

async function lesen(root) {
  const {f, n} = await oeffne(root, 'projektpfad.js')
  try {
    if (n > 2_000_000) throw Error('File list too large')
    return dateiliste(await f.readFile('utf8'))
  } finally { await f.close() }
}

function ende(res, status) {
  res.writeHead(status, {'Content-Length':0})
  res.end()
}

async function sende(req, res, root, name, speicher) {
  const block = speicher?.get(name)
  if (block) return antwort(req, res, name, block.length, (start,end) => res.end(block.subarray(start,end+1)))
  const {f, n} = await oeffne(root, name)
  try {
    return await antwort(req, res, name, n, (start,end) => pipeline(f.createReadStream({start, end}), res))
  } finally { await f.close() }
}

function antwort(req,res,name,n,schreibe) {
    const range = req.headers['if-range'] === undefined ? req.headers.range : undefined
    const teil = bereich(range, n)
    res.setHeader('Accept-Ranges', 'bytes')
    if (!teil) {
      res.setHeader('Content-Range', 'bytes */' + n)
      return ende(res, 416)
    }
    const [start, end] = teil
    if (range) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + n)
    res.setHeader('Content-Length', end - start + 1)
    res.setHeader('Content-Type', medientyp(name))
    res.writeHead(range ? 206 : 200)
    if (req.method === 'HEAD' || n === 0) return res.end()
    return schreibe(start,end)
}

export async function starten(args, speicher = null) {
  const {ziel, port, basis} = optionen(args)
  const adresse = host + ':' + port
  let root, liste
  try {
    if (!(await lstat(ziel)).isDirectory()) throw Error()
    root = await realpath(ziel)
    liste = speicher ? dateiliste(speicher.get('projektpfad.js').toString('utf8')) : await lesen(root)
  } catch {
    throw Error('Build the site first with npm run build or specify the output directory.')
  }
  const server = createServer({maxHeaderSize:16384}, async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    try {
      if (!lokal(req, adresse)) return ende(res, 403)
      if (!['GET','HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD')
        return ende(res, 405)
      }
      if (!unkomprimiert(req.headers['accept-encoding'])) return ende(res, 406)
      if (req.url === '/' || req.url === basis.slice(0,-1)) {
        res.setHeader('Location', basis)
        return ende(res, 302)
      }
      const name = dateiname(req.url, basis, liste)
      if (!name) return ende(res, 404)
      await sende(req, res, root, name, speicher)
    } catch {
      if (!res.headersSent && !res.destroyed) ende(res, 404)
      else res.destroy()
    }
  })
  server.on('upgrade', (_req, socket) => socket.destroy())
  server.on('connect', (_req, socket) => socket.destroy())
  server.on('checkContinue', (_req, res) => ende(res, 417))
  server.on('clientError', (_e, socket) => socket.destroy())
  await new Promise((ok, nein) => {
    server.once('error', nein)
    server.listen({host, port, exclusive:true}, () => {
      server.removeListener('error', nein)
      ok()
    })
  })
  return {server, url:'http://' + adresse + basis}
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const {url} = await starten(process.argv.slice(2))
    console.log('Open +One in your browser\n' + url)
    console.log('Press Ctrl+C to stop.')
  } catch (e) {
    console.error(e.code === 'EADDRINUSE' ? 'Port in use. Check for an open game or choose a different --port.' : e.message)
    process.exitCode = 1
  }
}
