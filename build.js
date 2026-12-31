import {mkdirSync,copyFileSync,readdirSync} from 'node:fs'


// Somente recursos usados pelo jogo podem sair na pasta pública.
const target='dist'
mkdirSync(target+'/sounds',{recursive:true})
const files=['index.html','components.json','selection.css','style.css',
  ...'ai art audio ball catalog config engine entities input main physics repository scenery selection sprites type words'.split(' ').map(x=>x+'.js'),
  ...'start end goal kick bar run'.split(' ').map(x=>'sounds/'+x+'.wav')]
for(const entry of readdirSync(target,{recursive:true,withFileTypes:true})){
  const name=(entry.parentPath+'/'+entry.name).replaceAll('\\','/').slice(5)
  if(!files.includes(name)&&!(entry.isDirectory()&&name==='sounds')||entry.isSymbolicLink())throw Error('Unexpected output: '+name)
}
for(const name of files)
  copyFileSync('public/'+name,target+'/'+name)
