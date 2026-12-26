import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateCatalog, resolvePair } from '../public/catalog.js'
import { loadCatalog, remember, lastPair } from '../public/repository.js'
import { preview, player } from '../public/sprites.js'
import { createGame, step } from '../public/engine.js'

const read = name => JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url), 'utf8'))
const components = read('components')
const original = read('characters')
const appearance = Object.fromEntries(Object.entries(components).map(([k, ids]) => [k, ids[0]]))
for (const color of ['skin', 'hair', 'eye', 'beard', 'primary', 'secondary', 'shorts', 'socks', 'boots']) {
  appearance[color + 'Color'] = '#123456'
}
const roster = () => ({
  schemaVersion: 1,
  characters: Array.from({length: 64}, (_, i) => ({
    id: 'id-' + i, name: 'Test ' + i, active: i % 3 !== 2,
    attributes: { speed: 5, kick: 5, jump: 5 }, appearance: { ...appearance }
  }))
})

test('official JSON plus offline catalog and read errors', async () => {
  validateCatalog(original, components)
  const data = roster()
  const files = { 'data-characters': JSON.stringify(data), 'data-components': JSON.stringify(components) }
  globalThis.document = { getElementById: id => ({ textContent: files[id] }) }
  try {
    assert.deepEqual((await loadCatalog()).data, data)
    files['data-characters'] = '{'
    await assert.rejects(loadCatalog(), SyntaxError)
    files['data-characters'] = JSON.stringify({ ...data, schemaVersion: 2 })
    await assert.rejects(loadCatalog(), /schemaVersion/)
  } finally {
    delete globalThis.document
  }
})

test('reject duplicate IDs, invalid styles, colors, ratings and activation', () => {
  for (const change of [
    c => { c.id = 'id-1' }, c => { c.active = 1 },
    c => { c.appearance.beard = 'missing' }, c => { c.appearance.eyeColor = '#abc' },
    c => { c.attributes.speed = 0 }, c => { c.attributes.jump = 11 },
    c => { c.attributes.kick = 5.1 }
  ]) {
    const data = roster()
    change(data.characters[0])
    assert.throws(() => validateCatalog(data, components))
  }
})

test('saved pair after deletion, deactivation, corruption and storage denial', () => {
  const data = roster()
  const active = () => data.characters.filter(c => c.active)
  const stored = new Map()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const storage = { getItem: k => stored.get(k), setItem: (k, v) => stored.set(k, v) }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  try {
    remember(['id-63', 'id-60'])
    assert.deepEqual(lastPair(active()), ['id-63', 'id-60'])
    data.characters.pop()
    assert.deepEqual(lastPair(active()), ['id-0', 'id-60'])
    data.characters[60].active = false
    assert.throws(() => resolvePair(data, ['id-0', 'id-60']))
    assert.deepEqual(lastPair(active()), ['id-0', 'id-1'])
    data.characters.length = 1
    assert.deepEqual(lastPair(active()), ['id-0', 'id-0'])
    data.characters.length = 0
    assert.throws(() => resolvePair(data, lastPair(active())))
    localStorage.getItem = () => '{'
    assert.deepEqual(lastPair(roster().characters.filter(c => c.active)), ['id-0', 'id-1'])
    localStorage.getItem = localStorage.setItem = () => { throw Error('blocked') }
    remember(['id-3', 'id-4'])
    assert.deepEqual(lastPair(roster().characters.filter(c => c.active)), ['id-0', 'id-1'])
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})

// Raster mínimo para verificar pixels visíveis após a composição das camadas.
function raster() {
  const pixels = new Uint32Array(48 * 64)
  let x = 0, y = 0, dir = 1
  const ctx = {
    save() {}, restore() {}, clearRect() { pixels.fill(0) },
    translate(dx, dy) { x += dir * dx; y += dy },
    scale(sx, sy) { dir *= sx; assert.equal(sy, 1) },
    fillRect(dx, dy, w, h) {
      const start = x + dir * dx - (dir < 0 ? w : 0)
      const top = y + dy
      assert.ok(start >= 0 && start + w <= 48 && top >= 0 && top + h <= 64)
      assert.match(this.fillStyle, /^#[\da-f]{6}$/i)
      const color = Number.parseInt(this.fillStyle.slice(1), 16) + 1
      for (let line = top; line < top + h; line++) {
        pixels.fill(color, line * 48 + start, line * 48 + start + w)
      }
    }
  }
  return { width: 48, height: 64, getContext: () => ctx, pixels }
}

function render(c, animation = 'idle', facing = 1, t = .15) {
  const canvas = raster()
  preview(canvas, c, animation, facing, t)
  return canvas.pixels.join()
}

test('all component options have distinct visible pixels', () => {
  const c = roster().characters[0]
  for (const [key, choices] of Object.entries(components)) {
    const frames = choices.map(id => render({ ...c, appearance: { ...appearance, [key]: id } }))
    assert.equal(new Set(frames).size, choices.length, key)
  }
})

test('each color applies independently to the visible sprite', () => {
  const c = roster().characters[0]
  c.appearance.beard = 'full'
  const reference = render(c)
  for (const key of Object.keys(appearance).filter(k => k.endsWith('Color'))) {
    const recolored = render({ ...c, appearance: { ...c.appearance, [key]: '#fee134' } })
    assert.ok(recolored !== reference, key)
  }
})

test('all styles stay on canvas in motion, victory and defeat', () => {
  const c = roster().characters[0]
  for (const [key, values] of Object.entries(components)) {
    for (const value of values) {
      const character = { ...c, appearance: { ...appearance, [key]: value } }
      for (const facing of [-1, 1]) {
        for (const mode of ['idle', 'run', 'kick', 'jump', 'goal']) {
          for (const t of [.15, .5, .69]) render(character, mode, facing, t)
        }
        for (const mood of ['win', 'loss']) {
          const image = raster()
          const p = { character, x: 24, y: 62, grounded: true, vx: 0, vy: 0, facing }
          player(image.getContext(), p, facing < 0 ? 1 : 0, .19, 1, mood)
          assert.ok(image.pixels.some(Boolean))
        }
      }
    }
  }
})

test('animation previews and both game orientations use matching idle pixels', () => {
  for (const c of [...original.characters, roster().characters[0]]) {
    for (const facing of [1, -1]) {
      const image = raster()
      const p = { character: c, x: 24, y: 62, grounded: true, vx: 0, vy: 0, facing }
      player(image.getContext(), p, facing < 0 ? 1 : 0, .15, 1, '')
      assert.equal(render(c, 'idle', facing), image.pixels.join())
      const modes = ['idle', 'run', 'jump', 'kick', 'goal']
      assert.equal(new Set(modes.map(mode => render(c, mode, facing))).size, modes.length)
      for (const mode of modes) render(c, mode, facing, .5)
    }
  }
})

test('mirror kit and ratings survive all goals, match end and replay', () => {
  const data = roster()
  data.characters[0].attributes = { speed: 1, kick: 10, jump: 9 }
  const snapshot = structuredClone(data)
  const ids = ['id-0', 'id-0']
  const pair = resolvePair(data, ids)
  assert.notEqual(render(pair[0]), render(pair[1]))
  const game = createGame(87, pair)
  const initial = structuredClone(game.players)
  let restarts = 0
  for (let i = 0; i < 72000 && game.phase !== 'ended'; i++) {
    const phase = game.phase
    step(game, { right: i % 180 < 100, kick: i % 57 === 0, jump: i % 117 === 0 })
    if (phase === 'goal' && game.phase === 'countdown') {
      restarts++
      assert.deepEqual(game.players, initial)
    }
  }
  assert.equal(game.phase, 'ended')
  assert.ok(restarts > 0)
  assert.deepEqual(createGame(88, resolvePair(data, ids)).players, initial)
  assert.deepEqual(data, snapshot)
})
