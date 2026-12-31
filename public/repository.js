import {validateCatalog} from './catalog.js'

// A compressão na CDN pode transformar o ETag em um validador fraco.
export function catalogVersion(response) {
  return response.headers.get('X-Catalog-Version')??response.headers.get('etag')
}

async function read(name,version,path) {
  const embedded=document.getElementById('data-'+name)
  if (embedded) return {value:JSON.parse(embedded.textContent)}
  // O painel e o jogo compartilham o catálogo ao lado deste módulo.
  const headers=version?{'If-None-Match':version}:{}
  const response=await fetch(new URL(path??name+'.json',import.meta.url),{cache:'no-store',headers})
  if (version && (response.status===304 || (response.ok && catalogVersion(response)===version))) return null
  if (!response.ok) throw Error('Cannot load '+name)
  return {value:await response.json(),version:catalogVersion(response)}
}

export const catalogChannel='big-head-league.catalog.v1'

export function watchCatalog(initial,onChange) {
  if(location.protocol==='file:') return
  const local=['localhost','127.0.0.1'].includes(location.hostname)
  let current=initial, busy=false, pending=false
  async function refresh() {
    // Uma gravação durante a leitura exige uma nova consulta depois da resposta.
    if (busy) { pending=true; return }
    busy=true
    let next
    try {
      const result=await read('characters',current?.version)
      if (!result) return
      const components=current?.components??(await read('components')).value
      validateCatalog(result.value,components)
      next={data:result.value,version:result.version,components}
    } catch {
      // Mantém o último catálogo válido até o serviço local voltar.
    } finally {
      busy=false
      if (pending) { pending=false; refresh() }
    }
    if (next) {
      current=next
      onChange(current)
    }
  }
  if (typeof BroadcastChannel!=='undefined') {
    const channel=new BroadcastChannel(catalogChannel)
    channel.onmessage=refresh
  }
  window.addEventListener('focus',refresh)
  const visible=()=>{if(!document.hidden) refresh()}
  document.addEventListener('visibilitychange',visible)
  // Portas diferentes não compartilham BroadcastChannel.
  setInterval(visible,local?1500:60000)
}

export async function loadCatalog(path) {
  const [{value:data,version},{value:components}]=await Promise.all([read('characters',undefined,path),read('components')])
  validateCatalog(data,components)
  return {data,components,version}
}

const key='big-head-league.selection.v1'
export function lastPair(active) {
  let saved
  try { saved=JSON.parse(localStorage.getItem(key)) } catch {}
  return [0,1].map(i=>active.find(c=>c.id===saved?.[i])?.id ?? (active[i]??active[0])?.id)
}

export function remember(ids) {
  // A partida também funciona quando o navegador proíbe armazenamento.
  try { localStorage.setItem(key,JSON.stringify(ids)) } catch {}
}
