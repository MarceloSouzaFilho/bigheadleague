import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { watchCatalog } from '../public/repository.js'

test('local roster serializes saves and keeps the last valid version after failures',async t=>{
  const read=name=>JSON.parse(readFileSync(new URL('../public/'+name+'.json',import.meta.url)))
  const initial={data:read('characters'),components:read('components'),version:'v1'}
  const changed={schemaVersion:1,characters:[]}
  const events=new EventTarget()
  const channel=new EventTarget()
  const versions=[]
  const updates=[]
  const responses=[
    new Response(null,{status:304}),
    Response.json(changed,{headers:{etag:'v2'}}),
    Response.json({schemaVersion:2},{headers:{etag:'v3'}}),
    Response.json(initial.data,{headers:{etag:'v4'}})
  ]
  const env={
    location:{hostname:'127.0.0.1',protocol:'http:'},
    window:events,document:Object.assign(new EventTarget(),{getElementById:()=>null}),
    BroadcastChannel:class {constructor(){return channel}},
    setInterval:()=>{},
    fetch:async (_,options)=>{
      versions.push(options.headers['If-None-Match'])
      return responses.shift()
    }
  }
  for(const [key,value] of Object.entries(env)){
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>original?Object.defineProperty(globalThis,key,original):delete globalThis[key])
  }
  watchCatalog(initial,next=>updates.push(next.version))
  events.dispatchEvent(new Event('focus'))
  await channel.onmessage()
  await new Promise(resolve=>setImmediate(resolve))
  await channel.onmessage()
  await channel.onmessage()
  assert.deepEqual(versions,['v1','v1','v2','v2'])
  assert.deepEqual(updates,['v2','v4'])
})
