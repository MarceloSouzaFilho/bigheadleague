import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { localServer } from '../server.js'

async function start(t,root,admin) {
  const server = localServer({root,admin}).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(() => server.close())
  return 'http://127.0.0.1:' + server.address().port
}

test('admin stylesheet resolves from disk and both local editor routes', async t => {
  const file = new URL('../admin/index.html',import.meta.url)
  const html = await readFile(file,'utf8')
  const href = html.match(/rel="stylesheet" href="([^"]+)"/)[1]
  const base = html.match(/<base href="([^"]+)"/)?.[1] ?? '.'
  const style = url => new URL(href,new URL(base,url))
  assert.equal(style(file).href,new URL('editor.css',file).href)
  const css = await readFile(style(file),'utf8')
  const admin = await start(t,undefined,true)
  const game = await start(t,undefined,false)
  for (const path of ['/admin/index.html','/admin/characters']) {
    assert.equal((await fetch(game+path)).status,404)
    assert.equal(await (await fetch(admin+path)).text(),html)
    const response = await fetch(style(admin+path))
    assert.match(response.headers.get('content-type'),/^text\/css/)
    assert.equal(await response.text(),css)
  }
})

test('local catalog isolation, validation, backup and restart', async t => {
  const root = await mkdtemp(join(tmpdir(),'bhl-test-'))
  t.after(() => rm(root,{recursive:true,force:true}))
  await mkdir(join(root,'public'))
  await mkdir(join(root,'admin'))
  await writeFile(join(root,'admin','index.html'),'admin')
  for (const name of ['components.json','characters.json'])
    await copyFile(new URL('../public/'+name,import.meta.url),join(root,'public',name))
  // Garante uma nova versão ao salvar mesmo quando o catálogo está vazio.
  const file = join(root,'public','characters.json')
  await writeFile(file,JSON.stringify(JSON.parse(await readFile(file,'utf8'))))
  const admin = await start(t,root,true)
  const game = await start(t,root,false)
  const path = '/characters.json'
  const get = await fetch(admin+path)
  const tag = get.headers.get('etag')
  assert.ok(tag)
  const checkVersion=()=>fetch(game+path,{headers:{'If-None-Match':tag}})
  assert.equal((await checkVersion()).status,304)
  const previous = await get.text()
  const data = JSON.parse(previous)
  if (data.characters.length) data.characters[0].active = !data.characters[0].active
  const put = (body,headers={},origin=admin) => fetch(origin+path,{
    method:'PUT', body,
    headers:{origin,'if-match':tag,'content-type':'application/json',...headers}
  })
  const valid = JSON.stringify(data)
  assert.equal((await fetch(game+'/admin/characters')).status,404)
  assert.equal(await (await fetch(admin+'/admin/characters')).text(),'admin')
  const hostCheck = request(admin+path,{headers:{Host:'invalid.test'}})
  hostCheck.end()
  const [response] = await once(hostCheck,'response')
  response.resume()
  assert.equal(response.statusCode,403)
  for (const [pending,expected] of [
    [put(valid,{},game),405],
    [put(valid,{origin:'https://invalid.test'}),403],
    [put(valid,{'content-type':'text/plain'}),415],
    [put(valid,{'if-match':''}),428],
    [put('{'),400],
    [put('{}'),400],
    [put(' '.repeat(1024*1024+1)),413]
  ]) {
    const res = await pending
    assert.equal(res.status,expected)
    assert.ok((await res.json()).error)
  }
  assert.equal(await (await fetch(admin+path)).text(),previous)
  const results = await Promise.all([put(valid),put(valid)])
  const saved = results.find(r=>r.ok)
  assert.ok(saved)
  assert.ok(results.some(r=>[409,412].includes(r.status)))
  assert.notEqual(saved.headers.get('etag'),tag)
  const updated=await checkVersion()
  assert.equal(updated.status,200)
  assert.equal(updated.headers.get('etag'),saved.headers.get('etag'))
  assert.deepEqual(await updated.json(),data)
  assert.equal((await put(previous)).status,412)
  assert.equal(await readFile(join(root,'characters.json.bak'),'utf8'),previous)
  assert.equal((await fetch(admin+'/characters.json.bak')).status,404)
  const fresh = await start(t,root,true)
  assert.deepEqual(await (await fetch(fresh+path)).json(),data)
})

test('match sounds are served as mono PCM and embedded intact offline', async t => {
  const base=await start(t,undefined,false)
  const html=await readFile(new URL('../Big-Head-League.html',import.meta.url),'utf8')
  const clips=JSON.parse(html.match(/id="match-sounds">([^<]+)</)[1])
  for (const name of ['start','end','kick','bar','run','goal']) {
    const response=await fetch(base+'/sounds/'+name+'.wav')
    assert.match(response.headers.get('content-type'),/^audio\/wav/)
    const data=Buffer.from(await response.arrayBuffer())
    assert.equal(clips[name],'data:audio/wav;base64,'+data.toString('base64'))
    assert.equal(data.toString('ascii',0,4),'RIFF')
    assert.equal(data.readUInt16LE(20),1)
    assert.equal(data.readUInt16LE(22),1)
    assert.equal(data.readUInt32LE(24),24000)
    assert.equal(data.readUInt16LE(34),16)
    assert.equal(data.readUInt32LE(40),data.length-44)
    assert.equal(data.readInt16LE(44),0)
    assert.equal(data.readInt16LE(data.length-2),0)
  }
  assert.equal((await fetch(base+'/sounds-raw/goal-crowd.mp3')).status,404)
})
