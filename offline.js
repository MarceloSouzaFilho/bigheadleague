import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {validateCatalog} from './public/catalog.js'
const read=name=>readFileSync('public/'+name,'utf8')
const data=JSON.parse(read('characters.json'))
const components=JSON.parse(read('components.json'))
validateCatalog(data,components)
const sounds=Object.fromEntries(readdirSync('public/sounds')
  .filter(file=>/^[a-z]+\.wav$/.test(file))
  .map(file=>[file.slice(0,-4),'data:audio/wav;base64,'+readFileSync('public/sounds/'+file).toString('base64')]))
const payload=Object.entries({characters:data,components}).map(([key,value])=>
  '<script type="application/json" id="data-'+key+'">'+JSON.stringify(value).replaceAll('<','\\u003c')+'</script>'
).join('')
// O mapa mantém os módulos separados mesmo ao abrir o arquivo sem servidor.
const imports={}
for (const file of readdirSync('public').filter(name=>name.endsWith('.js'))) {
  const code=read(file).replace(/from\s*['"]\.\//g,match=>match.slice(0,-2)+'game/')
  imports['game/'+file]='data:text/javascript;base64,'+Buffer.from(code).toString('base64')
}
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="([a-z]+.css)">/g,(_,file)=>'<style>'+read(file)+'</style>')
  .replace('</head>',()=>payload+'<script type="application/json" id="match-sounds">'+JSON.stringify(sounds)+'</script></head>')
  .replace('<script type="module" src="main.js"></script>',()=>'<script type="importmap">'+
    JSON.stringify({imports})+'</script><script type="module">import "game/main.js"</script>')
writeFileSync('Big-Head-League.html',html)
