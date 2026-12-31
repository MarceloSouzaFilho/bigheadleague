import {randomBytes,createHash} from 'node:crypto'
import {SignJWT,jwtVerify} from 'jose'

const random=()=>randomBytes(32).toString('base64url')
export const session='__Host-bhl'
const challenge='__Host-bhl-flow'
const cookie=(name,value,age)=>name+'='+value+'; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age='+age
export const clear=()=>[cookie(session,'',0),cookie(challenge,'',0)]

export function auth(env,request=fetch){
  const {APP_ORIGIN:origin,GITHUB_CLIENT_ID:id,GITHUB_CLIENT_SECRET:secret,SESSION_SECRET:key,ADMIN_GITHUB_ID:owner}=env
  if(!id||!secret||!key||key.length<43||!/^\d+$/.test(owner??'')||!origin?.startsWith('https://')||new URL(origin).origin!==origin)
    throw Error('Authentication is not configured')
  const bytes=Buffer.from(key)
  const redirect_uri=origin+'/admin/callback'
  const sign=(payload,aud,seconds)=>new SignJWT(payload).setProtectedHeader({alg:'HS256'})
    .setAudience(aud).setIssuer(origin).setIssuedAt().setExpirationTime(Math.floor(Date.now()/1000)+seconds).sign(bytes)
  async function read(req,name,audience){
    const value=req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1)
    if(!value)return null
    try{
      return (await jwtVerify(value,bytes,{issuer:origin,audience,algorithms:['HS256'],requiredClaims:['exp','iat']})).payload
    }catch{return null}
  }
  return {
    origin,
    async isAdmin(req){
      const identity=await read(req,session,'session')
      return identity?.sub===owner
    },
    async begin(res){
      const state=random(),verifier=random()
      const code_challenge=createHash('sha256').update(verifier).digest('base64url')
      res.setHeader('Set-Cookie',cookie(challenge,await sign({state,verifier},'login',600),600))
      return 'https://github.com/login/oauth/authorize?'+new URLSearchParams({
        client_id:id,redirect_uri,state,code_challenge,code_challenge_method:'S256',allow_signup:'false'
      })
    },
    async finish(req,res,params){
      res.setHeader('Set-Cookie',clear())
      const flow=await read(req,challenge,'login')
      const code=params.get('code')
      if(!flow||!code||params.get('state')!==flow.state)return false
      const tokens=await request('https://github.com/login/oauth/access_token',{
        method:'POST',headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000),
        body:new URLSearchParams({client_id:id,client_secret:secret,code,redirect_uri,code_verifier:flow.verifier})
      })
      if(!tokens.ok)return false
      const {access_token:token}=await tokens.json()
      if(!token)return false
      const profile=await request('https://api.github.com/user',{headers:{Authorization:'Bearer '+token,
        Accept:'application/vnd.github+json','User-Agent':'Big-Head-League'},signal:AbortSignal.timeout(8000)})
      if(!profile.ok)return false
      const user=await profile.json()
      if(String(user.id)!==owner)return false
      // O token do provedor nunca é enviado ao navegador.
      res.setHeader('Set-Cookie',[cookie(challenge,'',0),cookie(session,await sign({sub:owner},'session',3600),3600)])
      return true
    }
  }
}
