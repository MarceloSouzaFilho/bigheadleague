import test from 'node:test'
import assert from 'node:assert/strict'

function fakeContext(sources) {
  const node={connect:next=>next,disconnect(){}}
  const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}})
  return class {
    currentTime=0
    state='running'
    createDynamicsCompressor() {
      return {...node,threshold:{},ratio:{},attack:{},release:{},knee:{}}
    }
    createGain() { return {...node,gain:param()} }
    async decodeAudioData(bytes) { return new Uint8Array(bytes)[0] }
    createBufferSource() {
      return {...node,start(){sources.push(this)},stop(){this.stopped=true}}
    }
  }
}

for (const offline of [false,true]) {
  test('match audio loading and voice lifecycle '+(offline?'offline':'online'), async t=>{
    const names=['start','end','goal','kick','bar','run']
    const sources=[], requests=[]
    const payload=Object.fromEntries(names.map((name,i)=>[name,'data:audio/wav;base64,'+btoa(String.fromCharCode(i))]))
    const previous=globalThis.fetch
    t.after(()=>{
      globalThis.fetch=previous
      delete globalThis.document
      delete globalThis.AudioContext
    })
    globalThis.AudioContext=fakeContext(sources)
    globalThis.document={getElementById:()=>offline?{textContent:JSON.stringify(payload)}:null}
    globalThis.fetch=async url=>{
      const index=names.findIndex(name=>url.pathname.endsWith('/sounds/'+name+'.wav'))
      requests.push(index)
      return {ok:index>=0,arrayBuffer:async()=>Uint8Array.of(index).buffer}
    }
    const api=await import('../public/audio.js?offline='+offline)
    api.sound('kick')
    assert.equal(sources.length,0)
    await Promise.all([api.unlock(),api.unlock()])
    assert.deepEqual(requests,offline?[]:[0,1,2,3,4,5])
    for (const type of ['start','kick','bar','bar','goal','end']) api.sound(type)
    assert.deepEqual(sources.map(s=>s.buffer),[0,3,4,2,1])
    for (let i=0;i<300;i++) api.running(true)
    assert.equal(sources.length,6)
    assert.equal(sources[5].loop,true)
    api.running(false)
    assert.ok(sources[5].stopped)
    api.running(true)
    sources[5].onended()
    api.running(true)
    assert.equal(sources.length,7)
    api.mute(true)
    assert.ok(sources.every(s=>s.stopped))
    api.running(true)
    api.sound('kick')
    assert.equal(sources.length,7)
    api.mute(false)
    api.sound('kick')
    api.stopAudio()
    assert.equal(sources.length,8)
    assert.ok(sources[7].stopped)
  })
}
