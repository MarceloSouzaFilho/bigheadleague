const tau=Math.PI*2
const frames=64
const size=30
const cache=new Map()

// Distância normalizada até o contorno de uma estrela de cinco pontas.
function star(x,y) {
  const angle=Math.abs(((Math.atan2(y,x)+Math.PI/2+tau+Math.PI/5)%(tau/5))-Math.PI/5)
  return Math.hypot(x,y)*(Math.cos(angle)+2.75*Math.sin(angle))
}

const ring=Array.from({length:5},(_,i)=>{
  const angle=i*tau/5+Math.PI/10
  return [Math.cos(angle),Math.sin(angle)]
})

function pixel(x,y,sin,cos,tilt) {
  const radius=x*x+y*y
  if(radius>1) return null
  if(radius>.8) return '#181334'
  const z=Math.sqrt(1-radius)
  // A luz vem de cima à esquerda e permanece imóvel sobre a superfície giratória.
  const light=z-.39*x-.52*y
  const u=x*cos+y*sin, v=y*cos-x*sin
  const a=u*Math.cos(tilt)-z*Math.sin(tilt)
  const b=z*Math.cos(tilt)+u*Math.sin(tilt)
  const center=star(a,v)
  const blue=light>.99?'#413798':light>.56?'#28206f':'#191344'
  if(center<.72) return center<.55&&light>1.1?'#6055cf':blue
  if(center<.87) return light>.6?'#ffca48':'#e78239'
  for(const [dx,dy] of ring) {
    const along=a*dx+v*dy
    if(along*.91+b*.42<.81) continue
    const patch=star(a*dy-v*dx,b*.91-along*.42)
    if(patch<.47) return blue
    if(patch<.57) return '#59b7f4'
  }
  if(light>1.14) return '#ffffff'
  if(light>.78) return '#fffaf0'
  if(light>.53) return '#dbe8ff'
  return light>.22?'#aabde6':'#727db7'
}

// Grava faixas horizontais. A grade mantém o mesmo contorno em qualquer ângulo.
function frame(index) {
  if(cache.has(index)) return cache.get(index)
  const angle=tau*index/frames
  const sin=Math.sin(angle), cos=Math.cos(angle)
  const spans=[]
  for(let y=0;y<size;y++) {
    let start=0, last=null
    for(let x=0;x<=size;x++) {
      const color=pixel((x+.5)/15-1,(y+.5)/15-1,sin,cos,.19*sin)
      if(color!==last) {
        if(last) spans.push([start,y,x-start,last])
        start=x
        last=color
      }
    }
  }
  cache.set(index,spans)
  return spans
}

export function football(c,x,y,s,angle) {
  const index=(Math.round(angle*frames/tau)%frames+frames)%frames
  const d=s*16
  const left=Math.round(x)-d/2, top=Math.round(y)-d/2
  const edge=i=>Math.round(d*i/size)
  for(const [i,j,w,color] of frame(index)) {
    c.fillStyle=color
    c.fillRect(left+edge(i),top+edge(j),edge(i+w)-edge(i),edge(j+1)-edge(j))
  }
}
