// Comprimentos em pixels lógicos, tempos em segundos e massas relativas.
export const config = {
  attributes: {
    speed: { min: .8, max: 1.2 },
    kick: { min: .88, max: 1.12 },
    jump: { min: .85, max: 1.15 }
  },
  match: { duration: 180, countdown: 3, restartCountdown: 1, goalCelebrationDuration: 1.4 },
  arena: { width: 960, floor: 464, goalDepth: 96, barY: 310, barRadius: 6, spawnX: 240, dropY: 290 },
  player: {
    moveSpeed: 315, acceleration: 2250, deceleration: 2850, airControl: .76,
    jumpForce: 645, gravity: 1630, mass: 6,
    headRadius: 32, headOffset: 68, bodyRadius: 19, bodyOffset: 20,
    kickOffset: 18, kickRange: 65, kickForce: 780, kickLift: .68,
    kickDuration: .19, kickWindow: .115, kickCooldown: .34
  },
  ball: {
    radius: 15, mass: 1, gravity: 1100, maxSpeed: 1200, restitution: .84,
    roofPush: 275, contestSpeed: 110,
    groundFriction: 1.45, airResistance: .12, stopBounce: 55, soundThreshold: 115,
    headBounce: .91, bodyBounce: .52, squeezeLift: 465
  },
  ai: {
    reactionTime: .17, decisionInterval: .105, predictionTime: .36,
    positioningError: 23, aggression: .62, kickAccuracy: .84,
    defendX: 748, jumpDistance: 94, jumpHeight: 120, tolerance: 13
  }
}

export const dt = 1 / 120

// O ponto neutro separa quatro intervalos inferiores de cinco superiores.
function multiplier(key, value) {
  const { min, max } = config.attributes[key]
  return value < 5 ? 1 - (5 - value) * (1 - min) / 4 : 1 + (value - 5) * (max - 1) / 5
}

export function playerStats(attributes) {
  if (!attributes) return config.player
  // Os getters mantêm o ajuste ao vivo das bases no painel de desenvolvimento.
  const stats = {}
  const mapping = { moveSpeed: 'speed', kickForce: 'kick', jumpForce: 'jump' }
  for (const key of Object.keys(config.player)) {
    const score = mapping[key]
    const factor = score ? multiplier(score, attributes[score]) : 1
    Object.defineProperty(stats, key, { enumerable: true, get: () => config.player[key] * factor })
  }
  return stats
}
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
