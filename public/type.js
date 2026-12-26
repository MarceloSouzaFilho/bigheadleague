// Letras desenhadas em uma grade de sete linhas. Cada bit acende um pixel.
const glyphs = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31], '!':[4,4,4,4,4,0,4],
  0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[30,1,1,14,16,16,31],
  3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14],':':[0,4,4,0,4,4,0]
}
export function label(value, style='plain') {
  const logo = style !== 'plain'
  const node = document.createElement('canvas')
  node.setAttribute('aria-hidden','true')
  const pixels = []
  let x = logo ? 9 : 0
  for (const letter of String(value).toUpperCase()) {
    glyphs[letter]?.forEach((bits,y) => {
      for (let i=0;i<5;i++) if (bits & (16>>i)) pixels.push([x+i*5, y*5])
    })
    x += letter === ' ' ? 16 : 31
  }
  node.width = x - 5 + (logo ? 17 : 0)
  node.height = logo ? 56 : 35
  const ctx = node.getContext('2d')
  function paint(color, offset, edge) {
    for (const [px,py] of pixels) {
      ctx.fillStyle = typeof color === 'string' ? color : color[py/5]
      ctx.fillRect(px-edge+(logo ? 7-py/5 : 0),py+offset-edge,6+2*edge,5+2*edge)
    }
  }
  if (logo) {
    const gold = style==='gold'
    paint('#211639',13,7)
    paint('#211639',7,7)
    paint(gold?'#bb4223':'#5964ae',12,1)
    paint(gold?['#fff594','#ffde40','#ffde40','#ffcb21','#ffb315','#ffad15','#ff9718']:
      ['#fff','#fff','#fff','#fff','#ebfaff','#d9edff','#b8d4ff'],7,1)
  } else paint(style==='plain'?'#fff':'#24193e',0,0)
  return node
}
