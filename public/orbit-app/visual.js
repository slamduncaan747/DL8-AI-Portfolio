const cv=$('sky'),g=cv.getContext('2d'),project=$('projector'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
let shownScore=null,last=0,stamp=-1,lanes=[],idle=0
function mode(on){
 document.body.classList.toggle('projecting',on)
 project.textContent='Exit ✕'
 if(on)document.documentElement.requestFullscreen?.().catch(()=>{})
 else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
project.onclick=()=>mode(!document.body.classList.contains('projecting'))
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)mode(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('projecting'))mode(false)})
document.addEventListener('pointermove',()=>{document.body.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>document.body.classList.add('idle'),2500)})
const stars=Array.from({length:740},(_,i)=>[i*2.39996,Math.abs(Math.sin(i*32.648)*6789)%1,i%5])
const palette=['#ff5a36','#ffb000','#2fd07a','#12b5e5','#5b6cff','#b44dff','#ff4f9a','#9fcf1f']
const circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU)}
let look='system'
function setLook(value){
 const id=value.toLowerCase()
 if(!['system','warp','orbit','aurora','eclipse','ripple'].includes(id))return
 look=id;document.body?.classList?.toggle('dark',id!=='system');$('look').value=id[0].toUpperCase()+id.slice(1)
 try{localStorage.setItem('orbit2.visual',id)}catch{}
}
try{setLook(localStorage.getItem('orbit2.visual')||look)}catch{}
$('look').onchange=e=>setLook(e.target.value)
function setTheme(value){
 const light=value==='light',root=document.documentElement
 root?.classList?.toggle('light',light);$('theme').value=light?'light':'dark'
 document.querySelector?.('meta[name=theme-color]')?.setAttribute('content',light?'#eeeeec':'#08090a')
 try{localStorage.setItem('orbit2.theme',light?'light':'dark')}catch{}
}
try{setTheme(localStorage.getItem('orbit2.theme')||'dark')}catch{}
$('theme').onchange=e=>setTheme(e.target.value)
function landscape(w,h,dim,t,step,pulse,bloom){
 const eclipse=look==='eclipse',aurora=look==='aurora'
 const colors=eclipse?['#130916','#21101d','#080512']:aurora?['#031820','#112149','#090924']:['#080723','#280d45','#100727']
 const grad=g.createLinearGradient(0,-h*.45,0,h*.55)
 colors.forEach((c,i)=>grad.addColorStop(i/2,c));g.fillStyle=grad;g.fillRect(-w/2,-h*.45,w,h)
 g.globalCompositeOperation='screen'
 for(const [a,z,k] of stars){
  const x=((a/TAU+t*.001*(1+k))%1-.5)*w,y=(z-.45)*h
  g.fillStyle=k%2?'#faf6ffc0':'#bbdaff80'
  g.fillRect(x,y,.45+k*.29,.45+k*.29)
 }
 const hits=lanes.slice(0,16).map(l=>{
  let power=0
  if(playing&&!reduced.matches)for(let e of l.notes){
   const age=(step%span(shownScore||s)-e.t+span(shownScore||s))%span(shownScore||s)
   if(age<4)power=Math.max(power,e.g*Math.exp(-age*1.3))
  }
  return power
 })
 const hit=i=>hits[i%hits.length]||0
 function trace(color,width){
  g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 if(aurora){
  bloom(-w*.26,0,dim*.52,'#007e85');bloom(w*.29,-dim*.09,dim*.52,'#431789')
  for(let band=0;band<3;band++){
   const ink=['#46ffe5','#9574ff','#64c9ff'][band]
   for(let j=0;j<=40;j++){
    let f=j/40
    g.beginPath()
    for(let i=0;i<=220;i++){
     const q=i/220,x=(q-.5)*w,u=q*7+band*1.9+t*.28
     const y=dim*((band-1)*.066+(.105+.04*pulse+.024*hit(band))*Math.sin(u+f*1.45)+.047*Math.sin(2.1*u-f*1.8)+.12*(f-.5))
     g.lineTo(x,y)
     if(j===0&&i%22===11){
      trace(ink+"fb",1.6)
      const a=hit(i+band)
      g.fillStyle='#faffff';circle(x,y,1.4+a*3);g.fill()
      bloom(x,y,10+36*a,ink);g.beginPath();g.moveTo(x,y)
     }
    }
    trace(ink+(j===0?'fb':j%5?'26':'64'),j===0?1.6:.8)
   }
  }
 }else if(eclipse){
  const r=dim*(.145+.012*pulse)
  bloom(0,0,r*2.9,'#e74318');bloom(0,0,r*1.52,'#ffac38')
  g.rotate(-.24)
  function disk(front){
   for(let k=0;k<58;k++){
    const radius=r*(1.03+k*.054),rise=radius*.16
    g.beginPath();g.ellipse(0,0,radius,rise,0,front?0:Math.PI,front?Math.PI:TAU)
    trace(k<9?'#ffde9565':'#ff8e4620',k%7?.62:1.45)
    for(let j=0;j<6;j++){
     const a=(k*1.718+j*TAU/6+t*.53/(1+k*.07))%TAU
     if((a<Math.PI)!==front)continue
     const x=radius*Math.cos(a),y=rise*Math.sin(a),v=hit(k)
     g.fillStyle=palette[k%8];circle(x,y,.75+1.7*v);g.fill()
    }
   }
  }
  disk(false)
  g.globalCompositeOperation='source-over';g.fillStyle='#0c0612';circle(0,0,r);g.fill()
  trace('#ffdc9a',3);trace('#fffef0',1)
  g.globalCompositeOperation='screen'
  for(let i=0;i<11;i++){
   const a=i*TAU/11+t*.19
   g.beginPath();g.arc(0,0,r*(1.04+.018*(i%4)+.045*hit(i)),a,a+.42)
   trace('#ffc68f99',1+hit(i)*3)
  }
  bloom(-r*.64,-r*.77,r*(.43+pulse*.22),'#fff9bc');disk(true)
 }else{
  bloom(0,0,dim*.48,'#521275')
  for(let i=0;i<56;i++){
   const f=i/55,amp=hit(i),r=dim*(.078+f*.29)
   g.beginPath()
   for(let j=0;j<=400;j++){
    const a=TAU*j/400,phi=t*.39+f*5
    const rho=r*(1+(.115+.055*pulse)*Math.cos(6*a+phi)+.055*Math.cos(11*a-phi)+.027*Math.sin(18*a+t*.45))
    g.lineTo(rho*Math.cos(a),rho*Math.sin(a))
   }
   trace((f<.32?'#72fffa':f<.7?'#ae9fff':'#ff82cf')+(i%7?'45':'bc'),.75+amp*1.4)
   if(i%4===0){
    const a=t*.23+i*2.4
    const x=Math.cos(a)*r,y=Math.sin(a)*r
    bloom(x,y,12+amp*30,palette[i/4%8]);g.fillStyle='#fff';circle(x,y,1.8+amp*2);g.fill()
   }
  }
  bloom(0,0,dim*.12,'#54aaff')
 }
}

// Perspective projection in camera space. The near plane is the current beat.
// Profiles follow the sound, even after swapping instruments on the same performance.
const forms={
 bass:[1.57,'#18e8ff',6,.17,.075],organ:[-.38,'#ff8038',8,.098,.025],
 synth:[-.62,'#e586ff',6,.114,.034],piano:[-2.76,'#ffefae',4,.128,.024],
 arp:[-1.83,'#b5ff65',4,.047,.066],kick:[1.96,'#ff497d',12,.109,.105],
 snare:[.42,'#ffc452',6,.092,.055],hat:[-1.14,'#95faff',3,.059,.04],
 tambourine:[-2.16,'#ffce4a',10,.074,.073],strings:[2.72,'#ff96ce',6,.105,.026],
 pluck:[.84,'#ffad69',5,.075,.055],lead:[-3.06,'#56ffb6',4,.061,.084],
 voice:[-1.47,'#ff99ed',12,.048,.066],texture:[2.37,'#b9aaff',8,.082,.032]
}
function warpProfile(v){
 const p=programFor(v)
 if(['kick','snare','hat','voice','texture'].includes(v.mode))return v.name==='tambourine'?'tambourine':v.mode
 if(v.mode==='arp')return 'arp'
 if(p>=32&&p<=39||v.mode==='bass')return 'bass'
 if(p>=16&&p<=23)return 'organ'
 if(p>=0&&p<=7)return 'piano'
 if(p>=40&&p<=55)return 'strings'
 if(v.mode==='chords')return 'synth'
 return v.mode==='pluck'?'pluck':'lead'
}
function warpNotes(v,notes){
 if(!v.gain)return []
 if(!['voice','texture'].includes(v.mode))return notes
 let result=[]
 for(let j=0;j<span(shownScore||s);j++){
  if(v.skip.includes(j>>4))continue
  let level=.35
  if(v.audio){
   let a=Math.floor(j*v.audio.length/span(shownScore||s)),b=Math.floor((j+1)*v.audio.length/span(shownScore||s))
   level=0;for(let k=a;k<b;k+=16)level=Math.max(level,Math.abs(v.audio[k]))
   if(level<.012)continue
  }
  result.push({t:j,m:60+level*12,d:1,g:level})
 }
 return result
}
function prism(b,point,bloom){
 const {z,a,r,color,sides,width,height,length,kind,twist}=b
 let hit=Math.max(0,1-Math.abs(z)/2),cs=Math.cos(a),sn=Math.sin(a)
 function face(depth){
  let vertices=[]
  for(let j=0;j<sides;j++){
   let angle=TAU*j/sides+twist
   let u=width*Math.cos(angle),v=height*Math.sin(angle)
   vertices.push(point(depth,cs*(r+v)-sn*u,sn*(r+v)+cs*u))
  }
  return vertices
 }
 function poly(pts,fill,alpha=1){
  g.beginPath();g.moveTo(pts[0][0],pts[0][1])
  for(let j=1;j<pts.length;j++)g.lineTo(pts[j][0],pts[j][1])
  g.closePath();g.fillStyle=fill;g.globalAlpha=alpha;g.fill();g.globalAlpha=1
 }
 let front=face(z),back=face(z+length)
 if(hit){let [x,y,k]=point(z,cs*r,sn*r);bloom(x,y,k*width*2,color+'85')}
 poly(back,color)
 for(let j=0;j<sides;j++){
  let next=(j+1)%sides
  let side=[back[j],back[next],front[next],front[j]]
  poly(side,color);poly(side,'#230832',.3+.21*Math.cos(TAU*(j+.5)/sides+twist))
 }
 poly(front,color)
 poly(front,'#fffaf0',.12+.5*hit)
 g.lineWidth=clamp(1.8/(1+z*.12),.5,2);g.strokeStyle='#fff9f4ac';g.stroke()
 if(['kick','tambourine','organ','piano'].includes(kind)){
  let [x,y]=point(z,cs*r,sn*r)
  poly(front.map(([u,v])=>[x+(u-x)*.72,y+(v-y)*.66]),kind==='piano'?'#fff':'#31153a',kind==='tambourine'?.78:.35)
 }
}
function leadTrail(events,clock,N,angle,point,ink,D){
 const visible=[]
 for(let e of events){
 let dt=(e.t-clock%N+N)%N
 if(dt>N-e.d)dt-=N
 for(let z=dt;z<46&&visible.length<150;z+=N){
 const radius=.62+clamp((e.m-65)*.014,-.23,.23)
 const a=angle+(e.m-65)*.016
 for(let depth of [z,z+e.d*.86]){
 if(depth<-.45)continue
 const [x,y,k]=point(depth,radius*Math.cos(a),radius*Math.sin(a))
 visible.push({x,y,k,depth})
 }
 }
 }
 visible.sort((a,b)=>a.depth-b.depth)
 const line=()=>{
 g.beginPath()
 for(let i=0;i<visible.length;i++){
 let v=visible[i],p=visible[i-1]
 if(!p||v.depth-p.depth>5)g.moveTo(v.x,v.y)
 else g.bezierCurveTo(p.x*.67+v.x*.33,p.y,p.x*.33+v.x*.67,v.y,v.x,v.y)
 }
 }
 g.save();g.lineCap='round';line()
 for(let [width,color] of [[.023,ink+'18'],[.009,ink+'6b'],[.002,'#efffff']]){
 g.strokeStyle=color;g.lineWidth=Math.max(.85,width*D);g.stroke()
 }
 for(const v of visible){
 g.fillStyle=ink+'b5';circle(v.x,v.y,v.k*.019);g.fill()
 g.fillStyle='#ffffff';circle(v.x,v.y,v.k*.007);g.fill()
 }
 g.restore()
}
function bassRoad(clock,angle,point,pulse){
 const edge=(z,x)=>point(z,.66*Math.cos(angle)+x,.66*Math.sin(angle)+.046*Math.sin(.24*z+clock*.09))
 for(let i=32;i>=1;i--){
 const z=i*1.6-clock%1.6,width=.125+.032*pulse
 const corners=[edge(z,-width),edge(z,width),edge(z+1.57,width),edge(z+1.57,-width)]
 g.beginPath();corners.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.closePath()
 g.fillStyle=i%4?'#15caff25':'#50efff42';g.fill()
 g.strokeStyle='#7cffff54';g.lineWidth=.85;g.stroke()
 }
}
function warp(w,h,D,t,step,pulse,bloom){
 const W=w*.5,H=h*.5,phase=t*.12
 g.translate(W,H)
 let sky=g.createLinearGradient(-W,-H,W,H)
 ;['#401257','#ce346b','#902580','#282479','#15113b'].forEach((c,i)=>sky.addColorStop(i*.25,c))
 g.fillStyle=sky;g.fillRect(-W,-H,w,h)
 g.globalCompositeOperation='screen'
 bloom(-W*.64,H*.49,D*.83,'#ff4315');bloom(W*.61,-H*.57,D*.75,'#5642ff')
 g.translate(.06*W*Math.sin(phase),H*(-.14+.05*Math.cos(phase*1.6)))
 const point=(z,x,y)=>{
  let k=D/(1+z*.215)
  return [k*(x+.003*z*Math.sin(z*.1+phase)),k*(y+.004*z*Math.cos(z*.115+phase)),k]
 }
 const clock=reduced.matches?0:playing?step:lanes.length?0:t*4
 for(let i=0;i<22;i++){
  let z=(i*4-clock%88+88)%88,[x,y,k]=point(z,0,0),r=k*.69
  g.lineWidth=.55+1.25*k/D;g.strokeStyle=i%3?'#ffcce55c':'#fff0e9bc'
  circle(x,y,r);g.stroke()
  if(i%3===0){
   let a=i*1.94+phase
   g.lineWidth=2+3*k/D;g.strokeStyle='#ffe4c8';g.beginPath();g.arc(x,y,r,a,a+.35);g.stroke()
   bloom(x+r*Math.cos(a),y+r*Math.sin(a),k*.105,'#ffb09b')
  }
 }
 for(let [a,z,j] of stars.slice(0,360)){
  let q=(z+clock*.004)%1,r=D*(.03+q*q*.98),x=r*Math.cos(a)*1.58,y=r*Math.sin(a)
  g.fillStyle='#fff5eab0';circle(x,y,.28+q*j*.34);g.fill()
  if(j===3&&z<.16){circle(x,y,q*8);g.strokeStyle='#fff8ec44';g.lineWidth=1;g.stroke()}
 }
 bloom(0,0,D*(.25+.09*pulse),'#ff9a69');bloom(0,0,D*.078,'#fffcef')
 const blocks=[],N=span(shownScore||s),seen={}
 for(const lane of lanes){
  const {kind,events}=lane
  if(!events.length)continue
  let [angle,color,sides,width,height]=forms[kind]
  const index=seen[kind]||0;seen[kind]=index+1
  angle+=.19*(index%2?-1:1)*Math.ceil(index/2)
  const low=kind==='bass',spin=kind==='arp'||kind==='hat',drum=['kick','hat','snare','tambourine'].includes(kind)
  if(kind==='lead'||kind==='voice')leadTrail(events,clock,N,angle,point,color,D)
  if(drum){
   const age=Math.min(...events.map(e=>(clock-e.t+N)%N))
   if(age<2.5){
    g.lineWidth=2.6*(1-age/2.6);g.strokeStyle=color+'ab'
    circle(0,0,D*(.09+.21*age));g.stroke()
   }
  }
  if(low){
   bassRoad(clock,angle,point,pulse)
   for(let edge of [-.16,.16]){
    g.beginPath()
    for(let z=0;z<60;z+=2){
     let [x,y]=point(z,.66*Math.cos(angle)+edge,.66*Math.sin(angle))
     if(z)g.lineTo(x,y);else g.moveTo(x,y)
    }
    g.strokeStyle='#52eeff66';g.lineWidth=1.2;g.stroke()
   }
  }
  let count=0
  for(let note of events){
   let dt=(note.t-clock%N+N)%N
   if(dt>N-.6)dt-=N
   for(let z=dt;z<60&&count<100;z+=N){
    let a=angle+(spin?.22*Math.sin(z*.19+phase):.04*Math.sin(z*.09+phase))
    let pitch=drum?0:clamp((note.m-(low?42:64))*.018,-.29,.29)
    let r=(low?.66:.76)+pitch+(kind==='voice'?.08*Math.sin(z*.4):0)
    // Bend the instrument lane toward the listener at the instant of attack.
    r*=1-.53*Math.exp(-Math.max(0,z)*.6)
    let [x,y,k]=point(z,Math.cos(a)*r,Math.sin(a)*r)
    if(Math.abs(x)>W+k*.24||Math.abs(y)>H+k*.34)continue
    let scale=.54+.56*Math.sqrt(note.g??.7)
    let length=clamp(note.d*(drum?.39:.85),.35,7)
    if(z<2.8){
     const strike=Math.max(0,1-Math.abs(z)*.45)
     bloom(x,y,k*(.1+.14*strike),color+'88')
     if(strike>.55){g.lineWidth=1.5;g.strokeStyle=color+'ad';circle(x,y,k*(.12+(1-strike)*.12));g.stroke()}
    }
    if(length>1.7&&z<18){
     let [u,v]=point(z+length+1.85,Math.cos(a)*r,Math.sin(a)*r)
     g.strokeStyle=color+'55';g.lineWidth=Math.max(1,k*width*.39);g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
    }
    if(kind==='strings'){
     for(let j=-1;j<=1;j++){
      g.beginPath()
      for(let i=0;i<=12;i++){
       const depth=z+i*length/12,arc=a+j*.021+Math.sin(depth*.55+note.m+phase)*.044
       const [u,v]=point(depth,r*Math.cos(arc),r*Math.sin(arc))
       if(i)g.lineTo(u,v);else g.moveTo(u,v)
      }
      g.lineWidth=Math.max(1,k*(j?.012:.023));g.strokeStyle=j?'#ffb8ef65':'#ffe4ffa0';g.stroke()
     }
     count++;continue
    }
    if(kind==='arp'){
     for(let j=1;j<=4;j++){
      let [u,v,q]=point(z+j*.23,Math.cos(a+j*.017)*r,Math.sin(a+j*.017)*r)
      circle(u,v,q*.012/(1+.38*j));g.fillStyle=color+'ad';g.fill()
     }
    }
    blocks.push({z,a,r,color,kind,sides,width:width*scale,height:height*scale,length,twist:spin?z*.23+phase:kind==='piano'?Math.PI/4:0})
    count++
   }
  }
 }
 g.globalCompositeOperation='source-over'
 if(typeof flightRenderer==='function'){
 try{
 if(flight===undefined)flight=flightRenderer()
 if(flight&&flight(blocks,w,h,D,phase,pulse))return
 }catch{flight=null}
 }
 for(let b of blocks.sort((a,b)=>b.z-a.z))prism(b,point,bloom)
}
function sectionAt(n,bar){for(const x of n.sections){if((bar-=x.size)<0)return x.name}return ''}
function draw(now){
 requestAnimationFrame(draw)
 if(now-last<(reduced.matches?110:21))return;last=now
 const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(Math.max(devicePixelRatio,1.25),3,4096/Math.max(w,h),Math.sqrt(3200000/(w*h)))
 if(!w||!h)return
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 const status=playing&&typeof live!=='undefined'&&live?live.read():null
 const audible=status?.n||s
 if(status){
 const position=Math.floor(status.step)%span(audible)
 const label=(1+Math.floor(position/16))+' / '+audible.ch.length+' · '+(1+Math.floor(position%16/4))+' · '+audible.bpm+' BPM'+(audible.sections.length>1?' · '+sectionAt(audible,position>>4):'')+(status.pending?' · queued':'')
 if($('clock').textContent!==label)$('clock').textContent=label
 }
 if(shownScore!==audible||revision!==stamp){
 shownScore=audible
 stamp=revision
 lanes=audible.sounds.map((v,i)=>{let notes=score(audible,v);if(v.timbre)v={...v,name:v.timbre};return {i,notes,kind:v.sung?"lead":warpProfile(v),events:warpNotes(v,notes),color:palette[i%palette.length]}})
 }
 const sec=status?.sec??(playing?Math.max(0,audio.currentTime-origin):0),beat=sec*audible.bpm/60,step=beat*4,dim=Math.min(w,h),wide=Math.hypot(w,h),t=reduced.matches?0:playing?beat:now*.00038
 let energy=status?.pulse||0
 if(playing&&src?.buffer?.getChannelData){
 let x=src.buffer.getChannelData(0),pos=Math.floor(sec*SR)%x.length
 for(let j=0;j<1024;j+=8)energy+=x[(pos+j)%x.length]**2
 energy=Math.min(1,Math.sqrt(energy/128)*3.1)
 }
 const pulse=reduced.matches?0:energy,cx=w*(.5+.03*Math.sin(.32*t)),cy=h*(.46+.048*Math.sin(t*.44)),rad=dim*(.17+.018*pulse)
 g.setTransform(d,0,0,d,0,0);g.globalCompositeOperation='source-over'
 if(look==='system'&&typeof drawSystem==='function')return drawSystem(w,h,audible,(playing?step:held)%Math.max(16,span(audible)),pulse,now)
 if(look==='warp')return warp(w,h,dim,t,reduced.matches?0:step,pulse,bloom)
 if(look!=='orbit'&&look!=='system'){
  g.translate(w*.5,h*.45);landscape(w,h,dim,t,reduced.matches?0:step,pulse,bloom);return
 }
 let bg=g.createLinearGradient(0,h*.75,w,h*.15)
 ;['#290f35','#862756','#bd3c73','#582b80','#131a50'].forEach((c,i)=>bg.addColorStop(i/4,c))
 g.fillStyle=bg;g.fillRect(0,0,w,h);g.translate(cx,cy);g.globalCompositeOperation='screen'
 function bloom(x,y,r,c){
 let grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c);grad.addColorStop(1,'transparent');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
 }
 bloom(-w*.28,-h*.23,dim*.68,'#ff5039');bloom(w*.32,h*.22,dim*.8,'#135fff');bloom(0,0,dim*.41,'#ff667d')
 const bend=z=>[Math.sin(t*.25+z*3)*z*dim*.12,Math.cos(t*.34+z*2)*z*dim*.1]
 for(let j=0;j<52;j++){
 let a=j*TAU/52+t*.016
 g.strokeStyle=j%4?'#ffcede12':'#ffdae434';g.lineWidth=.7;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*wide,Math.sin(a)*wide);g.stroke()
 }
 for(let [a,z,k] of stars){
 let q=(z+t*.037)%1,r=dim*.052/(1.02-q),x=Math.cos(a)*r*1.55,y=Math.sin(a)*r
 g.fillStyle='#fff3ee';g.globalAlpha=q*.7;circle(x,y,.3+q*q*(k*.58));g.fill()
 }
 g.globalAlpha=1
 for(let i=0;i<26;i++){
 let z=(i+t*.8)%26/26,r=dim*.076/(1.025-z),[x,y]=bend(z*z)
 g.lineWidth=i%4===0?1.9:.8;g.strokeStyle=i%4===0?'#ffeaffbc':'#f7ceff48';circle(x,y,r);g.stroke()
 if(i%4===0){g.lineWidth=6;g.strokeStyle='#ffcad323';g.stroke()
 g.save();g.translate(x,y);g.rotate(t*.05);g.beginPath()
 for(let k=0;k<64;k++){let a=TAU*k/64,c=Math.cos(a),s=Math.sin(a),l=k%4===0?8:3;g.moveTo(c*r,s*r);g.lineTo(c*(r+l),s*(r+l))}
 g.lineWidth=1;g.strokeStyle='#ffedea77';g.stroke();g.restore()}
 }
 let objects=[]
 const depth=(j,angle,m,size,color)=>{
 let z=1-j/35,r=dim*.069/(1.055-z),a=angle+.19*Math.sin(z*3+t*.13)+.009*(m-60),[x,y]=bend(z*z)
 objects.push({x:x+r*1.58*Math.cos(a),y:y+r*Math.sin(a),a,r,size,color,z})
 }
 let active=lanes.length>0
 if(!active){
 for(let i=0;i<4;i++)for(let j=0;j<24;j++)depth((j*1.45+t*1.6)%34,[3.53,5.84,1.46,4.81][i],60+5*Math.sin(j),1,palette[i])
 }else for(let lane of lanes){
 let angle=[3.58,5.86,1.56,4.76,2.76,.42,5.27,2.2][lane.i%8]+Math.floor(lane.i/8)*.21
 if(!lane.notes.length){for(let j=0;j<17;j++)depth((j*2+t)%34,angle,60,.7,lane.color);continue}
 for(let note of lane.notes){
 let distance=(note.t-(reduced.matches?0:step)%span(shownScore||s)+span(shownScore||s))%span(shownScore||s)
 for(let j=distance;j<35;j+=span(shownScore||s)){
 if(objects.length>420)break
 depth(j,angle,note.m,Math.min(2,.46+note.d*.13+note.g*.38),lane.color)
 }
 }
 }
 g.globalCompositeOperation='source-over'
 for(let o of objects.sort((a,b)=>a.r-b.r)){
 let {x,y,a,r,size,color,z}=o,l=Math.max(1.8,r*.039)*size,H=l*(1.8+.6*Math.sin(a)),D=l*.6
 if(Math.abs(x)>w*.7||Math.abs(y)>h*.72)continue
 g.save();g.translate(x,y);g.rotate(a-.2);g.globalAlpha=Math.min(1,z+.45)
 g.shadowColor=color;g.shadowBlur=Math.min(24,l*1.1)
 let grad=g.createLinearGradient(0,-H,0,H);grad.addColorStop(0,'#fff8e1');grad.addColorStop(.28,color);grad.addColorStop(1,color+'9f')
 g.fillStyle=grad;g.beginPath();g.moveTo(-D,-H);g.lineTo(D,-H-l*.38);g.lineTo(D,H+l*.38);g.lineTo(-D,H);g.closePath();g.fill()
 g.shadowBlur=0;g.fillStyle='#fff7dfcd';g.fillRect(-D,-H,l*.22,H*2)
 g.fillStyle='#46093144';g.fillRect(D*.5,-H,l*.3,H*2);g.restore()
 }
 g.globalCompositeOperation='screen'
 for(let j=0;j<3;j++){g.lineWidth=1.5+j;g.strokeStyle='#ffe9e4';g.beginPath();g.arc(0,0,rad*(.82+j*.08),t*.4+j*2,t*.4+j*2+1.88);g.stroke()}
 bloom(0,0,rad*.75,'#ffb1bb');bloom(0,0,rad*.28,'#fffaff')
 g.fillStyle='#fff9e4';circle(0,0,rad*.068);g.fill()
}
requestAnimationFrame(draw)
