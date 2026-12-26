import {preview} from './sprites.js'
import {label} from './type.js'
import {sound} from './audio.js'
import {resolvePair} from './catalog.js'
import {words as w} from './words.js'

const sides=[w.player,w.red]
const actions=w.confirm
function add(parent,tag,text='') {
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
function portrait(container,character) {
  const canvas=add(container,'canvas')
  canvas.width=144
  canvas.height=192
  canvas.setAttribute('aria-hidden','true')
  if(character) preview(canvas,character)
  return canvas
}
function fighter(parent,role) {
  const panel=add(parent,'section')
  add(panel,'strong',role)
  const image=portrait(panel)
  const name=add(panel,'b')
  const stats=['speed','kick','jump'].map(key=>{
    const row=add(panel,'div',w.stats[key])
    const bar=add(row,'i')
    const value=add(row,'span')
    return character=>{
      const n=character.attributes[key]
      value.textContent=n
      bar.style.setProperty('--points',n*10+'%')
    }
  })
  return {panel,image,show(character){
    name.textContent=character.name
    name.title=character.name
    stats.forEach(update=>update(character))
  }}
}

export function select(screen,activeCharacters,initialIds,onStart,onBack,initialStage=0) {
  const roster=activeCharacters.filter(c=>c.active)
  if(!roster.length) {
    add(screen,'h2',w.empty)
    const home=add(screen,'button',w.menu)
    home.onclick=onBack
    home.focus()
    return {destroy(){}}
  }
  let stage=initialStage, frame, pair
  for(let i=0;i<stage;i++) {
    if(!roster.some(c=>c.id===initialIds[i])) stage=i
  }
  const picks=[0,1].map(i=>roster.find(c=>c.id===initialIds[i])??roster[i]??roster[0])
  const title=add(screen,'h2')
  title.setAttribute('aria-live','polite')
  const arena=add(screen,'article')
  const left=fighter(arena,sides[0])
  arena.append(label('VS','gold'))
  const panels=[left,fighter(arena,sides[1])]
  const grid=add(screen,'nav')
  grid.setAttribute('aria-label',w.roster)
  const tiles=roster.map(c=>{
    const button=add(grid,'button')
    button.setAttribute('aria-label',c.name)
    button.title=c.name
    portrait(button,c)
    button.onclick=()=>choose(c)
    return button
  })
  const controls=add(screen,'footer')
  const home=add(controls,'button',w.menu)
  const back=add(controls,'button',w.back)
  const random=add(controls,'button',w.random)
  const confirm=add(controls,'button')
  confirm.className='primary'
  home.onclick=onBack
  back.onclick=()=>{ stage--; refresh() }
  random.onclick=()=>choose(roster[Math.floor(Math.random()*roster.length)])
  confirm.onclick=()=>{
    sound('menu')
    if(stage===2) onStart(picks.map(c=>c.id))
    else { stage++; refresh() }
  }
  function choose(c) {
    if(stage===2) return
    picks[stage]=c
    sound('menu')
    refresh()
  }
  function refresh() {
    const ready=stage===2
    pair=ready?resolvePair({characters:roster},picks.map(c=>c.id)):picks
    const heading=ready?w.matchup:w.choose[stage]
    title.setAttribute('aria-label',heading)
    title.replaceChildren(label(heading,'logo'))
    confirm.textContent=actions[stage]
    back.hidden=!stage
    random.hidden=ready
    grid.hidden=ready
    panels.forEach(({panel,show},i)=>{
      panel.classList.toggle('current',stage===i||ready)
      show(pair[i])
    })
    const index=roster.indexOf(picks[stage])
    tiles.forEach((tile,i)=>{
      tile.setAttribute('aria-pressed',i===index)
      tile.tabIndex=i===index?0:-1
    })
    if(!ready) tiles[index].scrollIntoView({block:'nearest',inline:'nearest'})
    confirm.focus({preventScroll:true})
    paint(0)
  }
  function key(event) {
    const key=event.key
    if(key==='Escape') {
      event.preventDefault()
      if(!event.repeat) (stage?back:home).click()
    } else if(key==='Enter'&&(event.target===confirm||grid.contains(event.target))) {
      event.preventDefault()
      if(!event.repeat) confirm.click()
    } else if(stage<2&&key.startsWith('Arrow')) {
      event.preventDefault()
      const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns}[key]
      const step=delta%roster.length||Math.sign(delta)
      choose(roster[(roster.indexOf(picks[stage])+step+roster.length)%roster.length])
    }
  }
  function paint(ms) {
    panels.forEach(({image},i)=>preview(image,pair[i],'idle',i?-1:1,ms/1000+i*.17))
  }
  function animate(ms) {
    paint(ms)
    frame=requestAnimationFrame(animate)
  }
  refresh()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) frame=requestAnimationFrame(animate)
  screen.addEventListener('keydown',key)
  return {
    snapshot:()=>({stage,ids:picks.map(c=>c.id)}),
    destroy(){
      screen.removeEventListener('keydown',key)
      cancelAnimationFrame(frame)
    }
  }
}
