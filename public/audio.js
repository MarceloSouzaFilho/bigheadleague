let context, output, loading, muted=false
const voices=new Set()
const buffers=new Map()
const playing=new Map()
const levels={start:.72,end:.76,goal:.78,kick:.88,bar:.77,run:.8}

async function load(name,embedded) {
  try {
    let bytes
    if (embedded) {
      const raw=atob(embedded[name].split(',')[1])
      bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer
    } else {
      const response=await fetch(new URL('./sounds/'+name+'.wav',import.meta.url))
      if (!response.ok) return
      bytes=await response.arrayBuffer()
    }
    buffers.set(name,await context.decodeAudioData(bytes))
  } catch {
    // Uma falha isolada mantém os demais clipes e a síntese de reserva.
  }
}

async function preload() {
  const embedded=JSON.parse(document.getElementById('match-sounds')?.textContent??'null')
  await Promise.all(Object.keys(levels).map(name=>load(name,embedded)))
}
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
    if (!context) {
      context=new AudioContext()
      output=context.createDynamicsCompressor()
      output.threshold.value=-7
      output.knee.value=5
      output.ratio.value=10
      output.attack.value=.002
      output.release.value=.12
      output.connect(context.destination)
      loading=preload().catch(()=>{})
    }
    if (context.state!=='running') context.resume().catch(()=>{})
    return loading
  } catch {
    // O navegador pode impedir áudio mesmo após um gesto.
    context=undefined
  }
}

export function mute(value) {
  muted=value
  if(value) stopAudio()
}

export function stopAudio() {
  for (const voice of voices) voice.stop()
  voices.clear()
  for (const name of playing.keys()) release(name)
}

function release(name) {
  const clip=playing.get(name)
  if (!clip) return
  playing.delete(name)
  const now=context.currentTime
  clip.gain.gain.cancelScheduledValues(now)
  clip.gain.gain.setTargetAtTime(0,now,.004)
  clip.source.stop(now+.022)
}

function sample(name) {
  const now=context.currentTime
  const previous=playing.get(name)
  if (previous && (name==='run' || now-previous.start<.055)) return
  release(name)
  const source=context.createBufferSource()
  const gain=context.createGain()
  source.buffer=buffers.get(name)
  source.loop=name==='run'
  gain.gain.value=levels[name]
  if (source.loop) {
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(levels[name],now+.02)
  }
  source.connect(gain).connect(output)
  playing.set(name,{gain,source,start:now})
  source.onended=()=>{
    if (playing.get(name)?.source===source) playing.delete(name)
    source.disconnect()
    gain.disconnect()
  }
  source.start(now)
}

export function running(moving) {
  if (!moving) release('run')
  else if (!muted && buffers.has('run') && !playing.has('run')) sample('run')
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
  oscillator.connect(gain).connect(output)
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
  if (buffers.has(type)) return sample(type)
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
