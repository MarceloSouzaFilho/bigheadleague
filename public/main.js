import {createGame,step} from './engine.js'
import {dt} from './config.js'
import {draw} from './art.js'
import {unlock,sound,mute,stopAudio,running} from './audio.js'
import {controls} from './input.js'
import {label} from './type.js'
import {words as w} from './words.js'
import {loadCatalog,lastPair,remember,watchCatalog} from './repository.js'
import {resolvePair} from './catalog.js'
import {select} from './selection.js'

let catalog=await loadCatalog().catch(()=>null)
let activeRoster=catalog?.data.characters.filter(c=>c.active)??[]
let ids=lastPair(activeRoster), selectionView

const $ = selector => document.querySelector(selector)
const ctx = $('canvas').getContext('2d')
const screen = $('#screen'), tools = $('#tools'), pad = $('#pad')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let mode, game, enabled=true, elapsed=0, accumulator=0, goUntil=0, last=0
let command={}, focusBeforeHelp
const icons = {
  sound:'M2 9H6L12 4V20L6 15H2Z M15 8Q20 12 15 16L14 14Q17 12 14 10Z M18 4Q27 12 18 20L17 18Q24 12 17 6Z',
  silent:'M2 9H6L12 4V20L6 15H2Z M15 9L17 7L19 10L21 7L23 9L21 12L23 15L21 17L19 14L17 17L15 15L17 12Z',
  pause:'M5 4H10V20H5Z M14 4H19V20H14Z',
  left:'M3 12L14 2V8H22V16H14V22Z', right:'M21 12L10 2V8H2V16H10V22Z'
}
function element(parent,tag,text) {
  const node=document.createElement(tag)
  if (text) node.textContent=text
  parent.append(node)
  return node
}
function button(parent,text,action,icon) {
  const node=element(parent,'button')
  node.setAttribute('aria-label',text)
  if (icon) node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[icon]+'"/></svg>'
  else node.append(label(text))
  if (action) node.onclick=()=>{
    unlock()
    action()
    if (enabled) sound('menu')
  }
  return node
}
for (const key of ['left','right','jump','kick']) {
  const node=button(pad,w[key],null,icons[key] && key)
  node.dataset.action=key
  node.tabIndex=-1
}
pad.setAttribute('aria-label',w.pad)
$('aside').textContent=w.rotate
const input=controls(pad,()=>mode==='match',()=>{
  if (mode==='help') show(focusBeforeHelp)
  else if (mode==='pause') show('match')
  else pause()
})
function pause() {
  if (mode==='match') show('pause')
}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause() })
$('main').oncontextmenu=e=>e.preventDefault()
function choose() {
  show('select')
}
function begin(selection=ids) {
  if (!selection.every(id=>activeRoster.some(c=>c.id===id))) return choose()
  stopAudio()
  game=createGame(undefined,resolvePair(catalog.data,selection))
  ids=[...selection]
  remember(ids)
  elapsed=goUntil=0
  show('match')
}
function help() {
  focusBeforeHelp=mode
  show('help')
}
function toggle() {
  enabled=!enabled
  show(mode)
  $('[data-sound]').focus({preventScroll:true})
}
function soundButton(parent) {
  const name=w.sound+' '+(enabled?w.on:w.off)
  const node=button(parent,name,toggle,parent===tools ? enabled?'sound':'silent' : null)
  node.dataset.sound=''
  node.setAttribute('aria-pressed',enabled)
}
function show(next,snapshot) {
  if (mode==='result' && next!=='match') stopAudio()
  selectionView?.destroy()
  selectionView=undefined
  mode=next
  accumulator=0
  last=performance.now()
  input.clear()
  command={}
  mute(!enabled || mode==='pause' || (mode==='help' && focusBeforeHelp==='pause'))
  const active=mode==='match', home=mode==='home'
  $('main').classList.toggle('match',active)
  pad.hidden=!active
  $('#hud').hidden=!active
  $('#call').hidden=!active
  tools.replaceChildren()
  screen.replaceChildren()
  screen.className=home?'home':active?'':'shade'
  if (mode==='select') {
    screen.className='selecting'
    selectionView=select(screen,activeRoster,snapshot?.ids??ids,begin,homeScreen,snapshot?.stage)
    return
  }
  if (active) {
    button(tools,w.pause,pause,'pause')
    return
  }
  if (home) {
    const title=element(screen,'h1')
    title.setAttribute('aria-label',w.title)
    title.append(label(w.title.split(' ').slice(0,2).join(' '),'ice'),label(w.title.split(' ')[2],'gold'))
    if (activeRoster.length) button(screen,w.play,choose).className='primary'
    else element(screen,'p',catalog?w.empty:w.invalid).className='catalog-error'
    button(screen,w.help,help)
    soundButton(tools)
  } else {
    const panel=element(screen,'section')
    panel.className='panel'
    const result=game.score[0]-game.score[1]
    const heading=mode==='pause'?w.paused:mode==='help'?w.help:result===0?w.draw:result>0?w.victory:w.defeat
    panel.setAttribute('aria-label',heading)
    panel.append(label(heading,'gold'))
    if (mode==='pause') {
      button(panel,w.resume,()=>show('match'))
      button(panel,w.restart,begin)
      button(panel,w.help,help)
      soundButton(panel)
    } else if (mode==='help') {
      element(panel,'p',w.guide)
      const keys=element(panel,'dl')
      for (const [action,key] of w.keys) {
        element(keys,'dt',w[action])
        element(keys,'dd',key)
      }
      element(panel,'p',matchMedia('(any-pointer:coarse)').matches?w.touch:w.tip)
      button(panel,w.back,()=>show(focusBeforeHelp))
    } else {
      element(panel,'output',w.blue+' '+game.score[0]+' – '+game.score[1]+' '+w.red)
      button(panel,w.again,begin)
      button(panel,w.select,choose)
    }
    if (mode!=='help') button(panel,w.menu,homeScreen)
    panel.querySelector('button').className='primary'
  }
  if (mode!=='home' || document.activeElement!==document.body)
    screen.querySelector('button').focus({preventScroll:true})
}
function homeScreen() {
  game=createGame(undefined,activeRoster.length?[activeRoster[0],activeRoster[1]??activeRoster[0]]:undefined)
  show('home')
}
function stamp(node,value,name) {
  if (node.dataset.value===value) return
  node.dataset.value=value
  node.setAttribute('aria-label',name?name+' '+value:value)
  node.replaceChildren()
  if (name) node.append(label(name))
  if (value) node.append(label(value,node.id==='call'?'gold':'plain'))
}
function hud() {
  const t=Math.ceil(game.time)
  stamp($('time'),Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
  stamp($('#blue'),String(game.score[0]),w.blue)
  stamp($('#red'),String(game.score[1]),w.red)
  stamp($('#call'),game.phase==='goal'?w.goal:game.phase==='countdown'?
    String(Math.ceil(game.timer)):elapsed<goUntil?w.start:'')
}
function frame(now) {
  const delta=Math.max(0,(now-last)/1000)
  last=now
  const events=[]
  const menu=mode==='home'||(mode==='help' && focusBeforeHelp==='home')
  if (mode==='match') {
    const [left,right]=game.players
    const x0=left.x, x1=right.x
    // Ignora atrasos longos para evitar uma rajada de ações após suspensão.
    accumulator+=Math.min(.1,delta)
    const stepped=accumulator>=dt
    while (accumulator>=dt && mode==='match') {
      command=input.read()
      events.push(...step(game,command))
      accumulator-=dt
      elapsed+=dt
      if (game.phase==='ended') show('result')
    }
    if (stepped)
      running(game.phase==='playing' && ((left.grounded && x0!==left.x) || (right.grounded && x1!==right.x)))
    for (const event of events) {
      // As reposições também emitem start, mas só a abertura recebe apito.
      if (event.type!=='start' || !game.score.some(Boolean)) sound(event.type)
      if (event.type==='start') goUntil=elapsed+.45
      if (event.type==='end' && game.score[0]!==game.score[1] && !events.some(e=>e.type==='goal'))
        sound(game.score[0]>game.score[1]?'victory':'defeat')
    }
    hud()
  } else if (menu || mode==='result') elapsed+=delta
  if (mode!=='select') draw(ctx,game,elapsed,events,menu,reduced.matches)
  if (mode==='match') window.debugFrame?.(ctx,game,command,delta)
  requestAnimationFrame(frame)
}
homeScreen()
watchCatalog(catalog,next=>{
  catalog=next
  const roster=next.data.characters.filter(c=>c.active)
  if (JSON.stringify(roster)===JSON.stringify(activeRoster) && activeRoster.length) return
  activeRoster=roster
  // Os jogadores em campo já possuem cópias dos dados da partida.
  if (mode==='select') show('select',selectionView.snapshot?.())
  else if (mode==='home') homeScreen()
})
requestAnimationFrame(frame)
