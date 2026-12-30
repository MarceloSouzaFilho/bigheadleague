const scenes = new Map()
const crowd=[]
let stands, celebration, lastFrame

function surface() {
  const canvas=document.createElement('canvas')
  canvas.width=480
  canvas.height=270
  return canvas
}

// A arquibancada e a câmera não se movem. Reutiliza duas superfícies em todas as festas.
function cheering(progress) {
  const frame=Math.floor(progress*20)
  if(lastFrame===frame) return celebration
  lastFrame=frame
  const c=celebration.getContext('2d')
  c.drawImage(stands,0,0)
  for(const fan of crowd) {
    const {x,y,shirt,skin,delay,end,height,rate,arm}=fan
    const age=(frame+.5)/20-delay
    const duration=end-delay
    const active=age>=0&&age<duration
    const wave=age*rate*Math.PI
    const strength=Math.min(1,(duration-age)*5)
    const lift=active?Math.round(Math.abs(Math.sin(wave))*height*strength):0
    const top=y-lift
    c.fillStyle=shirt
    c.fillRect(x,top,3,4)
    c.fillStyle=skin
    c.fillRect(x+1,top-2,2,2)
    if(active&&strength>.25) {
      const reach=Math.sin(wave)>.15?3:2
      if(arm!==1) c.fillRect(x-1,top-reach,1,reach+1)
      if(arm!==2) c.fillRect(x+3,top-5+reach,1,6-reach)
    }
  }
  foreground((x,y,w,h,color)=>{
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  },false)
  return celebration
}

// A arena estática só é pintada uma vez para cada modo.
export function stadium(menu,progress=0) {
  if(!menu&&progress>0&&progress<1) {
    if(!stands) stadium(false)
    return cheering(progress)
  }
  if (scenes.has(menu)) return scenes.get(menu)
  const canvas = surface()
  const c = canvas.getContext('2d')
  let seed = 213
  const random = n => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * n)
  function r(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  const sky = c.createLinearGradient(0, 0, 0, 148)
  ;['#331d78','#7541bb','#d360ba','#ff867f','#ffcd83'].forEach((v,i) => sky.addColorStop(i/4,v))
  r(0,0,480,160,sky)
  for (let i=0;i<88;i++) {
    const x=random(480), y=random(80)
    r(x,y,1,1,'#ffdfc7')
    if (i%9===0) {
      r(x-1,y,3,1,'#ffe5ef')
      r(x,y-1,1,3,'#ffe5ef')
    }
  }
  for (let y=-29;y<=29;y++) {
    const dx=Math.round(Math.sqrt(841-y*y))
    if (y<3 || y%5!==0) r(320-dx,110+y,2*dx,1,'#fff4b3')
  }
  for (let i=0;i<14;i++) {
    const x=random(500)-30, y=56+random(65)
    for (let j=0;j<6;j++) {
      const h=2+random(12), w=12+random(38)
      r(x+9*j,y-h,w,h,'#ffb695')
      r(x+9*j,y-h+2,w,h-1,'#f47e99')
    }
    r(x-13,y,110,2,'#ffd29c')
    r(x+6,y+4,28,1,'#ffce94')
  }
  for (let layer=0;layer<2;layer++) {
    for (let x=0;x<480;) {
      const w=7+random(15), y=100+layer*12+random(35)
      const color=layer?'#674286':'#b05c8a'
      r(x,y,w,160-y,color)
      r(x+3,y-4,5,5,color)
      if (random(3)===1) r(x+4,y-13,1,12,color)
      r(x,y,2,160-y,'#ffad7966')
      for (let k=x+4;k<x+w-1;k+=4)
        for (let j=y+3;j<150;j+=5)
          if (random(3)===0) r(k,j,2,2,'#ffb581')
      x+=w+1
    }
  }
  for (const x of [59,421]) {
    r(x-5,64,10,70,'#37275c')
    for (let y=65;y<130;y+=8) {
      r(x-3,y,6,6,'#985891')
      for(let k=0;k<6;k++) r(x-3+k,y+k,2,1,'#37275c')
    }
    const glow=c.createRadialGradient(x,53,0,x,53,52)
    glow.addColorStop(0,'#fffacc')
    glow.addColorStop(1,'#ffddaa00')
    r(x-52,1,104,104,glow)
    r(x-24,42,48,25,'#463365')
    for(let k=-21;k<20;k+=7)
      for(let j=45;j<66;j+=7) {
        r(x+k,j,6,6,'#ffd58d')
        r(x+k,j,5,5,'#fffff1')
      }
    r(x-28,39,56,31,'#fff6b72c')
  }
  const fans=['#7567bb','#40327c','#a16bba','#f5aa95','#63a5dd','#f46d8c']
  const spectators=menu?[]:crowd
  for(let x=0;x<480;x+=4) {
    const y=146-Math.floor((x-240)**2/1350)
    r(x,y,4,206-y,'#30205c')
    r(x,y,4,2,'#ffad8b')
    r(x,y+6,4,2,'#a465ac')
    for(let j=y+11;j<196;j+=6) {
      if (j>165&&j<174) continue
      const shirt=fans[random(fans.length)]
      const skin=random(2)?'#ffbb92':'#bb75ac'
      spectators.push({x,y:j,shirt,skin})
    }
  }
  r(0,195,480,17,'#201941')
  r(0,195,480,1,'#efe0ff')
  for(let i=0;i<480;i+=40) {
    const hue=i<240?'#3d57ae':'#ae3e77'
    r(i,198,39,10,hue)
    for(let j=0;j<8;j++) for(let k=0;k<3;k++)
      r(i+10+k*7-Math.floor(j/2),199+j,4,1,'#ffffff66')
  }
  r(0,211,480,59,'#21996b')
  for (let x=0;x<480;x+=40) r(x,211,40,56,x%80?'#37b866':'#49c865')
  for(let i=0;i<800;i++) r(random(480),211+random(54),1+random(4),1,random(2)?'#d4ff663b':'#00486330')
  r(0,211,480,3,'#92eb65')
  r(0,230,480,2,'#f1ffb7')
  r(239,232,2,32,'#c6fba5')
  for(let x=-52;x<=52;x++) {
    const h=Math.round(12*Math.sqrt(1-x*x/2704))
    for(const sign of [-1,1]) r(240+x,246+sign*h,1,2,'#c6fba5')
  }
  r(0,260,480,3,'#11836a')
  r(0,263,480,7,'#12334e')
  for(let i=0;i<480;i+=5) r(i,263,4,random(4),'#116360')
  if(!menu) {
    stands=surface()
    stands.getContext('2d').drawImage(canvas,0,0)
    celebration=surface()
    // Sorteio só na construção, após o gramado, sem consumir a semente do jogo.
    for(const fan of spectators) {
      fan.delay=random(18)/100
      fan.end=.78+random(22)/100
      fan.height=1+random(4)
      fan.rate=3+random(4)
      fan.arm=random(4)
    }
  }
  for(const fan of spectators) {
    r(fan.x,fan.y,3,4,fan.shirt)
    r(fan.x+1,fan.y-2,2,2,fan.skin)
  }
  foreground(r,menu)
  scenes.set(menu,canvas)
  return canvas
}

function foreground(r,menu) {
  r(0,167,480,6,'#30235c')
  r(0,167,480,1,'#b490d5')
  for(let i=0;i<480;i+=12) r(i,169,6,1,i<240?'#63d2ff':'#ff7d77')
  r(0,195,480,4,'#201941')
  r(0,195,480,1,'#efe0ff')
  for(let i=0;i<480;i+=40) {
    r(i,198,39,1,i<240?'#3d57ae':'#ae3e77')
  }
  if (!menu) for(const x of [0,432]) {
    r(x,155,48,77,'#1a143c80')
    for(let i=x;i<x+48;i+=6) r(i,155,1,77,'#f7ecff99')
    for(let j=155;j<232;j+=6) r(x,j,48,1,'#f7ecff99')
    r(x,152,48,8,'#251c4d')
    r(x,153,48,5,'#b4bce8')
    r(x,153,48,3,'white')
    r(x?477:0,155,3,77,'white')
    r(x?429:45,152,6,7,'white')
    r(x?430:46,153,4,5,x?'#ff385a':'#2873ff')
  }
}
