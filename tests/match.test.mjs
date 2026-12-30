import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step } from '../public/engine.js'
import { config } from '../public/config.js'
import { football } from '../public/sprites.js'
import { draw } from '../public/art.js'

function start() {
  const game = createGame(61)
  assert.equal(game.time, 90)
  for (let i = 0; i < 360; i++) step(game)
  assert.equal(game.phase, 'playing')
  assert.equal(game.time, 90)
  return game
}

function finishShot(game, side) {
  // A borda traseira cruza a linha neste passo, sem risco de contato com um jogador.
  const sign = side ? -1 : 1
  Object.assign(game.ball, { x: 480 + sign * 395, y: 402, vx: sign * 840, vy: 0 })
  return step(game)
}

test('consecutive goals leave 90 seconds minus two ticks, restart clears the celebration', () => {
  const game = start()
  for (const side of [0, 1]) {
    const events = finishShot(game, side)
    assert.deepEqual(events.filter(e => e.type === 'goal').map(e => e.side), [side])
    assert.equal(game.phase, 'goal')
    const time = game.time
    assert.ok(Math.abs(time - (90 - (side + 1) / 120)) < 1e-10)
    const fresh = createGame(61)
    assert.deepEqual(fresh.score, [0, 0])
    assert.equal(fresh.scorer, null)
    assert.equal(fresh.phase, 'countdown')
    assert.equal(fresh.time, 90)
    for (let i = 0; i < 288; i++) {
      assert.ok(!step(game).some(e => e.type === 'goal'))
      assert.equal(game.time, time)
    }
    assert.equal(game.phase, 'playing')
    assert.equal(game.scorer, null)
  }
  assert.deepEqual(game.score, [1, 1])
})

test('a goal on the last playable tick breaks the tie before the unique final whistle', () => {
  for (const side of [0, 1]) {
    const game = start()
    for (let i = 0; i < 10799; i++) {
      Object.assign(game.ball, { x: 480, y: 120, vx: 0, vy: 0 })
      step(game)
    }
    assert.equal(game.time, 1 / 120)
    assert.deepEqual(game.score, [0, 0])
    const events = finishShot(game, side)
    assert.deepEqual(events.filter(e => ['goal', 'end'].includes(e.type)).map(e => e.type), ['goal', 'end'])
    assert.equal(game.time, 0)
    assert.equal(game.phase, 'ended')
    assert.equal(game.score[side], 1)
    for (let i = 0; i < 240; i++) assert.deepEqual(step(game, { kick: true }), [])
    assert.equal(game.score[side], 1)
  }
})

test('match duration comes from a single config value, independent of countdown', () => {
  const original = config.match.duration
  try {
    config.match.duration = 2
    const game = createGame(21)
    for (let i = 0; i < 599; i++) {
      Object.assign(game.ball, { x: 480, y: 120, vx: 0, vy: 0 })
      step(game)
    }
    assert.equal(game.phase, 'playing')
    assert.equal(game.time, 1 / 120)
    assert.ok(step(game).some(e => e.type === 'end'))
    assert.equal(game.phase, 'ended')
    assert.equal(createGame(21).time, 2)
  } finally {
    config.match.duration = original
  }
})

test('ball rotation changes the panels without changing the 30 px outline', () => {
  const views = new Set()
  let mask
  assert.equal(config.ball.radius, 15)
  for (let i = -32; i < 32; i++) {
    const pixels = new Uint32Array(900)
    const c = {
      fillRect(x, y, w, h) {
        assert.ok(x >= 0 && y >= 0 && x + w <= 30 && y + h <= 30)
        for (let j = y; j < y + h; j++) {
          pixels.fill(1 + parseInt(this.fillStyle.slice(1), 16), 30 * j + x, 30 * j + x + w)
        }
      }
    }
    football(c, 15, 15, 15 / 8, i * Math.PI / 32)
    mask ??= pixels.map(Boolean)
    assert.deepEqual(pixels.map(Boolean), mask)
    assert.ok(mask[15] && mask[885] && mask[450] && mask[479])
    views.add(pixels.join())
  }
  assert.equal(views.size, 64)
})

test('the crowd resets after a goal, restart, reduced motion or leaving the game', () => {
  // Captura a superfície do estádio antes das camadas de jogadores e partículas.
  const gradient = () => ({ addColorStop() {} })
  let count = 0
  let current
  globalThis.document = {
    createElement() {
      count++
      const ctx = {
        createLinearGradient: gradient, createRadialGradient: gradient,
        drawImage() { this.calls = 0 },
        fillRect() { this.calls++ }, calls: 0
      }
      return { getContext: () => ctx }
    }
  }
  const canvas = { save() {}, restore() {}, drawImage(surface) { current = surface } }
  const game = start()
  game.time = 1 / 120
  const events = finishShot(game, 0)
  const snapshot = structuredClone(game)
  try {
    draw(canvas, game, 0)
    const calm = current
    draw(canvas, game, 1, events)
    draw(canvas, game, 1.3)
    assert.notEqual(current, calm)
    const cheering = current
    const calls = cheering.getContext().calls
    draw(canvas, game, 2.3)
    assert.equal(current, cheering)
    assert.ok(current.getContext().calls < calls)
    draw(canvas, game, 2.5)
    assert.equal(current, calm)
    draw(canvas, game, 3, events)
    draw(canvas, game, 3.2, [], false, true)
    assert.equal(current, calm)
    draw(canvas, game, 4, events)
    draw(canvas, createGame(71), 4.3)
    assert.equal(current, calm)
    draw(canvas, game, 5, events)
    draw(canvas, game, 5.1, [], true)
    draw(canvas, game, 5.2)
    assert.equal(current, calm)
    const allocated = count
    for (let i = 0; i < 100; i++) {
      draw(canvas, game, 7 + i * 2, events)
      draw(canvas, game, 7.4 + i * 2)
      assert.equal(current, cheering)
    }
    assert.equal(count, allocated)
    assert.deepEqual(game, snapshot)
  } finally {
    delete globalThis.document
  }
})
