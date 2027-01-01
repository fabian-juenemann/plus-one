import test from 'node:test'
import assert from 'node:assert/strict'
import { Bildautomatik, sichtbreite } from '../src/spiel/bild/aufloesung.js'

function display(w = 1920, h = 1200, dpr = 1) {
  return { innerWidth: w, innerHeight: h, devicePixelRatio: dpr, document: { hidden: false } }
}
function setup(screen = display()) {
  const auto = new Bildautomatik(screen)
  let t = 0
  function frames(n, duration = 1000 / 30, cpu = 7, loading = false) {
    for (let i = 0; i < n; i++) {
      auto.cpu = cpu
      const w = auto.bild(t += duration, duration, 1000 / 60, loading)
      assert.equal(w % 16, 0)
      assert.ok(w >= Math.min(960, auto.max) && w <= auto.max)
    }
    return auto.breite
  }
  return { auto, screen, frames }
}

test('complete 8:5 camera frame fits the physical viewport with even render dimensions', () => {
  for (const [w,h,dpr,expected] of [
    [1920,1080,1,1728], [1920,1200,1,1920], [3440,1080,1,1728],
    [1280,720,1,1152], [960,540,2,1728], [1024,768,1.25,1280],
    [3840,2160,2,1920], [800,1200,1,800], [375,812,1,640],
    [0,1080,1,1600], [NaN,1080,2,1600], [1920,1080,Infinity,1728]
  ]) assert.equal(sichtbreite(display(w,h,dpr)),expected)
})

test('dragging a window does not allocate a new frame at each intermediate size', () => {
  const { screen, frames } = setup()
  for (let h = 1100; h > 700; h -= 20) {
    screen.innerHeight = h
    assert.equal(frames(5), 1920)
  }
  assert.equal(frames(16), 1152)
  screen.devicePixelRatio = 2
  assert.equal(frames(16), 1920)
})

test('single stalls, background tabs, loading and slow CPU work do not lower resolution', () => {
  const { auto, screen, frames } = setup()
  frames(50)
  assert.equal(frames(1, 150), 1920)
  assert.equal(frames(50), 1920)
  screen.document.hidden = true
  assert.equal(frames(70, 60), 1920)
  screen.document.hidden = false
  assert.equal(frames(20, 100, 4, true), 1920)
  assert.equal(frames(6, 800), 1920)
  assert.equal(frames(70, 50, 49), 1920)
  auto.neuerRaum()
  assert.equal(frames(10, 70), 1920)
})

test('persistent frame pressure reduces pixels, then sustained headroom restores them', () => {
  const { frames, screen } = setup(display(1600,1000))
  frames(60)
  const reduced = frames(10, 50)
  assert.ok(reduced < 1600)
  screen.innerWidth = 1920
  screen.innerHeight = 1200
  assert.equal(frames(18), reduced)
  assert.equal(frames(220), 1920)
})

test('small windows do not upscale beyond the display budget', () => {
  const { frames } = setup(display(800, 600))
  assert.equal(frames(180, 62), 800)
  assert.equal(frames(240), 800)
})
