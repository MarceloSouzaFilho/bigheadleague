import { config, playerStats } from './config.js'

function player(side, character) {
  const { width, spawnX, floor } = config.arena
  return {
    side, facing: side ? -1 : 1, x: side ? width - spawnX : spawnX, y: floor,
    vx: 0, vy: 0, grounded: true, kickTime: 0, cooldown: 0, hit: false,
    jumpHeld: false, kickHeld: false, character, stats: playerStats(character?.attributes)
  }
}

export function round(pair = []) {
  const { width, dropY } = config.arena
  return {
    players: [player(0, pair[0]), player(1, pair[1])],
    ball: { x: width / 2, y: dropY, vx: 0, vy: 0 },
    ai: { state: 'Idle', wait: config.ai.reactionTime, input: {}, target: { x: width / 2, y: dropY } }
  }
}
