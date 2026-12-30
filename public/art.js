import { stadium } from './scenery.js'
import { player, football } from './sprites.js'
import { config } from './config.js'

const particles = []
let previous
let goalAt=-Infinity
const colors=['#fffaf0','#ffcf33','#40ebff','#ff488b','#82ff65']

function burst({type,x,y},t) {
  const goal=type==='goal'
  const dust=type==='land'||type==='jump'
  if (!goal&&!dust&&!['kick','bar','bounce','start'].includes(type)) return
  const n=goal?96:dust?6:10
  for(let i=0;i<n;i++) {
    const a=i*2*Math.PI/n
    const speed=(dust?60:150)+i%3*25
    particles.push({
      t, life:goal?1.85:dust?.21:.26,
      x:goal?i*10:x??480, y:goal?-(i*89%290):y??200,
      vx:Math.cos(a)*(goal?70:speed), vy:goal?90:Math.sin(a)*speed-75,
      color:goal?colors[i%5]:dust?'#bef693':colors[i%2]
    })
  }
}

export function draw(c,game,t,events=[],menu=false,reducedMotion=false) {
  c.save()
  c.imageSmoothingEnabled=false
  if (previous!==game||menu||reducedMotion) {
    particles.length=0
    goalAt=-Infinity
  }
  previous=game
  if (!menu&&!reducedMotion) for(const event of events) {
    // O último gol pode chegar no mesmo passo do encerramento.
    if(event.type==='goal') goalAt=t
    burst(event,t)
  }
  const progress=(t-goalAt)/config.match.goalCelebrationDuration
  c.drawImage(stadium(menu,progress),0,0,960,540)
  if(!game?.players?.[0]?.character||!game.players[1]?.character) {
    c.restore()
    return
  }
  const players=menu?game.players.map(({character},i)=>({
    character,x:i?790:170,y:463,facing:i?-1:1,grounded:true
  })):game.players
  const b=menu?{x:480,y:445}:game.ball
  const scale=menu?4:2
  c.fillStyle='#11204366'
  for(const p of [...players,b]) {
    const w=scale*(p===b?7:16)
    c.fillRect(Math.round(p.x)-w,461,2*w,8)
    c.fillRect(Math.round(p.x)-w+8,458,2*w-16,14)
  }
  for(let i=0;i<2;i++) {
    let mood=''
    if(!menu&&game.phase==='goal'&&game.scorer===i) mood='goal'
    if(!menu&&game.phase==='ended'&&game.score[i]!==game.score[1-i])
      mood=game.score[i]>game.score[1-i]?'win':'loss'
    player(c,players[i],i,reducedMotion?0:t+i*.17,scale,mood)
  }
  // Com cinco pontas, girar mais de 36° por quadro dá a impressão de giro invertido.
  const angle=menu||reducedMotion?0:(b.x-config.arena.width/2)/(config.ball.radius*2.5)
  football(c,b.x,b.y,menu?3:config.ball.radius/8,angle)
  for(let i=particles.length-1;i>=0;i--) {
    const p=particles[i], age=t-p.t
    if(age>=p.life||age<0) {
      particles.splice(i,1)
      continue
    }
    c.fillStyle=p.color
    c.globalAlpha=Math.min(1,6*(p.life-age))
    c.fillRect(Math.round(p.x+p.vx*age),Math.round(p.y+p.vy*age+200*age*age),4,7)
  }
  c.restore()
}
