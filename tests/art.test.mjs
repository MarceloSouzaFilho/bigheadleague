import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { player } from '../public/sprites.js'

const styles = JSON.parse(readFileSync(new URL('../public/components.json', import.meta.url)))
const colors = {
  hairColor: '#204080', beardColor: '#804020', eyeColor: '#138750', skinColor: '#ad654e',
  primaryColor: '#6820c0', secondaryColor: '#ffc63d', socksColor: '#fefaff',
  shortsColor: '#1f2140', bootsColor: '#fb3043'
}

// O espelho é desfeito ao gravar a matriz, para comparar os mesmos pontos da figura.
function frame(appearance, facing, movement = {}, t = .15) {
  const pixels = new Uint32Array(48 * 64)
  let x = 0, y = 0, sign = 1
  const ctx = {
    save() {}, restore() {},
    scale(sx, sy) {
      assert.equal(sy, 1)
      sign *= sx
    },
    translate(dx, dy) {
      x += dx * sign
      y += dy
    },
    fillRect(dx, dy, w, h) {
      const left = x + sign * dx - (sign < 0 ? w : 0)
      const top = y + dy
      if (left < 0 || left + w > 48 || top < 0 || top + h > 64) {
        assert.fail('Outside cell ' + JSON.stringify({ appearance, left, top, w, h }))
      }
      const col = facing === 1 ? left : 48 - left - w
      const value = 1 + Number.parseInt(this.fillStyle.slice(1), 16)
      for (let row = top; row < top + h; row++) {
        pixels.fill(value, row * 48 + col, row * 48 + col + w)
      }
    }
  }
  const p = { x: 24, y: 62, facing, character: { appearance }, vx: 0, vy: 0, grounded: true, ...movement }
  player(ctx, p, facing > 0 ? 0 : 1, t, 1, '')
  return pixels
}

test('every component combination keeps its eye color and idle silhouette on reversal', t => {
  let count = 0
  for (const body of styles.body) for (const head of styles.head) {
    for (const beard of styles.beard) for (const hair of styles.hair) {
      for (const uniform of styles.uniform) for (const eyes of styles.eyes) {
        const a = { ...colors, body, head, beard, hair, uniform, eyes }
        const pixels = frame(a, 1)
        assert.ok(pixels.includes(1 + 0x138750), JSON.stringify(a))
        assert.deepEqual(pixels, frame(a, -1))
        count++
      }
    }
  }
  t.diagnostic(count + ' combinations')
})

test('all running phases, airborne kicks and landings preserve horizontal symmetry', () => {
  const base = Object.fromEntries(Object.entries(styles).map(([key, ids]) => [key, ids[0]]))
  for (const hair of styles.hair) {
    const a = { ...colors, ...base, hair }
    for (let i = 0; i < 24; i++) {
      const t = i / 28
      const state = { vx: 315, grounded: i < 12 || i >= 22, vy: i < 17 ? -250 : 250, kickTime: i >= 16 && i < 21 ? .1 : 0 }
      assert.deepEqual(frame(a, 1, state, t), frame(a, -1, { ...state, vx: -315 }, t))
    }
  }
})
