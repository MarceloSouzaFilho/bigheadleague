import {config} from './config.js'
const panel=document.createElement('details')
panel.style='position:fixed;top:0;left:0;background:#12122cea;padding:6px;max-height:80vh;overflow:auto;font:13px monospace'
panel.innerHTML='<summary>Debug</summary><pre></pre>'
document.body.append(panel)
for (const [section,key] of [['player','moveSpeed'],['player','kickForce'],['player','jumpForce'],['ball','gravity'],['ball','restitution'],['ai','reactionTime']]) {
  const row=document.createElement('label')
  const slider=document.createElement('input')
  const value=config[section][key]
  slider.type='range'
  slider.min=value/2
  slider.max=key==='restitution'?1:value*1.5
  slider.step=value>1?1:.01
  slider.value=value
  slider.oninput=()=>config[section][key]=Number(slider.value)
  row.append(key,slider)
  panel.append(row,document.createElement('br'))
}
let fps=60
window.debugFrame=(c,g,input,delta)=>{
  c.save()
  c.strokeStyle='cyan'
  c.lineWidth=2
  function circle(x,y,r,facing=0) {
    c.beginPath()
    c.arc(x,y,r,facing===1?-Math.PI/2:facing?Math.PI/2:0,facing===1?Math.PI/2:facing?Math.PI*1.5:Math.PI*2)
    c.closePath()
    c.stroke()
  }
  const p=config.player,b=g.ball
  for (const a of g.players) {
    circle(a.x,a.y-p.headOffset,p.headRadius)
    circle(a.x,a.y-p.bodyOffset,p.bodyRadius)
    circle(a.x,a.y-p.kickOffset,p.kickRange,a.facing)
  }
  circle(b.x,b.y,config.ball.radius)
  c.beginPath()
  c.moveTo(b.x,b.y)
  c.lineTo(b.x+b.vx*.2,b.y+b.vy*.2)
  c.stroke()
  c.strokeStyle='yellow'
  const target=g.ai.target
  if (target) circle(target.x,target.y,9)
  c.restore()
  fps=.95*fps+.05/Math.max(.001,delta)
  const pos=a=>[Math.round(a.x),Math.round(a.y)].join(',')
  panel.querySelector('pre').textContent=[Math.round(fps)+' FPS',g.ai.state,...g.players.map(pos),'ball '+pos(b),...Object.keys(input).filter(k=>input[k])].join('\n')
}
