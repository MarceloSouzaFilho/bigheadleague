const ink='#191433', white='#fffaf0'
function brush(c) {
  return (x,y,w,h,color=ink) => {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
}

// Máscaras em degraus, sem antialias. Só os contornos fixos entram no cache.
const masks=new Map()
function paint(r,color,points) {
  let spans=masks.get(points)
  if(!spans) {
    spans=[]
    const vertices=points.split(' ').map(p=>p.split(',').map(Number))
    const rows=vertices.map(p=>p[1])
    for(let y=Math.min(...rows);y<Math.max(...rows);y++) {
      const hits=[]
      let [u,v]=vertices.at(-1)
      for(const [x2,y2] of vertices) {
        if((y2>y)!==(v>y)) hits.push(Math.round(u+(x2-u)*(y+.5-v)/(y2-v)))
        u=x2
        v=y2
      }
      hits.sort((a,b)=>a-b)
      for(let i=0;i<hits.length;i+=2) {
        if(hits[i+1]>hits[i]) spans.push([hits[i],y,hits[i+1]-hits[i]])
      }
    }
    masks.set(points,spans)
  }
  for(const [x,y,w] of spans) r(x,y,w,1,color)
}

function tint(base,to,k) {
  const v=parseInt(base.slice(1),16), w=parseInt(to.slice(1),16)
  let result=0
  for(const shift of [16,8,0]) result|=Math.round(((v>>shift)&255)*(1-k)+((w>>shift)&255)*k)<<shift
  return '#'+result.toString(16).padStart(6,'0')
}

function head(r,a,happy,sad,face) {
  const skin=a.skinColor, shade=tint(skin,'#9a2344',.46), lit=tint(skin,'#fff4c2',.37)
  const square=a.head==='square'
  const path=(color,points)=>paint(r,color,points)
  path(ink,square?'9,14 15,8 34,8 40,13 40,30 36,35 15,35 9,29':'9,16 15,9 33,8 40,15 40,27 36,32 30,36 24,36 14,32 9,27')
  path(shade,square?'10,15 16,9 33,9 39,14 39,30 35,34 16,34 10,29':'10,17 16,10 33,9 39,16 39,27 35,31 30,35 24,35 15,31 10,26')
  path(skin,'15,15 30,10 37,14 39,19 39,26 35,31 30,34 25,34 20,31 16,25')
  path(lit,'18,16 31,12 37,16 38,20 28,24 25,27 20,25')
  path(lit,'30,26 38,23 38,27 34,30 32,30')
  // Orelha, nariz e luz da maçã do rosto.
  r(8,22,7,7)
  r(10,28,6,2)
  r(9,23,6,4,skin)
  r(10,26,5,3,shade)
  r(10,24,3,1,shade)
  r(12,25,2,2,shade)
  r(29,27,3,1,shade)
  r(30,26,2,1,white)
  r(18,27,5,1,lit)
  r(17,28,2,1,shade)
  r(20,28,1,1,shade)
  if(a.hair==='bald'||a.hair==='mohawk') {
    path(ink,'9,18 10,13 15,8 20,6 31,6 37,10 40,16 40,18')
    path(skin,'10,18 11,14 16,9 21,7 31,7 36,11 39,16 39,18')
    r(16,11,5,1,lit)
    r(17,10,7,1,lit)
  }
  eyes(r,a,happy,sad,face)
  beard(r,a)
  if(face==='kick'||face==='roar') {
    r(23,29,11,4)
    r(25,28,7,6)
    r(24,29,9,1,white)
    r(26,32,5,2,'#ff6479')
  } else if(face==='guard') {
    r(21,28,3,2)
    r(23,29,3,2)
    r(25,30,8,2)
    r(24,30,4,1,white)
    r(19,27,2,1,lit)
  } else if(face==='wink'||face==='smile') {
    r(21,28,12,3)
    r(23,30,9,2)
    r(25,32,6,1)
    r(22,29,10,1,white)
    r(24,30,7,1,white)
    r(17,27,4,1,'#ff8776')
    r(35,27,3,1,'#ff8776')
  } else if(face==='sigh') {
    r(28,29,5,4)
    r(29,30,3,2,'#ed7784')
    r(29,30,2,1,white)
  } else if(happy) {
    r(22,28,13,3)
    r(23,29,11,3)
    r(25,31,7,3)
    r(23,29,11,1,white)
    r(26,32,5,1,'#ff6479')
  } else if(sad) {
    r(25,30,7,1)
    r(24,31,2,1)
    r(31,31,2,1)
  } else if(a.eyes==='angry') {
    r(24,29,10,3)
    r(25,30,8,1,white)
  } else if(a.eyes==='relaxed'||a.eyes==='normal'||a.hair==='curly') {
    r(25,30,6,1)
    r(30,29,3,1)
  } else {
    r(22,29,3,1)
    r(24,30,9,2)
    r(32,29,2,1)
    r(25,30,6,1,white)
  }
}

function eyes(r,a,happy,sad,face) {
  const style=a.eyes, iris=a.eyeColor
  const sparkle=tint(iris,'#98edff',.48)
  for(const near of [true,false]) {
    const x=near?16:30, w=near?12:8
    const wink=face==='wink'&&near
    const guard=face==='guard'
    const closed=happy||sad||wink||face==='sigh'||face==='blink'
    const slope=guard?(near?1:2):face==='kick'||face==='roar'||style==='angry'?5:style==='determined'?3:style==='normal'?1:0
    const upper=guard?22:style==='wide'?18:style==='relaxed'?22:20
    if(!closed) {
      r(x+1,upper,w-2,27-upper)
      r(x,upper+1,w,5-(upper-20))
      r(x+1,upper+1,w-2,25-upper,white)
      const i=x+w-(near?8:6)
      r(i,upper+1,5,25-upper,iris)
      r(i+1,upper+1,3,24-upper)
      r(i+1,25,3,1,sparkle)
      if(near) r(x-1,upper,3,1)
    } else if(wink||happy) {
      r(x,23,w,2)
      r(x+2,21,w-4,2)
      r(x+3,20,w-6,1)
      r(x+3,23,w-6,2,a.skinColor)
      if(wink) {
        r(x-2,22,3,1)
        r(x-1,25,3,1)
      }
    } else {
      r(x+1,23,w-2,2)
      r(x,24,w,1)
      if(sad) r(x+2,25,2,3,'#7dd9ff')
    }
    for(let j=0;j<w;j++) {
      const s=near?j:w-1-j
      const h=Math.floor(s*slope/(w-1))
      const y=guard?(near?17:19):style==='relaxed'?19:style==='wide'?15:16
      r(x+j,sad?19-Math.floor(s*3/w):y+h,1,s===0?1:2)
      if(!closed&&!guard&&slope>1) r(x+j,upper-1+Math.floor(h*.65),1,2)
    }
    if(!closed) {
      const dot=x+w-(near?7:5)
      r(dot,Math.min(23,upper+2),2,2,'#ffffff')
      r(dot+2,25,1,1,sparkle)
    }
  }
}

function beard(r,a) {
  const b=a.beard, base=a.beardColor
  if(b==='none') return
  const dark=tint(base,ink,.5), light=tint(base,white,.32)
  if(b==='mustache'||b==='goatee') {
    paint(r,dark,'18,29 25,28 29,29 33,28 38,30 35,31 28,29 22,31 18,31')
    r(23,28,5,1,base)
    r(32,28,3,1,base)
    if(b==='mustache') return
    r(25,32,7,3,dark)
    r(27,33,4,3,base)
    r(28,33,1,2,light)
    return
  }
  paint(r,dark,'13,26 17,26 21,30 27,33 32,33 39,27 37,32 31,36 23,36 15,32')
  r(17,30,3,2,base)
  r(20,32,3,2,base)
  r(26,34,6,1,base)
  if(b==='trim') {
    r(18,30,3,1,light)
    r(23,32,2,1,base)
    r(27,33,3,1,light)
    return
  }
  paint(r,base,'15,27 19,30 25,32 32,32 38,28 37,32 32,37 23,37 16,33')
  r(21,28,6,2,base)
  r(31,28,5,2,base)
  r(24,33,3,1,light)
  r(28,34,2,1,light)
  if(b==='extended') {
    paint(r,dark,'18,33 35,33 34,37 29,41 24,39')
    paint(r,base,'21,33 33,33 29,39')
    r(26,34,2,3,light)
  }
}

function hair(r,a) {
  const style=a.hair, base=a.hairColor
  const dark=tint(base,ink,.48), gloss=tint(base,'#c4baff',.36), rim=tint(base,'#ffe6bb',.69)
  const path=(color,points)=>paint(r,color,points)
  if(style==='bald') return
  if(style==='spiky') {
    path(ink,'12,27 3,19 8,19 1,10 11,12 3,4 17,7 11,0 24,4 30,1 30,4 42,2 38,8 45,9 39,13 41,18 34,13 29,13 29,17 22,13 17,15 16,25')
    path(dark,'12,25 6,20 11,20 4,12 14,14 7,6 21,11 37,9 39,15 32,11 28,15 22,11 15,16 14,23')
    path(base,'7,13 15,15 8,6 20,9 15,2 24,6 28,3 28,6 39,4 35,9 42,10 37,12 35,10 28,11 28,14 23,11 15,15 13,21')
    path(gloss,'11,8 21,11 18,5 24,9 28,5 27,10 36,7 33,11 26,10 22,12 17,12')
    r(15,10,4,1,rim)
    r(22,8,2,1,rim)
    r(29,9,4,1,rim)
    r(8,14,5,1,gloss)
    r(7,13,2,1,gloss)
    r(31,6,5,1,gloss)
    r(14,16,2,2,gloss)
    return
  }
  if(style==='curly') {
    for(const [x,y] of [[5,12],[6,7],[11,4],[17,1],[24,2],[31,3],[35,8],[22,5],[14,7]]) {
      r(x+2,y,7,11)
      r(x,y+2,11,7)
      r(x+1,y+1,9,9,dark)
      r(x+2,y+1,7,7,base)
      r(x+1,y+3,8,3,base)
      r(x+3,y+2,x%3+2,2,y>7?base:gloss)
      r(x+2,y+3,2,3,gloss)
      if(y<6&&x!==31) r(x+4,y+2,2,1,rim)
      r(x+5,y+6,3,2,dark)
    }
    path(ink,'8,14 36,11 41,12 40,16 28,15 11,19')
    path(a.primaryColor,'10,15 34,12 39,13 39,15 28,14 11,18')
    r(13,15,9,1,white)
    r(24,14,10,1,white)
    return
  }
  if(style==='mohawk') {
    path(ink,'9,16 12,7 18,9 19,2 25,5 31,0 36,5 35,12 28,16 17,13')
    path(base,'11,14 13,9 20,11 20,4 26,8 31,2 34,5 33,11 28,14 18,12')
    path(gloss,'19,11 22,7 25,10 31,4 29,10 26,12')
    r(29,7,2,2,rim)
    return
  }
  if(style==='short') {
    path(ink,'8,22 8,13 14,8 20,6 34,6 39,10 39,15 18,15 14,23')
    path(dark,'9,21 9,13 15,9 22,7 33,7 38,11 38,14 17,14 13,22')
    path(base,'10,16 11,12 18,8 33,7 38,11 37,12 18,12')
    r(17,10,12,1,gloss)
    r(20,9,7,1,rim)
    r(10,18,5,1,gloss)
    r(10,20,3,1,gloss)
    return
  }
  path(ink,'8,22 6,15 10,8 18,4 30,4 38,8 41,15 38,18 33,14 26,16 20,14 15,18 14,24')
  path(dark,'9,21 8,15 11,9 19,5 30,5 37,9 39,15 34,12 18,13 13,22')
  path(base,'9,17 11,10 20,5 30,5 36,9 38,13 31,11 26,13 20,11')
  path(gloss,'11,13 17,7 23,7 20,9 31,7 36,11 28,10 24,12 21,10')
  r(16,9,5,1,rim)
  r(26,8,3,1,rim)
  if(style==='swept') {
    path(ink,'9,13 20,3 42,0 35,9 18,13 4,22')
    path(base,'10,13 21,4 40,1 34,8 18,12 7,18')
    path(gloss,'14,10 22,5 36,3 30,6 23,7 8,17')
    r(23,5,7,1,rim)
    path(ink,'12,12 36,7 29,15 23,18 21,15 11,21')
    path(base,'12,13 35,7 23,16 23,13 12,19')
    path(gloss,'12,17 19,10 24,12 30,9 24,14 22,12')
  } else if(style==='medium') {
    path(dark,'7,14 35,10 41,20 34,15 30,18 25,13 21,19 20,15 14,26 13,20 5,24')
    path(base,'8,14 35,10 39,17 34,13 30,16 25,11 15,21 16,16 7,21')
    r(12,15,5,1,gloss)
  } else {
    path(base,'9,14 22,7 16,17 14,26 11,22 10,30 7,20')
    r(9,14,2,8,gloss)
    r(12,13,2,4,rim)
    path(dark,'25,8 35,9 40,15 35,13 30,19')
  }
}

// Um gesto de cada vez. A ação física substitui a expressão de repouso no mesmo quadro.
function performancePose(character,t,idle) {
  let seed=0
  for(const ch of character.id??'') seed=(seed*31+ch.charCodeAt(0))>>>0
  const {hair,eyes}=character.appearance
  const gesture=hair==='spiky'?'wink':hair==='curly'?'guard':
    eyes==='angry'||hair==='mohawk'?'roar':eyes==='relaxed'||hair==='long'?'sigh':
    ['wink','guard','roar','sigh'][seed%4]
  const period=3.3+(seed%11)*.09
  const time=t%period
  const breath=Math.sin(t*(4+(seed%9)*.17))
  const offset=gesture==='guard'?.99:.58
  const beat=time-offset-(seed%5)*.04
  const pulse=idle&&beat>0&&beat<1.04?Math.min(1,beat*4,(1.04-beat)*3.5):0
  const active=pulse>.65
  const prepare=idle&&beat>-.16&&beat<0
  const blink=idle&&time>period-.27&&time<period-.14
  const nod=gesture==='guard'||gesture==='sigh'?1:-1
  const bob=prepare?-nod:active?nod:Math.round(breath*.75)
  const lean=idle?Math.round(pulse*(gesture==='wink'?-1:1)):0
  return {gesture,pulse,active,blink,bob,lean,beat}
}

// Desloca só as pontas. O atraso é analítico para manter a pose em pausas e saltos de quadro.
function flowingBrush(r,wind,back=false,root=13) {
  if(!wind) return r
  return (x,y,w,h,color)=>{
    for(let row=y;row<y+h;row++) {
      const distance=back?Math.max(0,row-21)/19:Math.max(0,root-row)/root
      const shift=Math.round(wind*distance)
      r(x+shift,row,w,1,color)
    }
  }
}

function hairDrift(style,t,pose,run,air,kick,vy) {
  const strength=style==='short'?.95:style==='curly'?1.4:2
  const beat=pose.beat
  let wave=Math.sin(4*t-.55)
  if(run) wave=-.64+.36*Math.sin(t*14)
  else if(air) wave=vy<0?-.9:.85
  else if(kick) wave=-1
  else if(beat>-.14&&beat<1.43) {
    wave=beat<.13?-.75:beat<.42?1:beat<.85?.4:beat<1.12?-.92:.48
    if(pose.gesture==='guard'||pose.gesture==='sigh') wave*=-1
  }
  return t===0?0:Math.round(wave*strength)
}

export function player(c,p,side,t,scale,mood) {
  const r=brush(c), a=p.character.appearance
  const happy=mood==='win'||mood==='goal', sad=mood==='loss'
  const kick=!mood&&p.kickTime>0, air=!mood&&!p.grounded
  const run=!mood&&!air&&Math.abs(p.vx)>20
  const phase=Math.floor(t*14)%6
  const stride=run?[0,3,5,0,-3,-5][phase]:0
  const idle=!mood&&!air&&!run&&!kick
  const pose=performancePose(p.character,t,idle)
  const {gesture,beat,pulse,active}=pose
  const wind=hairDrift(a.hair,t,pose,run,air,kick,p.vy)
  let face=kick?'kick':pose.blink?'blink':''
  if(active) face=gesture
  if(gesture==='wink'&&pulse>.38) face=beat>=.38&&beat<.59?'wink':'smile'
  const bob=sad?2:run?-(phase%3===2):idle?pose.bob:0
  const hop=happy?Math.round(Math.abs(Math.sin(t*8))*(mood==='win'?7:4)):0
  const cloth=a.primaryColor, trim=a.secondaryColor, skin=a.skinColor
  const shade=tint(cloth,ink,.48), shine=tint(cloth,white,.42)
  c.save()
  c.translate(Math.round(p.x),Math.round(p.y)-(52+hop)*scale)
  c.scale(p.facing*scale,scale)
  c.translate(-24,0)
  if(a.hair==='long') {
    const back=flowingBrush(r,wind,true)
    paint(back,ink,'8,13 37,15 42,38 35,35 26,38 13,40 4,36 7,31 2,33')
    paint(back,a.hairColor,'9,15 35,15 40,35 35,33 18,36 7,36 10,24 4,31')
    back(7,25,2,8,tint(a.hairColor,white,.28))
  }
  for(const d of [-1,1]) {
    const shooting=kick&&d===1
    const x=shooting?40:24+d*(6+stride)
    const y=shooting?43:air?(p.vy<0&&d>0?47:50):run&&stride*d<0?49:52
    r(x-4,y-11,7,10)
    r(x-3,y-9,5,6,a.socksColor)
    r(x-3,y-7,5,1,cloth)
    r(x-4,y-5,8,5)
    r(x-4,y-3,11,3)
    r(x-3,y-4,6,3,a.bootsColor)
    r(x+2,y-2,4,1,a.bootsColor)
    r(x,y-4,2,1,white)
    r(x-2,y-2,3,1,trim)
    if(shooting) {
      r(30,40,8,4)
      r(31,41,6,2,a.socksColor)
    }
  }
  paint(r,ink,'15,39 33,39 35,46 26,46 24,44 22,46 13,46')
  r(15,41,18,3,a.shortsColor)
  r(14,44,8,1,a.shortsColor)
  r(26,44,8,1,a.shortsColor)
  r(16,42,2,3,trim)
  r(30,42,2,3,trim)
  c.translate(0,bob)
  const broad=a.body==='athletic'?2:0
  r(15-broad,32,19+broad*2,10)
  r(16-broad,33,17+broad*2,8,shade)
  r(18,34,14,7,cloth)
  r(17,35,2,5,shine)
  if(a.uniform==='sash') paint(r,trim,'17,41 27,34 32,34 22,41')
  if(a.uniform==='hoops') {
    r(17,36,16,2,trim)
    r(17,39,16,2,trim)
  }
  if(a.uniform==='stripes') {
    r(20,34,2,7,trim)
    r(29,34,2,7,trim)
    r(24,36,2,5,shine)
  }
  if(a.uniform==='split') {
    r(25,34,8,7,trim)
    r(27,37,3,2,shade)
  }
  const raised=[]
  for(const d of [-1,1]) {
    const up=happy||air&&p.vy>0
    const lift=gesture==='wink'?(d<0?13:1):gesture==='guard'?(d>0?10:6):gesture==='roar'?8:-3
    const reach=gesture==='sigh'?-2:lift>8?6:3
    const x=24+d*(up?17:12+Math.round(reach*pulse))+(run?-stride*d:0)
    const y=up?29:sad?43:39-Math.round(lift*pulse)
    const shoulder=24+d*8
    if(pulse>0&&lift>3) {
      // Manga inclinada e cotovelo dobrado. O punho passa à frente da bochecha.
      for(let border=1;border>=0;border--) {
        for(let j=0;j<=6;j++) {
          const cx=shoulder+Math.round((x-shoulder)*j/6)
          const cy=37-Math.round(pulse*4*j/6)
          r(cx-2-border,cy-2-border,4+2*border,4+2*border,border?ink:j<4?cloth:skin)
        }
        const elbow=37-Math.round(pulse*4)
        if(y<elbow) r(x-2-border,y,4+2*border,elbow-y+1,border?ink:skin)
      }
    } else {
      r(Math.min(shoulder,x)-3,up?32:34,Math.abs(x-shoulder)+6,6)
      r(Math.min(shoulder,x)-2,up?33:35,Math.abs(x-shoulder)+4,4,cloth)
    }
    if(y<35&&pulse>0) raised.push([x,y,d])
    else fist(x,y,d)
  }
  function fist(x,y,d) {
    r(x-4,y-3,8,6)
    r(x-3,y-4,6,8)
    r(x-3,y-2,6,4,tint(skin,ink,.38))
    r(x-2,y-1,5,4,skin)
    r(x-2,y-2,2,2,tint(skin,white,.48))
    r(x-3,y-3,6,1,trim)
    r(x+d-1,y,3,2,tint(skin,ink,.34))
    r(x+d-1,y-1,3,2,skin)
    r(x+d-1,y-1,2,1,tint(skin,white,.48))
  }
  r(22,35,8,1,trim)
  r(23,36,6,1,trim)
  r(24,37,4,1,trim)
  r(24,35,4,1,shade)
  c.translate(pose.lean,0)
  head(r,a,happy,sad,face)
  hair(flowingBrush(r,wind,false,a.hair==='short'?15:13),a)
  for(const [x,y,d] of raised) fist(x-pose.lean,y,d)
  c.restore()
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
