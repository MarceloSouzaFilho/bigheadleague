import { config, dt, clamp } from './config.js'

// A semente pertence à partida para permitir reproduzir uma jogada.
function random(game) {
  game.seed = (Math.imul(game.seed, 1664525) + 1013904223) >>> 0
  return game.seed / 4294967296
}

export function decide(game) {
  const { ai, players: [, p], ball: b } = game
  const { ai: level, arena, ball } = config
  ai.wait -= dt
  if (ai.wait > 0) return ai.input
  ai.wait = level.decisionInterval + random(game) * level.reactionTime * .5
  const t = Math.min(level.predictionTime, Math.abs(p.x - b.x) / (Math.abs(b.vx) + p.stats.moveSpeed))
  const error = (random(game) * 2 - 1) * level.positioningError
  const x = clamp(b.x + b.vx * t + error, arena.goalDepth, arena.width - arena.goalDepth)
  const y = Math.min(arena.floor - ball.radius, b.y + b.vy * t + ball.gravity * t * t / 2)
  ai.target = { x, y }

  const behind = b.x > p.x
  const high = arena.floor - y > level.jumpHeight
  const threat = b.vx > p.stats.moveSpeed
  const retreat = x < arena.width / 2 && b.vx < 0 && random(game) > level.aggression
  let destination = x + p.stats.bodyRadius * 1.5
  ai.state = 'Attack'
  if (behind || retreat) {
    destination = behind ? arena.width - arena.goalDepth : level.defendX
    ai.state = 'Recover'
  } else if (threat) {
    destination = Math.max(destination, level.defendX)
    ai.state = 'Defend'
  } else if (high) {
    ai.state = 'Intercept'
  }
  // Estime o alcance de cada personagem sem alterar a física da bola.
  const jumpRise = p.stats.jumpForce ** 2 / (2 * p.stats.gravity)
  const reachable = y > arena.floor - p.stats.headOffset - jumpRise - ball.radius
  const jump = p.grounded && high && reachable && Math.abs(x - p.x) < level.jumpDistance
  const kick = !behind && !p.cooldown && Math.hypot(p.x - b.x, p.y - p.stats.kickOffset - b.y)
    <= p.stats.kickRange && random(game) < level.kickAccuracy
  if (jump) ai.state = 'Jump'
  if (kick) ai.state = 'Shoot'
  ai.input = { left: destination < p.x - level.tolerance, right: destination > p.x + level.tolerance, jump, kick }
  return ai.input
}
