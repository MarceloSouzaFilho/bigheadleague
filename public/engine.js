import { config, dt } from './config.js'
import { round } from './entities.js'
import { decide } from './ai.js'
import { simulate } from './physics.js'

export function createGame(seed = Date.now(), pair) {
  if (pair !== undefined && (!Array.isArray(pair) || pair.length !== 2 ||
    pair[0]?.active !== true || pair[1]?.active !== true)) throw new Error('Invalid active pair')
  return {
    ...round(pair), seed: seed >>> 0, phase: 'countdown', timer: config.match.countdown,
    time: config.match.duration, scorer: null, score: [0, 0]
  }
}

// Quantizar a cada passo evita um quadro extra por arredondamento.
const tick = seconds => Math.max(0, Math.round(seconds / dt) - 1) * dt

export function step(game, input = {}) {
  const events = []
  function emit(type, entity = game.ball, side = entity.side ?? null) {
    if (!events.some(e => e.type === type && e.side === side)) {
      events.push({ type, x: entity.x, y: entity.y, side })
    }
  }
  if (game.phase === 'ended') return events
  if (game.phase !== 'playing') {
    game.timer = tick(game.timer)
    if (game.timer === 0) {
      if (game.phase === 'goal') {
        const pair = game.players.map(player => player.character)
        Object.assign(game, round(pair), { phase: 'countdown', timer: config.match.restartCountdown, scorer: null })
      } else {
        game.phase = 'playing'
        emit('start')
      }
    }
    return events
  }
  const side = simulate(game, input, decide(game), emit)
  game.time = tick(game.time)
  // Um gol no último passo vale antes do apito final.
  if (side !== null) {
    game.score[side]++
    game.scorer = side
    game.phase = 'goal'
    game.timer = config.match.goalCelebrationDuration
    emit('goal', game.ball, side)
  }
  if (!game.time) {
    game.phase = 'ended'
    game.timer = 0
    emit('end')
  }
  return events
}
