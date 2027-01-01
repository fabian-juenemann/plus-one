import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { starten, optionen, dateiname, bereich } from './server.mjs'
import { vorschau } from './dev.mjs'
import { TITEL } from '../web/anfang/druck.js'
import { druckstockSvg } from '../web/anfang/plakatansicht.js'
import { geraetesprache } from '../web/anfang/geraetesprache.js'
import * as menuLanguage from '../web/anfang/sprache.js'
import * as gameLanguage from '../src/spiel/anfang/sprache.js'

test('first launch uses English without storing a choice', async () => {
  for (const language of [menuLanguage, gameLanguage]) {
    assert.equal(language.STANDARD_SPRACHE, 'en')
    assert.equal(language.liesSprache(null), 'en')
    assert.equal(language.normalisiereSprache('de-AT'), 'de')
    assert.equal(language.normalisiereSprache('unknown'), 'en')
  }
  for (const answer of [null, { v: 1, folge: 0, sprache: null }, { v: 2, folge: 1, sprache: 'de' },
    { v: 1, folge: -1, sprache: 'de' }, { v: 1, folge: 5, sprache: 'xx' }]) {
    const writes = []
    const setting = geraetesprache({
      frage: async () => answer, hole: async (...args) => writes.push(args)
    }, { getItem: () => 'invalid', setItem: (...args) => writes.push(args) })
    assert.equal(setting.sprache, 'en')
    await setting.bereit
    assert.equal(setting.sprache, 'en')
    assert.deepEqual(writes, [])
  }
  const denied = () => { throw Error('Storage disabled') }
  const offline = geraetesprache({ frage: async () => denied() }, { getItem: denied, setItem: denied })
  await offline.bereit
  assert.equal(offline.sprache, 'en')
  assert.equal(offline.waehle('de'), 'de')
  assert.equal(offline.sprache, 'de')
})

test('saved language and a new F2 choice survive a delayed device response', async () => {
  const values = new Map()
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) }
  const device = language => ({ v: 1, folge: 4, sprache: language })
  const restored = geraetesprache({ frage: async () => device('de') }, storage)
  await restored.bereit
  assert.equal(restored.sprache, 'de')
  assert.equal(values.size, 0)
  const replies = []
  const pending = Promise.withResolvers()
  const api = {
    frage: () => pending.promise,
    hole: async (path, options) => replies.push([path, JSON.parse(options.body)])
  }
  const setting = geraetesprache(api, storage)
  setting.waehle('de')
  pending.resolve(device('en'))
  await setting.bereit
  await api.schreiben
  assert.equal(setting.sprache, 'de')
  assert.equal(replies.length, 1)
  assert.equal(replies[0][0], '/menuesprache')
  assert.equal(replies[0][1].sprache, 'de')
  assert(replies[0][1].folge > 4)
  assert.deepEqual([...values], [['taktil.sprache', 'de']])
  const reopened = geraetesprache({ frage: async () => device('en') }, storage)
  await reopened.bereit
  assert.equal(reopened.sprache, 'de')
  assert.equal(gameLanguage.liesSprache(storage), 'de')
  setting.waehle('en')
  assert.equal(gameLanguage.liesSprache(storage), 'en')
})

const root = join(import.meta.dirname,'..','ausgabe')
const basis = '/my-mix/'
test('the tab and the vector menu share the +One title', () => {
  const doc = {
    createElementNS(namespace, tag) {
      assert.equal(namespace, 'http://www.w3.org/2000/svg')
      return {
        tag, attrs: {}, children: [],
        setAttribute(k, v) { this.attrs[k] = v },
        append(node) { this.children.push(node) }
      }
    }
  }
  assert.equal(TITEL, '+One')
  const title = druckstockSvg(TITEL, doc)
  assert.equal(title.tag, 'svg')
  assert.equal(title.children.length, 4)
  assert(title.children.every(p => p.tag === 'path' && p.attrs.d.startsWith('M')))
  assert.equal(druckstockSvg('?', doc), null)
  const site = file => readFileSync(join(root, file), 'utf8')
  const index = site('index.html')
  assert(index.includes('<title>' + TITEL + '</title>'))
  assert.equal(index.split('class="einlass-titel" lang="en">' + TITEL + '</strong>').length, 3)
  assert(!index.includes('Plus&nbsp;One'))
  assert(site('anfang/vorraum.js').includes(TITEL))
  assert(site('quellen/index.html').includes('<div class="marke"><div>' + TITEL + '</div>'))
  for (const file of ['buch', 'geschichte', 'menue']) {
    assert(readFileSync(join(root, '..', 'web', 'anfang', file + '.js'), 'utf8').includes('Plus One'))
  }
})

test('a project subpath keeps the source and local files private', () => {
  const names = new Set(['index.html', 'package.json', 'src/spiel.js', 'media/secret.ogg', '../index.html'])
  assert.equal(dateiname(basis, basis, names),'index.html')
  for (const value of ['../index.html','%2e%2e/index.html','src/spiel.js','media/secret.ogg','a%2fb.js','%','package.json?test']) {
    assert.equal(dateiname(basis + value, basis, new Set(['index.html'])),null)
  }
  for(const name of ['src/spiel.js','media/secret.ogg','../index.html'])
    assert.equal(dateiname(basis + name, basis, names),null)
  assert.throws(() => optionen(['--pfad','/']))
  assert.equal(bereich('bytes=9-3',10),null)
  assert.equal(bereich('bytes=1-2,4-5',10),null)
  assert.deepEqual(bereich('bytes=-3',10),[7,9])
})

for (const mode of ['build','dev','default']) {
  test(mode + ' under a project path',async t=>{
    const args = mode === 'default' ? ['--port','51935'] : ['--pfad',basis,'--port',mode==='dev'?'51936':'51935']
    const {server,url} = await (mode==='dev'?vorschau(args):starten([root,...args]))
    assert.equal(new URL(url).pathname, mode === 'default' ? '/plus-one/' : basis)
    t.after(()=>new Promise(resolve=>server.close(resolve)))
    for(const n of ['', 'projektpfad.js', 'anfang/vorraum.js','quellen/index.html',
      'belegung/de/en/dist/spiel.js', 'belegung/us/de/dist/spiel.js', 'musik/katalog.json']) {
      const r=await fetch(url+n)
      assert.equal(r.status,200,n)
      assert(Buffer.from(await r.arrayBuffer()).equals(readFileSync(join(root,n||'index.html'))),n)
    }
    for (const n of ['src/spiel/spiel.js','web/index.html','.git/config','.github/workflows/pages.yml','package.json','README.md','anything.djstand'])
      assert.equal((await fetch(url+n)).status,404,n)
    for (const n of ['ton/stuecke/ai-chous/mix.ogg','dist/spiel.js']) {
      const expected=readFileSync(join(root,n))
      const r=await fetch(url+n,{headers:{Range:'bytes=123-255'}})
      assert.equal(r.status,206)
      assert.equal(r.headers.get('content-range'),'bytes 123-255/'+expected.length)
      assert(Buffer.from(await r.arrayBuffer()).equals(expected.subarray(123,256)))
      assert.equal((await fetch(url+n,{headers:{Range:'bytes='+expected.length+'-'}})).status,416)
    }
  })
}
