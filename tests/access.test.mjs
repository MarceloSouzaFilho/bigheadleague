import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalogVersion} from '../public/repository.js'
import {gateway} from '../lib/routes.js'
import {SignJWT} from 'jose'

const origin='https://example.test'
const env={APP_ORIGIN:origin,ADMIN_GITHUB_ID:'42',SESSION_SECRET:'s'.repeat(48),GITHUB_CLIENT_ID:'client',GITHUB_CLIENT_SECRET:'mock'}
function setup(id=42){
  let roster=JSON.parse(readFileSync('public/characters.json'))
  roster.characters.at(-1).active=false
  const store={read:async()=>({data:roster}),save:async(_,next)=>{roster=next;return true}}
  const run=gateway(env,store,async url=>Response.json(url.endsWith('/user')?{id}:{access_token:'test'}))
  return async(action,cookie='',method='GET',body,extra={})=>{
    const headers={}
    const res={setHeader:(k,v)=>headers[k]=v,end:data=>res.data=data,headers}
    await run({url:'/api/gateway?action='+action,headers:{host:'example.test',cookie,origin,'content-type':'application/json',...extra},method,body},res)
    res.cookies=[res.headers['Set-Cookie']??[]].flat().map(c=>c.split(';')[0]).join('; ')
    return res
  }
}
async function login(call){
  const start=await call('login')
  assert.match(start.headers.Location,/code_challenge_method=S256/)
  const state=new URL(start.headers.Location).searchParams.get('state')
  return call('callback&code=test&state='+state,start.cookies)
}
test('anonymous clients only see active players',async()=>{
  const call=setup()
  for(const a of ['js','css','catalog'])assert.equal((await call(a)).statusCode,401)
  assert.equal((await call('studio')).headers.Location,'/admin/login')
  assert.equal((await call('catalog','','PUT',{})).statusCode,401)
  assert.equal((await call('players','','PUT',{})).statusCode,405)
  const response=await call('players')
  assert.ok(JSON.parse(response.data).characters.every(c=>c.active))
  assert.equal((await call('players','','GET',null,{'if-none-match':response.headers.ETag})).statusCode,304)
})
test('wrong account, stale session, tampering and invalid flow fail closed',async()=>{
  const call=setup(43)
  assert.equal((await login(call)).statusCode,403)
  assert.equal((await call('callback&code=test&state=bad',(await call('login')).cookies)).statusCode,403)
  for(const [sub,time] of [['42',1],['99','1h']]){
    const jwt=await new SignJWT({sub}).setProtectedHeader({alg:'HS256'}).setIssuedAt().setAudience('session')
      .setIssuer(origin).setExpirationTime(time).sign(Buffer.from(env.SESSION_SECRET))
    assert.equal((await call('catalog','__Host-bhl='+jwt)).statusCode,401)
  }
  const owner=setup()
  assert.equal((await owner('catalog',(await login(owner)).cookies+'x')).statusCode,401)
})
test('owner can edit, with origin, size, validation and version checks',async()=>{
  const call=setup(),logged=await login(call),cookie=logged.cookies
  assert.match(logged.headers['Set-Cookie'][1],/Secure; HttpOnly; Path=\/; SameSite=Lax/)
  for(const a of ['studio','css','js'])assert.equal((await call(a,cookie)).statusCode,200)
  const current=await call('catalog',cookie)
  const headers=new Headers(current.headers)
  headers.set('etag','W/'+current.headers.ETag)
  const version=catalogVersion({headers})
  assert.equal(version,current.headers.ETag)
  const body=JSON.parse(current.data)
  assert.equal(body.characters.at(-1).active,false)
  const write=(data,h={})=>call('catalog',cookie,'PUT',data,{'if-match':version,...h})
  assert.equal((await write(body,{origin:'https://other.test'})).statusCode,403)
  assert.equal((await write(body,{'content-length':'1048577'})).statusCode,413)
  assert.equal((await write({})).statusCode,400)
  body.characters.at(-1).active=true
  const saved=await write(body)
  assert.equal(saved.statusCode,200)
  assert.equal(saved.headers['X-Catalog-Version'],saved.headers.ETag)
  assert.notEqual(saved.headers['X-Catalog-Version'],version)
  assert.equal((await write(body)).statusCode,412)
  assert.deepEqual(JSON.parse((await call('players')).data),body)
  assert.match((await call('studio',cookie)).data.toString(),/<meta name="referrer" content="same-origin">/)
  for(const origin of ['null','https://other.test']){
    assert.equal((await call('logout',cookie,'POST',null,{origin})).statusCode,403)
  }
  assert.match((await call('logout',cookie,'POST')).headers['Set-Cookie'][0],/Max-Age=0/)
})
