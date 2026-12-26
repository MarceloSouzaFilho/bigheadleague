import { config, clamp, dt } from './config.js'

function move(p, input, emit) {
  const s = p.stats
  const target = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * s.moveSpeed
  const change = (target ? s.acceleration : s.deceleration) * dt * (p.grounded ? 1 : s.airControl)
  p.vx += clamp(target - p.vx, -change, change)
  p.kickTime = Math.max(0, p.kickTime - dt)
  p.cooldown = Math.max(0, p.cooldown - dt)
  if (input.jump && !p.jumpHeld && p.grounded) {
    p.vy = -s.jumpForce
    p.grounded = false
    emit('jump', p)
  }
  if (input.kick && !p.kickHeld && !p.cooldown) {
    p.kickTime = s.kickDuration
    p.cooldown = s.kickCooldown
    p.hit = false
  }
  p.jumpHeld = !!input.jump
  p.kickHeld = !!input.kick
  const { floor, width, goalDepth } = config.arena
  p.x = clamp(p.x + p.vx * dt, goalDepth, width - goalDepth)
  p.vy += s.gravity * dt
  p.y = Math.min(floor, p.y + p.vy * dt)
  if (p.y === floor) {
    if (!p.grounded) emit('land', p)
    p.grounded = true
    p.vy = 0
  }
}

function separate(a, b, ball) {
  const { goalDepth, width } = config.arena
  const gap = a.stats.headRadius + b.stats.headRadius
  if (b.x - a.x >= gap) return
  // Em empate de forças, dê prioridade a quem tenta voltar à bola.
  const retreat = ball.x < a.x - gap && b.vx < 0 ? -1 : ball.x > b.x + gap && a.vx > 0 ? 1 : 0
  const shift = retreat * config.ball.contestSpeed * dt
  const mid = clamp((a.x + b.x) / 2 + shift, goalDepth + gap / 2, width - goalDepth - gap / 2)
  a.x = mid - gap / 2
  b.x = mid + gap / 2
  a.vx = b.vx = (a.vx + b.vx) / 2
}

function kick(b, p, emit) {
  const s = p.stats
  const dx = (b.x - p.x) * p.facing
  const dy = p.y - s.kickOffset - b.y
  if (p.hit || p.kickTime <= 0 || p.kickTime < s.kickDuration - s.kickWindow ||
      dx < 0 || Math.hypot(dx, dy) > s.kickRange) return
  const force = s.kickForce / config.ball.mass
  b.vx = p.facing * force + p.vx * .36
  b.vy = -force * (s.kickLift + dy / s.kickRange * .32) + p.vy * .25
  p.hit = true
  emit('kick', p)
}

function contact(b, x, y, radius, elasticity, emit, p) {
  const dx = b.x - x
  const dy = b.y - y
  const distance = Math.hypot(dx, dy)
  const overlap = radius + config.ball.radius - distance
  if (overlap <= 0) return false
  const nx = distance ? dx / distance : 0
  const ny = distance ? dy / distance : -1
  b.x += nx * overlap
  b.y += ny * overlap
  const speed = (b.vx - (p?.vx ?? 0)) * nx + (b.vy - (p?.vy ?? 0)) * ny
  if (speed < 0) {
    const impulse = -(1 + elasticity) * speed / (p ? 1 + config.ball.mass / p.stats.mass : 1)
    b.vx += nx * impulse
    b.vy += ny * impulse
    if (-speed > config.ball.soundThreshold) emit(p ? 'bounce' : 'bar', b)
  }
  return true
}

function collidePlayer(b, p, emit) {
  const s = p.stats
  const body = contact(b, p.x, p.y - s.bodyOffset, s.bodyRadius, config.ball.bodyBounce, emit, p)
  const head = contact(b, p.x, p.y - s.headOffset, s.headRadius, config.ball.headBounce, emit, p)
  return head || body
}

function bounds(b, emit, h) {
  const { width, floor } = config.arena
  const { radius: r, restitution, stopBounce, groundFriction, soundThreshold } = config.ball
  if (b.x < r || b.x > width - r) {
    b.vx = (b.x < r ? 1 : -1) * Math.abs(b.vx) * restitution
    b.x = clamp(b.x, r, width - r)
  }
  if (b.y < r) {
    b.y = r
    b.vy = Math.abs(b.vy) * restitution
  }
  if (b.y >= floor - r) {
    if (b.vy > soundThreshold) emit('bounce', b)
    b.y = floor - r
    if (b.vy > 0) b.vy = b.vy < stopBounce ? 0 : -b.vy * restitution
    b.vx *= Math.exp(-groundFriction * h)
  }
}

export function simulate(game, human, cpu, emit) {
  const { players: [a, c], ball: b } = game
  const { arena, ball } = config
  move(a, human, emit)
  move(c, cpu, emit)
  separate(a, c, b)
  kick(b, a, emit)
  kick(b, c, emit)
  // Cada subpasso percorre no máximo um terço do raio.
  const count = Math.ceil(ball.maxSpeed * dt * 3 / ball.radius)
  const h = dt / count
  for (let i = 0; i < count; i++) {
    b.vx *= Math.exp(-ball.airResistance * h)
    b.vy += ball.gravity * h
    limit(b)
    b.x += b.vx * h
    b.y += b.vy * h
    const left = collidePlayer(b, a, emit)
    const right = collidePlayer(b, c, emit)
    // Sem espaço entre duas cabeças, desvie a bola para cima da disputa.
    if (left && right && b.x > a.x && b.x < c.x) {
      b.x = (a.x + c.x) / 2
      b.y = Math.min(a.y, c.y) - a.stats.headOffset - a.stats.headRadius - ball.radius
      b.vy = -ball.squeezeLift
      b.vx = (a.vx + c.vx) / 2
    }
    const x = b.x < arena.width / 2 ? Math.min(b.x, arena.goalDepth) : Math.max(b.x, arena.width - arena.goalDepth)
    if (contact(b, x, arena.barY, arena.barRadius, ball.restitution, emit) && b.y < arena.barY && b.x === x) {
      // Simula a inclinação da rede para devolver bolas paradas.
      b.vx += Math.sign(arena.width / 2 - x) * ball.roofPush * h
    }
    bounds(b, emit, h)
    limit(b)
    if (b.y >= arena.barY + ball.radius) {
      if (b.x + ball.radius <= arena.goalDepth) return 1
      if (b.x - ball.radius >= arena.width - arena.goalDepth) return 0
    }
  }
  return null
}

function limit(b) {
  const ratio = Math.hypot(b.vx, b.vy) / config.ball.maxSpeed
  if (ratio > 1) {
    b.vx /= ratio
    b.vy /= ratio
  }
}
