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
function frame(appearance, facing, movement = {}, t = .15, id) {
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
  const p = { x: 24, y: 62, facing, character: { id, appearance }, vx: 0, vy: 0, grounded: true, ...movement }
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

const baseStyle = Object.fromEntries(Object.entries(styles).map(([key, ids]) => [key, ids[0]]))
const makePose = (hair, id, t, movement) => frame({ ...baseStyle, ...colors, hair }, 1, movement, t, id)

test('a wink closes just one eye, a guard narrows both, a sigh shuts both', () => {
  function eyes(hair, id, t, movement) {
    const pixels = makePose(hair, id, t, movement)
    const visible = [0, 0]
    pixels.forEach((color, pos) => {
      if (color === 0x138750 + 1) visible[pos % 48 < 29 ? 0 : 1]++
    })
    return visible
  }
  const bolt = 'character-001'
  const ember = 'character-002'
  assert.ok(eyes('spiky', bolt, 0).every(n => n > 0))
  const wink = eyes('spiky', bolt, 1.1)
  assert.ok(!wink[0] && wink[1] > 0)
  const normal = eyes('curly', ember, 0)
  assert.ok(eyes('curly', ember, 1.6).every((n, i) => n > 0 && n < normal[i]))
  assert.deepEqual(eyes('long', 'jade', 1.1), [0, 0])
  for (const movement of [{ vx: 315 }, { grounded: false, vy: -400 }, { kickTime: .1 }]) {
    assert.ok(eyes('spiky', bolt, 1.1, movement).every(n => n > 0))
  }
})

test('idle holds the boots in place at 30 and 60 Hz, even at gesture boundaries', () => {
  for (const hair of styles.hair) {
    const id = hair === 'curly' ? 'character-002' : 'character-001'
    const start = makePose(hair, id, 0)
    const feet = start.slice(57 * 48)
    const samples = []
    for (let i = 0; i <= 270; i++) {
      const pixels = makePose(hair, id, i / 60)
      assert.deepEqual(pixels.subarray(57 * 48), feet)
      if (i % 2 === 0) samples.push(pixels)
    }
    samples.forEach((pixels, i) => assert.deepEqual(makePose(hair, id, i / 30), pixels))
    assert.deepEqual(makePose(hair, id, 0), start)
  }
})

test('hair tips change shape independently of breathing and leaning', () => {
  for (const hair of ['spiky', 'curly', 'long', 'swept']) {
    const forms = new Set()
    for (let i = 0; i < 90; i++) {
      const pixels = makePose(hair, 'character-001', i / 30)
      const first = pixels.findIndex(Boolean)
      const top = first - first % 48
      // Contagens por coluna nas primeiras dez linhas ignoram a translação do corpo.
      const columns = Array(48).fill(0)
      pixels.subarray(top, top + 480).forEach((v, j) => { if (v) columns[j % 48]++ })
      forms.add(columns.join(',').replace(/^(0,)+|(,0)+$/g, ''))
    }
    assert.ok(forms.size > 1, hair)
  }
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
