import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step } from '../public/engine.js'
import { config } from '../public/config.js'

const idle = { left: false, right: false, jump: false, kick: false }
const run = { ...idle, right: true, kick: true, jump: true }

function kickoff() {
  const game = createGame(17)
  for (let tick = 0; tick < 360; tick++) {
    assert.equal(game.phase, 'countdown')
    assert.equal(game.time, 180)
    step(game, idle)
  }
  assert.equal(game.phase, 'playing')
  assert.equal(game.time, 180)
  return game
}

test('simultaneous commands and one contact per kick', () => {
  const game = kickoff()
  const player = game.players[0]
  Object.assign(game.ball, { x: player.x + 48, y: 445, vx: 0, vy: 0 })
  const events = step(game, run)
  assert.ok(player.vx > 0 && player.vy < 0 && game.ball.vx > player.vx)
  for (let i = 0; i < 10; i++) {
    Object.assign(game.ball, { x: player.x + 48, y: player.y - 19, vx: 0, vy: 0 })
    events.push(...step(game, run))
  }
  assert.equal(events.filter(e => e.type === 'kick').length, 1)
})

for (const sign of [-1, 1]) {
  test('crossbar at full speed, side ' + sign, () => {
    const game = kickoff()
    Object.assign(game.ball, { x: 480 + sign * 330, y: 310, vx: sign * config.ball.maxSpeed, vy: 0 })
    const events = []
    for (let i = 0; i < 10; i++) events.push(...step(game, idle))
    assert.ok(events.some(e => e.type === 'bar'))
    assert.ok(game.ball.vx * sign < 0)
    assert.deepEqual(game.score, [0, 0])
  })

  test('single goal and clock freeze, side ' + sign, () => {
    const game = kickoff()
    Object.assign(game.ball, { x: 480 + sign * 360, y: 400, vx: sign * 900, vy: 0 })
    const events = []
    for (let i = 0; i < 12 && game.phase === 'playing'; i++) events.push(...step(game, idle))
    assert.equal(game.phase, 'goal')
    const time = game.time
    for (let i = 0; i < 800 && game.phase !== 'playing'; i++) {
      events.push(...step(game, run))
      assert.equal(game.time, time)
    }
    assert.equal(game.phase, 'playing')
    assert.equal(game.ball.x, 480)
    assert.equal(events.filter(e => e.type === 'goal').length, 1)
    assert.deepEqual(game.score, sign > 0 ? [1, 0] : [0, 1])
  })
}

for (const score of [[1, 0], [0, 1], [1, 1]]) {
  test('final score ' + score.join('-') + ' and clean restart', () => {
    const game = kickoff()
    // Isola o encerramento mantendo a bola no centro durante os 180 segundos.
    for (let i = 0; i < 21599; i++) {
      Object.assign(game.ball, { x: 480, y: 150, vx: 0, vy: 0 })
      step(game, idle)
    }
    assert.equal(game.phase, 'playing')
    game.score = [...score]
    const events = step(game, idle)
    assert.equal(game.phase, 'ended')
    assert.equal(game.time, 0)
    for (let i = 0; i < 120; i++) events.push(...step(game, run))
    assert.equal(events.filter(e => e.type === 'end').length, 1)
    assert.deepEqual(game.score, score)
    const fresh = createGame(17)
    assert.equal(fresh.phase, 'countdown')
    assert.deepEqual(fresh.score, [0, 0])
    assert.equal(fresh.time, 180)
    assert.deepEqual(game.score, score)
  })
}

function pursue(game, tick) {
  const dx = game.ball.x - game.players[0].x
  return { left: dx < 20, right: dx > 35, jump: tick % 123 === 0, kick: tick % 11 === 0 }
}

test('identical 60 s replay with ticks grouped at 24, 60 and 144 Hz', () => {
  function replay(rate) {
    const game = createGame(111)
    let tick = 0
    const events = []
    for (let frame = 1; frame <= 60 * rate; frame++) {
      while (tick < Math.floor(frame * 120 / rate)) {
        events.push(...step(game, pursue(game, tick++)))
      }
    }
    return { game, events }
  }
  const expected = replay(60)
  assert.deepEqual(replay(24), expected)
  assert.deepEqual(replay(144), expected)
})

function defend(game, tick) {
  const dx = Math.min(150, game.ball.x) - game.players[0].x
  return {
    left: dx < 20, right: dx > 35,
    jump: dx > 0 && dx < 85 && game.ball.y < 325,
    kick: tick % 2 === 0 && dx < 63
  }
}

test('full matches with stationary, pursuing and defensive opponents', t => {
  for (const strategy of [() => idle, pursue, defend]) {
    const scores = []
    const states = new Set()
    for (let seed = 1; seed <= 9; seed++) {
      const game = createGame(seed)
      let active = 0
      let goals = 0
      for (let tick = 0; tick < 72000 && game.phase !== 'ended'; tick++) {
        if (game.phase === 'playing') active++
        const events = step(game, strategy(game, tick))
        goals += events.filter(e => e.type === 'goal').length
        states.add(game.ai.state)
        const { x, y, vx, vy } = game.ball
        assert.ok(x >= 0 && x <= 960 && y >= 0 && y <= 464, 'seed ' + seed + ' tick ' + tick)
        assert.ok(Math.hypot(vx, vy) <= config.ball.maxSpeed + 1e-6)
        assert.ok(game.players[0].x < game.players[1].x)
      }
      assert.equal(game.phase, 'ended')
      assert.equal(active, 21600)
      assert.equal(goals, game.score[0] + game.score[1])
      scores.push(game.score.join('-'))
    }
    assert.ok(states.size >= 3)
    t.diagnostic((strategy.name || 'stationary') + ' ' + scores.join(', ') + ' states ' + [...states])
  }
})
