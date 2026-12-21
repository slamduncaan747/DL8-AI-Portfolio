// The orbital system. Each part is a ring, the loop is one revolution, and every note is a body you can move.
const sys={sel:-1,drag:null,hover:null,pull:0,target:0,rings:[],beads:[],sparks:[],last:0,hue:262,song:null,geo:null,dock:null,dockAt:0,sprites:new Map()}
const trackColor=i=>palette[i%palette.length]
const PERC=['kick','snare','hat']
const laneCache=new WeakMap()

// Rows as written, so an edit can address the exact note behind a bead.
function noteRows(n,v){
 return v.notes?v.notes.map(([t,m,d,g=1])=>[t,m,d,g]):rawScore(n,{...v,skip:[]}).map(e=>[e.t,e.m-v.shift,e.d,e.g])
}
function laneOf(n,v){
 if(laneCache.has(v))return laneCache.get(v)
 const free=['voice','texture'].includes(v.mode),rows=free?[]:noteRows(n,v)
 let lo=Math.min(...rows.map(r=>r[1])),hi=Math.max(...rows.map(r=>r[1]))
 if(!rows.length)lo=hi=60
 const mid=(lo+hi)/2,half=Math.max(7,(hi-lo)/2+1)
 let wave=null
 if(v.audio){
 wave=Array.from({length:360},(_,i)=>{let p=0;const a=Math.floor(i*v.audio.length/360),b=Math.floor((i+1)*v.audio.length/360);for(let k=a;k<b;k+=24)p=Math.max(p,Math.abs(v.audio[k]));return p})
 }
 const lane={rows,lo:mid-half,hi:mid+half,drum:PERC.includes(v.mode),free,wave}
 laneCache.set(v,lane);return lane
}
function editRows(index,rows,label){
 const n=clone(s),v=n.sounds[index]
 v.notes=rows.map(r=>r.slice()).sort((a,b)=>a[0]-b[0]);n.focus=v.name
 try{check(n)}catch(e){return say(e.message)}
 commit(n,label+' · '+v.name,true,false)
 emitEvent({event:'orbit.edit',intent:{action:'notes.set',track:v.name,notes:v.notes.map(([t,m,d,g])=>[+(t/4).toFixed(3),m,+(d/4).toFixed(3),g])},status:'applied'})
}
function glow(color){
 if(sys.sprites.has(color))return sys.sprites.get(color)
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d'),grad=x.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,color);grad.addColorStop(.35,color+'66');grad.addColorStop(1,color+'00')
 x.fillStyle=grad;x.fillRect(0,0,64,64);sys.sprites.set(color,c);return c
}
function orbitLayout(w,h,k,now){
 const live=document.body.classList,stage=live.contains('projecting')
 if(now-sys.dockAt>400){sys.dock=$('dock').getBoundingClientRect().top;sys.dockAt=now;document.body.style.setProperty('--dock',Math.round(h-sys.dock+8)+'px')}
 const left=!stage&&live.contains('music')&&w>900?276:0,right=!stage&&w>1200&&(!$('jam').hidden||!$('takes').hidden)?350:0,small=!stage&&live.contains('music')&&w<=900,top=stage?18:small?112:58,bottom=stage?h-18:Math.min(h-20,(sys.dock||h*.75)-6)-(small?124:0)
 const Rx=(w-left-right)/2-34,Ry=(bottom-top)/2-24,tilt=clamp(Ry/Rx,.6,1),R=Math.max(60,Math.min(Rx,Ry/tilt))
 const inner=R*.27,outer=R*.9,weights=Array.from({length:k},(_,i)=>i===sys.sel?3:1),sum=weights.reduce((a,b)=>a+b,0)||1
 let at=inner
 for(let i=0;i<k;i++){
 const band=Math.min((outer-inner)*weights[i]/sum,i===sys.sel?R*.36:R*.2),goal={r:at+band/2,band}
 at+=band
 const ring=sys.rings[i]??={...goal}
 const ease=reduced.matches?1:.16
 ring.r+=(goal.r-ring.r)*ease;ring.band+=(goal.band-ring.band)*ease
 }
 sys.rings.length=k
 sys.cx=sys.cx==null||reduced.matches?left+(w-left-right)/2:sys.cx+(left+(w-left-right)/2-sys.cx)*.16
 return {cx:sys.cx,cy:(top+bottom)/2,R,tilt,core:R*.135}
}
// Songs longer than eight bars show the eight around the playhead.
function lapOf(n,step){
 const bars=n.ch.length||4,size=bars<=8?bars:8,page=Math.floor(step/16/size)
 return {bars:size,L:size*16,from:page*size*16,page}
}
function drawSystem(w,h,n,step,pulse,now){
 const k=n.sounds.length,N=Math.max(16,span(n)),calm=reduced.matches
 if(sys.sel>=k)sys.sel=-1
 const geo=sys.geo=orbitLayout(w,h,k,now),{cx,cy,R,tilt,core}=geo,lap=geo.lap=lapOf(n,step),{L,from}=lap
 geo.n=n
 const at=(t,r)=>{const a=-Math.PI/2+TAU*(t-from)/L;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r*tilt,a]}
 // Harmony colours the sky: chord roots walk around the circle of fifths.
 const symbol=n.ch[Math.floor(step/16)%Math.max(1,n.ch.length)]
 if(symbol){
 const goal=212+(chord(symbol).root%12*7%12)*8.5+(/m(?!aj)/.test(symbol)?0:34),diff=((goal-sys.hue+540)%360)-180
 sys.hue=(sys.hue+diff*.025+360)%360
 }
 const hue=sys.hue,dark=Math.max(0,sys.pull)
 g.fillStyle=`hsl(${hue} 46% ${5.5-dark*3}%)`;g.fillRect(0,0,w,h)
 const cloudAt=(x,y,r,c)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'transparent');g.fillStyle=q;g.fillRect(0,0,w,h)}
 cloudAt(cx-R*.9,cy-R*.35,R*1.7,`hsl(${hue+38} 62% ${19+pulse*7}% / .72)`)
 cloudAt(cx+R*1.1,cy+R*.4,R*1.6,`hsl(${hue-34} 66% ${17+pulse*6}% / .66)`)
 g.globalCompositeOperation='screen'
 const drift=calm?0:now*.0000025
 for(const [a,z,j] of stars.slice(0,420)){
 const x=((a*.31+drift*(1+j))%1)*w,y=(z*1.7%1)*h
 g.fillStyle=j%2?'#fff4e0':'#b9ccff';g.globalAlpha=.16+j*.1;g.fillRect(x,y,.8+j*.22,.8+j*.22)
 }
 g.globalAlpha=1
 const arc=(r,a,b,color,width)=>{g.beginPath();g.ellipse(cx,cy,Math.max(1,r),Math.max(1,r*tilt),0,a,b);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 // Bars and chords around the rim
 const rim=R*.93
 if(k){
 arc(rim,0,TAU,'#ffffff1f',1)
 for(let b=0;b<lap.bars*4;b++){
 const [x,y]=at(from+b*4,rim),[u,v]=at(from+b*4,rim+(b%4?4:10))
 g.strokeStyle=b%4?'#ffffff30':'#ffffff90';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 g.textAlign='center';g.textBaseline='middle'
 geo.chords=[]
 for(let b=0;b<lap.bars;b++){
 const bar=from/16+b
 if(!n.ch[bar])continue
 const [x,y]=at(from+b*16+8,rim+17),on=Math.floor(step/16)===bar
 g.font=(on?'650 ':'500 ')+(R<230?11:13)+'px system-ui';g.fillStyle=on?'#ffe3c4':'#ffffff8c'
 g.fillText(n.ch[bar],x,y);geo.chords.push([x,y,bar])
 }
 }
 // Empty space still turns, so the first screen shows what the app is about.
 if(!k){
 for(let i=0;i<5;i++){
 const r=R*(.36+i*.135),spin=(calm?0:now*.00009*(5-i)*.6)+i*2.1
 arc(r,0,TAU,'#ffffff1c',1)
 for(let j=0;j<=i%3+1;j++){
 const a=spin+j*2.3,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*tilt
 for(let q=1;q<16;q++){g.globalAlpha=(1-q/16)*.5;g.fillStyle=trackColor(i);circle(cx+Math.cos(a-q*.02)*r,cy+Math.sin(a-q*.02)*r*tilt,2.4*(1-q/18));g.fill()}
 g.globalAlpha=1;g.drawImage(glow(trackColor(i)),x-17,y-17,34,34);g.fillStyle='#fff';circle(x,y,2.6);g.fill()
 }
 }
 }
 // The playhead is a beam with a fading wake.
 if(k){
 const reach=R*.93
 if(playing)for(let q=0;q<20;q++){
 const a=-Math.PI/2+TAU*(step-from)/L-q*.02
 g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*reach,cy+Math.sin(a)*reach*tilt);g.lineTo(cx+Math.cos(a-.022)*reach,cy+Math.sin(a-.022)*reach*tilt);g.closePath()
 g.fillStyle=`hsl(28 95% 76% / ${.13*(1-q/20)**2})`;g.fill()
 }
 const [x,y]=at(step,reach);g.strokeStyle='#fff3e2c0';g.lineWidth=1.3;g.beginPath();g.moveTo(cx,cy);g.lineTo(x,y);g.stroke()
 }
 // Rings and notes
 sys.beads.length=0
 const moved=((step-sys.last)%N+N)%N,ticked=playing&&moved>0&&moved<8
 n.sounds.forEach((v,i)=>{
 const {r,band}=sys.rings[i],lane=laneOf(n,v),color=trackColor(i),chosen=i===sys.sel
 const quiet=v.muted||solos.size&&!solos.has(v.name),dim=quiet?.16:1
 const well=1-dark*.32*(1-(r/R)*.6),rr=r*well
 g.globalAlpha=dim*(chosen?.95:.42);arc(rr,0,TAU,color+(chosen?'70':'48'),chosen?1.3:.9)
 if(chosen){g.globalAlpha=.07;arc(rr,0,TAU,color,band*.9)}
 if(lane.free){
 g.globalAlpha=dim*.8;g.beginPath()
 for(let j=0;j<=240;j++){
 const t=from+L*j/240,on=!v.skip.includes(Math.floor(t/16)%Math.max(1,n.ch.length))
 const size=on?(lane.wave?lane.wave[Math.floor(t/N*360)%360]*1.5:.22+.2*Math.sin(j*1.7+(calm?0:now*.0011))*Math.sin(j*.61)):0
 const [x,y]=at(t,rr+(j%2?1:-1)*Math.min(1,size)*band*.4);g.lineTo(x,y)
 }
 g.strokeStyle=color;g.lineWidth=1.2;g.stroke();return
 }
 const drag=sys.drag?.track===i&&sys.drag.kind==='note'?sys.drag:null
 for(let j=0;j<lane.rows.length;j++){
 const row=drag?.row===j?drag.now:lane.rows[j],[t,m,d,vel]=row
 if(t<from||t>=from+L)continue
 const off=v.skip.includes(t>>4),place=lane.drum?0:clamp((m-lane.lo)/(lane.hi-lane.lo),0,1)-.5
 const radius=(r+place*band*.82)*well,[x,y,a]=at(t,radius)
 const age=((step-t)%N+N)%N,hit=playing&&!off&&!quiet&&age<Math.max(2.5,Math.min(d,8))?Math.exp(-age*.5):0
 const alpha=(off?.12:.34+.5*vel)*dim
 if(!lane.drum&&d>.6){
 g.globalAlpha=Math.min(1,alpha*.62+hit*.5);g.lineCap='round'
 arc(radius,a,a+TAU*Math.min(d,from+L-t)*.93/L,color,(chosen?3.4:2)+hit*2.6)
 }
 const size=(lane.drum?({kick:4.6,snare:3.7,hat:2}[v.mode]):2.5)*(.6+vel*.55)*(chosen?1.45:1)*(R<230?.8:1)
 if(hit>.03||chosen){const q=size*(3+hit*9);g.globalAlpha=Math.min(1,(chosen?.34:0)+hit)*dim;g.drawImage(glow(color),x-q,y-q,q*2,q*2)}
 g.globalAlpha=Math.min(1,alpha+.28*dim+hit);g.fillStyle=hit>.25?'#fff':color;circle(x,y,size*(1+hit*.55));g.fill()
 const active=drag?.row===j||sys.hover?.track===i&&sys.hover.row===j||sys.picked?.track===i&&sys.picked.row===j
 if(active){g.globalAlpha=1;g.strokeStyle='#fff';g.lineWidth=1.4;circle(x,y,size+5);g.stroke()}
 if(!off)sys.beads.push({x,y,track:i,row:j,m,t})
 if(ticked&&!calm&&!quiet&&!off&&age<moved&&sys.sparks.length<260){
 const count=lane.drum?5:3
 for(let q=0;q<count;q++){const b=a+(Math.random()-.5)*1.5,sp=(.5+Math.random()*1.5)*(1+vel);sys.sparks.push([x,y,Math.cos(b)*sp,Math.sin(b)*sp*tilt,1,color])}
 if(v.mode==='kick')sys.wave=1
 }
 }
 })
 sys.last=step;g.globalAlpha=1;g.lineCap='butt'
 if(sys.wave>.02){g.globalAlpha=sys.wave*.5;arc(core*1.2+(1-sys.wave)*R*.8,0,TAU,'#ffe2c6',1.6);g.globalAlpha=1;sys.wave*=.93}
 for(const p of sys.sparks){p[0]+=p[2];p[1]+=p[3];p[4]*=.94;g.globalAlpha=p[4];g.fillStyle=p[5];circle(p[0],p[1],1.5*p[4]+.3);g.fill()}
 sys.sparks=sys.sparks.filter(p=>p[4]>.05);g.globalAlpha=1
 if(k)drawCore(geo,hue,pulse,symbol,now,k)
 else cloudAt(cx,cy,R*.75,`hsl(${hue+70} 70% 40% / .34)`)
 if(!sys.drag&&sys.pull){sys.pull*=.8;if(Math.abs(sys.pull)<.01)sys.pull=0;live?.gravity(sys.pull)}
}
const bins=new Uint8Array(512)
function drawCore({cx,cy,core,R},hue,pulse,symbol,now,k){
 const x=sys.pull,size=core*(1+pulse*.12-x*.16),warm=14+(hue-212)*.2
 g.globalCompositeOperation='screen'
 const halo=g.createRadialGradient(cx,cy,size*.5,cx,cy,size*(2.7+pulse+Math.abs(x)))
 halo.addColorStop(0,`hsl(${warm} 92% 66% / ${.62-Math.max(0,x)*.35})`);halo.addColorStop(1,'transparent')
 g.fillStyle=halo;g.fillRect(cx-R,cy-R,R*2,R*2)
 // Live spectrum as a corona
 if(playing&&live){
 live.spectrum(bins)
 g.beginPath()
 for(let i=0;i<96;i++){
 const v=bins[Math.floor(2+(i<48?i:95-i)**1.32)]/255,a=-Math.PI/2+TAU*i/96
 g.moveTo(cx+Math.cos(a)*size*1.08,cy+Math.sin(a)*size*1.08)
 g.lineTo(cx+Math.cos(a)*size*(1.1+v*v*.85),cy+Math.sin(a)*size*(1.1+v*v*.85))
 }
 g.strokeStyle=`hsl(${warm+12} 96% 78% / .85)`;g.lineWidth=1.7;g.stroke()
 }
 g.globalCompositeOperation='source-over'
 const body=g.createRadialGradient(cx-size*.32,cy-size*.36,0,cx,cy,size)
 const deep=Math.max(0,x)
 body.addColorStop(0,`hsl(${warm+18} 100% ${92-deep*82}%)`);body.addColorStop(.55,`hsl(${warm} 94% ${68-deep*62}%)`);body.addColorStop(1,`hsl(${warm-22} 82% ${46-deep*41}%)`)
 g.fillStyle=body;circle(cx,cy,size);g.fill()
 if(deep>.05){g.strokeStyle=`hsl(${warm} 100% 80% / ${deep})`;g.lineWidth=2.5;circle(cx,cy,size*1.02);g.stroke()}
 if(k&&symbol){
 g.textAlign='center';g.textBaseline='middle';g.font='680 '+Math.min(24,size*.56)+'px system-ui'
 g.fillStyle=deep>.4?'#ffe8d2':'#2a1020';g.fillText(symbol,cx,cy)
 }
}

// Direct manipulation
function orbitPoint(e){
 const box=cv.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top,{cx,cy,tilt,lap}=sys.geo
 const dx=x-cx,dy=(y-cy)/tilt,turn=((Math.atan2(dy,dx)+Math.PI/2)/TAU+1)%1
 return {x,y,r:Math.hypot(dx,dy),flat:Math.hypot(x-cx,y-cy),t:lap.from+turn*lap.L}
}
function orbitTarget(p){
 if(p.flat<sys.geo.core*1.25)return {kind:'core'}
 let best=null,near=14
 for(const b of sys.beads){const d=Math.hypot(b.x-p.x,b.y-p.y)-(b.track===sys.sel?3:0);if(d<near){near=d;best=b}}
 if(best)return {kind:'note',...best}
 const label=sys.geo.chords?.find(([x,y])=>Math.hypot(x-p.x,y-p.y)<17)
 if(label)return {kind:'chord',bar:label[2]}
 const i=sys.rings.findIndex(({r,band})=>Math.abs(p.r-r)<band/2)
 return i<0?null:{kind:'ring',track:i}
}
// Edits belong to the committed song, not to a queued change or an auditioned take.
const orbitReady=()=>look==='system'&&sys.geo?.n===s&&s.sounds.length>0&&!rec&&!thinking&&!takes
function selectTrack(i){
 sys.sel=i===sys.sel?-1:i;sys.picked=null
 if(s.sounds[i])s.focus=s.sounds[i].name
 onSong()
}
cv.addEventListener('pointerdown',e=>{
 if(look!=='system'||!sys.geo||!s.sounds.length||e.button)return
 const p=orbitPoint(e),hit=orbitTarget(p)
 if(!hit)return
 document.activeElement?.blur?.()
 if(hit.kind==='core'){
 sys.drag={kind:'core',y:e.clientY};cv.setPointerCapture(e.pointerId)
 if(!playing)play(true,held)
 return
 }
 if(!orbitReady())return
 if(hit.kind==='chord'){$('text').value='bar '+(hit.bar+1)+' ';$('text').focus();return say('Type a chord for bar '+(hit.bar+1)+', such as Am7.')}
 if(hit.kind==='note'){
 const row=laneOf(s,s.sounds[hit.track]).rows[hit.row]
 sys.drag={kind:'note',track:hit.track,row:hit.row,from:row,now:row.slice(),x:e.clientX,y:e.clientY,r:p.r}
 sys.picked={track:hit.track,row:hit.row};cv.setPointerCapture(e.pointerId);hear(hit.track,row)
 return
 }
 selectTrack(hit.track)
})
function hear(i,row){const v=s.sounds[i];if(!v)return;unlock();live??=makeLive(audio);live.tap(v,row[1]+v.shift,.75)}
cv.addEventListener('pointermove',e=>{
 if(look!=='system'||!sys.geo||!s.sounds.length)return
 const d=sys.drag,p=orbitPoint(e)
 if(d?.kind==='core'){sys.pull=clamp((e.clientY-d.y)/170,-1,1);live?.gravity(sys.pull);return}
 if(d?.kind==='note'){
 if(!d.moving&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<4)return
 d.moving=true
 const lane=laneOf(s,s.sounds[d.track]),v=s.sounds[d.track],grid=e.altKey?.05:1
 d.now[0]=clamp(Math.round(p.t/grid)*grid,0,span(s)-1)
 if(!lane.drum){
 const m=Math.round(d.from[1]+(p.r-d.r)/(sys.rings[d.track].band*.82)*(lane.hi-lane.lo)),pitch=clamp(e.shiftKey?m:keyPitch(m+v.shift,s.key)-v.shift,12,120)
 if(pitch!==d.now[1]){d.now[1]=pitch;hear(d.track,d.now)}
 }
 return hint(e,d.track,d.now)
 }
 const hit=orbitTarget(p);sys.hover=hit?.kind==='note'?hit:null
 cv.style.cursor=hit?.kind==='core'?'ns-resize':hit?.kind==='note'?'grab':hit?'pointer':'default'
 if(hit?.kind==='note')hint(e,hit.track,laneOf(s,s.sounds[hit.track]||s.sounds[0]).rows[hit.row])
 else if(hit?.kind==='core')hint(e,-1,'Pull down to sink, up to lift')
 else if(hit?.kind==='ring')hint(e,-1,(s.sounds[hit.track]?.name||'')+(hit.track===sys.sel?' · double-click to add a note':' · click to focus'))
 else $('tip').hidden=true
})
function hint(e,i,row){
 const tip=$('tip');tip.hidden=false
 if(i<0)tip.textContent=row
 else if(row){const v=s.sounds[i];tip.textContent=v.name+(PERC.includes(v.mode)?'':' · '+midiLabel(row[1]+v.shift))+' · bar '+(1+(row[0]>>4))+' beat '+(1+row[0]%16/4).toFixed(2).replace(/\.?0+$/,'')}
 tip.style.transform=`translate(${Math.min(innerWidth-230,e.clientX+14)}px,${e.clientY+16}px)`
}
function endOrbitDrag(cancel){
 const d=sys.drag;sys.drag=null
 if(d?.kind!=='note'||!d.moving||cancel)return
 if(!s.sounds[d.track])return
 const rows=laneOf(s,s.sounds[d.track]).rows.map(r=>r.slice());rows[d.row]=d.now
 d.now[2]=Math.min(d.now[2],span(s)-d.now[0]);sys.picked=null;editRows(d.track,rows,'Moved a note')
}
cv.addEventListener('pointerup',()=>endOrbitDrag(false))
cv.addEventListener('pointercancel',()=>endOrbitDrag(true))
cv.addEventListener('pointerleave',()=>{$('tip').hidden=true;sys.hover=null})
cv.addEventListener('dblclick',e=>{
 if(!sys.geo||!orbitReady())return
 const p=orbitPoint(e),hit=orbitTarget(p)
 if(hit?.kind!=='ring')return
 const v=s.sounds[hit.track],lane=laneOf(s,v),ring=sys.rings[hit.track]
 if(lane.free)return say('Recordings and textures have no notes to add.')
 if(lane.rows.length>=512)return say('This part is full.')
 const raw=lane.lo+clamp((p.r-ring.r)/(ring.band*.82)+.5,0,1)*(lane.hi-lane.lo)
 const pitch=lane.drum?lane.rows[0]?.[1]??38:keyPitch(Math.round(raw)+v.shift,s.key)-v.shift
 const row=[Math.min(span(s)-1,Math.round(p.t)),pitch,2,.8]
 sys.sel=hit.track;hear(hit.track,row);editRows(hit.track,[...lane.rows,row],'Added a note')
})
function deletePicked(){
 const at=sys.picked
 if(!at||!orbitReady()||!s.sounds[at.track])return false
 const rows=laneOf(s,s.sounds[at.track]).rows.filter((_,j)=>j!==at.row)
 sys.picked=null;editRows(at.track,rows,'Removed a note');return true
}
