const ink='#191433', white='#fffaf0'
function brush(c) {
  return (x,y,w,h,color=ink) => {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
}

// Coordenadas em pixels do sprite com pivô entre as chuteiras.
export function player(c,p,side,t,scale,mood) {
  const r=brush(c)
  const a=p.character.appearance
  const {primaryColor:cloth,hairColor:hair,skinColor:skin,secondaryColor:trim}=a
  const [shade,light,shadow,shine]=palette(a)
  const happy=mood==='win'||mood==='goal'
  const sad=mood==='loss'
  const kick=!mood&&p.kickTime>0
  const air=!mood&&!p.grounded
  const run=!mood&&!air&&Math.abs(p.vx)>20
  const frame=Math.floor(t*14)%6
  const stride=run?[0,3,5,0,-3,-5][frame]:0
  const bob=sad?2:run?-(frame%3===2):Math.floor(t*2.6)%2
  const hop=happy?Math.round(Math.abs(Math.sin(t*8))*(mood==='win'?7:4)):0
  c.save()
  c.translate(Math.round(p.x),Math.round(p.y)-hop*scale)
  c.scale(p.facing*scale,scale)
  if(a.hair==='long') {
    r(-17,-41+bob,12,29)
    r(-16,-39+bob,9,25,hair)
    r(-15,-34+bob,2,18,shine)
  }
  for (const dir of [-1,1]) {
    const shooting=kick&&dir===1
    const x=dir*(5+stride)+(shooting?9:0)
    const y=shooting?-9:air?(p.vy<0&&dir>0?-5:-2):run&&stride*dir<0?-3:0
    r(x-3,y-9,6,8)
    r(x-2,y-8,4,5,a.socksColor)
    r(x-2,y-7,4,1,cloth)
    r(x-4,y-4,10,4)
    r(x-3,y-5,6,2)
    r(x-2,y-4,4,2,a.bootsColor)
    r(x+2,y-3,3,1,white)
    r(x-2,y-1,6,1,light)
    if(shooting) r(5,-12,7,4)
  }
  r(-8,-11,17,5)
  r(-7,-10,15,3,a.shortsColor)
  r(-6,-10,2,3,trim)
  r(5,-10,2,3,trim)
  c.translate(0,bob)
  if(a.body==='athletic') {
    r(-10,-19,21,11)
    r(-9,-18,19,9,shade)
  }
  r(-8,-20,17,11)
  r(-7,-19,15,9,shade)
  r(-4,-18,11,7,cloth)
  if(a.uniform==='sash') {
    for(let i=0;i<6;i++) r(i-3,-11-i,4,1,trim)
  } else if(a.uniform==='hoops') {
    r(-6,-15,13,2,trim)
    r(-6,-12,13,1,trim)
  } else {
    r(-3,-15,2,4,light)
    r(4,-15,2,4,trim)
  }
  for(const d of [-1,1]) {
    const up=happy||air&&p.vy>0
    const x=d*(up?16:10)+(run?-stride*d:0)
    const y=up?-23:sad?-10:-13
    r(Math.min(d*7,x)-2,up?-19:-17,Math.abs(x-d*7)+5,5)
    r(Math.min(d*7,x)-1,up?-18:-16,Math.abs(x-d*7)+3,3,cloth)
    r(x-3,y-3,6,6)
    r(x-2,y-2,4,4,shadow)
    r(x-2,y-2,4,3,skin)
    r(x-2,y-3,4,1,white)
  }
  face(r,a,shadow,happy,sad,t)
  hairstyle(r,a,light,shine)
  c.restore()
}

// A paleta original mantém os reflexos desenhados à mão na migração.
function palette(a) {
  const cloth=a.primaryColor.toLowerCase()
  const skin=a.skinColor.toLowerCase()
  const hair=a.hairColor.toLowerCase()
  const mix=(hex,target,amount)=>'#'+hex.slice(1).match(/../g).map(v=>
    Math.round(parseInt(v,16)*(1-amount)+target*amount).toString(16).padStart(2,'0')).join('')
  return [
    cloth==='#2165ff'?'#2736a5':cloth==='#ff3544'?'#ac1848':mix(cloth,20,.38),
    cloth==='#2165ff'?'#55ddff':cloth==='#ff3544'?'#ff9562':mix(cloth,255,.45),
    skin==='#ffbd74'?'#d66a50':skin==='#cf7346'?'#913744':mix(skin,16,.29),
    hair==='#342b61'?'#55529a':hair==='#72243e'?'#c34936':mix(hair,255,.26)
  ]
}

function face(r,a,shadow,happy,sad,t) {
  const skin=a.skinColor
  if(a.head==='square') {
    r(-15,-42,30,25)
    r(-14,-41,28,23,shadow)
  }
  // Rosto em três quartos, direção definida pela simulação.
  r(-13,-43,27,24)
  r(-16,-39,32,16)
  r(-10,-22,22,5)
  r(-7,-19,16,3)
  r(-11,-40,23,20,shadow)
  r(-8,-27,19,9,shadow)
  r(-6,-38,20,15,skin)
  r(-5,-25,17,5,skin)
  r(-3,-21,12,2,skin)
  r(-14,-29,7,7)
  r(-13,-28,5,5,skin)
  r(-12,-27,3,3,shadow)
  r(-11,-31,3,5)
  if(!['spiky','curly'].includes(a.hair)) {
    r(-11,-42,23,7,shadow)
    r(-6,-42,18,8,skin)
    r(-4,-41,7,1,white)
  }
  eyes(r,a,shadow,happy,sad,t)
  facialHair(r,a)
  mouth(r,happy,sad,shadow)
}

function eyes(r,a,shadow,happy,sad,t) {
  const skin=a.skinColor
  for(const x of [-5,8]) {
    const width=x<0?8:6
    r(x,-31,width,7)
    r(x,-30,width-1,6,white)
    r(x+width-5,-30,4,6,a.eyeColor)
    r(x+width-4,-29,1,2,white)
    r(x,-23,4,1,shadow)
    if(happy||sad||t%4.5>4.38) {
      r(x,-31,width,7,skin)
      r(x,-28,width,2)
      if(happy) r(x+1,-29,width-2,2)
    }
    if(happy||sad) continue
    if(a.eyes==='normal') r(x,-34,width,1)
    if(a.eyes==='wide') {
      r(x,-34,width,1)
      r(x,-32,width,2,white)
    }
    if(a.eyes==='relaxed') {
      r(x,-31,width,3,skin)
      r(x,-28,width,1)
    }
    if(a.eyes==='angry') {
      for(let k=0;k<width;k++) r(x+k,-34+Math.floor((x<0?k:width-k)/2),1,4)
    }
    if(a.eyes==='determined') {
      r(x,-34,width,2)
      r(x+(x<0?3:0),-33,width-3,2)
      r(x+(x<0?6:0),-32,2,2)
    }
  }
}

function facialHair(r,{beard,beardColor:color}) {
  if(beard==='none') return
  if(beard==='mustache'||beard==='goatee') {
    r(0,-24,10,2,color)
    r(-1,-23,2,3,color)
    r(9,-23,2,3,color)
    if(beard==='mustache') return
  } else {
    r(-8,-25,4,6,color)
    r(-6,-21,7,3,color)
    r(10,-24,3,5,color)
  }
  const depth={trim:1,full:3,goatee:2,extended:6}[beard]
  const x=beard==='goatee'?1:-5
  r(x,-19,10-x,depth+1,color)
  r(x+2,-18+depth,6-x,1)
}

function mouth(r,happy,sad,shadow) {
  r(5,-26,2,2,shadow)
  r(1,-22,8,2)
  if(happy) {
    r(2,-22,6,4)
    r(3,-20,4,1,'#ff5978')
  } else if(!sad) {
    r(2,-22,6,1,white)
    r(8,-23,2,2)
  }
}

function hairstyle(r,a,light,shine) {
  const {hair:style,hairColor:hair,primaryColor:cloth}=a
  if(style==='bald') return
  if(style==='curly') {
    for(const [x,y] of [[-16,-44],[-11,-49],[-3,-51],[5,-49],[10,-45],[-17,-39]]) {
      r(x,y+2,9,8)
      r(x+2,y,6,12)
      r(x+1,y+3,7,6,hair)
      r(x+2,y+1,5,7,hair)
      r(x+2,y+2,4,2,shine)
    }
    r(-14,-39,29,4,cloth)
    r(-13,-39,28,2,white)
    r(-17,-38,4,4,cloth)
  } else if(style==='spiky') {
    for(const [x,y,w] of [[-18,-41,8],[-16,-47,10],[-10,-50,11],[-2,-52,10],[6,-48,10]]) {
      for(let j=0;j<10;j++) {
        r(x+Math.floor(j/2),y+j,w,2)
        r(x+2+Math.floor(j/2),y+j+2,w-3,2,hair)
      }
      r(x+4,y+3,4,2,shine)
    }
    r(-14,-41,27,5,hair)
    r(-14,-38,8,7,hair)
    r(-8,-38,4,5)
    r(-4,-38,4,3)
    r(-15,-34,4,2,light)
  } else if(style==='mohawk') {
    for(let x=-6;x<10;x+=4) {
      r(x,-51,5,12)
      r(x+1,-49,3,9,hair)
      r(x+1,-48,2,4,shine)
    }
  } else {
    const short=style==='short'
    r(-14,short?-45:-47,28,short?7:10)
    r(-13,short?-44:-46,26,short?5:8,hair)
    r(-15,-41,7,short?7:11,hair)
    r(-10,short?-43:-45,12,2,shine)
    if(style==='swept') {
      for(let i=0;i<7;i++) r(i*2-9,-41+Math.floor(i/2),6,4,hair)
    } else if(!short) {
      for(let x=-8;x<13;x+=5) r(x,-39,4,4,hair)
    }
  }
}

export function preview(canvas,character,animation='idle',facing=1,t=0) {
  const c=canvas.getContext('2d')
  const {width,height}=canvas
  c.clearRect(0,0,width,height)
  const scale=Math.min(width/48,height/64)
  const phase=t%1
  const jumping=animation==='jump'
  const p={character,facing,x:width/2,y:height-2*scale,
    grounded:!jumping,vx:animation==='run'?120:0,vy:phase-.5,
    kickTime:animation==='kick'&&phase<.35?.19:0}
  if(jumping) p.y-=Math.round(9*Math.sin(phase*Math.PI))*scale
  player(c,p,0,t,scale,animation==='goal'?'goal':'')
}

export function football(c,x,y,s,angle) {
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.scale(s,s)
  const r=brush(c)
  for(let i=-8;i<8;i++) {
    const w=Math.round(Math.sqrt(64-(i+.5)**2))
    r(-w,i,w*2,1)
    if(Math.abs(i+.5)<7) {
      r(1-w,i,w*2-2,1,'#a4b8e4')
      if(i<5) r(1-w,i,w*2-3,1,white)
    }
  }
  for(let i=0;i<5;i++) {
    const a=angle+i*Math.PI*2/5
    const px=Math.round(Math.cos(a)*6), py=Math.round(Math.sin(a)*6)
    r(px-2,py-1,4,2)
    r(px-1,py-2,2,4)
    for(let j=2;j<6;j++) r(Math.floor(px*j/6),Math.floor(py*j/6),1,1,'#63729d')
  }
  r(-2,-2,4,4)
  r(-1,-3,2,6)
  c.restore()
}
