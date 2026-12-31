import {loadCatalog,catalogChannel,catalogVersion} from '/repository.js'
import {validateCatalog} from '/catalog.js'
import {preview} from '/sprites.js'

const $=s=>document.querySelector(s)
const online=location.protocol==='https:'
const endpoint=online?'/admin/catalog':'/characters.json'
$('#logout').hidden=!online
if(online) $('#list .bar small').textContent='PRIVATE CATALOG'
const form=$('main form'), list=$('#list'), notice=$('#notice')
const skills=['speed','kick','jump']
const colors={
  skinColor:'#ffbd74',eyeColor:'#191433',hairColor:'#342b61',beardColor:'#342b61',
  primaryColor:'#2165ff',secondaryColor:'#fffaf0',shortsColor:'#40365b',socksColor:'#fffaf0',bootsColor:'#2165ff'
}
const total=c=>skills.reduce((sum,key)=>sum+c.attributes[key],0)
const title=s=>s[0].toUpperCase()+s.slice(1)
let data,components,version,draft,frame,facing
const updates=typeof BroadcastChannel==='undefined'?null:new BroadcastChannel(catalogChannel)
function add(parent,tag,text='') {
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
function message(text) {
  notice.textContent=text
  if(text) notice.scrollIntoView({block:'nearest'})
}
function action(parent,name,fn) {
  const b=add(parent,'button',name)
  b.type='button'
  b.onclick=fn
  return b
}
function options(parent,items,caption) {
  const el=add(add(parent,'label',caption),'select')
  for(const item of items) add(el,'option',title(item)).value=item
  return el
}
function clearFields(id) {
  const section=$(id)
  section.replaceChildren(section.querySelector('legend'))
  return section
}

async function save(next) {
  $('main').inert=true
  try {
    validateCatalog(next,components)
    const response=await fetch(endpoint,{
      method:'PUT',headers:{'Content-Type':'application/json','If-Match':version},
      body:JSON.stringify(next)
    })
    const result=await response.json()
    if(response.status===401) throw Error('Session expired. Open Character Studio in another tab to sign in, then retry.')
    if(!response.ok) throw Error(result.error)
    data=result
    version=catalogVersion(response)
    updates?.postMessage(version)
    closeEditor()
  } catch(error) {
    message('Not saved. '+error.message)
  } finally {
    $('main').inert=false
  }
}
function change(c,replacement) {
  const characters=data.characters.flatMap(item=>item.id!==c.id?[item]:replacement?[replacement]:[])
  return save({...data,characters})
}
function closeEditor() {
  cancelAnimationFrame(frame)
  draft=null
  form.hidden=true
  list.hidden=false
  message('')
  render()
  window.scrollTo(0,0)
}
function row(c) {
  const card=add($('#rows'),'article')
  const image=add(card,'canvas')
  image.width=144
  image.height=192
  preview(image,c)
  const profile=add(card,'div')
  add(profile,'b',c.name)
  add(profile,'code',c.id)
  for(const key of [...skills,'total']) {
    const cell=add(card,'span',title(key))
    add(cell,'b',key==='total'?total(c):c.attributes[key])
  }
  add(card,'span',c.active?'Active':'Inactive').className=c.active?'live':''
  const buttons=add(card,'div')
  buttons.className='actions'
  action(buttons,'Edit',()=>edit(c))
  action(buttons,'Duplicate',()=>edit(c,true))
  action(buttons,c.active?'Deactivate':'Activate',()=>change(c,{...c,active:!c.active}))
  action(buttons,'Delete',()=>{
    if(confirm('Permanently delete '+c.name+' ('+c.id+')? This cannot be undone.')) change(c,null)
  }).className='danger'
}
function render() {
  const search=$('[type=search]').value.trim().toLowerCase()
  const state=$('#status').value
  const key=$('#sort').value.toLowerCase()
  const filtered=data.characters.filter(c=>c.name.toLowerCase().includes(search) &&
    (!state||c.active===(state==='Active')) &&
    skills.every(k=>c.attributes[k]>=Number($('#min-'+k).value)))
  const score=c=>key==='total'?total(c):c.attributes[key]
  filtered.sort((a,b)=>(key==='name'?0:score(b)-score(a))||a.name.localeCompare(b.name))
  $('#count').textContent=filtered.length+' of '+data.characters.length+' characters · '+data.characters.filter(c=>c.active).length+' active'
  $('#rows').replaceChildren()
  filtered.forEach(row)
  if(!filtered.length) add($('#rows'),'p',data.characters.length?'No matches. Change the filters.':'Create your first character.')
}
function palette() {
  const section=clearFields('#palette')
  for(const key of Object.keys(colors)) {
    const caption=title(key.replace('Color',''))
    const group=add(section,'div')
    add(group,'span',caption)
    const box=add(group,'div')
    const picker=add(box,'input')
    picker.type='color'
    picker.value=draft.appearance[key]
    picker.setAttribute('aria-label',caption+' color')
    picker.setAttribute('list','swatches')
    const hex=add(box,'input')
    hex.type='text'
    hex.value=draft.appearance[key]
    hex.pattern='#[a-fA-F0-9]{6}'
    hex.required=true
    hex.setAttribute('aria-label',caption+' hex')
    hex.title='Use #RRGGBB'
    picker.oninput=()=>draft.appearance[key]=hex.value=picker.value
    hex.oninput=()=>{if(hex.validity.valid) picker.value=draft.appearance[key]=hex.value}
  }
}
function attributes() {
  const section=$('#stats')
  section.replaceChildren()
  for(const key of skills) {
    const box=add(section,'label')
    const text=add(box,'span')
    const slider=add(box,'input')
    slider.type='range'
    slider.min=1
    slider.max=10
    slider.value=draft.attributes[key]
    slider.setAttribute('aria-label',title(key))
    const meter=add(box,'meter')
    meter.max=10
    slider.oninput=()=>{
      meter.value=draft.attributes[key]=Number(slider.value)
      text.textContent=title(key)+' · '+slider.value
      $('output').textContent=total(draft)+' pts'
    }
    slider.oninput()
  }
}
function edit(original,duplicate=false) {
  draft=original?structuredClone(original):{
    name:'',active:false,attributes:{speed:5,kick:5,jump:5},
    appearance:{...Object.fromEntries(Object.entries(components).map(([key,values])=>[key,values[0]])),...colors}
  }
  if(!original||duplicate) draft.id=crypto.randomUUID()
  if(duplicate) {
    draft.name=original.name.slice(0,19).trimEnd()+' Copy'
    draft.active=false
  }
  message('')
  list.hidden=true
  form.hidden=false
  $('#heading').textContent=duplicate?'Duplicate character':original?'Edit character':'New character'
  $('#id').textContent=draft.id
  $('#name').value=draft.name
  $('#active').checked=draft.active
  const section=clearFields('#styles')
  for(const [key,items] of Object.entries(components)) {
    const el=options(section,items,title(key))
    el.id='style-'+key
    el.value=draft.appearance[key]
    el.onchange=()=>draft.appearance[key]=el.value
  }
  attributes()
  palette()
  facing=1
  $('#pose').selectedIndex=0
  window.scrollTo(0,0)
  $('#name').focus()
  function paint(ms) {
    preview(form.querySelector('canvas'),draft,$('#pose').value.toLowerCase(),facing,ms/1000)
    frame=requestAnimationFrame(paint)
  }
  frame=requestAnimationFrame(paint)
}
form.onsubmit=event=>{
  event.preventDefault()
  draft.name=$('#name').value.trim()
  draft.active=$('#active').checked
  if(data.characters.some(c=>c.id===draft.id)) change(draft,draft)
  else save({...data,characters:[...data.characters,draft]})
}
$('#flip').onclick=()=>facing*=-1
$('#cancel').onclick=closeEditor
$('#new').onclick=()=>edit()
$('#export').onclick=()=>{
  const anchor=document.createElement('a')
  anchor.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  anchor.download='characters.json'
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)
}
const file=$('[type=file]')
$('#import').onclick=()=>file.click()
file.onchange=async()=>{
  const selected=file.files[0]
  if(!selected)return
  file.value=''
  try {
    if(selected.size>1048576) throw Error('Catalog exceeds 1 MiB.')
    const next=validateCatalog(JSON.parse(await selected.text()),components)
    if(confirm('Replace the entire roster with '+next.characters.length+' characters? The current file will be backed up.')) await save(next)
  } catch(error) {message('Import rejected. '+error.message)}
}
list.inert=true
try {
  ;({data,components,version}=await loadCatalog(online?endpoint:undefined))
  const presets=add(document.body,'datalist')
  presets.id='swatches'
  for(const color of new Set([...Object.values(colors),'#ff3544','#cf7346','#913744','#ffda39','#5cedad','#982bba','#101010','#ffffff']))
    add(presets,'option').value=color
  for(const key of skills) {
    const min=options($('#list .filters'),Array.from({length:10},(_,i)=>String(i+1)),'Min '+key)
    min.id='min-'+key
  }
  $('#list .filters').oninput=render
  render()
  list.inert=false
} catch(error) {message('Catalog unavailable. Check the JSON files and reload. '+error.message)}
