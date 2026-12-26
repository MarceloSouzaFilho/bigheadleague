const keys = {
  KeyA:'left', ArrowLeft:'left', KeyD:'right', ArrowRight:'right',
  KeyW:'jump', ArrowUp:'jump', Space:'kick', KeyX:'kick'
}
export function controls(pad, active, escape) {
  const held = new Map()
  const taps = new Set()
  function highlight() {
    for (const button of pad.children)
      button.classList.toggle('down', [...held.values()].includes(button.dataset.action))
  }
  function press(id, action) {
    held.set(id,action)
    taps.add(action)
    highlight()
  }
  function release(id) {
    if (held.delete(id)) highlight()
  }
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input')) return
    if (e.code==='Escape') {
      if (!e.repeat) escape()
    } else if (active() && keys[e.code]) {
      e.preventDefault()
      if (!e.repeat) press(e.code,keys[e.code])
    }
  })
  window.addEventListener('keyup', e=>release(e.code))
  pad.addEventListener('pointerdown', e=>{
    const button = e.target.closest('button')
    if (!active() || !button || e.button!==0) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    press(e.pointerId,button.dataset.action)
  })
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    pad.addEventListener(name,e=>release(e.pointerId))
  return {
    clear() { held.clear(); taps.clear(); highlight() },
    read() {
      // Preserva toques mais curtos que um passo da simulação.
      const result = {left:false,right:false,jump:false,kick:false}
      for (const action of held.values()) result[action]=true
      for (const action of taps) result[action]=true
      taps.clear()
      return result
    }
  }
}
