import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step } from '../public/engine.js'

function setup(x, y) {
  const g = createGame(12)
  g.phase = 'playing'
  Object.assign(g.ball, { x, y })
  return g
}

test('kick checks front and range', () => {
  for (const dx of [-50, 65, 66]) {
    const g = setup(240 + dx, 446)
    assert.equal(step(g, { kick: true }).some(e => e.type === 'kick'), dx === 65)
  }
})

test('moving body and jumping head transfer momentum', () => {
  function hit(y, input) {
    const g = setup(y === 349 ? 240 : 274, y)
    step(g, input)
    return g.ball
  }
  assert.ok(hit(444, { right: true }).vx > hit(444, {}).vx)
  assert.ok(hit(349, { jump: true }).vy < hit(349, {}).vy)
})

test('goal on final tick precedes end', () => {
  const g = setup(880, 400)
  g.time = 1 / 120
  assert.deepEqual(step(g).map(e => e.type), ['goal', 'end'])
  assert.deepEqual(g.score, [1, 0])
  assert.deepEqual(step(g), [])
})

test('ball rolls back off the net', () => {
  const g = setup(18, 289)
  for (let i = 0; i < 160; i++) step(g)
  assert.ok(g.ball.x > 96)
})

test('squeezed ball escapes', () => {
  const g = setup(480, 449)
  g.players[0].x = 448
  g.players[1].x = 512
  step(g)
  assert.ok(g.ball.y < 364)
  assert.ok(g.ball.vy < 0)
})
