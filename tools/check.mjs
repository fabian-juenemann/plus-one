// Check the self-contained site with Node.js. No network or browser required.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dirname, join, relative } from 'node:path'
import { plattenpaare } from '../web/anfang/plattenpaare.js'
import { Koffer } from '../web/musik/koffer.js'

const project = dirname(import.meta.dirname)
const name = process.argv[2] ?? 'ausgabe'
assert(process.argv.length <= 3 && /^[\w-]+$/.test(name), 'Usage: node tools/check.mjs [output-folder]')
const root = join(project, name)
assert(lstatSync(root).isDirectory(), 'Build the site first')
const files = new Map()
const seen = new Set()
function visit(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    const key = relative(root, path).replaceAll('\\', '/')
    assert(!entry.isSymbolicLink() && !seen.has(key.toLowerCase()), 'Link or filename collision: ' + key)
    seen.add(key.toLowerCase())
    if (entry.isDirectory()) {
      visit(path)
      continue
    }
    assert(entry.isFile(), key)
    const size = lstatSync(path).size
    assert(size > 0 || key === '.nojekyll', 'Empty file: ' + key)
    assert(size < 100 * 1024 * 1024, 'File too large for a regular Git object: ' + key)
    files.set(key, size)
  }
}
visit(root)

function read(key) {
  assert(files.has(key), 'Missing: ' + key)
  return readFileSync(join(root, key))
}
function data(key) {
  const packed = JSON.parse(read(key))
  if (!packed.gzip) return packed
  return JSON.parse(gunzipSync(Buffer.from(packed.gzip, 'base64'), { maxOutputLength: 64 * 1024 * 1024 }))
}
function hash(key) {
  return createHash('sha256').update(read(key)).digest('hex')
}

const line = read('projektpfad.js').toString('utf8').match(/^\s*einrichten\((\[.*\])\)\s*$/m)
assert(line, 'Cannot read the site file list')
const declared = JSON.parse(line[1])
assert.equal(new Set(declared).size, declared.length, 'Duplicate site file entry')
assert.deepEqual([...files.keys()].sort(), [...declared, '.nojekyll'].sort(), 'Unexpected or missing site file')
assert(!files.has('alle.html') && !files.has('gast2590.js'), 'A private test entry is present')
for (const key of ['index.html', 'anfang/vorraum.js', 'quellen/index.html', 'quellen/nachweise.js', 'teil2619.js']) read(key)
for (const item of ['LICENSE','NOTICE.txt','docs/MEDIA.md','docs/MEDIEN.md','docs/MUSIC.md','docs/MUSIK.md',
  ...readdirSync(join(project, 'licenses')).map(n => 'licenses/' + n)]) {
  assert(read(item).equals(readFileSync(join(project,item))), 'Changed credit or licence: ' + item)
}

const main = hash('dist/spiel.js')
for (const layout of ['de','us']) {
  for (const language of ['de','en']) {
    assert.equal(hash(['belegung',layout,language,'dist/spiel.js'].join('/')), main, 'Inconsistent keyboard or language bundle')
  }
}

function checkMusic(catalogue,files,pairs) {
  const {stuecke:tracks,eigene2616:added=[]}=catalogue
  const base=60
  assert(Array.isArray(added)&&added.length<=64,'Check the list of added tracks')
  assert(Array.isArray(tracks)&&tracks.length===base+added.length,'Check the 60 catalogue slots and additions')
  const ids=new Set(),rooms=new Set(),required=new Set(['ton/stuecke/estate/original.bin'])
  let inactive=0,radio=0,playable=0,assignments=0,playableAssignments=0,baseAssignments=0
  for(const [i,song] of tracks.entries()){
    const id=song.id
    assert(typeof id==='string'&&/^[a-z0-9_-]+$/.test(id)&&!ids.has(id),'Check unique track IDs')
    ids.add(id)
    assert(song.titel?.trim()&&song.kuenstler?.trim()&&song.lizenz?.trim(),'Incomplete credits for '+id)
    assert(Number.isFinite(song.bpm)&&song.bpm>0,'Invalid tempo for '+id)
    assert(Array.isArray(song.raeume)&&song.raeume.length&&new Set(song.raeume).size===song.raeume.length,'Check rooms for '+id)
    if(i>=base)assert(id===added[i-base]&&/^eigen-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id),'Check the order of added tracks')
    else assert(!id.startsWith('eigen-'),'Unexpected addition in the base list')
    assignments+=song.raeume.length
    if(id==='mode-two'){
      // Historical credit only. No audio, preview or pulse file may be present.
      assert.deepEqual(song.raeume,['berghall'])
      inactive++
      continue
    }
    if(id==='ich-bin-dur'){
      // The courtyard radio has a recording but is not part of a DJ set.
      assert.deepEqual(song.raeume,['hof'])
      radio++
    }else{
      playable++
      playableAssignments+=song.raeume.length
      if(i<base)baseAssignments+=song.raeume.length
      for(const room of song.raeume){
        assert(typeof room==='string'&&/^[a-z0-9_-]+$/.test(room)&&room!=='hof'&&room!=='gang','Invalid floor for '+id)
        assert(files.has('anfang/orte/'+room+'.webp')&&files.has('raeume/'+room+'/raum.json'),'Missing floor '+room)
        rooms.add(room)
      }
    }
    for(const part of ['mix.bin','mix.ogg'])required.add('ton/stuecke/'+id+'/'+part)
    required.add('musik/tuer/'+id+'.pcm')
    required.add('licht/puls/'+id+'.json')
  }
  assert.deepEqual([rooms.size,playable,radio,inactive,baseAssignments],[12,58+added.length,1,1,85],'Check floors, recordings and catalogue slots')
  assert.deepEqual(pairs.map(p=>p.raum).sort(),[...rooms].sort(),'Expected one opening pair per floor')
  const menu=new Koffer({katalog:catalogue,barnset:true})
  for(const pair of pairs)for(const side of [pair.a,pair.b]){
    const song=menu.start2587(pair.raum,{startpaar:pair,startplatte:side?.id})
    assert(song&&Number.isInteger(side.takt)&&side.takt>=0&&side.takt<song.takte,
      'Invalid opening selection for '+pair.raum+': '+side?.id)
  }
  for(const key of required)assert(files.get(key)>4,'Missing or incomplete track file '+key)
  for(const key of files.keys()){
    assert(!/(?:^|\/)mode-two(?:_t1300)?(?:\.|\/|$)/i.test(key),'Unexpected media for the inactive slot')
    if(/^(?:ton\/stuecke|musik\/tuer|licht\/puls)\//i.test(key))assert(required.has(key),'Unlisted track file '+key)
  }
  return {rooms:rooms.size,tracks:tracks.length,assignments,playable,playableAssignments,radio,inactive}
}

const catalogue = data('musik/katalog.json')
const music = checkMusic(catalogue, files, plattenpaare)
const ids = new Set(catalogue.stuecke.map(song => song.id))
assert.deepEqual(new Set(Object.keys(data('musik/kicks.json'))), ids, 'Check the kick map against the catalogue')
for (const id of Object.keys(data('musik/wahl.json'))) assert(ids.has(id), 'Unknown selection profile: '+id)

// Exercise the failure paths without modifying the release.
assert.throws(() => checkMusic(catalogue, files, plattenpaare.slice(1)), /one opening pair per floor/)
const invalid = structuredClone(plattenpaare)
invalid[0].a.id = 'missing-track'
assert.throws(() => checkMusic(catalogue, files, invalid), /Invalid opening selection/)
const missing = new Map(files)
missing.delete('musik/tuer/'+plattenpaare[0].a.id+'.pcm')
assert.throws(() => checkMusic(catalogue, missing, plattenpaare), /Missing or incomplete track file/)
// Credits use stable IDs even when an edition omits a recording.
const rawCredits = read('quellen/nachweise.js').toString('utf8').trim()
const credits = JSON.parse(rawCredits.replace(/^window\.NACHWEISE\s*=\s*/, '').replace(/;$/, ''))
const included = credits.filter((credit, i) => credit.typ === 'musik' && i + 1 !== 35)
assert.equal(credits[34].typ, 'musik')
assert.equal(included.length, music.playable + music.radio - (catalogue.eigene2616?.length ?? 0))
assert.deepEqual(credits.flatMap((credit, i) => credit.typ === 'reserviert' ? [i + 1] : []), [47, 50, 51, 52, 242])
assert(![...files.keys()].some(path => /408\.webm$/i.test(path)), 'Unexpected standalone venue sound')
for (const language of ['', 'en/']) {
  const script = read('texte/' + language + 'worte/plattenwahl.txt').toString('utf8')
  const cues = [...script.matchAll(/^wort ([^:]+):/gm)].map(match => match[1])
  const originals = catalogue.stuecke.filter(t => !t.id.startsWith('eigen-')).map(t => t.id)
  assert.deepEqual(cues.sort(), originals.sort(), 'Record cues do not match the base catalogue')
}
// The dream, room reactions and fog use slices of the bundled WebM banks.
// These two banks have a 1 ms timestamp scale and a float64 segment duration.
function checkBank(room) {
  const prefix = 'raeume/' + room + '/klangsatz'
  const bank = data(prefix + '.json')
  assert.equal(bank.datei, 'klangsatz.webm')
  const header = read(prefix + '.webm').subarray(0, 4096)
  assert.equal(header.readUInt32BE(), 0x1a45dfa3, 'Expected WebM for ' + room)
  const scale = header.indexOf(Buffer.from('2ad7b1830f4240', 'hex'))
  assert(scale >= 0, 'Unknown timestamp scale for ' + room)
  const duration = header.indexOf(Buffer.from('448988', 'hex'), scale)
  assert(duration > scale, 'Missing WebM duration for ' + room)
  const seconds = header.readDoubleBE(duration + 3) / 1000
  assert(Math.abs(bank.sekunden - seconds) < 0.05, 'Duration mismatch for ' + room)
  return bank
}
function checkClip(bank, effect, name, minimum) {
  const id = bank.wirkungen[effect]?.find(i => bank.klaenge[i]?.name === name)
  const clip = bank.klaenge[id]
  assert(clip && clip.start >= 0 && clip.dauer >= minimum &&
    clip.start + clip.dauer <= bank.sekunden, 'Missing or short sound: ' + name)
}
const crowd = checkBank('crowd')
checkClip(crowd, 'aufschrei', 'rau', 3.5)
checkClip(crowd, 'applaus', 'dank', 5.35)
checkClip(crowd, 'applaus', 'lang', 5.4)
for (const name of ['barn', 'party_5']) checkClip(crowd, 'aufschrei', name, 1)
assert.throws(() => checkClip(crowd, 'applaus', 'missing', 1), /Missing or short/)
assert.throws(() => checkClip(crowd, 'applaus', 'dank', 100), /Missing or short/)
const elise = checkBank('elise-indoor')
assert(elise.wirkungen.nebel?.length >= 2, 'Missing fog variants')
for (const i of elise.wirkungen.nebel) {
  const sound = elise.klaenge[i]
  assert(sound?.wirkung === 'nebel' && sound.start >= 0 && sound.dauer > 0 &&
    sound.start + sound.dauer <= elise.sekunden, 'Invalid fog sound')
}
const dream = catalogue.stuecke.find(t => t.id === 'asymmetric')
assert(dream?.raeume.includes('trezor') && dream.takte >= 12 + 296 / 4, 'Missing dream track')
for (const credit of credits) {
  if (!credit.text) continue
  const path = credit.text.startsWith('../licenses/') ? credit.text.slice(3) : 'quellen/' + credit.text
  assert(files.has(path), 'Missing licence text: ' + path)
}
const bytes = [...files.values()].reduce((a,b) => a+b, 0)
assert(bytes < 950000000, 'Site over the size limit')
console.log(JSON.stringify({ folder: name, files: files.size, bytes, ...music, programme: main }, null, 2))
console.log('Structure and credits checked. Playback and permission to share need separate review.')
