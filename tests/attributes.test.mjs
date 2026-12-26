import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { config } from '../public/config.js'
import { createGame, step } from '../public/engine.js'
import { decide } from '../public/ai.js'
import { validateCatalog, resolvePair } from '../public/catalog.js'

const read = name => JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url), 'utf8'))
const components = read('components')
const id = 'fixture'
const appearance = Object.fromEntries(Object.entries(components).map(([key, values]) => [key, values[0]]))
for (const key of ['skin', 'eye', 'hair', 'beard', 'primary', 'secondary', 'shorts', 'socks', 'boots']) {
  appearance[key + 'Color'] = '#112233'
}
const catalog = validateCatalog({ schemaVersion: 1, characters: [
  { id, name: 'Test', active: true, appearance, attributes: { speed: 5, kick: 5, jump: 5 } }
] }, components)

function match(level) {
  const pair = resolvePair(catalog, [id, id])
  for (const item of pair) item.attributes = { speed: level, kick: level, jump: level }
  const game = createGame(5, pair)
  game.phase = 'playing'
  return game
}

test('neutral ratings preserve baseline simulation and live tuning', () => {
  const baseline = createGame(5)
  baseline.phase = 'playing'
  const game = match(5)
  assert.deepEqual(game.players[0].stats, config.player)
  for (let tick = 0; tick < 3200; tick++) {
    const input = { right: tick % 300 < 120, jump: tick % 125 === 0, kick: tick % 80 === 0 }
    assert.deepEqual(step(game, input), step(baseline, input))
    assert.deepEqual(game.ball, baseline.ball)
  }
  const speed = config.player.moveSpeed
  try {
    config.player.moveSpeed = 270
    assert.equal(game.players[0].stats.moveSpeed, 270)
  } finally {
    config.player.moveSpeed = speed
  }
})

test('each point increases running speed, shot velocity and jump height', () => {
  let previous = [0, 0, 0]
  for (let level = 1; level <= 10; level++) {
    const game = match(level)
    const player = game.players[0]
    Object.assign(game.ball, { x: player.x + 50, y: player.y - 18 })
    step(game, { kick: true })
    const shot = game.ball.vx
    let height = 0
    for (let t = 0; t < 65; t++) {
      step(game, { right: true, jump: t === 0 })
      height = Math.max(height, config.arena.floor - player.y)
    }
    const result = [player.vx, shot, height]
    assert.ok(result.every((value, i) => value > previous[i]))
    previous = result
  }
})

test('AI avoids jumps beyond its own reach', () => {
  for (const level of [1, 10]) {
    const game = match(level)
    game.ai.wait = 0
    Object.assign(game.ball, { x: game.players[1].x, y: 245 })
    assert.equal(decide(game).jump, level === 10)
  }
})

test('records reject unexpected or unsafe fields', () => {
  for (const name of [' ', '\n', '<script>', 'a'.repeat(25)]) {
    const item = { ...catalog.characters[0], name }
    assert.throws(() => validateCatalog({ schemaVersion: 1, characters: [item] }, components))
  }
  assert.throws(() => validateCatalog({ ...catalog, extra: 1 }, components))
})
