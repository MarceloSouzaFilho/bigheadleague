let context, muted=false
const voices=new Set()
const notes={
  goal:[523,659,784,1047,1319,1568],
  victory:[392,523,659,784,659,784,1047],
  defeat:[392,370,330,261,196],
  menu:[587,880], start:[1650,1850], end:[1790,1790,1430]
}
const impacts={
  kick:[230,43,.16], bounce:[155,68,.11], bar:[1960,1470,.33],
  jump:[210,540,.14], land:[97,44,.08]
}

export function unlock() {
  try {
    context??=new AudioContext()
    if(context.state==='suspended') context.resume().catch(()=>{})
  } catch {
    // O navegador pode impedir áudio mesmo após um gesto.
    context=undefined
  }
}

export function mute(value) {
  muted=value
  if(value) for(const voice of voices) voice.stop()
}

function tone(hz,to,duration,delay,shape) {
  if(voices.size>=12) return
  const start=context.currentTime+delay
  const oscillator=context.createOscillator()
  const gain=context.createGain()
  oscillator.type=shape
  oscillator.frequency.setValueAtTime(hz,start)
  oscillator.frequency.exponentialRampToValueAtTime(to,start+duration)
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(shape==='square'?.034:.08,start+.005)
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
  oscillator.connect(gain).connect(context.destination)
  voices.add(oscillator)
  oscillator.onended=()=>{
    voices.delete(oscillator)
    oscillator.disconnect()
    gain.disconnect()
  }
  oscillator.start(start)
  oscillator.stop(start+duration)
}

export function sound(type) {
  if(muted||!context||context.state==='closed') return
  const hit=impacts[type]
  if(hit) tone(...hit,0,type==='bar'?'sine':'triangle')
  if(type==='kick') tone(480,66,.065,0,'square')
  if(type==='bar') tone(2590,2470,.23,0,'triangle')
  notes[type]?.forEach((hz,i,melody)=>{
    const whistle=type==='start'||type==='end'
    const spacing=type==='menu'?.055:whistle?.15:.105
    tone(hz,whistle?hz*1.08:hz,spacing*(i===melody.length-1?4:1.6),i*spacing,whistle?'sine':'square')
  })
}
