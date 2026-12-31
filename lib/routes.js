import {readFile} from 'node:fs/promises'
import {auth,clear} from './auth.js'
import {storage,version,validate} from './storage.js'

const files=new Map([['studio',['index.html','text/html']],['css',['editor.css','text/css']],['js',['editor.js','text/javascript']]])
const limit=1024*1024
export function gateway(env=process.env,store=storage,request=fetch){
  return async function handle(req,res){
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Referrer-Policy','no-referrer')
    const send=(code,body,type='application/json')=>{
      res.statusCode=code
      res.setHeader('Content-Type',type+'; charset=utf-8')
      res.end(body)
    }
    const fail=(code,error)=>send(code,JSON.stringify({error}))
    const redirect=url=>{res.setHeader('Location',url);send(303,'')}
    try{
      const params=new URL(req.url,'https://localhost').searchParams
      const action=req.query?.action??params.get('action')
      const method=req.method
      const write=method==='PUT'&&action==='catalog'
      if(method!==(action==='logout'?'POST':write?'PUT':'GET'))return fail(405,'Method not allowed.')
      if(action!=='players'){
        const login=auth(env,request)
        if(req.headers.host!==new URL(login.origin).host)return fail(403,'Invalid host.')
        if(method!=='GET'&&req.headers.origin!==login.origin)return fail(403,'Invalid origin.')
        if(action==='logout'){
          res.setHeader('Set-Cookie',clear())
          return redirect('/')
        }
        if(action==='login')return redirect(await login.begin(res))
        if(action==='callback'){
          if(!await login.finish(req,res,params))return fail(403,'Access denied. Sign in with the owner account.')
          return redirect('/admin/characters')
        }
        if(!await login.isAdmin(req)){
          if(action==='studio')return redirect('/admin/login')
          return fail(401,'Session expired. Sign in again.')
        }
        if(files.has(action)){
          const [file,type]=files.get(action)
          return send(200,await readFile('admin/'+file),type)
        }
        if(action!=='catalog')return fail(404,'Not found.')
      }
      let next
      if(write){
        if(!req.headers['if-match'])return fail(428,'Reload before saving.')
        if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']??''))return fail(415,'Expected JSON.')
        if(Number(req.headers['content-length'])>limit)return fail(413,'Catalog too large.')
        try{
          next=req.body
          if(typeof next==='string')next=JSON.parse(next)
          if(Buffer.byteLength(JSON.stringify(next))>limit)return fail(413,'Catalog too large.')
          await validate(next)
        }catch{return fail(400,'Invalid character catalog.')}
      }
      const current=await store.read()
      if(write){
        if(version(JSON.stringify(current.data))!==req.headers['if-match']||!await store.save(current,next))
          return fail(412,'Catalog changed. Reload before saving.')
      }
      const data=next??current.data
      const text=JSON.stringify(action==='players'?{...data,characters:data.characters.filter(c=>c.active)}:data)
      const tag=version(text)
      res.setHeader('ETag',tag)
      res.setHeader('X-Catalog-Version',tag)
      if(!write&&req.headers['if-none-match']===tag)return send(304,'')
      return send(200,text)
    }catch{return fail(503,'Service unavailable.')}
  }
}
