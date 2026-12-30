import { createServer } from 'node:http'
import { createHash, randomUUID } from 'node:crypto'
import { readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const types = { html:'text/html', js:'text/javascript', css:'text/css', json:'application/json', wav:'audio/wav' }
const pages = new Map([
  ['/admin/index.html','admin/index.html'],
  ['/admin/characters','admin/index.html'],
  ['/admin/editor.js','admin/editor.js'],
  ['/admin/editor.css','admin/editor.css']
])
const limit = 1024 * 1024
const tag = data => '"' + createHash('sha256').update(data).digest('hex') + '"'

function error(res, status, message) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify({error:message}))
}

// A troca no mesmo diretório mantém o arquivo anterior se a escrita falhar.
async function replace(path, data) {
  const temp = path + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temp, data, {flag:'wx', flush:true})
    await rename(temp, path)
  } finally {
    await unlink(temp).catch(() => {})
  }
}

export function localServer({root=import.meta.dirname, admin=false, debug=false}={}) {
  const catalog = join(root, 'public', 'characters.json')
  let saving = false
  async function save(req, res) {
    const h = req.headers
    if (h.origin !== 'http://' + h.host) return error(res,403,'Local origin required.')
    if (h['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return error(res,415,'Expected application/json.')
    if (!h['if-match']) return error(res,428,'Reload the catalog before saving.')
    const chunks = []
    let bytes = 0
    for await (const chunk of req.iterator({destroyOnReturn:false})) {
      bytes += chunk.length
      if (bytes > limit) {
        req.resume()
        return error(res,413,'Catalog exceeds 1 MiB.')
      }
      chunks.push(chunk)
    }
    const {validateCatalog} = await import('./public/catalog.js')
    const components = JSON.parse(await readFile(join(root,'public','components.json'),'utf8'))
    let next
    try {
      const data = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
      validateCatalog(data, components)
      next = JSON.stringify(data, null, 2) + '\n'
    } catch {
      return error(res,400,'Invalid character catalog.')
    }
    if (Buffer.byteLength(next) > limit) return error(res,413,'Catalog exceeds 1 MiB.')
    // Duas abas não podem validar a mesma versão durante uma gravação.
    if (saving) return error(res,409,'Save in progress. Reload the catalog.')
    saving = true
    try {
      const previous = await readFile(catalog)
      if (h['if-match'] !== tag(previous)) return error(res,412,'Catalog changed. Reload before saving.')
      await replace(join(root,'characters.json.bak'), previous)
      await replace(catalog, next)
      res.writeHead(200, {'Content-Type':'application/json; charset=utf-8', ETag:tag(next)})
      res.end(next)
    } finally {
      saving = false
    }
  }

  return createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    const port = req.socket.localPort
    if (!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))
      return error(res,403,'Local host required.')
    const path = req.url.split('?')[0]
    try {
      if (admin && path === '/characters.json' && req.method === 'PUT') return await save(req,res)
      if (!['GET','HEAD'].includes(req.method)) return error(res,405,'Method not allowed.')
      let file = admin && pages.get(path)
      if (!file && path === '/') file = 'public/index.html'
      if (!file && debug && path === '/debug.js') file = 'debug.js'
      if (!file && /^\/sounds\/[a-z]+\.wav$/.test(path)) file = 'public'+path
      if (!file && /^\/[a-z][a-z0-9-]*\.(js|html|css|json)$/.test(path)) file = 'public'+path
      if (!file) return error(res,404,'File not found.')
      let data = await readFile(join(root,file))
      if (debug && file === 'public/index.html')
        data = data.toString().replace('</body>','<script type="module" src="debug.js"></script></body>')
      if (path === '/characters.json') {
        const version=tag(data)
        res.setHeader('ETag',version)
        if (req.headers['if-none-match']===version) return res.writeHead(304).end()
      }
      res.setHeader('Content-Type', types[file.split('.').pop()]+'; charset=utf-8')
      res.end(data)
    } catch (cause) {
      if (cause.code === 'ENOENT' && req.method === 'GET') return error(res,404,'File not found.')
      error(res,500,'Could not access local files.')
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const admin = process.argv.includes('--admin')
  const debug = process.argv.includes('--debug')
  const port = Number(process.env.PORT) || (admin ? 4175 : debug ? 4174 : 4173)
  localServer({admin,debug}).listen(port,'127.0.0.1',() =>
    console.log('http://127.0.0.1:'+port+(admin ? '/admin/characters' : '')))
}
