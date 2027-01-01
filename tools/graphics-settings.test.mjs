import test from 'node:test'
import assert from 'node:assert/strict'
import { anfang as menuStart } from '../web/kern/anfang.js'
import { anfang as gameStart } from '../src/spiel/kern/anfang.js'
import { Menue, leseStand } from '../web/anfang/menue.js'
import { kontext } from '../web/anfang/bild.js'
import { uebersetzer } from '../web/anfang/sprache.js'
import { Auskunft } from '../web/anfang/auskunft.js'

const choices = ['auto', 1920, 1600, 1440, 1280]
const invalid = [undefined, null, false, 0, '1600', 1366, 'AUTO', {}, [1920]]
const player = { id: 'guest', name: 'Resident' }
const guests = { aktiv: player.id, liste: [player] }
function load(start, device) {
  const data = { geraet: device, einstellungen: { bildbreite: 1280 } }
  return start({ gaeste: guests, mensch: player, lies: key => data[key] })
}

test('menu and game accept only supported device presets and default to Auto', () => {
  for (const start of [menuStart, gameStart]) {
    assert.equal(load(start).einstellungen.bildbreite, 'auto')
    for (const bildbreite of [...choices, ...invalid]) {
      const expected = choices.includes(bildbreite) ? bildbreite : 'auto'
      assert.equal(load(start, { bildbreite }).einstellungen.bildbreite, expected)
      assert.equal(leseStand({ einstellungen: { bildbreite } }).einstellungen.bildbreite, expected)
    }
  }
})

test('graphics controls cycle both ways with localized labels and an Auto hint', () => {
  for (const [sprache, title, labels] of [
    ['en', '3D graphics', ['Auto', 'Native · 1920', 'Standard · 1600', 'Compact · 1440', 'Low · 1280']],
    ['de', '3D-Bild', ['Auto', 'Nativ · 1920', 'Standard · 1600', 'Kompakt · 1440', 'Sparsam · 1280']]
  ]) {
    const menu = new Menue(undefined, null, { sprache })
    menu.auf('einstellungen')
    menu.markieren('bildbreite')
    for (const [index, value] of choices.entries()) {
      assert.equal(menu.v.bildbreite, value)
      assert.equal(menu.marke.text, title)
      assert.equal(menu.marke.info, labels[index])
      assert.equal(kontext(menu, uebersetzer(sprache)).includes('30 FPS'), value === 'auto')
      assert.deepEqual(menu.taste('ArrowRight'), { stelle: 'bildbreite', wert: choices[(index + 1) % choices.length] })
    }
    assert.equal(menu.taste('ArrowLeft').wert, 1280)
    assert.equal(menu.klick('bildbreite', 1).wert, 'auto')
  }
})

test('manual choices and Auto persist on the device without changing other preferences', async () => {
  let device = { layout: 'us' }
  const api = new Auskunft({ hole: async (url, options) => {
    if (url === '/spieler') return Response.json(guests)
    if (url === '/stand/anfang') return Response.json(load(menuStart, device))
    assert.equal(url, '/stand/geraet')
    if (options.method === 'POST') device = JSON.parse(options.body)
    return Response.json(device)
  } })
  await api.lade()
  for (const bildbreite of [1920, 1600, 1440, 1280, 'auto']) {
    await api.stelle('bildbreite', bildbreite)
    assert.equal(api.fehler, null)
    assert.deepEqual(device, { layout: 'us', bildbreite })
    const { stand } = await api.lade()
    assert.equal(new Menue(stand).v.bildbreite, bildbreite)
    assert.equal(load(gameStart, device).einstellungen.bildbreite, bildbreite)
    for (const bad of invalid) assert.equal(api.stelle('bildbreite', bad), undefined)
  }
})
